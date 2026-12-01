import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../users/users.select';

const membersWithUser = {
  include: { user: { select: userSummarySelect } },
} as const;

@Injectable()
export class WorkspacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createWithOwner(name: string, ownerId: string) {
    return this.prisma.workspace.create({
      data: {
        name,
        members: { create: { userId: ownerId, role: WorkspaceRole.OWNER } },
      },
      include: { members: membersWithUser },
    });
  }

  async findAllByUserId(userId: string) {
    return this.prisma.workspace.findMany({
      where: { members: { some: { userId } } },
      include: {
        _count: { select: { members: true, projects: true } },
        members: { where: { userId }, select: { role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByIdWithMembers(workspaceId: string) {
    return this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: { ...membersWithUser, orderBy: { joinedAt: 'asc' } },
        _count: { select: { projects: true } },
      },
    });
  }

  async update(workspaceId: string, name: string) {
    return this.prisma.workspace.update({
      where: { id: workspaceId },
      data: { name },
    });
  }

  async delete(workspaceId: string) {
    await this.prisma.workspace.delete({ where: { id: workspaceId } });
  }
}
