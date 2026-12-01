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
import { useCreateProjectMutation } from '../../api/workspacesApi';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { projectSchema } from '../../validation/project.schemas';

interface Props {
  open: boolean;
  workspaceId: string;
  onClose: () => void;
}

export function CreateProjectDialog({ open, workspaceId, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <CreateProjectForm workspaceId={workspaceId} onClose={onClose} />
    </Dialog>
  );
}

function CreateProjectForm({ workspaceId, onClose }: Omit<Props, 'open'>) {
  const [createProject, { error }] = useCreateProjectMutation();

  const formik = useFormik({
    initialValues: { name: '', description: '' },
    validationSchema: projectSchema,
    onSubmit: async ({ name, description }) => {
      const result = await createProject({
        workspaceId,
        name: name.trim(),
        description: description.trim() || undefined,
      });
      if (result.data) onClose();
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>Новий проєкт</DialogTitle>
      <DialogContent>
        {Boolean(error) && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {getApiErrorMessage(error, 'Не вдалося створити проєкт')}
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
        <TextField
          fullWidth
          multiline
          minRows={3}
          margin="dense"
          label="Опис (необовʼязково)"
          {...formik.getFieldProps('description')}
          error={
            formik.touched.description && Boolean(formik.errors.description)
          }
          helperText={formik.touched.description && formik.errors.description}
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
