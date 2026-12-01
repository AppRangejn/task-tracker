import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';

export class CreateCommentDto {
  @ApiProperty({ example: 'Looks good, ready for QA!' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content!: string;
}
