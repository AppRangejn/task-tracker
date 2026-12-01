import { ApiProperty } from '@nestjs/swagger';
import {
  TaskHistoryResponseDto,
  type TaskHistorySource,
} from './task-history-response.dto';
import { TaskResponseDto, type TaskSource } from './task-response.dto';

export class TaskProjectDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  workspaceId!: string;

  @ApiProperty()
  name!: string;
}

export class TaskDetailsResponseDto extends TaskResponseDto {
  @ApiProperty({ type: TaskProjectDto })
  project!: TaskProjectDto;

  @ApiProperty({ type: [TaskHistoryResponseDto] })
  history!: TaskHistoryResponseDto[];

  static from(
    task: TaskSource & {
      project: TaskProjectDto;
      history: TaskHistorySource[];
    },
  ): TaskDetailsResponseDto {
    const { id, workspaceId, name } = task.project;
    return Object.assign(new TaskDetailsResponseDto(), {
      ...TaskResponseDto.from(task),
      project: { id, workspaceId, name },
      history: task.history.map((entry) => TaskHistoryResponseDto.from(entry)),
    });
  }
}
