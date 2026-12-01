import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import { Box, Button, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useDeleteWorkspaceMutation } from '../../api/workspacesApi';
import type { Workspace } from '../../types/workspace.types';
import { canManage, isOwner } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ProjectFormDialog } from './ProjectFormDialog';
import { WorkspaceFormDialog } from './WorkspaceFormDialog';
import { RoleChip } from './RoleChip';
import { ROUTES } from '../../constants';
import { useConfirmation } from '../../hooks/useConfirmation';

export function WorkspaceHeader({ workspace }: { workspace: Workspace }) {
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteWorkspace, deleteState] = useDeleteWorkspaceMutation();
  const deletion = useConfirmation<string>({
    action: deleteWorkspace,
    reset: deleteState.reset,
    onSuccess: () => void navigate(ROUTES.workspaces, { replace: true }),
  });

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 2,
        mb: 3,
      }}
    >
      <Box sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h4" component="h1">
            {workspace.name}
          </Typography>
          <RoleChip role={workspace.myRole} />
        </Box>
        <Typography variant="body2" color="text.secondary">
          Учасників: {workspace._count.members} · Проєктів:{' '}
          {workspace._count.projects}
        </Typography>
      </Box>

      {canManage(workspace.myRole) && (
        <Button
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={() => setRenameOpen(true)}
        >
          Перейменувати
        </Button>
      )}
      {canManage(workspace.myRole) && (
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateOpen(true)}
        >
          Новий проєкт
        </Button>
      )}
      {isOwner(workspace.myRole) && (
        <Button
          color="error"
          variant="outlined"
          startIcon={<DeleteOutlineIcon />}
          onClick={() => deletion.request(workspace.id)}
        >
          Видалити workspace
        </Button>
      )}

      <ProjectFormDialog
        open={createOpen}
        workspaceId={workspace.id}
        onClose={() => setCreateOpen(false)}
      />
      <WorkspaceFormDialog
        open={renameOpen}
        workspace={workspace}
        onClose={() => setRenameOpen(false)}
      />
      <ConfirmDialog
        open={deletion.isOpen}
        title="Видалити workspace?"
        message={`«${workspace.name}» буде видалено разом з усіма проєктами та задачами. Дію не можна скасувати.`}
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={deletion.confirm}
        onClose={deletion.cancel}
      />
    </Box>
  );
}
