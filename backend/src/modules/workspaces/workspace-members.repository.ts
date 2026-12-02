import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { taskInclude } from '../tasks/tasks.repository';
import { userSummarySelect } from '../users/users.select';

@Injectable()
export class WorkspaceMembersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(workspaceId: string, userId: string) {
    return this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  }

  async findUserIds(workspaceId: string): Promise<string[]> {
    const members = await this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      select: { userId: true },
    });
    return members.map(({ userId }) => userId);
  }

  async add(workspaceId: string, userId: string, role: WorkspaceRole) {
    return this.prisma.workspaceMember.create({
      data: { workspaceId, userId, role },
      include: { user: { select: userSummarySelect } },
    });
  }

  async updateRole(workspaceId: string, userId: string, role: WorkspaceRole) {
    return this.prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId } },
      data: { role },
      include: { user: { select: userSummarySelect } },
    });
  }

  /**
   * Removes the member and unassigns their tasks in the workspace, recording
   * each unassignment in the task history as a change made by `actorId`.
   * Returns the unassigned tasks so they can be broadcast.
   */
  async remove(workspaceId: string, userId: string, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const unassigned = await tx.$queryRaw<{ id: string }[]>`
        UPDATE tasks AS t
        SET "assigneeId" = NULL, "updatedAt" = NOW() AT TIME ZONE 'UTC'
        FROM projects AS p
        WHERE t."projectId" = p.id
          AND p."workspaceId" = ${workspaceId}
          AND t."assigneeId" = ${userId}
        RETURNING t.id`;
      const taskIds = unassigned.map(({ id }) => id);

      if (taskIds.length > 0) {
        await tx.taskHistory.createMany({
          data: taskIds.map((taskId) => ({
            taskId,
            changedById: actorId,
            field: 'assigneeId',
            oldValue: userId,
            newValue: null,
          })),
        });
      }
      await tx.workspaceMember.delete({
        where: { workspaceId_userId: { workspaceId, userId } },
      });

      return taskIds.length > 0
        ? tx.task.findMany({
            where: { id: { in: taskIds } },
            include: taskInclude,
          })
        : [];
    });
  }
}
