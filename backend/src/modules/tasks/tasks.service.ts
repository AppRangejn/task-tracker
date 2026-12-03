import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MANAGER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { encodeCursor } from '../../common/pagination/cursor';
import { TaskStatus } from '../../generated/prisma/client';
import { ProjectsService } from '../projects/projects.service';
import { RealtimeEventsService } from '../realtime/realtime-events.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskDetailsResponseDto } from './dto/task-details-response.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { TaskHistoryPageDto } from './dto/task-history-page.dto';
import { TaskHistoryQueryDto } from './dto/task-history-query.dto';
import { TaskListResponseDto } from './dto/task-list-response.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskAccessService } from './task-access.service';
import { buildHistoryEntries } from './task-history.builder';
import { TasksRepository } from './tasks.repository';

const ASSIGNEE_NOT_MEMBER = 'Assignee must be a member of this workspace';

const toDate = (value: string | null | undefined) =>
  value ? new Date(value) : value === null ? null : undefined;

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly taskAccess: TaskAccessService,
    private readonly projectsService: ProjectsService,
    private readonly workspaceAccess: WorkspaceAccessService,
    private readonly events: RealtimeEventsService,
  ) {}

  async create(projectId: string, userId: string, dto: CreateTaskDto) {
    const project = await this.projectsService.findByIdAndAssertMember(
      projectId,
      userId,
    );
    if (dto.assigneeId) {
      await this.assertAssignable(project.workspaceId, dto.assigneeId);
    }

    const task = TaskResponseDto.from(
      await this.tasksRepository.create({
        projectId,
        title: dto.title,
        description: dto.description ?? undefined,
        status: dto.status ?? TaskStatus.TODO,
        priority: dto.priority,
        deadline: toDate(dto.deadline) ?? undefined,
        assigneeId: dto.assigneeId ?? undefined,
      }),
    );

    this.logger.log(`Task created: ${task.id} by user ${userId}`);
    this.events.taskCreated(task);
    return task;
  }

  async findAllByProject(
    projectId: string,
    userId: string,
    filter: TaskFilterDto,
  ) {
    await this.projectsService.findByIdAndAssertMember(projectId, userId);
    const { items, total, nextCursor } = await this.tasksRepository.findPage(
      projectId,
      filter,
    );
    return TaskListResponseDto.from(items, {
      total,
      limit: filter.limit,
      nextCursor: nextCursor && encodeCursor(nextCursor),
    });
  }

  async findHistory(
    taskId: string,
    userId: string,
    query: TaskHistoryQueryDto,
  ) {
    await this.taskAccess.findTaskForMember(taskId, userId);
    const { items, nextCursor } = await this.tasksRepository.findHistoryPage(
      taskId,
      query,
    );
    return TaskHistoryPageDto.from(items, {
      limit: query.limit,
      nextCursor: nextCursor && encodeCursor(nextCursor),
    });
  }

  async findOne(taskId: string, userId: string) {
    await this.taskAccess.findTaskForMember(taskId, userId);
    const task = await this.tasksRepository.findDetails(taskId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return TaskDetailsResponseDto.from(task);
  }

  async update(taskId: string, userId: string, dto: UpdateTaskDto) {
    await this.taskAccess.findTaskForMember(taskId, userId);

    const changes = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      assigneeId: dto.assigneeId,
      deadline: toDate(dto.deadline),
    };

 
    const result = await this.tasksRepository.updateWithHistory(
      taskId,
      async (current, context) => {
        if (
          dto.assigneeId &&
          !(await context.isWorkspaceMember(dto.assigneeId))
        ) {
          throw new BadRequestException(ASSIGNEE_NOT_MEMBER);
        }
        const history = buildHistoryEntries(current, changes, userId);

        const statusChanged = history.some((entry) => entry.field === 'status');
        return {
          data: {
            ...changes,
            ...(statusChanged &&
              dto.status && {
                position: await context.topPosition(dto.status),
              }),
          },
          history,
        };
      },
    );
    return this.publishUpdate(result, userId);
  }


  async move(taskId: string, userId: string, dto: MoveTaskDto) {
    await this.taskAccess.findTaskForMember(taskId, userId);

    const result = await this.tasksRepository.updateWithHistory(
      taskId,
      async (current, context) => ({
        data: {
          status: dto.status,
          position: await context.positionAfter(dto.status, dto.afterTaskId),
        },
        history: buildHistoryEntries(current, { status: dto.status }, userId),
      }),
    );
    return this.publishUpdate(result, userId);
  }

  async remove(taskId: string, userId: string) {
    const { task, member } = await this.taskAccess.findTaskForMember(
      taskId,
      userId,
    );
    if (!MANAGER_ROLES.includes(member.role)) {
      throw new ForbiddenException(
        'Only workspace admin/owner can delete this task',
      );
    }

    await this.tasksRepository.delete(taskId);
    this.logger.log(`Task deleted: ${taskId} by user ${userId}`);
    this.events.taskDeleted(task.projectId, taskId);
    return MessageResponseDto.of('Task deleted successfully');
  }

  private publishUpdate(
    {
      task,
      history,
      changed,
      reordered,
    }: Awaited<ReturnType<TasksRepository['updateWithHistory']>>,
    userId: string,
  ) {
    const updated = TaskResponseDto.from(task);
    if (!changed) {
      return updated;
    }
    const fields = history.map((entry) => entry.field).join(', ') || 'position';
    this.logger.log(`Task updated: ${task.id} (${fields}) by user ${userId}`);
    if (reordered) {
      this.events.tasksReordered(task.projectId, reordered);
    }
    this.events.taskUpdated(updated);
    return updated;
  }

  private async assertAssignable(workspaceId: string, assigneeId: string) {
    if (!(await this.workspaceAccess.isMember(workspaceId, assigneeId))) {
      throw new BadRequestException(ASSIGNEE_NOT_MEMBER);
    }
  }
}
