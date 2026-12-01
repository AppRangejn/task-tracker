export const REALTIME_NAMESPACE = '/realtime';

export const WS_EVENTS = {
  joinProject: 'joinProject',
  joinedProject: 'joinedProject',
  leaveProject: 'leaveProject',
  leftProject: 'leftProject',
  taskCreated: 'task.created',
  taskUpdated: 'task.updated',
  taskDeleted: 'task.deleted',
  commentAdded: 'task.comment_added',
  commentUpdated: 'task.comment_updated',
  commentDeleted: 'task.comment_deleted',
  accessRevoked: 'workspace.access_revoked',
} as const;

export const WS_ERRORS = {
  unauthorized: 'Unauthorized',
  invalidProjectId: 'A valid projectId is required',
  accessDenied: 'Access denied to this project',
} as const;

export const projectRoom = (projectId: string) => `project:${projectId}`;
export const userRoom = (userId: string) => `user:${userId}`;
