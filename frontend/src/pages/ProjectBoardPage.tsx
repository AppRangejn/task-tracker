import { Alert, Button, Skeleton } from '@mui/material';
import { Link, useParams } from 'react-router-dom';
import { useGetProjectsQuery } from '../api/workspacesApi';
import { QueryError } from '../components/common/QueryError';
import { ProjectBoard } from '../components/tasks/ProjectBoard';
import { useActiveWorkspace } from '../hooks/useActiveWorkspace';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { workspacePath } from '../constants';

export function ProjectBoardPage() {
  const { workspaceId = '', projectId } = useParams();
  const {
    currentData: projects,
    isFetching,
    error,
    refetch,
  } = useGetProjectsQuery(workspaceId);
  const project = projects?.find((item) => item.id === projectId);

  const workspacesQuery = useActiveWorkspace();
  const { workspace, workspaces } = workspacesQuery;
  const isLoading =
    !projects || isFetching || !workspaces || workspacesQuery.isFetching;
  const isMissing = !isLoading && (!project || !workspace);
  useDocumentTitle(
    project
      ? [project.name, workspace?.name].filter(Boolean).join(' · ')
      : isMissing && 'Проєкт не знайдено',
  );

  const loadError =
    (error && !projects && error) ||
    (workspacesQuery.error && !workspaces && workspacesQuery.error);
  if (loadError) {
    return (
      <QueryError
        error={loadError}
        fallback="Не вдалося завантажити проєкт"
        onRetry={() => {
          if (!projects) void refetch();
          if (!workspaces) void workspacesQuery.refetch();
        }}
      />
    );
  }

  if (!project || !workspace) {
    if (isLoading) {
      return <Skeleton width={280} height={56} aria-busy="true" />;
    }
    return (
      <Alert
        severity="warning"
        action={
          <Button
            color="inherit"
            size="small"
            component={Link}
            to={workspacePath(workspaceId)}
          >
            До проєктів
          </Button>
        }
      >
        Проєкт не знайдено.
      </Alert>
    );
  }

  return (
    <ProjectBoard key={project.id} project={project} workspace={workspace} />
  );
}
