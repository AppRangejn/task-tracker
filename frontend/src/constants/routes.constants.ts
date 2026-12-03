export const ROUTES = {
  root: '/',
  login: '/login',
  register: '/register',
  workspaces: '/workspaces',
  workspace: '/workspaces/:workspaceId',
  project: '/workspaces/:workspaceId/projects/:projectId',
  invitation: '/invitations/:token',
} as const;

export const workspacePath = (workspaceId: string) =>
  `${ROUTES.workspaces}/${workspaceId}`;

export const projectPath = (workspaceId: string, projectId: string) =>
  `${workspacePath(workspaceId)}/projects/${projectId}`;

export const SEARCH_PARAMS = {
  status: 'status',
  assigneeId: 'assigneeId',
  priority: 'priority',
  task: 'task',
  search: 'q',
} as const;
