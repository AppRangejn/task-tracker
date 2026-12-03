import { ApiProperty } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '../../../generated/prisma/client';
import { UserSummaryDto } from '../../users/dto/user-summary.dto';

export class CommentCountDto {
  @ApiProperty()
  comments!: number;
}

export interface TaskSource {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  deadline: Date | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  assignee: UserSummaryDto | null;
  _count: CommentCountDto;
}

export class TaskResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty({ example: 'Implement the Kanban board' })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: TaskStatus })
  status!: TaskStatus;

  @ApiProperty({ enum: TaskPriority })
  priority!: TaskPriority;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  assigneeId!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  deadline!: Date | null;

  @ApiProperty({
    description: 'Порядок у колонці статусу (за зростанням)',
  })
  position!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: UserSummaryDto, nullable: true })
  assignee!: UserSummaryDto | null;

  @ApiProperty({ type: CommentCountDto })
  _count!: CommentCountDto;

  static from(task: TaskSource): TaskResponseDto {
    return Object.assign(new TaskResponseDto(), {
      id: task.id,
      projectId: task.projectId,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assigneeId: task.assigneeId,
      deadline: task.deadline,
      position: task.position,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      assignee: task.assignee && UserSummaryDto.from(task.assignee),
      _count: { comments: task._count.comments },
    });
  }
}
