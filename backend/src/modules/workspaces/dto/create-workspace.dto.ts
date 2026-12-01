import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class CreateWorkspaceDto {
  @ApiProperty({
    example: 'Engineering',
    minLength: VALIDATION_LIMITS.workspaceNameMin,
    maxLength: VALIDATION_LIMITS.workspaceNameMax,
  })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.workspaceNameMin)
  @MaxLength(VALIDATION_LIMITS.workspaceNameMax)
  name!: string;
}
