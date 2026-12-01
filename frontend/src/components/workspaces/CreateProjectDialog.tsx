import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import { useCreateProjectMutation } from '../../api/workspacesApi';
import { projectSchema } from '../../validation/project.schemas';
import { FormError } from '../common/FormError';
import { fieldProps } from '../../utils/formik';
import { AppDialog } from '../common/AppDialog';

interface Props {
  open: boolean;
  workspaceId: string;
  onClose: () => void;
}

export function CreateProjectDialog({ open, workspaceId, onClose }: Props) {
  return (
    <AppDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <CreateProjectForm workspaceId={workspaceId} onClose={onClose} />
    </AppDialog>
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
        <FormError error={error} fallback={'Не вдалося створити проєкт'} />
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Назва"
          {...fieldProps(formik, 'name')}
        />
        <TextField
          fullWidth
          multiline
          minRows={3}
          margin="dense"
          label="Опис (необовʼязково)"
          {...fieldProps(formik, 'description')}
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
