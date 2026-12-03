import type { ChipProps } from '@mui/material';
import type { TaskPriority, TaskStatus } from '../types/task.types';

export const TASK_STATUSES: readonly TaskStatus[] = [
  'TODO',
  'IN_PROGRESS',
  'DONE',
];

export const TASK_PRIORITIES: readonly TaskPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
];

export const DELETED_TASK_TTL_MS = 5 * 60_000;


export const TASK_POSITION_GAP = 1024;

export const DEFAULT_TASK_STATUS: TaskStatus = 'TODO';
export const COMPLETED_TASK_STATUS: TaskStatus = 'DONE';
export const DEFAULT_TASK_PRIORITY: TaskPriority = 'MEDIUM';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Низький',
  MEDIUM: 'Середній',
  HIGH: 'Високий',
};

export const PRIORITY_COLORS: Record<TaskPriority, ChipProps['color']> = {
  LOW: 'default',
  MEDIUM: 'warning',
  HIGH: 'error',
};

export const DRAG_MOUSE_ACTIVATION = { distance: 6 };
export const DRAG_TOUCH_ACTIVATION = { delay: 200, tolerance: 6 };


export const SEARCH_DEBOUNCE_MS = 300;
