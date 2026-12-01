import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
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

  async remove(workspaceId: string, userId: string) {
    await this.prisma.$transaction([
      this.prisma.task.updateMany({
        where: { assigneeId: userId, project: { workspaceId } },
        data: { assigneeId: null },
      }),
      this.prisma.workspaceMember.delete({
        where: { workspaceId_userId: { workspaceId, userId } },
      }),
    ]);
  }
}
