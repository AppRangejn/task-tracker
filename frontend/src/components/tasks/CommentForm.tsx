import { Alert, Box, Button, TextField } from '@mui/material';
import { useFormik } from 'formik';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { commentSchema } from '../../validation/task.schemas';

interface Props {
  initialContent?: string;
  label: string;
  submitLabel: string;
  error?: unknown;
  onSubmit: (content: string) => Promise<boolean>;
  onCancel?: () => void;
}

export function CommentForm({
  initialContent = '',
  label,
  submitLabel,
  error,
  onSubmit,
  onCancel,
}: Props) {
  const formik = useFormik({
    initialValues: { content: initialContent },
    validationSchema: commentSchema,
    onSubmit: async ({ content }, helpers) => {
      if (await onSubmit(content.trim())) helpers.resetForm();
    },
  });

  return (
    <Box component="form" noValidate onSubmit={formik.handleSubmit}>
      {Boolean(error) && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {getApiErrorMessage(error, 'Не вдалося зберегти коментар')}
        </Alert>
      )}
      <TextField
        fullWidth
        multiline
        minRows={2}
        size="small"
        label={label}
        {...formik.getFieldProps('content')}
        error={Boolean(formik.touched.content && formik.errors.content)}
        helperText={formik.touched.content && formik.errors.content}
      />
      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
        <Button
          type="submit"
          size="small"
          variant="contained"
          loading={formik.isSubmitting}
        >
          {submitLabel}
        </Button>
        {onCancel && (
          <Button size="small" onClick={onCancel}>
            Скасувати
          </Button>
        )}
      </Box>
    </Box>
  );
}
