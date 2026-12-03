import { Box, Button, Skeleton, Typography } from '@mui/material';
import { useGetTaskHistoryInfiniteQuery } from '../../api/tasksApi';
import { STATUS_LABELS } from '../../constants';
import type { TaskStatus } from '../../types/task.types';
import { formatDateTime } from '../../utils/taskFormat';
import { QueryError } from '../common/QueryError';

const label = (value: string | null) =>
  value ? (STATUS_LABELS[value as TaskStatus] ?? value) : '—';


export function StatusHistory({ taskId }: { taskId: string }) {
  const query = useGetTaskHistoryInfiniteQuery({ taskId, field: 'status' });
  const changes = query.currentData?.pages.flatMap((page) => page.items);

  return (
    <Box component="section" aria-label="Історія статусів">
      <Typography variant="h6" component="h3" gutterBottom>
        Історія статусів
      </Typography>
      {Boolean(query.error) && (
        <QueryError
          error={query.error}
          fallback="Не вдалося завантажити історію"
          onRetry={() => void query.refetch()}
        />
      )}
      {!changes && !query.error && <Skeleton height={48} />}
      {changes?.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Статус ще не змінювався
        </Typography>
      )}
      <Box component="ul" sx={{ p: 0, m: 0 }}>
        {changes?.map((item) => (
          <Box component="li" key={item.id} sx={{ listStyle: 'none', mb: 1 }}>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              <strong>{item.changedBy.name}</strong>: {label(item.oldValue)} →{' '}
              {label(item.newValue)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatDateTime(item.createdAt)}
            </Typography>
          </Box>
        ))}
      </Box>
      {query.hasNextPage && (
        <Button
          size="small"
          loading={query.isFetchingNextPage}
          disabled={query.isFetching}
          onClick={() => void query.fetchNextPage()}
        >
          Показати ще
        </Button>
      )}
    </Box>
  );
}
