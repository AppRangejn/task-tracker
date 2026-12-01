import { Alert, Button, Skeleton } from '@mui/material';
import { Link, useParams } from 'react-router-dom';
import { useGetProjectsQuery } from '../api/workspacesApi';
import { QueryError } from '../components/common/QueryError';
import { ProjectBoard } from '../components/tasks/ProjectBoard';
import { useActiveWorkspace } from '../hooks/useActiveWorkspace';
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
  const { workspace } = useActiveWorkspace();

  if (error && !projects) {
    return (
      <QueryError
        error={error}
        fallback="Не вдалося завантажити проєкт"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!project || !workspace) {
    if (!projects || isFetching) {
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
