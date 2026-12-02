import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MANAGER_ROLES, OWNER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { WorkspaceRole } from '../../generated/prisma/client';
import { TaskResponseDto } from '../tasks/dto/task-response.dto';
import { UsersService } from '../users/users.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { WorkspaceMemberResponseDto } from './dto/workspace-member-response.dto';
import {
  WORKSPACE_ACCESS_REVOKED,
  WorkspaceAccessRevokedEvent,
} from './events/workspace-access-revoked.event';
import {
  TASKS_UNASSIGNED,
  TasksUnassignedEvent,
} from './events/tasks-unassigned.event';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersRepository } from './workspace-members.repository';

@Injectable()
export class WorkspaceMembersService {
  private readonly logger = new Logger(WorkspaceMembersService.name);

  constructor(
    private readonly membersRepository: WorkspaceMembersRepository,
    private readonly access: WorkspaceAccessService,
    private readonly usersService: UsersService,
    private readonly events: EventEmitter2,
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
    if (!isSelfLeave) {
      this.assertCanRemove(actor.role, target.role);
    }

    const unassigned = await this.membersRepository.remove(
      workspaceId,
      targetUserId,
      actorId,
    );
    this.logger.log(
      `Member removed: user ${targetUserId} from workspace ${workspaceId} by ${actorId} (${unassigned.length} tasks unassigned)`,
    );
    if (unassigned.length > 0) {
      this.events.emit(
        TASKS_UNASSIGNED,
        new TasksUnassignedEvent(
          unassigned.map((task) => TaskResponseDto.from(task)),
        ),
      );
    }
    this.events.emit(
      WORKSPACE_ACCESS_REVOKED,
      new WorkspaceAccessRevokedEvent(
        workspaceId,
        [targetUserId],
        isSelfLeave ? 'left' : 'removed',
      ),
    );
    return MessageResponseDto.of('Member removed successfully');
  }

  private assertCanRemove(actorRole: WorkspaceRole, targetRole: WorkspaceRole) {
    if (!MANAGER_ROLES.includes(actorRole)) {
      throw new ForbiddenException(
        'Only workspace owner or admin can remove other members',
      );
    }
    if (
      actorRole === WorkspaceRole.ADMIN &&
      targetRole !== WorkspaceRole.MEMBER
    ) {
      throw new ForbiddenException('Admins can only remove members');
    }
  }

  private async findTarget(workspaceId: string, userId: string) {
    const member = await this.membersRepository.find(workspaceId, userId);
    if (!member) {
      throw new NotFoundException('Member not found in this workspace');
    }
    return member;
  }
}
