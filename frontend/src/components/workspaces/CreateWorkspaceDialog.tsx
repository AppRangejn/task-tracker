import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import { useNavigate } from 'react-router-dom';
import { useCreateWorkspaceMutation } from '../../api/workspacesApi';
import { workspaceSchema } from '../../validation/workspace.schemas';
import { FormError } from '../common/FormError';
import { fieldProps } from '../../utils/formik';
import { workspacePath } from '../../constants';
import { AppDialog } from '../common/AppDialog';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CreateWorkspaceDialog({ open, onClose }: Props) {
  return (
    <AppDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <CreateWorkspaceForm onClose={onClose} />
    </AppDialog>
  );
}

function CreateWorkspaceForm({ onClose }: Pick<Props, 'onClose'>) {
  const navigate = useNavigate();
  const [createWorkspace, { error }] = useCreateWorkspaceMutation();

  const formik = useFormik({
    initialValues: { name: '' },
    validationSchema: workspaceSchema,
    onSubmit: async ({ name }) => {
      const result = await createWorkspace({ name: name.trim() });
      if (result.data) {
        onClose();
        await navigate(workspacePath(result.data.id));
      }
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>Новий workspace</DialogTitle>
      <DialogContent>
        <FormError error={error} fallback={'Не вдалося створити workspace'} />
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
          Створити
        </Button>
      </DialogActions>
    </form>
  );
}
