import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MANAGER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { ProjectsService } from '../projects/projects.service';
import { RealtimeEventsService } from '../realtime/realtime-events.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskDetailsResponseDto } from './dto/task-details-response.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { TaskListResponseDto } from './dto/task-list-response.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskAccessService } from './task-access.service';
import { buildHistoryEntries } from './task-history.builder';
import { TasksRepository } from './tasks.repository';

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
        status: dto.status,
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
    const [items, total] = await this.tasksRepository.findPage(
      projectId,
      filter,
    );
    const { page, limit } = filter;
    return TaskListResponseDto.from(items, { total, page, limit });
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
    const { task } = await this.taskAccess.findTaskForMember(taskId, userId);

    if (dto.assigneeId) {
      await this.assertAssignable(task.project.workspaceId, dto.assigneeId);
    }

    const changes = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      assigneeId: dto.assigneeId,
      deadline: toDate(dto.deadline),
    };
    const history = buildHistoryEntries(task, changes, userId);

    if (history.length === 0) {
      return TaskResponseDto.from(
        await this.tasksRepository.findByIdOrThrow(taskId),
      );
    }

    const updated = TaskResponseDto.from(
      await this.tasksRepository.updateWithHistory(taskId, changes, history),
    );
    this.logger.log(
      `Task updated: ${taskId} (${history.map((entry) => entry.field).join(', ')}) by user ${userId}`,
    );
    this.events.taskUpdated(updated);
    return updated;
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

  private async assertAssignable(workspaceId: string, assigneeId: string) {
    if (!(await this.workspaceAccess.isMember(workspaceId, assigneeId))) {
      throw new BadRequestException(
        'Assignee must be a member of this workspace',
      );
    }
  }
}
