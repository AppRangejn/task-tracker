import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class CreateCommentDto {
  @ApiProperty({
    example: 'Looks good, ready for QA!',
    minLength: VALIDATION_LIMITS.commentMin,
    maxLength: VALIDATION_LIMITS.commentMax,
  })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.commentMin)
  @MaxLength(VALIDATION_LIMITS.commentMax)
  content!: string;
}
