import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { isUUID } from 'class-validator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { ProjectsService } from '../projects/projects.service';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload;
  };
}

@WebSocketGateway({
  namespace: '/realtime',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly projectsService: ProjectsService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = this.extractToken(client);
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
      });

      client.data.user = payload;
      this.logger.log(`Client connected: ${client.id} (user: ${payload.sub})`);
    } catch {
      this.logger.warn(`Unauthorized socket connection rejected: ${client.id}`);
      client.disconnect();
    }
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
    if (payload?.projectId) {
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
