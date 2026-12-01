import { Box, Typography } from '@mui/material';
import { STATUS_LABELS } from '../../constants';
import type { Task } from '../../types/task.types';
import { formatDateTime } from '../../utils/taskFormat';
import { PriorityChip } from './PriorityChip';

export function TaskSummary({ task }: { task: Task }) {
  const details = [
    ['Статус', STATUS_LABELS[task.status]],
    ['Виконавець', task.assignee?.name ?? 'Без виконавця'],
    ['Дедлайн', task.deadline ? formatDateTime(task.deadline) : '—'],
    ['Створено', formatDateTime(task.createdAt)],
  ];

  return (
    <>
      <Box sx={{ overflowWrap: 'anywhere' }}>
        <Typography variant="h5" component="h2" gutterBottom>
          {task.title}
        </Typography>
        <PriorityChip priority={task.priority} />
        <Typography sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>
          {task.description || 'Без опису'}
        </Typography>
      </Box>

      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: 1,
          columnGap: 2,
        }}
      >
        {details.map(([term, value]) => (
          <Box key={term} sx={{ display: 'contents' }}>
            <Typography component="dt" variant="body2" color="text.secondary">
              {term}
            </Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0 }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
    </>
  );
}
