import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { WorkspaceRole } from '../../../generated/prisma/client';

export class UpdateMemberRoleDto {
  @ApiProperty({ enum: [WorkspaceRole.ADMIN, WorkspaceRole.MEMBER] })
  @IsEnum([WorkspaceRole.ADMIN, WorkspaceRole.MEMBER], {
    message: 'Role must be either ADMIN or MEMBER',
  })
  role!: WorkspaceRole;
}
