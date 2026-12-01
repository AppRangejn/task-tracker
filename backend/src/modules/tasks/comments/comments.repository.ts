import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../../users/users.select';

const withAuthor = { author: { select: userSummarySelect } } as const;

@Injectable()
export class CommentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(taskId: string, authorId: string, content: string) {
    return this.prisma.taskComment.create({
      data: { taskId, authorId, content },
      include: withAuthor,
    });
  }

  async findAllByTask(taskId: string) {
    return this.prisma.taskComment.findMany({
      where: { taskId },
      include: withAuthor,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findInTask(taskId: string, commentId: string) {
    return this.prisma.taskComment.findFirst({
      where: { id: commentId, taskId },
    });
  }

  async update(commentId: string, content: string) {
    return this.prisma.taskComment.update({
      where: { id: commentId },
      data: { content },
      include: withAuthor,
    });
  }

  async delete(commentId: string) {
    await this.prisma.taskComment.delete({ where: { id: commentId } });
  }
}
