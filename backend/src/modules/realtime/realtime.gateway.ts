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
  WS_ERRORS,
  WS_EVENTS,
} from '../../common/constants';
import { ProjectsService } from '../projects/projects.service';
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

  handleConnection(client: AuthenticatedSocket) {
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

    try {
      await this.projectsService.findByIdAndAssertMember(projectId, userId);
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
    return { event: WS_EVENTS.joinedProject, data: { projectId } };
  }

  @SubscribeMessage(WS_EVENTS.leaveProject)
  async handleLeaveProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { projectId?: string },
  ) {
    if (payload?.projectId && isUUID(payload.projectId)) {
      await client.leave(projectRoom(payload.projectId));
    }
    return {
      event: WS_EVENTS.leftProject,
      data: { projectId: payload?.projectId },
    };
  }
}
