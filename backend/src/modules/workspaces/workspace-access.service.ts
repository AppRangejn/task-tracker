import { ForbiddenException, Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { WorkspaceMembersRepository } from './workspace-members.repository';

@Injectable()
export class WorkspaceAccessService {
  constructor(private readonly membersRepository: WorkspaceMembersRepository) {}

  async isMember(workspaceId: string, userId: string): Promise<boolean> {
    const member = await this.membersRepository.find(workspaceId, userId);
    return member !== null;
  }

  async assertMember(workspaceId: string, userId: string) {
    const member = await this.membersRepository.find(workspaceId, userId);
    if (!member) {
      throw new ForbiddenException('You are not a member of this workspace');
    }
    return member;
  }

  async assertRole(
    workspaceId: string,
    userId: string,
    allowedRoles: readonly WorkspaceRole[],
  ) {
    const member = await this.assertMember(workspaceId, userId);
    if (!allowedRoles.includes(member.role)) {
      throw new ForbiddenException(
        `Insufficient permissions. Required roles: ${allowedRoles.join(', ')}`,
      );
    }
    return member;
  }
}
