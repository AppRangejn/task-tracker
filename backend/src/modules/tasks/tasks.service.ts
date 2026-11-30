import {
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
import { TasksRepository } from './tasks.repository';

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
      await this.workspacesService.assertMember(
        project.workspaceId,
        dto.assigneeId,
      );
    }

    const task = await this.tasksRepository.create({
      projectId,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      status: dto.status,
      priority: dto.priority,
      deadline: dto.dueDate ? new Date(dto.dueDate) : undefined,
      assigneeId: dto.assigneeId,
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
    const task = await this.tasksRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    await this.workspacesService.assertMember(task.project.workspaceId, userId);
    return task;
  }

  async update(taskId: string, userId: string, dto: UpdateTaskDto) {
    const task = await this.findOne(taskId, userId);

    if (dto.assigneeId) {
      await this.workspacesService.assertMember(
        task.project.workspaceId,
        dto.assigneeId,
      );
    }

    const historyEntries: Array<{
      taskId: string;
      changedById: string;
      field: string;
      oldValue: string | null;
      newValue: string | null;
    }> = [];

    if (dto.status !== undefined && dto.status !== task.status) {
      historyEntries.push({
        taskId,
        changedById: userId,
        field: 'status',
        oldValue: task.status,
        newValue: dto.status,
      });
    }

    if (dto.priority !== undefined && dto.priority !== task.priority) {
      historyEntries.push({
        taskId,
        changedById: userId,
        field: 'priority',
        oldValue: task.priority,
        newValue: dto.priority,
      });
    }

    if (dto.assigneeId !== undefined && dto.assigneeId !== task.assigneeId) {
      historyEntries.push({
        taskId,
        changedById: userId,
        field: 'assigneeId',
        oldValue: task.assigneeId ?? null,
        newValue: dto.assigneeId ?? null,
      });
    }

    const updateData: Prisma.TaskUncheckedUpdateInput = {
      ...(dto.title !== undefined && { title: dto.title.trim() }),
      ...(dto.description !== undefined && {
        description: dto.description.trim(),
      }),
      ...(dto.status !== undefined && { status: dto.status }),
      ...(dto.priority !== undefined && { priority: dto.priority }),
      ...(dto.dueDate !== undefined && { deadline: new Date(dto.dueDate) }),
      ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
    };

    const updatedTask = await this.tasksRepository.updateWithHistory(
      taskId,
      updateData,
      historyEntries,
    );

    this.realtimeGateway.emitTaskUpdated(task.projectId, updatedTask);
    return updatedTask;
  }

  async remove(taskId: string, userId: string) {
    const task = await this.findOne(taskId, userId);
    const member = await this.workspacesService.assertMember(
      task.project.workspaceId,
      userId,
    );

    const isAdminOrOwner =
      member.role === WorkspaceRole.OWNER ||
      member.role === WorkspaceRole.ADMIN;

    if (!isAdminOrOwner) {
      throw new ForbiddenException(
        'Only workspace admin/owner can delete this task',
      );
    }

    await this.tasksRepository.delete(taskId);
    this.realtimeGateway.emitTaskDeleted(task.projectId, taskId);
    return { message: 'Task deleted successfully' };
  }

  async addComment(taskId: string, userId: string, dto: CreateCommentDto) {
    const task = await this.findOne(taskId, userId);
    const comment = await this.tasksRepository.addComment(
      taskId,
      userId,
      dto.content.trim(),
    );

    this.realtimeGateway.emitCommentAdded(task.projectId, taskId, comment);
    return comment;
  }

  async getComments(taskId: string, userId: string) {
    await this.findOne(taskId, userId);
    return this.tasksRepository.findComments(taskId);
  }
}