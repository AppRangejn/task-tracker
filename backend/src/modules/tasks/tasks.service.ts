import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, WorkspaceRole } from '../../generated/prisma/client';
import { ProjectsService } from '../projects/projects.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { HistoryEntry, TasksRepository } from './tasks.repository';

type HistoryValue = string | Date | null;

const serializeHistoryValue = (value: HistoryValue): string | null =>
  value instanceof Date ? value.toISOString() : value;

const toDate = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);

@Injectable()
export class TasksService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly projectsService: ProjectsService,
    private readonly workspacesService: WorkspacesService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async create(projectId: string, userId: string, dto: CreateTaskDto) {
    const project = await this.projectsService.findByIdAndAssertMember(
      projectId,
      userId,
    );
    if (dto.assigneeId) {
      await this.assertAssignable(project.workspaceId, dto.assigneeId);
    }

    const task = await this.tasksRepository.create({
      projectId,
      title: dto.title,
      description: dto.description ?? undefined,
      status: dto.status,
      priority: dto.priority,
      deadline: toDate(dto.deadline) ?? undefined,
      assigneeId: dto.assigneeId ?? undefined,
    });

    this.realtimeGateway.emitTaskCreated(projectId, task);
    return task;
  }

  async findAllByProject(
    projectId: string,
    userId: string,
    filter: TaskFilterDto,
  ) {
    await this.projectsService.findByIdAndAssertMember(projectId, userId);
    return this.tasksRepository.findAllByProject(projectId, filter);
  }

  async findOne(taskId: string, userId: string) {
    const { task } = await this.findTaskForMember(taskId, userId);
    return task;
  }

  async update(taskId: string, userId: string, dto: UpdateTaskDto) {
    const { task } = await this.findTaskForMember(taskId, userId);

    if (dto.assigneeId) {
      await this.assertAssignable(task.project.workspaceId, dto.assigneeId);
    }

    const deadline = toDate(dto.deadline);
    const updateData: Prisma.TaskUncheckedUpdateInput = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      deadline,
      assigneeId: dto.assigneeId,
    };

    // Only fields present in the payload are compared; undefined = unchanged.
    const historyEntries: HistoryEntry[] = [];
    const trackChange = (
      field: string,
      oldValue: HistoryValue,
      newValue: HistoryValue | undefined,
    ) => {
      if (newValue === undefined) return;
      const before = serializeHistoryValue(oldValue);
      const after = serializeHistoryValue(newValue);
      if (before !== after) {
        historyEntries.push({
          taskId,
          changedById: userId,
          field,
          oldValue: before,
          newValue: after,
        });
      }
    };

    trackChange('title', task.title, dto.title);
    trackChange('description', task.description, dto.description);
    trackChange('status', task.status, dto.status);
    trackChange('priority', task.priority, dto.priority);
    trackChange('assigneeId', task.assigneeId, dto.assigneeId);
    trackChange('deadline', task.deadline, deadline);

    if (historyEntries.length === 0) {
      // Nothing changed: no write, no history row, no realtime event.
      return this.tasksRepository.findByIdForResponse(taskId);
    }

    const updatedTask = await this.tasksRepository.updateWithHistory(
      taskId,
      updateData,
      historyEntries,
    );

    this.realtimeGateway.emitTaskUpdated(task.projectId, updatedTask);
    return updatedTask;
  }

  async remove(taskId: string, userId: string) {
    const { task, member } = await this.findTaskForMember(taskId, userId);

    if (
      member.role !== WorkspaceRole.OWNER &&
      member.role !== WorkspaceRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only workspace admin/owner can delete this task',
      );
    }

    await this.tasksRepository.delete(taskId);
    this.realtimeGateway.emitTaskDeleted(task.projectId, taskId);
    return { message: 'Task deleted successfully' };
  }

  async addComment(taskId: string, userId: string, dto: CreateCommentDto) {
    const { task } = await this.findTaskForMember(taskId, userId);
    const comment = await this.tasksRepository.addComment(
      taskId,
      userId,
      dto.content,
    );

    this.realtimeGateway.emitCommentAdded(task.projectId, taskId, comment);
    return comment;
  }

  async getComments(taskId: string, userId: string) {
    await this.findTaskForMember(taskId, userId);
    return this.tasksRepository.findComments(taskId);
  }

  async updateComment(
    taskId: string,
    commentId: string,
    userId: string,
    dto: CreateCommentDto,
  ) {
    const { task } = await this.findTaskForMember(taskId, userId);
    await this.assertCommentAuthor(taskId, commentId, userId, 'edit');

    const updatedComment = await this.tasksRepository.updateComment(
      commentId,
      dto.content,
    );
    this.realtimeGateway.emitCommentUpdated(
      task.projectId,
      taskId,
      updatedComment,
    );
    return updatedComment;
  }

  async removeComment(taskId: string, commentId: string, userId: string) {
    const { task } = await this.findTaskForMember(taskId, userId);
    await this.assertCommentAuthor(taskId, commentId, userId, 'delete');

    await this.tasksRepository.deleteComment(commentId);
    this.realtimeGateway.emitCommentDeleted(task.projectId, taskId, commentId);
    return { message: 'Comment deleted successfully' };
  }

  private async findTaskForMember(taskId: string, userId: string) {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    const member = await this.workspacesService.assertMember(
      task.project.workspaceId,
      userId,
    );
    return { task, member };
  }

  private async assertAssignable(workspaceId: string, assigneeId: string) {
    const isMember = await this.workspacesService.isMember(
      workspaceId,
      assigneeId,
    );
    if (!isMember) {
      throw new BadRequestException(
        'Assignee must be a member of this workspace',
      );
    }
  }

  private async assertCommentAuthor(
    taskId: string,
    commentId: string,
    userId: string,
    action: 'edit' | 'delete',
  ) {
    const comment = await this.tasksRepository.findComment(taskId, commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.authorId !== userId) {
      throw new ForbiddenException(`You can only ${action} your own comments`);
    }
  }
}
