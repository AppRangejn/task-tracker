import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { Alert, Box, Button, Skeleton } from '@mui/material';
import { Link, Navigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { WorkspaceFormDialog } from '../components/workspaces/WorkspaceFormDialog';
import { ProjectGrid } from '../components/workspaces/ProjectGrid';
import { MyInvitations } from '../components/workspaces/MyInvitations';
import { WorkspaceHeader } from '../components/workspaces/WorkspaceHeader';
import { useActiveWorkspace } from '../hooks/useActiveWorkspace';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ROUTES, workspacePath } from '../constants';

export function WorkspacesPage() {
  const { workspaces, workspaceId, workspace, isFetching, error, refetch } =
    useActiveWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  useDocumentTitle(
    workspaceId
      ? (workspace?.name ??
          (workspaces && !isFetching && 'Workspace не знайдено'))
      : 'Робочі простори',
  );

  if (error && !workspaces) {
    return (
      <QueryError
        error={error}
        fallback="Не вдалося завантажити workspaces"
        onRetry={() => void refetch()}
      />
    );
  }

  const skeleton = (
    <Box aria-busy="true">
      <Skeleton width={280} height={56} />
      <Skeleton variant="rounded" height={140} />
    </Box>
  );

  if (!workspaces) return skeleton;

  if (!workspaceId) {
    if (workspaces.length > 0) {
      return <Navigate to={workspacePath(workspaces[0].id)} replace />;
    }
    return (
      <>
        <MyInvitations />
        <EmptyState
          title="У вас ще немає workspace"
          description="Створіть перший, щоб додавати проєкти та запрошувати команду."
          action={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateOpen(true)}
            >
              Створити workspace
            </Button>
          }
        />
        <WorkspaceFormDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      </>
    );
  }

  if (!workspace) {
    if (isFetching) return skeleton;
    return (
      <Alert
        severity="warning"
        action={
          <Button
            color="inherit"
            size="small"
            component={Link}
            to={ROUTES.workspaces}
          >
            До списку
          </Button>
        }
      >
        Workspace не знайдено або у вас немає до нього доступу.
      </Alert>
    );
  }

  return (
    <Box key={workspace.id}>
      <MyInvitations />
      <WorkspaceHeader workspace={workspace} />
      <ProjectGrid workspace={workspace} />
    </Box>
  );
}
