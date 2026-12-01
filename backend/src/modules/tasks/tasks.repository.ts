import { Injectable } from '@nestjs/common';
import { TASK_HISTORY_LIMIT } from '../../common/constants';
import {
  Prisma,
  TaskPriority,
  TaskStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../users/users.select';
import { TaskFilterDto } from './dto/task-filter.dto';
import { HistoryEntry } from './task-history.builder';

const taskInclude = {
  assignee: { select: userSummarySelect },
  _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    projectId: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    deadline?: Date;
    assigneeId?: string;
  }) {
    return this.prisma.task.create({ data, include: taskInclude });
  }

  async findPage(projectId: string, filter: TaskFilterDto) {
    const { page, limit, status, priority, assigneeId, search } = filter;
    const where: Prisma.TaskWhereInput = {
      projectId,
      status,
      priority,
      assigneeId,
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    return this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        include: taskInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.task.count({ where }),
    ]);
  }

  async findWithWorkspace(taskId: string) {
    return this.prisma.task.findUnique({
      where: { id: taskId },
      include: { project: { select: { workspaceId: true } } },
    });
  }

  async findDetails(taskId: string) {
    return this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        ...taskInclude,
        project: { select: { id: true, workspaceId: true, name: true } },
        history: {
          include: { changedBy: { select: userSummarySelect } },
          orderBy: { createdAt: 'desc' },
          take: TASK_HISTORY_LIMIT,
        },
      },
    });
  }

  async findByIdOrThrow(taskId: string) {
    return this.prisma.task.findUniqueOrThrow({
      where: { id: taskId },
      include: taskInclude,
    });
  }

  async updateWithHistory(
    taskId: string,
    data: Prisma.TaskUncheckedUpdateInput,
    historyEntries: HistoryEntry[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.taskHistory.createMany({ data: historyEntries });
      return tx.task.update({
        where: { id: taskId },
        data,
        include: taskInclude,
      });
    });
  }

  async delete(taskId: string) {
    await this.prisma.task.delete({ where: { id: taskId } });
  }
}
