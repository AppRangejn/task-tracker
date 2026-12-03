import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { CursorPaginationQueryDto } from '../../../common/dto/pagination.dto';
import { Trim } from '../../../common/transformers/trim.transformer';
import { TaskPriority, TaskStatus } from '../../../generated/prisma/client';
import { VALIDATION_LIMITS } from '../../../common/constants';

/** Filters of a board column; results are ordered by position. */
export class TaskFilterDto extends CursorPaginationQueryDto {
  @ApiPropertyOptional({ enum: TaskStatus })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @ApiPropertyOptional({
    example: 'WebSocket',
    maxLength: VALIDATION_LIMITS.searchMax,
    description: 'Пошук підрядка в назві та описі (без урахування регістру)',
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION_LIMITS.searchMax)
  search?: string;
}
