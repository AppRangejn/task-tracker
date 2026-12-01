import AddIcon from '@mui/icons-material/Add';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import { STATUS_LABELS } from '../../constants';
import type { TaskStatus } from '../../types/task.types';

interface Props {
  status: TaskStatus;
  total?: number;
  onCreate: () => void;
}

export function ColumnHeader({ status, total, onCreate }: Props) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
        {STATUS_LABELS[status]}
      </Typography>
      {total !== undefined && <Chip size="small" label={total} />}
      <Box sx={{ flexGrow: 1 }} />
      <Tooltip title="Додати задачу">
        <IconButton
          size="small"
          aria-label={`Додати задачу в ${STATUS_LABELS[status]}`}
          onClick={onCreate}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
