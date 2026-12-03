import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PAGINATION } from '../constants';


export class CursorPaginationQueryDto {
  @ApiPropertyOptional({
    description: 'meta.nextCursor попередньої сторінки; без нього — перша',
  })
  @IsOptional()
  @IsString()
  @MaxLength(PAGINATION.maxCursorLength)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'cursor must be base64url' })
  cursor?: string;

  @ApiPropertyOptional({
    default: PAGINATION.defaultLimit,
    minimum: 1,
    maximum: PAGINATION.maxLimit,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION.maxLimit)
  limit: number = PAGINATION.defaultLimit;
}

export class CursorPageMetaDto {
  @ApiProperty()
  limit!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Курсор наступної сторінки; null — це остання',
  })
  nextCursor!: string | null;
}
