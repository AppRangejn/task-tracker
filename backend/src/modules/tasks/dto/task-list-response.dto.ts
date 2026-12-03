import { ApiProperty } from '@nestjs/swagger';
import { CursorPageMetaDto } from '../../../common/dto/pagination.dto';
import { TaskResponseDto, type TaskSource } from './task-response.dto';

export class TaskListMetaDto extends CursorPageMetaDto {
  @ApiProperty({ description: 'Скільки задач відповідає фільтрам загалом' })
  total!: number;
}

export class TaskListResponseDto {
  @ApiProperty({ type: [TaskResponseDto] })
  items!: TaskResponseDto[];

  @ApiProperty({ type: TaskListMetaDto })
  meta!: TaskListMetaDto;

  static from(items: TaskSource[], meta: TaskListMetaDto): TaskListResponseDto {
    return Object.assign(new TaskListResponseDto(), {
      items: items.map((task) => TaskResponseDto.from(task)),
      meta,
    });
  }
}
