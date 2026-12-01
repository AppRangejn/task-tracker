import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { PAGINATION } from '../constants';

export class PaginationQueryDto {
  @ApiPropertyOptional({
    default: PAGINATION.defaultPage,
    minimum: 1,
    maximum: PAGINATION.maxPage,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION.maxPage)
  page: number = PAGINATION.defaultPage;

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
