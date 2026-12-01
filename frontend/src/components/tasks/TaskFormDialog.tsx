import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { useTaskForm } from '../../hooks/useTaskForm';
import type { Task, TaskStatus } from '../../types/task.types';
import type { WorkspaceMember } from '../../types/workspace.types';
import { FormError } from '../common/FormError';
import { TaskFormFields } from './TaskFormFields';
import { AppDialog } from '../common/AppDialog';

interface Props {
  open: boolean;
  projectId: string;
  workspaceId: string;
  members: WorkspaceMember[];
  task: Task | null;
  initialStatus?: TaskStatus;
  onClose: () => void;
}

export function TaskFormDialog(props: Props) {
  return (
    <AppDialog
      open={props.open}
      onClose={props.onClose}
      fullWidth
      maxWidth="sm"
    >
      <TaskForm {...props} />
    </AppDialog>
  );
}

function TaskForm({ members, onClose, ...options }: Props) {
  const { task } = options;
  const { formik, error } = useTaskForm({ ...options, onSaved: onClose });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>{task ? 'Редагувати задачу' : 'Нова задача'}</DialogTitle>
      <DialogContent>
        <FormError error={error} fallback="Не вдалося зберегти задачу" />
        <TaskFormFields
          formik={formik}
          members={members}
          currentAssignee={task?.assignee ?? null}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Скасувати</Button>
        <Button type="submit" variant="contained" loading={formik.isSubmitting}>
          {task ? 'Зберегти' : 'Створити'}
        </Button>
      </DialogActions>
    </form>
  );
}
