import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import { useNavigate } from 'react-router-dom';
import { useCreateWorkspaceMutation } from '../../api/workspacesApi';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { workspaceSchema } from '../../validation/workspace.schemas';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CreateWorkspaceDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <CreateWorkspaceForm onClose={onClose} />
    </Dialog>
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
        await navigate(`/workspaces/${result.data.id}`);
      }
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>Новий workspace</DialogTitle>
      <DialogContent>
        {Boolean(error) && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {getApiErrorMessage(error, 'Не вдалося створити workspace')}
          </Alert>
        )}
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Назва"
          {...formik.getFieldProps('name')}
          error={formik.touched.name && Boolean(formik.errors.name)}
          helperText={formik.touched.name && formik.errors.name}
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
