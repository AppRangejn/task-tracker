import type { TaskResponseDto } from '../../tasks/dto/task-response.dto';

export const TASKS_UNASSIGNED = 'workspace.tasks-unassigned';

/** Tasks whose assignee was cleared because the member left the workspace. */
export class TasksUnassignedEvent {
  constructor(readonly tasks: TaskResponseDto[]) {}
}
