import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { WorkspacesRepository } from './workspaces.repository';

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly usersService: UsersService,
  ) {}

  async create(userId: string, dto: CreateWorkspaceDto) {
    return this.workspacesRepository.createWithOwner(dto.name, userId);
  }

  async findMyWorkspaces(userId: string) {
    const workspaces = await this.workspacesRepository.findAllByUserId(userId);
    return workspaces.map(({ members, ...ws }) => ({
      ...ws,
      myRole: members[0]?.role ?? null,
    }));
  }

  async findOne(workspaceId: string, userId: string) {
    await this.assertMember(workspaceId, userId);
    const workspace =
      await this.workspacesRepository.findByIdWithMembers(workspaceId);
    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }
    return workspace;
  }

  async update(workspaceId: string, userId: string, dto: UpdateWorkspaceDto) {
    await this.assertRole(workspaceId, userId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);
    if (dto.name === undefined) {
      return this.findOne(workspaceId, userId);
    }
    return this.workspacesRepository.update(workspaceId, dto.name);
  }

  async remove(workspaceId: string, userId: string) {
    await this.assertRole(workspaceId, userId, [WorkspaceRole.OWNER]);
    await this.workspacesRepository.delete(workspaceId);
    return { message: 'Workspace deleted successfully' };
  }

  async inviteMember(
    workspaceId: string,
    actorId: string,
    dto: InviteMemberDto,
  ) {
    const actor = await this.assertRole(workspaceId, actorId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);
    const role = dto.role ?? WorkspaceRole.MEMBER;
    if (role === WorkspaceRole.ADMIN && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException(
        'Only the workspace owner can invite admins',
      );
    }

    const invitedUser = await this.usersService.findByEmail(dto.email);
    if (!invitedUser) {
      throw new NotFoundException('User with this email is not registered');
    }

    const existingMember = await this.workspacesRepository.findMember(
      workspaceId,
      invitedUser.id,
    );
    if (existingMember) {
      throw new ConflictException('User is already a member of this workspace');
    }

    return this.workspacesRepository.addMember(
      workspaceId,
      invitedUser.id,
      role,
    );
  }

  async updateMemberRole(
    workspaceId: string,
    actorId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.assertRole(workspaceId, actorId, [WorkspaceRole.OWNER]);

    const targetMember = await this.workspacesRepository.findMember(
      workspaceId,
      targetUserId,
    );
    if (!targetMember) {
      throw new NotFoundException('Member not found in this workspace');
    }
    if (targetMember.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('Cannot change role of workspace owner');
    }

    return this.workspacesRepository.updateMemberRole(
      workspaceId,
      targetUserId,
      dto.role,
    );
  }

  async removeMember(
    workspaceId: string,
    actorId: string,
    targetUserId: string,
  ) {
    const actor = await this.assertMember(workspaceId, actorId);
    const target = await this.workspacesRepository.findMember(
      workspaceId,
      targetUserId,
    );

    if (!target) {
      throw new NotFoundException('Member not found in this workspace');
    }
    if (target.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('Workspace owner cannot be removed');
    }

    const isSelfLeave = actorId === targetUserId;
    const canManageMembers =
      actor.role === WorkspaceRole.OWNER || actor.role === WorkspaceRole.ADMIN;

    if (!isSelfLeave && !canManageMembers) {
      throw new ForbiddenException(
        'Only workspace owner or admin can remove other members',
      );
    }

    await this.workspacesRepository.removeMember(workspaceId, targetUserId);
    return { message: 'Member removed successfully' };
  }

  async isMember(workspaceId: string, userId: string): Promise<boolean> {
    const member = await this.workspacesRepository.findMember(
      workspaceId,
      userId,
    );
    return member !== null;
  }

  async assertMember(workspaceId: string, userId: string) {
    const member = await this.workspacesRepository.findMember(
      workspaceId,
      userId,
    );
    if (!member) {
      throw new ForbiddenException('You are not a member of this workspace');
    }
    return member;
  }

  async assertRole(
    workspaceId: string,
    userId: string,
    allowedRoles: WorkspaceRole[],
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
