import { useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';
import {
  useDeleteProjectMutation,
  useGetProjectsQuery,
} from '../../api/workspacesApi';
import type { Project, Workspace } from '../../types/workspace.types';
import { isOwner } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { QueryError } from '../common/QueryError';

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))',
};

export function ProjectGrid({ workspace }: { workspace: Workspace }) {
  const {
    currentData: projects,
    error,
    refetch,
  } = useGetProjectsQuery(workspace.id);
  const [deleteProject, deleteState] = useDeleteProjectMutation();
  const [deleting, setDeleting] = useState<Project | null>(null);

  const closeConfirm = () => {
    setDeleting(null);
    deleteState.reset();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const result = await deleteProject({
      workspaceId: workspace.id,
      projectId: deleting.id,
    });
    if (!result.error) closeConfirm();
  };

  if (error) {
    return (
      <QueryError
        error={error}
        fallback="Не вдалося завантажити проєкти"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!projects) {
    return (
      <Box sx={gridSx} aria-busy="true">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} variant="rounded" height={140} />
        ))}
      </Box>
    );
  }

  return (
    <>
      {projects.length === 0 ? (
        <EmptyState
          title="Проєктів ще немає"
          description={
            workspace.myRole === 'MEMBER'
              ? 'Проєкт може створити власник або адміністратор.'
              : 'Створіть перший проєкт цього workspace.'
          }
        />
      ) : (
        <Box sx={gridSx}>
          {projects.map((project) => (
            <Card
              key={project.id}
              variant="outlined"
              sx={{ position: 'relative' }}
            >
              <CardActionArea
                component={Link}
                to={`/workspaces/${workspace.id}/projects/${project.id}`}
                sx={{ height: '100%', minHeight: 140 }}
              >
                <CardContent sx={{ overflowWrap: 'anywhere' }}>
                  <Typography variant="h6" component="h2" sx={{ pr: 5 }}>
                    {project.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      mb: 1,
                    }}
                  >
                    {project.description || 'Без опису'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Задач: {project._count.tasks}
                  </Typography>
                </CardContent>
              </CardActionArea>

              {isOwner(workspace.myRole) && (
                <Tooltip title="Видалити проєкт">
                  <IconButton
                    aria-label={`Видалити проєкт ${project.name}`}
                    onClick={() => setDeleting(project)}
                    sx={{ position: 'absolute', top: 8, right: 8 }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Card>
          ))}
        </Box>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Видалити проєкт?"
        message={`Проєкт «${deleting?.name ?? ''}» буде видалено разом з усіма задачами. Дію не можна скасувати.`}
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={() => void confirmDelete()}
        onClose={closeConfirm}
      />
    </>
  );
}
