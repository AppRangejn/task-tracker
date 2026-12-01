import { useDroppable } from '@dnd-kit/core';
import AddIcon from '@mui/icons-material/Add';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material';
import { useGetColumnTasksInfiniteQuery } from '../../api/tasksApi';
import type { TaskFilters, TaskStatus } from '../../types/task.types';
import { STATUS_LABELS } from '../../utils/taskFormat';
import { QueryError } from '../common/QueryError';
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
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const {
    currentData: data,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetching,
  } = useGetColumnTasksInfiniteQuery(
    { projectId, status, ...filters },
    { refetchOnFocus: false },
  );

  const tasks = [
    ...new Map(
      data?.pages.flatMap((page) => page.items).map((task) => [task.id, task]),
    ).values(),
  ];
  const total = data?.pages.at(-1)?.meta.total;
  const filtered = Boolean(filters.assigneeId || filters.priority);

  return (
    <Paper
      ref={setNodeRef}
      component="section"
      aria-label={STATUS_LABELS[status]}
      variant="outlined"
      sx={{
        p: 1.5,
        minHeight: 240,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        bgcolor: isOver ? 'action.selected' : 'action.hover',
        borderColor: isOver ? 'primary.main' : 'divider',
        borderStyle: isOver ? 'dashed' : 'solid',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {STATUS_LABELS[status]}
        </Typography>
        {total !== undefined && <Chip size="small" label={total} />}
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="Додати задачу">
          <IconButton
            size="small"
            aria-label={`Додати задачу в ${STATUS_LABELS[status]}`}
            onClick={() => onCreate(status)}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {Boolean(error) && (
        <QueryError
          error={error}
          fallback="Не вдалося завантажити задачі"
          onRetry={() => void refetch()}
        />
      )}

      {!data && !error && (
        <Box aria-busy="true">
          <Skeleton variant="rounded" height={88} sx={{ mb: 1 }} />
          <Skeleton variant="rounded" height={88} />
        </Box>
      )}

      {data && tasks.length === 0 && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ textAlign: 'center', py: 3 }}
        >
          {filtered ? 'Немає задач за фільтрами' : 'Задач немає'}
        </Typography>
      )}

      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          disabled={movingIds.has(task.id)}
          onOpen={onOpen}
        />
      ))}

      {hasNextPage && (
        <Button
          size="small"
          loading={isFetchingNextPage}
          disabled={isFetching}
          onClick={() => void fetchNextPage()}
        >
          Показати ще
        </Button>
      )}
    </Paper>
  );
}
