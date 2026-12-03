import AddIcon from '@mui/icons-material/Add';
import { Box, Button, MenuItem } from '@mui/material';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../../constants';
import type { FilterKey } from '../../hooks/useTaskSearchParams';
import type { TaskFilters, TaskStatus } from '../../types/task.types';
import type { WorkspaceMember } from '../../types/workspace.types';
import { FilterSelect } from './FilterSelect';
import { SearchField } from './SearchField';

interface Props {
  status?: TaskStatus;
  filters: TaskFilters;
  members: WorkspaceMember[];
  onChange: (key: FilterKey, value: string) => void;
  onReset: () => void;
  onCreate: () => void;
}

export function TaskFilterBar({
  status = undefined,
  filters,
  members,
  onChange,
  onReset,
  onCreate,
}: Props) {
  const { assigneeId = '', priority = '', search = '' } = filters;
  const unknownAssignee =
    assigneeId && !members.some((member) => member.userId === assigneeId);

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
      <SearchField
        value={search}
        onChange={(value) => onChange('search', value)}
      />
      <FilterSelect
        label="Статус"
        value={status ?? ''}
        onChange={(value) => onChange('status', value)}
      >
        {TASK_STATUSES.map((item) => (
          <MenuItem key={item} value={item}>
            {STATUS_LABELS[item]}
          </MenuItem>
        ))}
      </FilterSelect>
      <FilterSelect
        label="Виконавець"
        value={assigneeId}
        onChange={(value) => onChange('assigneeId', value)}
      >
        {members.map((member) => (
          <MenuItem key={member.userId} value={member.userId}>
            {member.user.name}
          </MenuItem>
        ))}
        {unknownAssignee && (
          <MenuItem value={assigneeId}>Невідомий користувач</MenuItem>
        )}
      </FilterSelect>
      <FilterSelect
        label="Пріоритет"
        value={priority}
        onChange={(value) => onChange('priority', value)}
      >
        {TASK_PRIORITIES.map((item) => (
          <MenuItem key={item} value={item}>
            {PRIORITY_LABELS[item]}
          </MenuItem>
        ))}
      </FilterSelect>
      <Button
        onClick={onReset}
        disabled={!status && !assigneeId && !priority && !search}
      >
        Скинути фільтри
      </Button>
      <Box sx={{ flexGrow: 1 }} />
      <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate}>
        Нова задача
      </Button>
    </Box>
  );
}
