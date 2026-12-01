export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export type AssignableRole = Exclude<WorkspaceRole, 'OWNER'>;

interface WorkspaceBase {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}


export interface Workspace extends WorkspaceBase {
  myRole: WorkspaceRole;
  _count: { members: number; projects: number };
}

export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: { id: string; name: string; email: string };
}


export interface CreatedWorkspace extends WorkspaceBase {
  members: WorkspaceMember[];
}

export interface WorkspaceDetails extends CreatedWorkspace {
  _count: { projects: number };
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { tasks: number };
}
