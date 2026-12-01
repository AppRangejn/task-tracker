import { ApiProperty } from '@nestjs/swagger';
import { TaskResponseDto, type TaskSource } from './task-response.dto';

export class PaginationMetaDto {
  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

export class TaskListResponseDto {
  @ApiProperty({ type: [TaskResponseDto] })
  items!: TaskResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;

  static from(
    items: TaskSource[],
    { total, page, limit }: Omit<PaginationMetaDto, 'totalPages'>,
  ): TaskListResponseDto {
    return Object.assign(new TaskListResponseDto(), {
      items: items.map((task) => TaskResponseDto.from(task)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  }
}
