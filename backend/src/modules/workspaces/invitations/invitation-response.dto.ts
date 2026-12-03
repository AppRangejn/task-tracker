import { ApiProperty } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { UserSummaryDto } from '../../users/dto/user-summary.dto';

export interface InvitationSource {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  expiresAt: Date;
  createdAt: Date;
  invitedBy: UserSummaryDto;
  workspace?: { id: string; name: string };
}

export class InvitationWorkspaceDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class InvitationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  workspaceId!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty({ enum: WorkspaceRole })
  role!: WorkspaceRole;

  @ApiProperty()
  expiresAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: UserSummaryDto })
  invitedBy!: UserSummaryDto;

  static from(invitation: InvitationSource): InvitationResponseDto {
    return Object.assign(new InvitationResponseDto(), {
      id: invitation.id,
      workspaceId: invitation.workspaceId,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
      invitedBy: UserSummaryDto.from(invitation.invitedBy),
    });
  }
}


export class MyInvitationResponseDto extends InvitationResponseDto {
  @ApiProperty({ type: InvitationWorkspaceDto })
  workspace!: InvitationWorkspaceDto;

  static fromMine(
    invitation: InvitationSource & { workspace: InvitationWorkspaceDto },
  ): MyInvitationResponseDto {
    return Object.assign(new MyInvitationResponseDto(), {
      ...InvitationResponseDto.from(invitation),
      workspace: {
        id: invitation.workspace.id,
        name: invitation.workspace.name,
      },
    });
  }
}

export class AcceptedInvitationDto {
  @ApiProperty({ type: InvitationWorkspaceDto })
  workspace!: InvitationWorkspaceDto;

  @ApiProperty({ enum: WorkspaceRole })
  role!: WorkspaceRole;
}
