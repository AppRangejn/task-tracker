import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import { useState } from 'react';
import {
  useCreateProjectMutation,
  useUpdateProjectMutation,
} from '../../api/workspacesApi';
import type { Project } from '../../types/workspace.types';
import { fieldProps } from '../../utils/formik';
import {
  projectSchema,
  type ProjectFormValues,
} from '../../validation/project.schemas';
import { AppDialog } from '../common/AppDialog';
import { FormError } from '../common/FormError';

interface Props {
  open: boolean;
  workspaceId: string;
  project?: Project;
  onClose: () => void;
}

const toFormValues = (project?: Project): ProjectFormValues => ({
  name: project?.name ?? '',
  description: project?.description ?? '',
});


const toUpdateBody = (
  initial: ProjectFormValues,
  values: ProjectFormValues,
) => {
  const name = values.name.trim();
  const description = values.description.trim();
  return {
    ...(name !== initial.name.trim() && { name }),
    ...(description !== initial.description.trim() && {
      description: description || null,
    }),
  };
};

export function ProjectFormDialog({ open, ...props }: Props) {
  return (
    <AppDialog open={open} onClose={props.onClose} fullWidth maxWidth="sm">
      <ProjectForm {...props} />
    </AppDialog>
  );
}

function ProjectForm({ workspaceId, project, onClose }: Omit<Props, 'open'>) {
  const [createProject, createState] = useCreateProjectMutation();
  const [updateProject, updateState] = useUpdateProjectMutation();

  const [initial] = useState(() => toFormValues(project));

  const formik = useFormik<ProjectFormValues>({
    initialValues: initial,
    validationSchema: projectSchema,
    onSubmit: async (values) => {
      if (project) {
        const body = toUpdateBody(initial, values);
        if (Object.keys(body).length === 0) return onClose();
        const result = await updateProject({
          workspaceId,
          projectId: project.id,
          body,
        });
        if (result.data) onClose();
        return;
      }
      const result = await createProject({
        workspaceId,
        name: values.name.trim(),
        description: values.description.trim() || undefined,
      });
      if (result.data) onClose();
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>
        {project ? 'Редагувати проєкт' : 'Новий проєкт'}
      </DialogTitle>
      <DialogContent>
        <FormError
          error={createState.error ?? updateState.error}
          fallback="Не вдалося зберегти проєкт"
        />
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
          {project ? 'Зберегти' : 'Створити'}
        </Button>
      </DialogActions>
    </form>
  );
}
