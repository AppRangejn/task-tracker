import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MANAGER_ROLES, OWNER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { WorkspaceRole } from '../../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { WorkspaceMemberResponseDto } from './dto/workspace-member-response.dto';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersRepository } from './workspace-members.repository';

@Injectable()
export class WorkspaceMembersService {
  private readonly logger = new Logger(WorkspaceMembersService.name);

  constructor(
    private readonly membersRepository: WorkspaceMembersRepository,
    private readonly access: WorkspaceAccessService,
    private readonly usersService: UsersService,
  ) {}

  async invite(workspaceId: string, actorId: string, dto: InviteMemberDto) {
    const actor = await this.access.assertRole(
      workspaceId,
      actorId,
      MANAGER_ROLES,
    );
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
    if (await this.access.isMember(workspaceId, invitedUser.id)) {
      throw new ConflictException('User is already a member of this workspace');
    }

    const member = await this.membersRepository.add(
      workspaceId,
      invitedUser.id,
      role,
    );
    this.logger.log(
      `Member added: user ${invitedUser.id} as ${role} to workspace ${workspaceId} by ${actorId}`,
    );
    return WorkspaceMemberResponseDto.from(member);
  }

  async updateRole(
    workspaceId: string,
    actorId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.access.assertRole(workspaceId, actorId, OWNER_ROLES);

    const target = await this.findTarget(workspaceId, targetUserId);
    if (target.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('Cannot change role of workspace owner');
    }

    const member = await this.membersRepository.updateRole(
      workspaceId,
      targetUserId,
      dto.role,
    );
    this.logger.log(
      `Role changed: user ${targetUserId} is now ${dto.role} in workspace ${workspaceId} by ${actorId}`,
    );
    return WorkspaceMemberResponseDto.from(member);
  }

  async remove(workspaceId: string, actorId: string, targetUserId: string) {
    const actor = await this.access.assertMember(workspaceId, actorId);
    const target = await this.findTarget(workspaceId, targetUserId);

    if (target.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('Workspace owner cannot be removed');
    }
    const isSelfLeave = actorId === targetUserId;
    if (!isSelfLeave && !MANAGER_ROLES.includes(actor.role)) {
      throw new ForbiddenException(
        'Only workspace owner or admin can remove other members',
      );
    }

    await this.membersRepository.remove(workspaceId, targetUserId);
    this.logger.log(
      `Member removed: user ${targetUserId} from workspace ${workspaceId} by ${actorId}`,
    );
    return MessageResponseDto.of('Member removed successfully');
  }

  private async findTarget(workspaceId: string, userId: string) {
    const member = await this.membersRepository.find(workspaceId, userId);
    if (!member) {
      throw new NotFoundException('Member not found in this workspace');
    }
    return member;
  }
}
