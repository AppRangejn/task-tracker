export const PROJECT_DELETED = 'project.deleted';

export class ProjectDeletedEvent {
  constructor(
    readonly projectId: string,
    readonly workspaceId: string,
  ) {}
}
