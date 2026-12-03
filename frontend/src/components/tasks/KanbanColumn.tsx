import { useDndContext, useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Box, Button, Paper, Skeleton, Typography } from '@mui/material';
import {
  KANBAN_COLUMN_MIN_HEIGHT,
  STATUS_LABELS,
  TASK_SKELETON_HEIGHT,
} from '../../constants';
import { useColumnTasks } from '../../hooks/useColumnTasks';
import type { DragData } from '../../hooks/useTaskDragAndDrop';
import type { TaskFilters, TaskStatus } from '../../types/task.types';
import { QueryError } from '../common/QueryError';
import { ColumnHeader } from './ColumnHeader';
import { TaskCard } from './TaskCard';

interface Props {
  projectId: string;
  status: TaskStatus;
  filters: TaskFilters;
  movingIds: ReadonlySet<string>;
  onOpen: (taskId: string) => void;
  onCreate: (status: TaskStatus) => void;
}

export function KanbanColumn({
  projectId,
  status,
  filters,
  movingIds,
  onOpen,
  onCreate,
}: Props) {
  const { setNodeRef, isOver: isOverColumn } = useDroppable({
    id: status,
    data: { type: 'column', status } satisfies DragData,
  });
  const { over } = useDndContext();
  const overData = over?.data.current as DragData | undefined;

  const isOver =
    isOverColumn ||
    (overData?.type === 'task' && overData.task.status === status);
  const column = useColumnTasks({ projectId, status, ...filters });
  const filtered = Boolean(
    filters.assigneeId || filters.priority || filters.search,
  );

  return (
    <Paper
      ref={setNodeRef}
      component="section"
      aria-label={STATUS_LABELS[status]}
      variant="outlined"
      sx={{
        p: 1.5,
        minHeight: KANBAN_COLUMN_MIN_HEIGHT,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        bgcolor: isOver ? 'action.selected' : 'action.hover',
        borderColor: isOver ? 'primary.main' : 'divider',
        borderStyle: isOver ? 'dashed' : 'solid',
      }}
    >
      <ColumnHeader
        status={status}
        total={column.total}
        onCreate={() => onCreate(status)}
      />

      {Boolean(column.error) && (
        <QueryError
          error={column.error}
          fallback="Не вдалося завантажити задачі"
          onRetry={() => void column.refetch()}
        />
      )}

      {!column.isLoaded && !column.error && (
        <Box aria-busy="true">
          <Skeleton
            variant="rounded"
            height={TASK_SKELETON_HEIGHT}
            sx={{ mb: 1 }}
          />
          <Skeleton variant="rounded" height={TASK_SKELETON_HEIGHT} />
        </Box>
      )}

      {column.isLoaded && column.tasks.length === 0 && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ textAlign: 'center', py: 3 }}
        >
          {filtered ? 'Немає задач за фільтрами' : 'Задач немає'}
        </Typography>
      )}

      <SortableContext
        id={status}
        items={column.tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        {column.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            disabled={movingIds.has(task.id)}
            onOpen={onOpen}
          />
        ))}
      </SortableContext>

      {column.hasNextPage && (
        <Button
          size="small"
          loading={column.isFetchingNextPage}
          disabled={column.isFetching}
          onClick={() => void column.fetchNextPage()}
        >
          Показати ще
        </Button>
      )}
    </Paper>
  );
}
