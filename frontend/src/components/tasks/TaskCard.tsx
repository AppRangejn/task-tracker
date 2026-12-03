import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card } from '@mui/material';
import type { DragData } from '../../hooks/useTaskDragAndDrop';
import type { Task } from '../../types/task.types';
import { TaskCardView } from './TaskCardView';

interface Props {
  task: Task;
  disabled: boolean;
  onOpen: (taskId: string) => void;
}

export function TaskCard({ task, disabled, onOpen }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: 'task', task } satisfies DragData,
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
      style={{ transform: CSS.Translate.toString(transform), transition }}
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
