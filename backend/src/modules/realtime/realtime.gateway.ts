import {
  ForbiddenException,
  Logger,
  NotFoundException,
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
  projectRoom,
  REALTIME_NAMESPACE,
  userRoom,
  WS_ERRORS,
  WS_EVENTS,
} from '../../common/constants';
import { ProjectsService } from '../projects/projects.service';
import type { AccessRevokedReason } from '../workspaces/events/workspace-access-revoked.event';
import { JoinProjectDto } from './dto/join-project.dto';
import { SocketAuthService } from './socket-auth.service';
import type { AuthenticatedSocket } from './socket-auth.service';

const joinProjectPipe = new ValidationPipe({
  transform: true,
  exceptionFactory: () => new WsException(WS_ERRORS.invalidProjectId),
});

@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly socketAuth: SocketAuthService,
    private readonly projectsService: ProjectsService,
  ) {}

  afterInit(namespace: Namespace) {
    namespace.use(this.socketAuth.middleware);
  }

  async handleConnection(client: AuthenticatedSocket) {
    const userId = client.data.user?.sub;
    if (userId) await client.join(userRoom(userId));
    this.logger.log(
      `Client connected: ${client.id} (user: ${client.data.user?.sub})`,
    );
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(WS_EVENTS.joinProject)
  async handleJoinProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody(joinProjectPipe) { projectId }: JoinProjectDto,
  ) {
    const userId = client.data.user?.sub;
    if (!userId) {
      throw new WsException(WS_ERRORS.unauthorized);
    }

    let workspaceId: string;
    try {
      ({ workspaceId } = await this.projectsService.findByIdAndAssertMember(
        projectId,
        userId,
      ));
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      ) {
        this.logger.warn(`Join denied: user ${userId}, project ${projectId}`);
        throw new WsException(WS_ERRORS.accessDenied);
      }
      throw error;
    }

    await client.join(projectRoom(projectId));
    client.data.projects = {
      ...client.data.projects,
      [projectId]: workspaceId,
    };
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
        const projects = (socket.data as AuthenticatedSocket['data']).projects;
        for (const [projectId, projectWorkspace] of Object.entries(
          projects ?? {},
        )) {
          if (projectWorkspace !== workspaceId) continue;
          socket.leave(projectRoom(projectId));
          delete projects?.[projectId];
        }
      }
      this.server
        .to(userRoom(userId))
        .emit(WS_EVENTS.accessRevoked, { workspaceId, reason });
    }
    this.logger.log(
      `Realtime access revoked: workspace ${workspaceId}, users ${userIds.join(', ')} (${reason})`,
    );
  }
}
