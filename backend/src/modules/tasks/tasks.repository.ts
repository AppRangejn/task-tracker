import { Injectable, NotFoundException } from '@nestjs/common';
import { TASK_HISTORY_LIMIT } from '../../common/constants';
import {
  Prisma,
  Task,
  TaskPriority,
  TaskStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../users/users.select';
import { TaskFilterDto } from './dto/task-filter.dto';
import { HistoryEntry } from './task-history.builder';

export interface TaskUpdatePlan {
  data: Prisma.TaskUncheckedUpdateInput;
  history: HistoryEntry[];
}

export const taskInclude = {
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
    const historyQuery = (where: Prisma.TaskHistoryWhereInput) =>
      this.prisma.taskHistory.findMany({
        where: { taskId, ...where },
        include: { changedBy: { select: userSummarySelect } },
        orderBy: { createdAt: 'desc' },
        take: TASK_HISTORY_LIMIT,
      });

    const [task, history, statusHistory] = await this.prisma.$transaction([
      this.prisma.task.findUnique({
        where: { id: taskId },
        include: {
          ...taskInclude,
          project: { select: { id: true, workspaceId: true, name: true } },
        },
      }),
      historyQuery({}),
      // Separate query: status rows must not be pushed out of the latest
      // TASK_HISTORY_LIMIT rows by edits to other fields.
      historyQuery({ field: 'status' }),
    ]);
    return task && { ...task, history, statusHistory };
  }

  /**
   * Locks the task row, lets `plan` compute the update from the current row
   * (not from a read taken before the transaction) and writes the update and
   * its history together. Nothing is written when `plan` returns no history.
   */
  async updateWithHistory(
    taskId: string,
    plan: (
      current: Task,
      isWorkspaceMember: (userId: string) => Promise<boolean>,
    ) => Promise<TaskUpdatePlan> | TaskUpdatePlan,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM tasks WHERE id = ${taskId} FOR UPDATE`;
      const current = await tx.task.findUnique({
        where: { id: taskId },
        include: { project: { select: { workspaceId: true } } },
      });
      if (!current) {
        throw new NotFoundException('Task not found');
      }

      const { data, history } = await plan(current, async (userId) =>
        Boolean(
          await tx.workspaceMember.findUnique({
            where: {
              workspaceId_userId: {
                workspaceId: current.project.workspaceId,
                userId,
              },
            },
            select: { userId: true },
          }),
        ),
      );

      if (history.length === 0) {
        const task = await tx.task.findUniqueOrThrow({
          where: { id: taskId },
          include: taskInclude,
        });
        return { task, history };
      }

      await tx.taskHistory.createMany({ data: history });
      const task = await tx.task.update({
        where: { id: taskId },
        data,
        include: taskInclude,
      });
      return { task, history };
    });
  }

  async delete(taskId: string) {
    await this.prisma.task.delete({ where: { id: taskId } });
  }
}
