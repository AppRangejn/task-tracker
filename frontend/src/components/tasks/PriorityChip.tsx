import { Chip } from '@mui/material';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../../constants';
import type { TaskPriority } from '../../types/task.types';

export function PriorityChip({ priority }: { priority: TaskPriority }) {
  return (
    <Chip
      size="small"
      label={PRIORITY_LABELS[priority]}
      color={PRIORITY_COLORS[priority]}
    />
  );
}
