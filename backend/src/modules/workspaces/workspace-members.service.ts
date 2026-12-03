import {
  BadRequestException,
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
import {
  MEMBERSHIP_CHANGED,
  MembershipChangedEvent,
} from './events/membership-changed.event';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersRepository } from './workspace-members.repository';

@Injectable()
export class WorkspaceMembersService {
  private readonly logger = new Logger(WorkspaceMembersService.name);

  constructor(
    private readonly membersRepository: WorkspaceMembersRepository,
    private readonly access: WorkspaceAccessService,
    private readonly events: EventEmitter2,
  ) {}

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
    await this.notifyMembers(workspaceId);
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
    await this.notifyMembers(workspaceId);
    return MessageResponseDto.of('Member removed successfully');
  }

 
  private async notifyMembers(workspaceId: string) {
    const userIds = await this.membersRepository.findUserIds(workspaceId);
    this.events.emit(
      MEMBERSHIP_CHANGED,
      new MembershipChangedEvent(workspaceId, userIds),
    );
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
