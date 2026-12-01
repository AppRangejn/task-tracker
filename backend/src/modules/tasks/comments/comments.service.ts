import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MessageResponseDto } from '../../../common/dto/message-response.dto';
import { RealtimeEventsService } from '../../realtime/realtime-events.service';
import { CommentResponseDto } from '../dto/comment-response.dto';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { TaskAccessService } from '../task-access.service';
import { CommentsRepository } from './comments.repository';

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsRepository: CommentsRepository,
    private readonly taskAccess: TaskAccessService,
    private readonly events: RealtimeEventsService,
  ) {}

  async create(taskId: string, userId: string, dto: CreateCommentDto) {
    const { task } = await this.taskAccess.findTaskForMember(taskId, userId);
    const comment = CommentResponseDto.from(
      await this.commentsRepository.create(taskId, userId, dto.content),
    );

    this.events.commentAdded(task.projectId, taskId, comment);
    return comment;
  }

  async findAll(taskId: string, userId: string) {
    await this.taskAccess.findTaskForMember(taskId, userId);
    const comments = await this.commentsRepository.findAllByTask(taskId);
    return comments.map((comment) => CommentResponseDto.from(comment));
  }

  async update(
    taskId: string,
    commentId: string,
    userId: string,
    dto: CreateCommentDto,
  ) {
    const { task } = await this.taskAccess.findTaskForMember(taskId, userId);
    await this.assertAuthor(taskId, commentId, userId, 'edit');

    const comment = CommentResponseDto.from(
      await this.commentsRepository.update(commentId, dto.content),
    );
    this.events.commentUpdated(task.projectId, taskId, comment);
    return comment;
  }

  async remove(taskId: string, commentId: string, userId: string) {
    const { task } = await this.taskAccess.findTaskForMember(taskId, userId);
    await this.assertAuthor(taskId, commentId, userId, 'delete');

    await this.commentsRepository.delete(commentId);
    this.events.commentDeleted(task.projectId, taskId, commentId);
    return MessageResponseDto.of('Comment deleted successfully');
  }

  private async assertAuthor(
    taskId: string,
    commentId: string,
    userId: string,
    action: 'edit' | 'delete',
  ) {
    const comment = await this.commentsRepository.findInTask(taskId, commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.authorId !== userId) {
      throw new ForbiddenException(`You can only ${action} your own comments`);
    }
  }
}
