import { Box, Button, TextField } from '@mui/material';
import { useFormik } from 'formik';
import { commentSchema } from '../../validation/task.schemas';
import { FormError } from '../common/FormError';
import { fieldProps } from '../../utils/formik';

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
      <FormError error={error} fallback={'Не вдалося зберегти коментар'} />
      <TextField
        fullWidth
        multiline
        minRows={2}
        size="small"
        label={label}
        {...fieldProps(formik, 'content')}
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
