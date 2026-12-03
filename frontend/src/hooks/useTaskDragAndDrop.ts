import { useState } from 'react';
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type Over,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { taskQueries } from '../api/taskQueries';
import { useMoveTaskMutation } from '../api/tasksApi';
import {
  DRAG_MOUSE_ACTIVATION,
  DRAG_TOUCH_ACTIVATION,
  TASK_STATUSES,
} from '../constants';
import type { Task, TaskFilters, TaskStatus } from '../types/task.types';
import { resolveDrop, type DropOver } from '../utils/dropTarget';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { useAppStore } from './hooks';


export type DragData =
  { type: 'task'; task: Task } | { type: 'column'; status: TaskStatus };

const dataOf = (item: { data: { current?: unknown } } | null) =>
  item?.data.current as (DragData & { sortable?: unknown }) | undefined;

const toDropOver = (over: Over | null): DropOver | null => {
  const data = dataOf(over);
  if (data?.type === 'task') {
    return { kind: 'card', status: data.task.status, taskId: data.task.id };
  }
  const status = TASK_STATUSES.find((item) => item === over?.id);
  return status ? { kind: 'column', status } : null;
};

export function useTaskDragAndDrop(projectId: string, filters: TaskFilters) {
  const store = useAppStore();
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
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );


  const columnTasks = (status: TaskStatus) => {
    const { data } = taskQueries.endpoints.getColumnTasks.select({
      projectId,
      status,
      ...filters,
    })(store.getState());
    const tasks = data?.pages.flatMap((page) => page.items) ?? [];
    return [...new Map(tasks.map((task) => [task.id, task])).values()];
  };

  const move = async (
    task: Task,
    target: NonNullable<ReturnType<typeof resolveDrop>>,
  ) => {
    setMovingIds((ids) => new Set(ids).add(task.id));
    const result = await moveTask({ task, ...target });
    setMovingIds((ids) => new Set([...ids].filter((id) => id !== task.id)));
    if (result.error) {
      setMoveError(
        `Не вдалося перемістити «${task.title}»: ${getApiErrorMessage(result.error)}`,
      );
    }
  };

  const handlers = {
    onDragStart: ({ active }: DragStartEvent) => {
      const data = dataOf(active);
      setActiveTask(data?.type === 'task' ? data.task : null);
    },
    onDragCancel: () => setActiveTask(null),
    onDragEnd: ({ active, over }: DragEndEvent) => {
      setActiveTask(null);
      const data = dataOf(active);
      const target = toDropOver(over);
      if (data?.type !== 'task' || !target) return;
      const drop = resolveDrop(data.task, target, columnTasks(target.status));
      if (drop) void move(data.task, drop);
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
