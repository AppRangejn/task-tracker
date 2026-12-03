import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { CursorPaginationQueryDto } from '../../../common/dto/pagination.dto';
import { TRACKED_FIELDS, type TrackedField } from '../task-history.builder';

export class TaskHistoryQueryDto extends CursorPaginationQueryDto {
  @ApiPropertyOptional({
    enum: TRACKED_FIELDS,
    description: 'Лише зміни цього поля (наприклад, status)',
  })
  @IsOptional()
  @IsIn(TRACKED_FIELDS)
  field?: TrackedField;
}
