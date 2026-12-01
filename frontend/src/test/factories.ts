import type { PaginatedTasks, Task } from '../types/task.types';
import type { WorkspaceMember } from '../types/workspace.types';

export const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  projectId: 'project-1',
  title: 'Design the API',
  description: null,
  status: 'TODO',
  priority: 'MEDIUM',
  assigneeId: null,
  deadline: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  assignee: null,
  _count: { comments: 0 },
  ...overrides,
});

export const makePage = (
  items: Task[],
  meta: Partial<PaginatedTasks['meta']> = {},
): PaginatedTasks => ({
  items,
  meta: {
    total: items.length,
    page: 1,
    limit: 20,
    totalPages: 1,
    ...meta,
  },
});

export const member: WorkspaceMember = {
  workspaceId: 'workspace-1',
  userId: 'user-1',
  role: 'MEMBER',
  joinedAt: '2026-01-01T10:00:00.000Z',
  user: { id: 'user-1', name: 'Olena Koval', email: 'olena@example.com' },
};
