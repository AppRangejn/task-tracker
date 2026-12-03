import type { Task, TaskStatus } from '../types/task.types';

export type DropOver =
  | { kind: 'card'; status: TaskStatus; taskId: string }
  | { kind: 'column'; status: TaskStatus };

export interface DropTarget {
  status: TaskStatus;

  above?: Task;

  below?: Task;
}


export function resolveDrop(
  active: Task,
  over: DropOver,
  targetTasks: readonly Task[],
): DropTarget | null {
  const sameColumn = over.status === active.status;
  const others = targetTasks.filter((task) => task.id !== active.id);

  let index: number;
  if (over.kind === 'column') {
    if (sameColumn) return null;
    index = others.length;
  } else if (over.taskId === active.id) {
    return null;
  } else {
    const overIndex = others.findIndex((task) => task.id === over.taskId);
    if (overIndex === -1) return null;
    const activeIndex = targetTasks.findIndex((task) => task.id === active.id);

    index =
      sameColumn && activeIndex !== -1 && activeIndex <= overIndex
        ? overIndex + 1
        : overIndex;
  }

  const above = others[index - 1];
  const below = others[index];
  if (sameColumn) {
    const current = targetTasks.findIndex((task) => task.id === active.id);
    const unchanged =
      targetTasks[current - 1]?.id === above?.id &&
      targetTasks[current + 1]?.id === below?.id;
    if (unchanged) return null;
  }
  return { status: over.status, above, below };
}
