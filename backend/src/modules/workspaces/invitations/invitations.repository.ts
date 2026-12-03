import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { userSummarySelect } from '../../users/users.select';

const withInviter = { invitedBy: { select: userSummarySelect } } as const;

@Injectable()
export class InvitationsRepository {
  constructor(private readonly prisma: PrismaService) {}


  async upsert(data: {
    workspaceId: string;
    email: string;
    role: WorkspaceRole;
    tokenHash: string;
    invitedById: string;
    expiresAt: Date;
  }) {
    const { workspaceId, email, ...rest } = data;
    return this.prisma.invitation.upsert({
      where: { workspaceId_email: { workspaceId, email } },
      create: data,
      update: rest,
      include: withInviter,
    });
  }

  async findPendingByWorkspace(workspaceId: string, now: Date) {
    return this.prisma.invitation.findMany({
      where: { workspaceId, expiresAt: { gt: now } },
      include: withInviter,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPendingForEmail(email: string, now: Date) {
    return this.prisma.invitation.findMany({
      where: { email, expiresAt: { gt: now } },
      include: {
        ...withInviter,
        workspace: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    return this.prisma.invitation.findUnique({
      where: { id },
      include: { workspace: { select: { id: true, name: true } } },
    });
  }

  async findByTokenHash(tokenHash: string) {
    return this.prisma.invitation.findUnique({
      where: { tokenHash },
      include: { workspace: { select: { id: true, name: true } } },
    });
  }

  async delete(id: string) {
    await this.prisma.invitation.deleteMany({ where: { id } });
  }


  async accept(
    invitation: { id: string; workspaceId: string; role: WorkspaceRole },
    userId: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.invitation.deleteMany({
        where: { id: invitation.id },
      });
      if (count === 0) return false;
      await tx.workspaceMember.upsert({
        where: {
          workspaceId_userId: { workspaceId: invitation.workspaceId, userId },
        },

        update: {},
        create: {
          workspaceId: invitation.workspaceId,
          userId,
          role: invitation.role,
        },
      });
      return true;
    });
  }
}
