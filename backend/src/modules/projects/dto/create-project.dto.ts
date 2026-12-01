import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';

export class CreateProjectDto {
  @ApiProperty({ example: 'Backend API v2' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({ example: 'Core services and task engine' })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
