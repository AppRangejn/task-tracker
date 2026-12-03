export interface HistoryEntry {
  taskId: string;
  changedById: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
}

type HistoryValue = string | Date | null;

export const TRACKED_FIELDS = [
  'title',
  'description',
  'status',
  'priority',
  'assigneeId',
  'deadline',
] as const;

export type TrackedField = (typeof TRACKED_FIELDS)[number];

const serialize = (value: HistoryValue): string | null =>
  value instanceof Date ? value.toISOString() : value;

export function buildHistoryEntries(
  task: { id: string } & Record<TrackedField, HistoryValue>,
  changes: Partial<Record<TrackedField, HistoryValue>>,
  changedById: string,
): HistoryEntry[] {
  return TRACKED_FIELDS.flatMap((field) => {
    const next = changes[field];
    if (next === undefined) return [];

    const oldValue = serialize(task[field]);
    const newValue = serialize(next);
    if (oldValue === newValue) return [];

    return [{ taskId: task.id, changedById, field, oldValue, newValue }];
  });
}
