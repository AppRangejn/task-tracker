import { useDraggable } from '@dnd-kit/core';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import EventIcon from '@mui/icons-material/EventOutlined';
import { Box, Card, CardContent, Typography } from '@mui/material';
import type { Task } from '../../types/task.types';
import { formatDateTime } from '../../utils/taskFormat';
import { PriorityChip } from './PriorityChip';

export function TaskCardView({ task }: { task: Task }) {
  const overdue =
    task.status !== 'DONE' &&
    task.deadline !== null &&
    new Date(task.deadline) < new Date();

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

interface Props {
  task: Task;
  disabled: boolean;
  onOpen: (taskId: string) => void;
}

export function TaskCard({ task, disabled, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task },
    disabled,
  });

  return (
    <Card
      ref={setNodeRef}
      variant="outlined"
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen(task.id);
        else listeners?.onKeyDown?.(event);
      }}
      data-testid="task-card"
      sx={{
        flexShrink: 0,
        cursor: disabled ? 'progress' : 'grab',
        opacity: isDragging ? 0.4 : 1,
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <TaskCardView task={task} />
    </Card>
  );
}
