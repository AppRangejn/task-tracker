import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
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
import { Namespace, Socket } from 'socket.io';
import { isUUID } from 'class-validator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ProjectsService } from '../projects/projects.service';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload;
  };
}

// CORS for Socket.IO is configured in ConfiguredIoAdapter (configure-app.ts).
@WebSocketGateway({ namespace: '/realtime' })
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly projectsService: ProjectsService,
  ) {}

  /**
   * Authenticates in a namespace middleware rather than in handleConnection:
   * the client is only connected (and can send events) after the token has
   * been verified, so there is no window where messages arrive unauthenticated.
   */
  afterInit(namespace: Namespace) {
    namespace.use((socket: AuthenticatedSocket, next) => {
      const token = this.extractToken(socket);
      if (!token) {
        next(new Error('Unauthorized'));
        return;
      }
      this.jwtService
        .verifyAsync<JwtPayload>(token, {
          secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        })
        .then((payload) => {
          socket.data.user = { sub: payload.sub, email: payload.email };
          next();
        })
        .catch(() => {
          this.logger.warn(`Unauthorized socket rejected: ${socket.id}`);
          next(new Error('Unauthorized'));
        });
    });
  }

  handleConnection(client: AuthenticatedSocket) {
    this.logger.log(
      `Client connected: ${client.id} (user: ${client.data.user?.sub})`,
    );
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinProject')
  async handleJoinProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { projectId?: string },
  ) {
    const userId = client.data.user?.sub;
    if (!userId) {
      throw new WsException('Unauthorized');
    }
    if (!payload?.projectId || !isUUID(payload.projectId)) {
      throw new WsException('A valid projectId is required');
    }

    try {
      await this.projectsService.findByIdAndAssertMember(
        payload.projectId,
        userId,
      );
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      ) {
        throw new WsException('Access denied to this project');
      }
      throw error;
    }

    const room = this.getProjectRoom(payload.projectId);
    await client.join(room);
    return { event: 'joinedProject', data: { projectId: payload.projectId } };
  }

  @SubscribeMessage('leaveProject')
  async handleLeaveProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { projectId?: string },
  ) {
    if (payload?.projectId && isUUID(payload.projectId)) {
      await client.leave(this.getProjectRoom(payload.projectId));
    }
    return { event: 'leftProject', data: { projectId: payload?.projectId } };
  }

  emitTaskCreated(projectId: string, task: unknown) {
    this.server.to(this.getProjectRoom(projectId)).emit('task.created', task);
  }

  emitTaskUpdated(projectId: string, task: unknown) {
    this.server.to(this.getProjectRoom(projectId)).emit('task.updated', task);
  }

  emitTaskDeleted(projectId: string, taskId: string) {
    this.server
      .to(this.getProjectRoom(projectId))
      .emit('task.deleted', { id: taskId, projectId });
  }

  emitCommentAdded(projectId: string, taskId: string, comment: unknown) {
    this.server
      .to(this.getProjectRoom(projectId))
      .emit('task.comment_added', { taskId, comment });
  }

  emitCommentUpdated(projectId: string, taskId: string, comment: unknown) {
    this.server
      .to(this.getProjectRoom(projectId))
      .emit('task.comment_updated', { taskId, comment });
  }

  emitCommentDeleted(projectId: string, taskId: string, commentId: string) {
    this.server
      .to(this.getProjectRoom(projectId))
      .emit('task.comment_deleted', { taskId, commentId });
  }

  private getProjectRoom(projectId: string): string {
    return `project:${projectId}`;
  }

  private extractToken(client: Socket): string | null {
    const authToken: unknown = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken.replace(/^Bearer\s+/i, '');
    }

    const header = client.handshake.headers?.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice(7);
    }

    return null;
  }
}
