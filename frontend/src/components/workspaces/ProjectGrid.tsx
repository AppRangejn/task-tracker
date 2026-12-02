import { useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import {
  useDeleteProjectMutation,
  useGetProjectsQuery,
} from '../../api/workspacesApi';
import { PROJECT_CARD_HEIGHT, PROJECT_CARD_MIN_WIDTH } from '../../constants';
import { useConfirmation } from '../../hooks/useConfirmation';
import type { Project, Workspace } from '../../types/workspace.types';
import { canManage, isOwner } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { QueryError } from '../common/QueryError';
import { ProjectCard } from './ProjectCard';
import { ProjectFormDialog } from './ProjectFormDialog';

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: `repeat(auto-fill, minmax(min(${PROJECT_CARD_MIN_WIDTH}px, 100%), 1fr))`,
};

export function ProjectGrid({ workspace }: { workspace: Workspace }) {
  const {
    currentData: projects,
    error,
    refetch,
  } = useGetProjectsQuery(workspace.id);
  const [editing, setEditing] = useState<Project | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteProject, deleteState] = useDeleteProjectMutation();
  const deletion = useConfirmation<Project>({
    action: ({ id }) =>
      deleteProject({ workspaceId: workspace.id, projectId: id }),
    reset: deleteState.reset,
  });

  if (error && !projects) {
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
          <Skeleton key={key} variant="rounded" height={PROJECT_CARD_HEIGHT} />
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
            canManage(workspace.myRole)
              ? 'Створіть перший проєкт цього workspace.'
              : 'Проєкт може створити власник або адміністратор.'
          }
        />
      ) : (
        <Box sx={gridSx}>
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={
                canManage(workspace.myRole)
                  ? () => {
                      setEditing(project);
                      setEditOpen(true);
                    }
                  : undefined
              }
              onDelete={
                isOwner(workspace.myRole)
                  ? () => deletion.request(project)
                  : undefined
              }
            />
          ))}
        </Box>
      )}


      {editing && (
        <ProjectFormDialog
          open={editOpen}
          workspaceId={workspace.id}
          project={editing}
          onClose={() => setEditOpen(false)}
        />
      )}
      <ConfirmDialog
        open={deletion.isOpen}
        title="Видалити проєкт?"
        message={`Проєкт «${deletion.target?.name ?? ''}» буде видалено разом з усіма задачами. Дію не можна скасувати.`}
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={deletion.confirm}
        onClose={deletion.cancel}
      />
    </>
  );
}
