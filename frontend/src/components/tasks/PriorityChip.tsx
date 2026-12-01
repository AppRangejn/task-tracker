import { Chip, type ChipProps } from '@mui/material';
import type { TaskPriority } from '../../types/task.types';
import { PRIORITY_LABELS } from '../../utils/taskFormat';

const COLORS: Record<TaskPriority, ChipProps['color']> = {
  LOW: 'default',
  MEDIUM: 'warning',
  HIGH: 'error',
};

export function PriorityChip({ priority }: { priority: TaskPriority }) {
  return (
    <Chip
      size="small"
      label={PRIORITY_LABELS[priority]}
      color={COLORS[priority]}
    />
  );
}
