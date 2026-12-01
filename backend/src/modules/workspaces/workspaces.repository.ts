import { Injectable } from '@nestjs/common';
import { Prisma, WorkspaceRole } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class WorkspacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createWithOwner(name: string, ownerId: string) {
    return this.prisma.workspace.create({
      data: {
        name,
        members: {
          create: {
            userId: ownerId,
            role: WorkspaceRole.OWNER,
          },
        },
      },
      include: {
        members: {
          include: {
            user: { select: safeUserSelect },
          },
        },
      },
    });
  }

  async findAllByUserId(userId: string) {
    return this.prisma.workspace.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        _count: {
          select: { members: true, projects: true },
        },
        members: {
          where: { userId },
          select: { role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByIdWithMembers(workspaceId: string) {
    return this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          include: {
            user: { select: safeUserSelect },
          },
          orderBy: { joinedAt: 'asc' },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  }

  async findMember(workspaceId: string, userId: string) {
    return this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
    });
  }

  async addMember(workspaceId: string, userId: string, role: WorkspaceRole) {
    return this.prisma.workspaceMember.create({
      data: { workspaceId, userId, role },
      include: {
        user: { select: safeUserSelect },
      },
    });
  }

  async updateMemberRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
  ) {
    return this.prisma.workspaceMember.update({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      data: { role },
      include: {
        user: { select: safeUserSelect },
      },
    });
  }

  /**
   * Removes the membership and unassigns the user's tasks in this workspace
   * in one transaction, so no task stays assigned to a non-member.
   */
  async removeMember(workspaceId: string, userId: string) {
    await this.prisma.$transaction([
      this.prisma.task.updateMany({
        where: { assigneeId: userId, project: { workspaceId } },
        data: { assigneeId: null },
      }),
      this.prisma.workspaceMember.delete({
        where: {
          workspaceId_userId: { workspaceId, userId },
        },
      }),
    ]);
  }

  async update(workspaceId: string, name: string) {
    return this.prisma.workspace.update({
      where: { id: workspaceId },
      data: { name },
    });
  }

  async delete(workspaceId: string) {
    return this.prisma.workspace.delete({
      where: { id: workspaceId },
    });
  }
}
