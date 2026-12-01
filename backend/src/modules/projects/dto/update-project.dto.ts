import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { IsOptionalNotNull } from '../../../common/validators/is-optional-not-null.decorator';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class UpdateProjectDto {
  @ApiPropertyOptional({ example: 'Backend API v2' })
  @Trim()
  @IsOptionalNotNull()
  @IsString()
  @MinLength(VALIDATION_LIMITS.projectNameMin)
  @MaxLength(VALIDATION_LIMITS.projectNameMax)
  name?: string;

  @ApiPropertyOptional({ nullable: true })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION_LIMITS.projectDescriptionMax)
  description?: string | null;
}
