export const DEFAULT_API_URL = '/api';
export const REQUEST_TIMEOUT_MS = 15_000;
export const TASKS_PAGE_SIZE = 20;
export const HISTORY_PAGE_SIZE = 10;

export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
} as const;

export const API_ENDPOINTS = {
  workspaces: '/workspaces',
  workspace: (workspaceId: string) => `/workspaces/${workspaceId}`,
  workspaceInvitations: (workspaceId: string) =>
    `/workspaces/${workspaceId}/invitations`,
  workspaceInvitation: (workspaceId: string, invitationId: string) =>
    `/workspaces/${workspaceId}/invitations/${invitationId}`,
  myInvitations: '/invitations',
  acceptInvitation: (invitationId: string) =>
    `/invitations/${invitationId}/accept`,
  acceptInvitationByToken: '/invitations/accept',
  invitation: (invitationId: string) => `/invitations/${invitationId}`,
  member: (workspaceId: string, userId: string) =>
    `/workspaces/${workspaceId}/members/${userId}`,
  workspaceProjects: (workspaceId: string) =>
    `/workspaces/${workspaceId}/projects`,
  project: (projectId: string) => `/projects/${projectId}`,
  projectTasks: (projectId: string) => `/projects/${projectId}/tasks`,
  task: (taskId: string) => `/tasks/${taskId}`,
  taskPosition: (taskId: string) => `/tasks/${taskId}/position`,
  taskHistory: (taskId: string) => `/tasks/${taskId}/history`,
  comments: (taskId: string) => `/tasks/${taskId}/comments`,
  comment: (taskId: string, commentId: string) =>
    `/tasks/${taskId}/comments/${commentId}`,
} as const;
