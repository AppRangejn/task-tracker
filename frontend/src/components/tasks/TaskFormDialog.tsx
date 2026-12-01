import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material';
import { useFormik } from 'formik';
import {
  useCreateTaskMutation,
  useUpdateTaskMutation,
} from '../../api/tasksApi';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from '../../types/task.types';
import type { WorkspaceMember } from '../../types/workspace.types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { toCreateBody, toFormValues, toUpdateBody } from '../../utils/taskForm';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../utils/taskFormat';
import { taskSchema, type TaskFormValues } from '../../validation/task.schemas';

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
    <Dialog open={props.open} onClose={props.onClose} fullWidth maxWidth="sm">
      <TaskForm {...props} />
    </Dialog>
  );
}

function TaskForm({
  projectId,
  workspaceId,
  members,
  task,
  initialStatus,
  onClose,
}: Props) {
  const [createTask, createState] = useCreateTaskMutation();
  const [updateTask, updateState] = useUpdateTaskMutation();
  const [initial] = useState(() => ({
    task,
    values: toFormValues(task, initialStatus),
  }));
  const error = createState.error ?? updateState.error;

  const formik = useFormik<TaskFormValues>({
    initialValues: initial.values,
    validationSchema: taskSchema,
    onSubmit: async (values) => {
      if (!initial.task) {
        const result = await createTask({
          projectId,
          workspaceId,
          body: toCreateBody(values),
        });
        if (result.data) onClose();
        return;
      }
      const body = toUpdateBody(initial.values, values);
      if (Object.keys(body).length === 0) {
        onClose();
        return;
      }
      const result = await updateTask({ task: initial.task, body });
      if (result.data) onClose();
    },
  });

  const field = (name: keyof TaskFormValues) => ({
    ...formik.getFieldProps(name),
    error: Boolean(formik.touched[name] && formik.errors[name]),
    helperText: formik.touched[name] ? formik.errors[name] : undefined,
    fullWidth: true,
    margin: 'dense' as const,
  });
  const { assigneeId } = formik.values;
  const unknownAssignee =
    assigneeId && !members.some((member) => member.userId === assigneeId);

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <DialogTitle>{task ? 'Редагувати задачу' : 'Нова задача'}</DialogTitle>
      <DialogContent>
        {Boolean(error) && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {getApiErrorMessage(error, 'Не вдалося зберегти задачу')}
          </Alert>
        )}
        <TextField autoFocus label="Назва" {...field('title')} />
        <TextField
          label="Опис"
          multiline
          minRows={3}
          {...field('description')}
        />
        <Box
          sx={{
            display: 'grid',
            columnGap: 2,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          }}
        >
          <TextField select label="Статус" {...field('status')}>
            {TASK_STATUSES.map((status) => (
              <MenuItem key={status} value={status}>
                {STATUS_LABELS[status]}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Пріоритет" {...field('priority')}>
            {TASK_PRIORITIES.map((priority) => (
              <MenuItem key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Виконавець" {...field('assigneeId')}>
            <MenuItem value="">Без виконавця</MenuItem>
            {members.map((member) => (
              <MenuItem key={member.userId} value={member.userId}>
                {member.user.name}
              </MenuItem>
            ))}
            {unknownAssignee && (
              <MenuItem value={assigneeId}>
                {task?.assignee?.name ?? 'Невідомий користувач'}
              </MenuItem>
            )}
          </TextField>
          <TextField
            type="datetime-local"
            label="Дедлайн"
            slotProps={{ inputLabel: { shrink: true } }}
            {...field('deadline')}
          />
        </Box>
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
