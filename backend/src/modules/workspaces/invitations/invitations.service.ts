import {
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { createHash, randomBytes } from 'crypto';
import {
  INVITATION_TOKEN_BYTES,
  INVITATION_TTL_MS,
  MANAGER_ROLES,
} from '../../../common/constants';
import { MessageResponseDto } from '../../../common/dto/message-response.dto';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { MailQueueService } from '../../../infrastructure/mail/mail-queue.service';
import { UsersService } from '../../users/users.service';
import { InviteMemberDto } from '../dto/invite-member.dto';
import {
  INVITATIONS_CHANGED,
  InvitationsChangedEvent,
  MEMBERSHIP_CHANGED,
  MembershipChangedEvent,
} from '../events/membership-changed.event';
import { WorkspaceAccessService } from '../workspace-access.service';
import { WorkspaceMembersRepository } from '../workspace-members.repository';
import { invitationEmail } from './invitation-email';
import {
  AcceptedInvitationDto,
  InvitationResponseDto,
  MyInvitationResponseDto,
} from './invitation-response.dto';
import { InvitationsRepository } from './invitations.repository';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

type PendingInvitation = NonNullable<
  Awaited<ReturnType<InvitationsRepository['findById']>>
>;

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);
  private readonly appUrl: string;

  constructor(
    private readonly invitations: InvitationsRepository,
    private readonly members: WorkspaceMembersRepository,
    private readonly access: WorkspaceAccessService,
    private readonly usersService: UsersService,
    private readonly mailQueue: MailQueueService,
    private readonly events: EventEmitter2,
    configService: ConfigService,
  ) {
    this.appUrl = configService.getOrThrow<string>('mail.appUrl');
  }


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

    const invitee = await this.usersService.findByEmail(dto.email);
    if (invitee && (await this.access.isMember(workspaceId, invitee.id))) {
      throw new ConflictException('User is already a member of this workspace');
    }

    const token = randomBytes(INVITATION_TOKEN_BYTES).toString('base64url');
    const invitation = await this.invitations.upsert({
      workspaceId,
      email: dto.email,
      role,
      tokenHash: hashToken(token),
      invitedById: actorId,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    });
    const workspace = await this.invitations.findById(invitation.id);

    await this.mailQueue.enqueue(
      invitationEmail({
        to: dto.email,
        workspaceName: workspace?.workspace.name ?? '',
        inviterName: invitation.invitedBy.name,
        link: `${this.appUrl}/invitations/${token}`,
        expiresAt: invitation.expiresAt,
      }),
    );
    this.logger.log(
      `Invitation ${invitation.id}: ${role} to workspace ${workspaceId} by ${actorId}`,
    );

    await this.notifyWorkspace(workspaceId);
    if (invitee) {
      this.events.emit(
        INVITATIONS_CHANGED,
        new InvitationsChangedEvent([invitee.id]),
      );
    }
    return InvitationResponseDto.from(invitation);
  }

  async findForWorkspace(workspaceId: string, actorId: string) {
    await this.access.assertRole(workspaceId, actorId, MANAGER_ROLES);
    const pending = await this.invitations.findPendingByWorkspace(
      workspaceId,
      new Date(),
    );
    return pending.map((invitation) => InvitationResponseDto.from(invitation));
  }

  async revoke(workspaceId: string, invitationId: string, actorId: string) {
    await this.access.assertRole(workspaceId, actorId, MANAGER_ROLES);
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation || invitation.workspaceId !== workspaceId) {
      throw new NotFoundException('Invitation not found');
    }
    await this.invitations.delete(invitationId);
    this.logger.log(`Invitation revoked: ${invitationId} by ${actorId}`);

    await this.notifyWorkspace(workspaceId);
    await this.notifyInvitee(invitation.email);
    return MessageResponseDto.of('Invitation revoked');
  }

  async findMine(userId: string) {
    const user = await this.usersService.findByIdOrThrow(userId);
    const pending = await this.invitations.findPendingForEmail(
      user.email,
      new Date(),
    );
    return pending.map((invitation) =>
      MyInvitationResponseDto.fromMine(invitation),
    );
  }


  async acceptMine(invitationId: string, userId: string) {
    const user = await this.usersService.findByIdOrThrow(userId);
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation || invitation.email !== user.email) {
      throw new NotFoundException('Invitation not found');
    }
    return this.accept(invitation, userId);
  }


  async acceptByToken(token: string, userId: string) {
    const invitation = await this.invitations.findByTokenHash(hashToken(token));
    if (!invitation) {
      throw new NotFoundException('Invitation not found or already used');
    }
    return this.accept(invitation, userId);
  }

  async decline(invitationId: string, userId: string) {
    const user = await this.usersService.findByIdOrThrow(userId);
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation || invitation.email !== user.email) {
      throw new NotFoundException('Invitation not found');
    }
    await this.invitations.delete(invitationId);
    this.logger.log(`Invitation declined: ${invitationId} by ${userId}`);

    await this.notifyWorkspace(invitation.workspaceId);
    this.events.emit(
      INVITATIONS_CHANGED,
      new InvitationsChangedEvent([userId]),
    );
    return MessageResponseDto.of('Invitation declined');
  }

  private async accept(
    invitation: PendingInvitation,
    userId: string,
  ): Promise<AcceptedInvitationDto> {
    if (invitation.expiresAt <= new Date()) {
      throw new GoneException('Invitation has expired');
    }
    if (!(await this.invitations.accept(invitation, userId))) {
      throw new NotFoundException('Invitation not found or already used');
    }
    const member = await this.members.find(invitation.workspaceId, userId);
    this.logger.log(
      `Invitation accepted: ${invitation.id}, user ${userId} joined workspace ${invitation.workspaceId}`,
    );

    await this.notifyWorkspace(invitation.workspaceId);
    this.events.emit(
      INVITATIONS_CHANGED,
      new InvitationsChangedEvent([userId]),
    );
    return {
      workspace: invitation.workspace,
      role: member?.role ?? invitation.role,
    };
  }

  private async notifyWorkspace(workspaceId: string) {
    const userIds = await this.members.findUserIds(workspaceId);
    this.events.emit(
      MEMBERSHIP_CHANGED,
      new MembershipChangedEvent(workspaceId, userIds),
    );
  }

  private async notifyInvitee(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (user) {
      this.events.emit(
        INVITATIONS_CHANGED,
        new InvitationsChangedEvent([user.id]),
      );
    }
  }
}
