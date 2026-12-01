import { useState } from 'react';
import { useGetWorkspaceMembersQuery } from '../../api/workspacesApi';
import { DEFAULT_TASK_STATUS, TASK_STATUSES } from '../../constants';
import { useProjectSocket } from '../../hooks/useProjectSocket';
import { useTaskSearchParams } from '../../hooks/useTaskSearchParams';
import type { TaskStatus } from '../../types/task.types';
import type { Project, Workspace } from '../../types/workspace.types';
import { canManage } from '../../utils/permissions';
import { QueryError } from '../common/QueryError';
import { ProjectFormDialog } from '../workspaces/ProjectFormDialog';
import { KanbanBoard } from './KanbanBoard';
import { ProjectHeader } from './ProjectHeader';
import { TaskDetailsDrawer } from './TaskDetailsDrawer';
import { TaskFilterBar } from './TaskFilterBar';
import { TaskFormDialog } from './TaskFormDialog';

interface Props {
  project: Project;
  workspace: Workspace;
}

export function ProjectBoard({ project, workspace }: Props) {
  const realtime = useProjectSocket(project.id, workspace.id);
  const members = useGetWorkspaceMembersQuery(workspace.id);
  const search = useTaskSearchParams();
  const [creatingIn, setCreatingIn] = useState<TaskStatus | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const memberList = members.currentData ?? [];

  return (
    <>
      <ProjectHeader
        project={project}
        realtime={realtime}
        onEdit={
          canManage(workspace.myRole) ? () => setEditOpen(true) : undefined
        }
      />
      <ProjectFormDialog
        open={editOpen}
        workspaceId={workspace.id}
        project={project}
        onClose={() => setEditOpen(false)}
      />

      {Boolean(members.error) && (
        <QueryError
          error={members.error}
          fallback="Не вдалося завантажити учасників"
          onRetry={() => void members.refetch()}
        />
      )}

      <TaskFilterBar
        status={search.status}
        filters={search.filters}
        members={memberList}
        onChange={search.setFilter}
        onReset={search.resetFilters}
        onCreate={() => setCreatingIn(search.status ?? DEFAULT_TASK_STATUS)}
      />

      <KanbanBoard
        projectId={project.id}
        statuses={search.status ? [search.status] : TASK_STATUSES}
        filters={search.filters}
        onOpen={search.openTask}
        onCreate={setCreatingIn}
      />

      <TaskFormDialog
        open={creatingIn !== null}
        task={null}
        initialStatus={creatingIn ?? DEFAULT_TASK_STATUS}
        projectId={project.id}
        workspaceId={workspace.id}
        members={memberList}
        onClose={() => setCreatingIn(null)}
      />

      <TaskDetailsDrawer
        taskId={search.taskId}
        projectId={project.id}
        workspace={workspace}
        members={memberList}
        onClose={() => search.openTask(null)}
      />
    </>
  );
}
