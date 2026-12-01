import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { IsOptionalNotNull } from '../../../common/validators/is-optional-not-null.decorator';

/** `description: null` clears the description; `name` cannot be null. */
export class UpdateProjectDto {
  @ApiPropertyOptional({ example: 'Backend API v2' })
  @Trim()
  @IsOptionalNotNull()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ nullable: true })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;
}
