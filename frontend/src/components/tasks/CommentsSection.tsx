import { Box, Skeleton, Typography } from '@mui/material';
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  useGetCommentsQuery,
} from '../../api/tasksApi';
import { useAppSelector } from '../../hooks/hooks';
import type { Task, TaskComment } from '../../types/task.types';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { QueryError } from '../common/QueryError';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';
import { useConfirmation } from '../../hooks/useConfirmation';

export function CommentsSection({ task }: { task: Task }) {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const {
    currentData: comments,
    error,
    refetch,
  } = useGetCommentsQuery(task.id);
  const [addComment, addState] = useAddCommentMutation();
  const [deleteComment, deleteState] = useDeleteCommentMutation();
  const deletion = useConfirmation<TaskComment>({
    action: ({ id }) => deleteComment({ task, commentId: id }),
    reset: deleteState.reset,
  });

  return (
    <Box component="section">
      <Typography variant="h6" component="h3" gutterBottom>
        Коментарі
      </Typography>

      {Boolean(error) && (
        <QueryError
          error={error}
          fallback="Не вдалося завантажити коментарі"
          onRetry={() => void refetch()}
        />
      )}
      {!comments && !error && <Skeleton variant="rounded" height={56} />}
      {comments?.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Коментарів ще немає
        </Typography>
      )}

      <Box
        component="ul"
        sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        {comments?.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            isOwn={comment.authorId === userId}
            onDelete={deletion.request}
          />
        ))}
      </Box>

      <CommentForm
        label="Новий коментар"
        submitLabel="Додати коментар"
        error={addState.error}
        onSubmit={async (content) => {
          const result = await addComment({ task, content });
          return !result.error;
        }}
      />

      <ConfirmDialog
        open={deletion.isOpen}
        title="Видалити коментар?"
        message="Дію не можна скасувати."
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={deletion.confirm}
        onClose={deletion.cancel}
      />
    </Box>
  );
}
