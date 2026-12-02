import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useCreateWorkspaceMutation,
  useUpdateWorkspaceMutation,
} from '../../api/workspacesApi';
import { workspacePath } from '../../constants';
import type { Workspace } from '../../types/workspace.types';
import { fieldProps } from '../../utils/formik';
import { workspaceSchema } from '../../validation/workspace.schemas';
import { AppDialog } from '../common/AppDialog';
import { FormError } from '../common/FormError';

interface Props {
  open: boolean;
  workspace?: Pick<Workspace, 'id' | 'name'>;
  onClose: () => void;
}

export function WorkspaceFormDialog({ open, workspace, onClose }: Props) {
  return (
    <AppDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <WorkspaceForm workspace={workspace} onClose={onClose} />
    </AppDialog>
  );
}

function WorkspaceForm({ workspace, onClose }: Omit<Props, 'open'>) {
  const navigate = useNavigate();
  const [createWorkspace, createState] = useCreateWorkspaceMutation();
  const [updateWorkspace, updateState] = useUpdateWorkspaceMutation();

  const [initialName] = useState(workspace?.name ?? '');

  const formik = useFormik({
    initialValues: { name: initialName },
    validationSchema: workspaceSchema,
    onSubmit: async (values) => {
      const name = values.name.trim();
      if (workspace) {
        if (name === initialName.trim()) return onClose();
        const result = await updateWorkspace({
          workspaceId: workspace.id,
          name,
        });
        if (result.data) onClose();
        return;
      }
      const result = await createWorkspace({ name });
      if (result.data) {
        onClose();
        await navigate(workspacePath(result.data.id));
      }
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>
        {workspace ? 'Перейменувати workspace' : 'Новий workspace'}
      </DialogTitle>
      <DialogContent>
        <FormError
          error={createState.error ?? updateState.error}
          fallback="Не вдалося зберегти workspace"
        />
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Назва"
          {...fieldProps(formik, 'name')}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Скасувати</Button>
        <Button type="submit" variant="contained" loading={formik.isSubmitting}>
          {workspace ? 'Зберегти' : 'Створити'}
        </Button>
      </DialogActions>
    </form>
  );
}
