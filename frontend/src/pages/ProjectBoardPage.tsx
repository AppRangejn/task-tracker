import { Alert, Box, Button, Skeleton, Typography } from '@mui/material';
import { Link, useParams } from 'react-router-dom';
import { useGetProjectsQuery } from '../api/workspacesApi';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';

export function ProjectBoardPage() {
  const { workspaceId = '', projectId } = useParams();
  const {
    currentData: projects,
    isFetching,
    error,
    refetch,
  } = useGetProjectsQuery(workspaceId);
  const project = projects?.find((item) => item.id === projectId);

  if (error) {
    return (
      <QueryError
        error={error}
        fallback="Не вдалося завантажити проєкт"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!project) {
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
            to={`/workspaces/${workspaceId}`}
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
    <Box sx={{ overflowWrap: 'anywhere' }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {project.name}
      </Typography>
      {project.description && (
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {project.description}
        </Typography>
      )}
      <EmptyState
        title="Дошка задач у розробці"
        description="Kanban-дошка зʼявиться на наступному етапі."
      />
    </Box>
  );
}
