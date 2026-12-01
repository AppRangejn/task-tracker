import { ApiProperty } from '@nestjs/swagger';

export class TaskCountDto {
  @ApiProperty()
  tasks!: number;
}

interface ProjectSource {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: TaskCountDto;
}

export class ProjectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  workspaceId!: string;

  @ApiProperty({ example: 'Backend API' })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: TaskCountDto })
  _count!: TaskCountDto;

  static from(project: ProjectSource): ProjectResponseDto {
    return Object.assign(new ProjectResponseDto(), {
      id: project.id,
      workspaceId: project.workspaceId,
      name: project.name,
      description: project.description,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      _count: { tasks: project._count.tasks },
    });
  }
}
