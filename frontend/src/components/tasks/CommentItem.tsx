import { useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import { Box, IconButton, Typography } from '@mui/material';
import { useUpdateCommentMutation } from '../../api/tasksApi';
import type { TaskComment } from '../../types/task.types';
import { formatDateTime } from '../../utils/taskFormat';
import { CommentForm } from './CommentForm';

interface Props {
  comment: TaskComment;
  isOwn: boolean;
  onDelete: (comment: TaskComment) => void;
}

export function CommentItem({ comment, isOwn, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [updateComment, updateState] = useUpdateCommentMutation();

  const close = () => {
    setEditing(false);
    updateState.reset();
  };

  return (
    <Box component="li" sx={{ listStyle: 'none' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            component="span"
            sx={{ display: 'block', overflowWrap: 'anywhere' }}
          >
            {comment.author.name}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', whiteSpace: 'nowrap' }}
          >
            {formatDateTime(comment.createdAt)}
            {comment.updatedAt !== comment.createdAt && ' (змінено)'}
          </Typography>
        </Box>
        {isOwn && !editing && (
          <>
            <IconButton
              size="small"
              aria-label="Редагувати коментар"
              onClick={() => setEditing(true)}
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              aria-label="Видалити коментар"
              onClick={() => onDelete(comment)}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </>
        )}
      </Box>

      {editing ? (
        <CommentForm
          initialContent={comment.content}
          label="Редагування коментаря"
          submitLabel="Зберегти"
          error={updateState.error}
          onCancel={close}
          onSubmit={async (content) => {
            const result = await updateComment({
              taskId: comment.taskId,
              commentId: comment.id,
              content,
            });
            if (result.data) close();
            return false;
          }}
        />
      ) : (
        <Typography
          variant="body2"
          sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
        >
          {comment.content}
        </Typography>
      )}
    </Box>
  );
}
