import { Injectable, NotFoundException } from '@nestjs/common';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { TasksRepository } from './tasks.repository';

@Injectable()
export class TaskAccessService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly access: WorkspaceAccessService,
  ) {}

  async findTaskForMember(taskId: string, userId: string) {
    const task = await this.tasksRepository.findWithWorkspace(taskId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    const member = await this.access.assertMember(
      task.project.workspaceId,
      userId,
    );
    return { task, member };
  }
}
