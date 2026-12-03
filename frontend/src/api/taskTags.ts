import { TASK_STATUSES } from '../constants';
import type { TaskStatus } from '../types/task.types';

export const columnTag = (projectId: string, status: TaskStatus) =>
  ({ type: 'TaskColumn', id: `${projectId}:${status}` }) as const;

export const allColumnTags = (projectId: string) =>
  TASK_STATUSES.map((status) => columnTag(projectId, status));

export const taskTag = (taskId: string) =>
  ({ type: 'Task', id: taskId }) as const;

export const commentsTag = (taskId: string) =>
  ({ type: 'Comments', id: taskId }) as const;

export const historyTag = (taskId: string) =>
  ({ type: 'TaskHistory', id: taskId }) as const;
