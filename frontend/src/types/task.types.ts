export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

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

export interface TaskUser {
  id: string;
  email: string;
  name: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: TaskUser | null;
  _count: { comments: number };
}

export interface TaskHistoryItem {
  id: string;
  taskId: string;
  changedById: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
  changedBy: TaskUser;
}

export interface TaskDetails extends Task {
  project: { id: string; workspaceId: string; name: string };
  history: TaskHistoryItem[];
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: TaskUser;
}

export interface PaginatedTasks {
  items: Task[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface TaskFilters {
  assigneeId?: string;
  priority?: TaskPriority;
}

export interface CreateTaskBody {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  deadline?: string;
}

export interface UpdateTaskBody {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  deadline?: string | null;
}
