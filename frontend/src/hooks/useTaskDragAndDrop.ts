import { useState } from 'react';
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMoveTaskMutation } from '../api/tasksApi';
import {
  DRAG_MOUSE_ACTIVATION,
  DRAG_TOUCH_ACTIVATION,
  TASK_STATUSES,
} from '../constants';
import type { Task, TaskStatus } from '../types/task.types';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

const draggedTask = (data: Record<string, unknown> | undefined) =>
  data?.task as Task | undefined;

export function useTaskDragAndDrop() {
  const [moveTask] = useMoveTaskMutation();
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [movingIds, setMovingIds] = useState<ReadonlySet<string>>(new Set());
  const [moveError, setMoveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: DRAG_MOUSE_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: DRAG_TOUCH_ACTIVATION }),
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

  const handlers = {
    onDragStart: ({ active }: DragStartEvent) =>
      setActiveTask(draggedTask(active.data.current) ?? null),
    onDragCancel: () => setActiveTask(null),
    onDragEnd: ({ active, over }: DragEndEvent) => {
      setActiveTask(null);
      const task = draggedTask(active.data.current);
      const status = TASK_STATUSES.find((item) => item === over?.id);
      if (task && status && status !== task.status) void move(task, status);
    },
  };

  return {
    sensors,
    handlers,
    activeTask,
    movingIds,
    moveError,
    clearMoveError: () => setMoveError(null),
  };
}
