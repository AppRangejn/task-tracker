import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { IsOptionalNotNull } from '../../../common/validators/is-optional-not-null.decorator';

export class UpdateWorkspaceDto {
  @ApiPropertyOptional({ example: 'Engineering' })
  @Trim()
  @IsOptionalNotNull()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name?: string;
}
