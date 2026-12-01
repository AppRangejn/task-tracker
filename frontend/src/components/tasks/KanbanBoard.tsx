import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Alert, Box, Card, Snackbar } from '@mui/material';
import { useMoveTaskMutation } from '../../api/tasksApi';
import {
  TASK_STATUSES,
  type Task,
  type TaskFilters,
  type TaskStatus,
} from '../../types/task.types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { KanbanColumn } from './KanbanColumn';
import { TaskCardView } from './TaskCard';

interface Props {
  projectId: string;
  filters: TaskFilters;
  onOpen: (taskId: string) => void;
  onCreate: (status: TaskStatus) => void;
}

const collisionDetection: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  return underPointer.length > 0 ? underPointer : rectIntersection(args);
};

export function KanbanBoard({ projectId, filters, onOpen, onCreate }: Props) {
  const [moveTask] = useMoveTaskMutation();
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [movingIds, setMovingIds] = useState<ReadonlySet<string>>(new Set());
  const [moveError, setMoveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      },
    }),
  );

  const move = async (task: Task, status: TaskStatus) => {
    setMovingIds((ids) => new Set(ids).add(task.id));
    const result = await moveTask({ task, status });
    setMovingIds((ids) => new Set([...ids].filter((id) => id !== task.id)));
    if (result.error) {
      setMoveError(
        `Не вдалося перемістити «${task.title}»: ${getApiErrorMessage(result.error)}`,
      );
    }
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    const task = active.data.current?.task as Task | undefined;
    const status = TASK_STATUSES.find((item) => item === over?.id);
    if (task && status && status !== task.status) void move(task, status);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={({ active }) =>
        setActiveTask((active.data.current?.task as Task | undefined) ?? null)
      }
      onDragCancel={() => setActiveTask(null)}
      onDragEnd={handleDragEnd}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(3, minmax(0, 1fr))',
          },
        }}
      >
        {TASK_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            projectId={projectId}
            status={status}
            filters={filters}
            movingIds={movingIds}
            onOpen={onOpen}
            onCreate={onCreate}
          />
        ))}
      </Box>

      <DragOverlay>
        {activeTask && (
          <Card elevation={6} sx={{ cursor: 'grabbing' }}>
            <TaskCardView task={activeTask} />
          </Card>
        )}
      </DragOverlay>

      <Snackbar
        open={moveError !== null}
        autoHideDuration={6000}
        onClose={() => setMoveError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="error"
          variant="filled"
          onClose={() => setMoveError(null)}
        >
          {moveError}
        </Alert>
      </Snackbar>
    </DndContext>
  );
}
