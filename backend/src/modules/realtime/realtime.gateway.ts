import {
  ForbiddenException,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  ValidationPipe,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { isUUID } from 'class-validator';
import { Namespace } from 'socket.io';
import {
  MAX_TIMER_DELAY_MS,
  projectRoom,
  REALTIME_NAMESPACE,
  userRoom,
  WS_ERROR_CODES,
  WS_ERRORS,
  WS_EVENTS,
} from '../../common/constants';
import { ProjectsService } from '../projects/projects.service';
import type { AccessRevokedReason } from '../workspaces/events/workspace-access-revoked.event';
import { JoinProjectDto } from './dto/join-project.dto';
import { SocketAuthService } from './socket-auth.service';
import type { AuthenticatedSocket } from './socket-auth.service';

/** Payload of the `exception` event the client receives. */
const wsError = (
  code: (typeof WS_ERROR_CODES)[keyof typeof WS_ERROR_CODES],
  message: string,
  projectId?: string,
) => new WsException({ status: 'error', code, message, projectId });

const joinProjectPipe = new ValidationPipe({
  transform: true,
  exceptionFactory: () =>
    wsError(WS_ERROR_CODES.invalidRequest, WS_ERRORS.invalidProjectId),
});

type RoomSocket = { data: unknown; leave: (room: string) => unknown };

@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnModuleDestroy
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(RealtimeGateway.name);
  /** Disconnects each socket when the access token it connected with expires. */
  private readonly expiryTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly socketAuth: SocketAuthService,
    private readonly projectsService: ProjectsService,
  ) {}

  afterInit(namespace: Namespace) {
    namespace.use(this.socketAuth.middleware);
  }

  async handleConnection(client: AuthenticatedSocket) {
    const userId = client.data.user?.sub;
    if (!userId) {
      client.disconnect(true);
      return;
    }
    this.scheduleExpiry(client);
    await client.join(userRoom(userId));
    this.logger.log(`Client connected: ${client.id} (user: ${userId})`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    clearTimeout(this.expiryTimers.get(client.id));
    this.expiryTimers.delete(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  onModuleDestroy() {
    for (const timer of this.expiryTimers.values()) clearTimeout(timer);
    this.expiryTimers.clear();
  }

  @SubscribeMessage(WS_EVENTS.joinProject)
  async handleJoinProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody(joinProjectPipe) { projectId }: JoinProjectDto,
  ) {
    const userId = client.data.user?.sub;
    if (!userId) {
      throw wsError(
        WS_ERROR_CODES.unauthorized,
        WS_ERRORS.unauthorized,
        projectId,
      );
    }

    const workspaceId = await this.assertCanJoin(projectId, userId);
    const room = projectRoom(projectId);
    await client.join(room);
    client.data.projects = {
      ...client.data.projects,
      [projectId]: workspaceId,
    };

    // Check again now that the room is recorded: a removal that committed
    // after the first check either fails this one, or its revoke sweep runs
    // after this point and finds the room in client.data.projects.
    try {
      await this.assertCanJoin(projectId, userId);
    } catch (error) {
      await client.leave(room);
      delete client.data.projects?.[projectId];
      throw error;
    }

    return { event: WS_EVENTS.joinedProject, data: { projectId } };
  }

  @SubscribeMessage(WS_EVENTS.leaveProject)
  async handleLeaveProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { projectId?: string },
  ) {
    if (payload?.projectId && isUUID(payload.projectId)) {
      await client.leave(projectRoom(payload.projectId));
      delete client.data.projects?.[payload.projectId];
    }
    return {
      event: WS_EVENTS.leftProject,
      data: { projectId: payload?.projectId },
    };
  }

  /**
   * Removes the users' sockets from the project rooms of the workspace and
   * tells their clients that access is gone.
   */
  async revokeWorkspaceAccess(
    workspaceId: string,
    userIds: string[],
    reason: AccessRevokedReason,
  ) {
    for (const userId of userIds) {
      const sockets = await this.server.in(userRoom(userId)).fetchSockets();
      for (const socket of sockets) {
        this.leaveRooms(
          socket,
          (_project, workspace) => workspace === workspaceId,
        );
      }
      this.server
        .to(userRoom(userId))
        .emit(WS_EVENTS.accessRevoked, { workspaceId, reason });
    }
    this.logger.log(
      `Realtime access revoked: workspace ${workspaceId}, users ${userIds.join(', ')} (${reason})`,
    );
  }

  /** Tells the clients on the project board that it is gone and empties the room. */
  async closeProject(projectId: string, workspaceId: string) {
    const room = projectRoom(projectId);
    this.server
      .to(room)
      .emit(WS_EVENTS.projectDeleted, { projectId, workspaceId });
    const sockets = await this.server.in(room).fetchSockets();
    for (const socket of sockets) {
      this.leaveRooms(socket, (project) => project === projectId);
    }
    this.logger.log(`Realtime room closed: project ${projectId}`);
  }

  /** Disconnects every socket of the user, e.g. after logout. */
  disconnectUser(userId: string) {
    this.server.in(userRoom(userId)).disconnectSockets(true);
    this.logger.log(`Realtime sockets disconnected: user ${userId}`);
  }

  private leaveRooms(
    socket: RoomSocket,
    matches: (projectId: string, workspaceId: string) => boolean,
  ) {
    const projects = (socket.data as AuthenticatedSocket['data']).projects;
    for (const [projectId, workspaceId] of Object.entries(projects ?? {})) {
      if (!matches(projectId, workspaceId)) continue;
      void socket.leave(projectRoom(projectId));
      delete projects?.[projectId];
    }
  }

  private scheduleExpiry(client: AuthenticatedSocket) {
    const { expiresAt } = client.data;
    if (!expiresAt) return;
    const delay = Math.min(
      Math.max(0, expiresAt * 1000 - Date.now()),
      MAX_TIMER_DELAY_MS,
    );
    const timer = setTimeout(() => {
      client.emit(WS_EVENTS.sessionExpired);
      client.disconnect(true);
    }, delay);
    timer.unref();
    this.expiryTimers.set(client.id, timer);
  }

  /** Returns the project's workspace, or throws a WsException with a code. */
  private async assertCanJoin(projectId: string, userId: string) {
    try {
      const { workspaceId } =
        await this.projectsService.findByIdAndAssertMember(projectId, userId);
      return workspaceId;
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      ) {
        this.logger.warn(`Join denied: user ${userId}, project ${projectId}`);
        throw wsError(
          WS_ERROR_CODES.accessDenied,
          WS_ERRORS.accessDenied,
          projectId,
        );
      }
      this.logger.error(
        `Join failed: user ${userId}, project ${projectId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw wsError(WS_ERROR_CODES.joinFailed, WS_ERRORS.joinFailed, projectId);
    }
  }
}
