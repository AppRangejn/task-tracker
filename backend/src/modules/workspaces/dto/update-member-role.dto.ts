import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { ASSIGNABLE_ROLES } from '../../../common/constants';
import { WorkspaceRole } from '../../../generated/prisma/client';

export class UpdateMemberRoleDto {
  @ApiProperty({ enum: ASSIGNABLE_ROLES })
  @IsEnum(ASSIGNABLE_ROLES, {
    message: 'Role must be either ADMIN or MEMBER',
  })
  role!: WorkspaceRole;
}
