import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/transformers/trim.transformer';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { ASSIGNABLE_ROLES, VALIDATION_LIMITS } from '../../../common/constants';

export class InviteMemberDto {
  @ApiProperty({
    example: 'colleague@example.com',
    format: 'email',
    maxLength: VALIDATION_LIMITS.emailMax,
    description: 'Email уже зареєстрованого користувача',
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(VALIDATION_LIMITS.emailMax)
  email!: string;

  @ApiPropertyOptional({
    enum: ASSIGNABLE_ROLES,
    default: WorkspaceRole.MEMBER,
  })
  @IsOptional()
  @IsEnum(ASSIGNABLE_ROLES, {
    message: 'Role must be either ADMIN or MEMBER',
  })
  role?: WorkspaceRole;
}
