import { Box, Typography } from '@mui/material';
import type { TaskHistoryItem, TaskStatus } from '../../types/task.types';
import { formatDateTime } from '../../utils/taskFormat';
import { STATUS_LABELS } from '../../constants';

const label = (value: string | null) =>
  value ? (STATUS_LABELS[value as TaskStatus] ?? value) : '—';

export function StatusHistory({ history }: { history: TaskHistoryItem[] }) {
  const changes = history.filter((item) => item.field === 'status');

  return (
    <Box component="section" aria-label="Історія статусів">
      <Typography variant="h6" component="h3" gutterBottom>
        Історія статусів
      </Typography>
      {changes.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Статус ще не змінювався
        </Typography>
      )}
      <Box component="ul" sx={{ p: 0, m: 0 }}>
        {changes.map((item) => (
          <Box component="li" key={item.id} sx={{ listStyle: 'none', mb: 1 }}>
            <Typography variant="body2">
              <strong>{item.changedBy.name}</strong>: {label(item.oldValue)} →{' '}
              {label(item.newValue)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatDateTime(item.createdAt)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
