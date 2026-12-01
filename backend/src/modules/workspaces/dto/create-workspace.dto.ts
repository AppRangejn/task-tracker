import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';

export class CreateWorkspaceDto {
  @ApiProperty({ example: 'Engineering' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;
}
