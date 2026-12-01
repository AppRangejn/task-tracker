import { ApiProperty } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { UserSummaryDto } from '../../users/dto/user-summary.dto';

export interface MemberSource {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: Date;
  user: UserSummaryDto;
}

export class WorkspaceMemberResponseDto {
  @ApiProperty({ format: 'uuid' })
  workspaceId!: string;

  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty({ enum: WorkspaceRole })
  role!: WorkspaceRole;

  @ApiProperty()
  joinedAt!: Date;

  @ApiProperty({ type: UserSummaryDto })
  user!: UserSummaryDto;

  static from(member: MemberSource): WorkspaceMemberResponseDto {
    return Object.assign(new WorkspaceMemberResponseDto(), {
      workspaceId: member.workspaceId,
      userId: member.userId,
      role: member.role,
      joinedAt: member.joinedAt,
      user: UserSummaryDto.from(member.user),
    });
  }
}
