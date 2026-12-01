import { Box, MenuItem, TextField } from '@mui/material';
import type { FormikContextType } from 'formik';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../../constants';
import type { TaskUser } from '../../types/task.types';
import type { WorkspaceMember } from '../../types/workspace.types';
import { fieldProps } from '../../utils/formik';
import type { TaskFormValues } from '../../validation/task.schemas';

interface Props {
  formik: FormikContextType<TaskFormValues>;
  members: WorkspaceMember[];
  currentAssignee: TaskUser | null;
}

export function TaskFormFields({ formik, members, currentAssignee }: Props) {
  const field = (name: keyof TaskFormValues) => ({
    ...fieldProps(formik, name),
    fullWidth: true,
    margin: 'dense' as const,
  });
  const { assigneeId } = formik.values;
  const unknownAssignee =
    assigneeId && !members.some((member) => member.userId === assigneeId);

  return (
    <>
      <TextField autoFocus label="Назва" {...field('title')} />
      <TextField label="Опис" multiline minRows={3} {...field('description')} />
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
              {currentAssignee?.name ?? 'Невідомий користувач'}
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
    </>
  );
}
