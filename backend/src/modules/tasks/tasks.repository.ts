import { Injectable } from '@nestjs/common';
import {
  Prisma,
  TaskPriority,
  TaskStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { TaskFilterDto } from './dto/task-filter.dto';

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
};

const taskInclude = {
  assignee: { select: safeUserSelect },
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
    return this.prisma.task.create({
      data,
      include: taskInclude,
    });
  }

  async findAllByProject(projectId: string, filter: TaskFilterDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.TaskWhereInput = {
      projectId,
      ...(filter.status && { status: filter.status }),
      ...(filter.priority && { priority: filter.priority }),
      ...(filter.assigneeId && { assigneeId: filter.assigneeId }),
      ...(filter.search && {
        OR: [
          { title: { contains: filter.search, mode: 'insensitive' } },
          { description: { contains: filter.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        include: taskInclude,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(taskId: string) {
    return this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        ...taskInclude,
        project: {
          select: { id: true, workspaceId: true, name: true },
        },
        history: {
          include: { changedBy: { select: safeUserSelect } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });
  }

  async updateWithHistory(
    taskId: string,
    data: Prisma.TaskUncheckedUpdateInput,
    historyEntries: Array<{
      taskId: string;
      changedById: string;
      field: string;
      oldValue: string | null;
      newValue: string | null;
    }>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      if (historyEntries.length > 0) {
        await tx.taskHistory.createMany({ data: historyEntries });
      }
      return tx.task.update({
        where: { id: taskId },
        data,
        include: taskInclude,
      });
    });
  }

  async delete(taskId: string) {
    return this.prisma.task.delete({
      where: { id: taskId },
    });
  }

  async addComment(taskId: string, authorId: string, content: string) {
    return this.prisma.taskComment.create({
      data: { taskId, authorId, content },
      include: {
        author: { select: safeUserSelect },
      },
    });
  }

  async findComments(taskId: string) {
    return this.prisma.taskComment.findMany({
      where: { taskId },
      include: {
        author: { select: safeUserSelect },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findComment(taskId: string, commentId: string) {
    return this.prisma.taskComment.findFirst({
      where: { id: commentId, taskId },
    });
  }

  async updateComment(commentId: string, content: string) {
    return this.prisma.taskComment.update({
      where: { id: commentId },
      data: { content },
      include: {
        author: { select: safeUserSelect },
      },
    });
  }

  async deleteComment(commentId: string) {
    return this.prisma.taskComment.delete({
      where: { id: commentId },
      select: { id: true },
    });
  }
}
