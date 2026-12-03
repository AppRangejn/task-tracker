import { ApiProperty } from '@nestjs/swagger';
import { CursorPageMetaDto } from '../../../common/dto/pagination.dto';
import {
  TaskHistoryResponseDto,
  type TaskHistorySource,
} from './task-history-response.dto';

export class TaskHistoryPageDto {
  @ApiProperty({ type: [TaskHistoryResponseDto] })
  items!: TaskHistoryResponseDto[];

  @ApiProperty({ type: CursorPageMetaDto })
  meta!: CursorPageMetaDto;

  static from(
    items: TaskHistorySource[],
    meta: CursorPageMetaDto,
  ): TaskHistoryPageDto {
    return Object.assign(new TaskHistoryPageDto(), {
      items: items.map((entry) => TaskHistoryResponseDto.from(entry)),
      meta,
    });
  }
}
