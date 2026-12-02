import { useDraggable } from '@dnd-kit/core';
import { Card } from '@mui/material';
import type { Task } from '../../types/task.types';
import { TaskCardView } from './TaskCardView';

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

        if (event.key === 'Enter' && !isDragging) onOpen(task.id);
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
