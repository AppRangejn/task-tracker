export const REALTIME_NAMESPACE = '/realtime';

export const WS_EVENTS = {
  joinProject: 'joinProject',
  joinedProject: 'joinedProject',
  leaveProject: 'leaveProject',
  leftProject: 'leftProject',
  taskCreated: 'task.created',
  taskUpdated: 'task.updated',
  taskDeleted: 'task.deleted',
  tasksReordered: 'tasks.reordered',
  commentAdded: 'task.comment_added',
  commentUpdated: 'task.comment_updated',
  commentDeleted: 'task.comment_deleted',
  accessRevoked: 'workspace.access_revoked',
  projectDeleted: 'project.deleted',
  membersChanged: 'workspace.members_changed',
  invitationsChanged: 'invitations.changed',
  sessionExpired: 'session.expired',
} as const;

export const WS_ERRORS = {
  unauthorized: 'Unauthorized',
  invalidProjectId: 'A valid projectId is required',
  accessDenied: 'Access denied to this project',
  joinFailed: 'Could not join the project, try again',
} as const;

export const WS_ERROR_CODES = {
  unauthorized: 'UNAUTHORIZED',
  invalidRequest: 'INVALID_REQUEST',
  accessDenied: 'ACCESS_DENIED',
  joinFailed: 'JOIN_FAILED',
} as const;

export const MAX_TIMER_DELAY_MS = 2 ** 31 - 1;

export const projectRoom = (projectId: string) => `project:${projectId}`;
export const userRoom = (userId: string) => `user:${userId}`;
