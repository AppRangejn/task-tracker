import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { IsOptionalNotNull } from '../../../common/validators/is-optional-not-null.decorator';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class UpdateWorkspaceDto {
  @ApiPropertyOptional({
    example: 'Engineering',
    minLength: VALIDATION_LIMITS.workspaceNameMin,
    maxLength: VALIDATION_LIMITS.workspaceNameMax,
  })
  @Trim()
  @IsOptionalNotNull()
  @IsString()
  @MinLength(VALIDATION_LIMITS.workspaceNameMin)
  @MaxLength(VALIDATION_LIMITS.workspaceNameMax)
  name?: string;
}
