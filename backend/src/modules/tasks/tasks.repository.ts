import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  TASK_MIN_POSITION_GAP,
  TASK_POSITION_GAP,
} from '../../common/constants';
import { CursorKey, decodeCursor } from '../../common/pagination/cursor';
import {
  Prisma,
  Task,
  TaskPriority,
  TaskStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../users/users.select';
import { TaskFilterDto } from './dto/task-filter.dto';
import { TaskHistoryQueryDto } from './dto/task-history-query.dto';
import { HistoryEntry } from './task-history.builder';

export interface TaskUpdatePlan {
  data: Prisma.TaskUncheckedUpdateInput;
  history: HistoryEntry[];
}


export interface TaskUpdateContext {
  isWorkspaceMember(userId: string): Promise<boolean>;

  topPosition(status: TaskStatus): Promise<number>;

  positionAfter(
    status: TaskStatus,
    afterTaskId: string | null,
  ): Promise<number>;
}

export const taskInclude = {
  assignee: { select: userSummarySelect },
  _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

type Tx = Prisma.TransactionClient;


const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}


  async create(data: {
    projectId: string;
    title: string;
    description?: string;
    status: TaskStatus;
    priority?: TaskPriority;
    deadline?: Date;
    assigneeId?: string;
  }) {
    return this.prisma.$transaction(async (tx) =>
      tx.task.create({
        data: {
          ...data,
          position: await this.topPosition(tx, data.projectId, data.status),
        },
        include: taskInclude,
      }),
    );
  }


  async findPage(projectId: string, filter: TaskFilterDto) {
    const { cursor, limit, status, priority, assigneeId, search } = filter;
    const where: Prisma.TaskWhereInput = {
      projectId,
      status,
      priority,
      assigneeId,
      ...(search && {
        OR: [
          { title: { contains: escapeLike(search), mode: 'insensitive' } },
          {
            description: { contains: escapeLike(search), mode: 'insensitive' },
          },
        ],
      }),
    };
    const after = cursor ? decodeCursor<number>(cursor, 'number') : null;

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where: after
          ? {
              AND: [
                where,
                {
                  OR: [
                    { position: { gt: after[0] } },
                    { position: after[0], id: { gt: after[1] } },
                  ],
                },
              ],
            }
          : where,
        include: taskInclude,
        orderBy: [{ position: 'asc' }, { id: 'asc' }],

        take: limit + 1,
      }),
      this.prisma.task.count({ where }),
    ]);

    const items = rows.slice(0, limit);
    const last = items.at(-1);
    const nextCursor: CursorKey | null =
      rows.length > limit && last ? [last.position, last.id] : null;
    return { items, total, nextCursor };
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
      },
    });
  }


  async findHistoryPage(taskId: string, query: TaskHistoryQueryDto) {
    const { cursor, limit, field } = query;
    const before = cursor ? decodeCursor<string>(cursor, 'string') : null;
    const beforeDate = before ? new Date(before[0]) : null;
    if (beforeDate && Number.isNaN(beforeDate.getTime())) {
      throw new BadRequestException('Invalid cursor');
    }

    const rows = await this.prisma.taskHistory.findMany({
      where: {
        taskId,
        field,
        ...(before &&
          beforeDate && {
            OR: [
              { createdAt: { lt: beforeDate } },
              { createdAt: beforeDate, id: { lt: before[1] } },
            ],
          }),
      },
      include: { changedBy: { select: userSummarySelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const items = rows.slice(0, limit);
    const last = items.at(-1);
    const nextCursor: CursorKey | null =
      rows.length > limit && last
        ? [last.createdAt.toISOString(), last.id]
        : null;
    return { items, nextCursor };
  }


  async updateWithHistory(
    taskId: string,
    plan: (
      current: Task,
      context: TaskUpdateContext,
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

      let reordered: TaskStatus | null = null;
      const context: TaskUpdateContext = {
        isWorkspaceMember: async (userId) =>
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
        topPosition: (status) =>
          this.topPosition(tx, current.projectId, status, taskId),
        positionAfter: async (status, afterTaskId) => {
          const result = await this.positionAfter(
            tx,
            current.projectId,
            status,
            afterTaskId,
            taskId,
          );
          if (result.reordered) reordered = status;
          return result.position;
        },
      };

      const { data, history } = await plan(current, context);
      const moved =
        data.position !== undefined && data.position !== current.position;

      if (history.length === 0 && !moved) {
        const task = await tx.task.findUniqueOrThrow({
          where: { id: taskId },
          include: taskInclude,
        });
        return { task, history, changed: false, reordered };
      }

      if (history.length > 0) {
        await tx.taskHistory.createMany({ data: history });
      }
      const task = await tx.task.update({
        where: { id: taskId },
        data,
        include: taskInclude,
      });
      return { task, history, changed: true, reordered };
    });
  }

  async delete(taskId: string) {
    await this.prisma.task.delete({ where: { id: taskId } });
  }

  private async topPosition(
    tx: Tx,
    projectId: string,
    status: TaskStatus,
    excludeId?: string,
  ) {
    const { _min } = await tx.task.aggregate({
      where: {
        projectId,
        status,
        ...(excludeId && { id: { not: excludeId } }),
      },
      _min: { position: true },
    });
    return _min.position === null ? 0 : _min.position - TASK_POSITION_GAP;
  }

  private async positionAfter(
    tx: Tx,
    projectId: string,
    status: TaskStatus,
    afterTaskId: string | null,
    movingId: string,
    retried = false,
  ): Promise<{ position: number; reordered: boolean }> {
    if (afterTaskId === movingId) {
      throw new BadRequestException('A task cannot be placed after itself');
    }
    const anchor = afterTaskId
      ? await tx.task.findFirst({
          where: { id: afterTaskId, projectId, status },
          select: { id: true, position: true },
        })
      : null;
    if (afterTaskId && !anchor) {
      throw new BadRequestException(
        'afterTaskId must be a task in the target column of this project',
      );
    }

    const next = await tx.task.findFirst({
      where: {
        projectId,
        status,
        id: { not: movingId },
        ...(anchor && {
          OR: [
            { position: { gt: anchor.position } },
            { position: anchor.position, id: { gt: anchor.id } },
          ],
        }),
      },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: { position: true },
    });

    if (!anchor) {
      return {
        position: next ? next.position - TASK_POSITION_GAP : 0,
        reordered: false,
      };
    }
    if (!next) {
      return {
        position: anchor.position + TASK_POSITION_GAP,
        reordered: false,
      };
    }
    if (next.position - anchor.position > TASK_MIN_POSITION_GAP) {
      return {
        position: (anchor.position + next.position) / 2,
        reordered: false,
      };
    }
    if (retried) {
      throw new Error('Column renumbering did not make room for the task');
    }

    await tx.$executeRaw`
      UPDATE tasks AS t
      SET position = ranked.rn * ${TASK_POSITION_GAP}
      FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY position, id) AS rn
        FROM tasks
        WHERE "projectId" = ${projectId} AND status = ${status}::"TaskStatus"
      ) AS ranked
      WHERE ranked.id = t.id`;
    const result = await this.positionAfter(
      tx,
      projectId,
      status,
      afterTaskId,
      movingId,
      true,
    );
    return { ...result, reordered: true };
  }
}
