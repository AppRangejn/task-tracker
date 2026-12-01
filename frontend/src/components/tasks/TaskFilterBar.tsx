import AddIcon from '@mui/icons-material/Add';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { TASK_PRIORITIES, type TaskFilters } from '../../types/task.types';
import type { WorkspaceMember } from '../../types/workspace.types';
import { PRIORITY_LABELS } from '../../utils/taskFormat';

interface Props {
  filters: TaskFilters;
  members: WorkspaceMember[];
  onChange: (key: 'assigneeId' | 'priority', value: string | null) => void;
  onReset: () => void;
  onCreate: () => void;
}

export function TaskFilterBar({
  filters,
  members,
  onChange,
  onReset,
  onCreate,
}: Props) {
  const { assigneeId = '', priority = '' } = filters;
  const unknownAssignee =
    assigneeId && !members.some((member) => member.userId === assigneeId);

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
      <TextField
        select
        size="small"
        label="Виконавець"
        value={assigneeId}
        onChange={(event) => onChange('assigneeId', event.target.value)}
        sx={{ minWidth: 200 }}
      >
        <MenuItem value="">Усі</MenuItem>
        {members.map((member) => (
          <MenuItem key={member.userId} value={member.userId}>
            {member.user.name}
          </MenuItem>
        ))}
        {unknownAssignee && (
          <MenuItem value={assigneeId}>Невідомий користувач</MenuItem>
        )}
      </TextField>
      <TextField
        select
        size="small"
        label="Пріоритет"
        value={priority}
        onChange={(event) => onChange('priority', event.target.value)}
        sx={{ minWidth: 160 }}
      >
        <MenuItem value="">Усі</MenuItem>
        {TASK_PRIORITIES.map((item) => (
          <MenuItem key={item} value={item}>
            {PRIORITY_LABELS[item]}
          </MenuItem>
        ))}
      </TextField>
      <Button onClick={onReset} disabled={!assigneeId && !priority}>
        Скинути фільтри
      </Button>
      <Box sx={{ flexGrow: 1 }} />
      <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate}>
        Нова задача
      </Button>
    </Box>
  );
}
