import { ApiProperty } from '@nestjs/swagger';
import { UserSummaryDto } from '../../users/dto/user-summary.dto';

export interface TaskHistorySource {
  id: string;
  taskId: string;
  changedById: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: Date;
  changedBy: UserSummaryDto;
}

export class TaskHistoryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  taskId!: string;

  @ApiProperty({ format: 'uuid' })
  changedById!: string;

  @ApiProperty({ example: 'status' })
  field!: string;

  @ApiProperty({ type: String, nullable: true, example: 'TODO' })
  oldValue!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'IN_PROGRESS' })
  newValue!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: UserSummaryDto })
  changedBy!: UserSummaryDto;

  static from(entry: TaskHistorySource): TaskHistoryResponseDto {
    return Object.assign(new TaskHistoryResponseDto(), {
      id: entry.id,
      taskId: entry.taskId,
      changedById: entry.changedById,
      field: entry.field,
      oldValue: entry.oldValue,
      newValue: entry.newValue,
      createdAt: entry.createdAt,
      changedBy: UserSummaryDto.from(entry.changedBy),
    });
  }
}
