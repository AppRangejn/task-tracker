import { Injectable } from '@nestjs/common';
import { projectRoom, WS_EVENTS } from '../../common/constants';
import { TaskStatus } from '../../generated/prisma/client';
import { CommentResponseDto } from '../tasks/dto/comment-response.dto';
import { TaskResponseDto } from '../tasks/dto/task-response.dto';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class RealtimeEventsService {
  constructor(private readonly gateway: RealtimeGateway) {}

  taskCreated(task: TaskResponseDto) {
    this.publish(task.projectId, WS_EVENTS.taskCreated, task);
  }

  taskUpdated(task: TaskResponseDto) {
    this.publish(task.projectId, WS_EVENTS.taskUpdated, task);
  }

  tasksReordered(projectId: string, status: TaskStatus) {
    this.publish(projectId, WS_EVENTS.tasksReordered, { projectId, status });
  }

  taskDeleted(projectId: string, taskId: string) {
    this.publish(projectId, WS_EVENTS.taskDeleted, { id: taskId, projectId });
  }

  commentAdded(projectId: string, taskId: string, comment: CommentResponseDto) {
    this.publish(projectId, WS_EVENTS.commentAdded, { taskId, comment });
  }

  commentUpdated(
    projectId: string,
    taskId: string,
    comment: CommentResponseDto,
  ) {
    this.publish(projectId, WS_EVENTS.commentUpdated, { taskId, comment });
  }

  commentDeleted(projectId: string, taskId: string, commentId: string) {
    this.publish(projectId, WS_EVENTS.commentDeleted, { taskId, commentId });
  }

  private publish(projectId: string, event: string, payload: object) {
    this.gateway.server.to(projectRoom(projectId)).emit(event, payload);
  }
}
