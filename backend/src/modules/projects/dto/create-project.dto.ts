import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class CreateProjectDto {
  @ApiProperty({ example: 'Backend API v2' })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.projectNameMin)
  @MaxLength(VALIDATION_LIMITS.projectNameMax)
  name!: string;

  @ApiPropertyOptional({ example: 'Core services and task engine' })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION_LIMITS.projectDescriptionMax)
  description?: string;
}
