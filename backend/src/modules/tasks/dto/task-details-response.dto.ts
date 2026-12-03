import { ApiProperty } from '@nestjs/swagger';
import { TaskResponseDto, type TaskSource } from './task-response.dto';

export class TaskProjectDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  workspaceId!: string;

  @ApiProperty()
  name!: string;
}

/** A task with its project; the change log is paged at /tasks/:id/history. */
export class TaskDetailsResponseDto extends TaskResponseDto {
  @ApiProperty({ type: TaskProjectDto })
  project!: TaskProjectDto;

  static from(
    task: TaskSource & { project: TaskProjectDto },
  ): TaskDetailsResponseDto {
    const { id, workspaceId, name } = task.project;
    return Object.assign(new TaskDetailsResponseDto(), {
      ...TaskResponseDto.from(task),
      project: { id, workspaceId, name },
    });
  }
}
