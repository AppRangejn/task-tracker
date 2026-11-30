import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { WorkspaceRole } from '../../../generated/prisma/client';

export class InviteMemberDto {
  @ApiProperty({ example: 'colleague@example.com' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({
    enum: [WorkspaceRole.ADMIN, WorkspaceRole.MEMBER],
    default: WorkspaceRole.MEMBER,
  })
  @IsOptional()
  @IsEnum([WorkspaceRole.ADMIN, WorkspaceRole.MEMBER], {
    message: 'Role must be either ADMIN or MEMBER',
  })
  role?: WorkspaceRole;
}
