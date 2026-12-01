export const DEFAULT_API_URL = '/api';
export const REQUEST_TIMEOUT_MS = 15_000;
export const TASKS_PAGE_SIZE = 20;

export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
} as const;

export const API_ENDPOINTS = {
  workspaces: '/workspaces',
  workspace: (workspaceId: string) => `/workspaces/${workspaceId}`,
  members: (workspaceId: string) => `/workspaces/${workspaceId}/members`,
  member: (workspaceId: string, userId: string) =>
    `/workspaces/${workspaceId}/members/${userId}`,
  workspaceProjects: (workspaceId: string) =>
    `/workspaces/${workspaceId}/projects`,
  project: (projectId: string) => `/projects/${projectId}`,
  projectTasks: (projectId: string) => `/projects/${projectId}/tasks`,
  task: (taskId: string) => `/tasks/${taskId}`,
  comments: (taskId: string) => `/tasks/${taskId}/comments`,
  comment: (taskId: string, commentId: string) =>
    `/tasks/${taskId}/comments/${commentId}`,
} as const;
