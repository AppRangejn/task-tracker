import { useState } from 'react';
import { Box, Chip, Typography, type ChipProps } from '@mui/material';
import { useGetWorkspaceMembersQuery } from '../../api/workspacesApi';
import {
  useProjectSocket,
  type RealtimeStatus,
} from '../../hooks/useProjectSocket';
import { useTaskSearchParams } from '../../hooks/useTaskSearchParams';
import type { TaskStatus } from '../../types/task.types';
import type { Project, Workspace } from '../../types/workspace.types';
import { KanbanBoard } from './KanbanBoard';
import { TaskDetailsDrawer } from './TaskDetailsDrawer';
import { TaskFilterBar } from './TaskFilterBar';
import { TaskFormDialog } from './TaskFormDialog';

const REALTIME: Record<
  RealtimeStatus,
  { label: string; color: ChipProps['color'] }
> = {
  connecting: { label: 'Підключення…', color: 'default' },
  online: { label: 'Онлайн', color: 'success' },
  offline: { label: 'Офлайн', color: 'warning' },
  denied: { label: 'Немає доступу', color: 'error' },
};

interface Props {
  project: Project;
  workspace: Workspace;
}

export function ProjectBoard({ project, workspace }: Props) {
  const realtime = useProjectSocket(project.id, workspace.id);
  const { data: members = [] } = useGetWorkspaceMembersQuery(workspace.id);
  const { filters, taskId, setParam, resetFilters } = useTaskSearchParams();
  const [creatingIn, setCreatingIn] = useState<TaskStatus | null>(null);

  return (
    <>
      <Box sx={{ overflowWrap: 'anywhere', mb: 2 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flexWrap: 'wrap',
          }}
        >
          <Typography variant="h4" component="h1">
            {project.name}
          </Typography>
          <Chip
            size="small"
            variant="outlined"
            role="status"
            {...REALTIME[realtime]}
          />
        </Box>
        {project.description && (
          <Typography color="text.secondary">{project.description}</Typography>
        )}
      </Box>

      <TaskFilterBar
        filters={filters}
        members={members}
        onChange={setParam}
        onReset={resetFilters}
        onCreate={() => setCreatingIn('TODO')}
      />

      <KanbanBoard
        projectId={project.id}
        filters={filters}
        onOpen={(id) => setParam('task', id)}
        onCreate={setCreatingIn}
      />

      <TaskFormDialog
        open={creatingIn !== null}
        task={null}
        initialStatus={creatingIn ?? 'TODO'}
        projectId={project.id}
        workspaceId={workspace.id}
        members={members}
        onClose={() => setCreatingIn(null)}
      />

      <TaskDetailsDrawer
        taskId={taskId}
        projectId={project.id}
        workspace={workspace}
        members={members}
        onClose={() => setParam('task', null)}
      />
    </>
  );
}
