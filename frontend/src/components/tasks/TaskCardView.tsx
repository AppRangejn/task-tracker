import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import EventIcon from '@mui/icons-material/EventOutlined';
import { Box, CardContent, Typography } from '@mui/material';
import type { Task } from '../../types/task.types';
import { formatDateTime, isOverdue } from '../../utils/taskFormat';
import { PriorityChip } from './PriorityChip';

export function TaskCardView({ task }: { task: Task }) {
  const overdue = isOverdue(task);

  return (
    <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
      <Typography
        variant="body2"
        sx={{ fontWeight: 600, mb: 1, overflowWrap: 'anywhere' }}
      >
        {task.title}
      </Typography>
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
      >
        <PriorityChip priority={task.priority} />
        <Typography variant="caption" color="text.secondary">
          {task.assignee?.name ?? 'Без виконавця'}
        </Typography>
      </Box>
      {(task.deadline || task._count.comments > 0) && (
        <Box sx={{ display: 'flex', gap: 2, mt: 1, alignItems: 'center' }}>
          {task.deadline && (
            <Typography
              variant="caption"
              color={overdue ? 'error' : 'text.secondary'}
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              <EventIcon fontSize="inherit" />
              {formatDateTime(task.deadline)}
            </Typography>
          )}
          {task._count.comments > 0 && (
            <Typography
              variant="caption"
              color="text.secondary"
              aria-label={`Коментарів: ${task._count.comments}`}
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              <ChatBubbleOutlineIcon fontSize="inherit" />
              {task._count.comments}
            </Typography>
          )}
        </Box>
      )}
    </CardContent>
  );
}
