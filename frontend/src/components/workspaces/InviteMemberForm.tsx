import { Alert, Box, Button, MenuItem, TextField } from '@mui/material';
import { useFormik } from 'formik';
import { useAddWorkspaceMemberMutation } from '../../api/workspacesApi';
import type { WorkspaceRole } from '../../types/workspace.types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { isOwner } from '../../utils/permissions';
import {
  inviteMemberSchema,
  type InviteMemberFormValues,
} from '../../validation/workspace.schemas';

interface Props {
  workspaceId: string;
  myRole: WorkspaceRole;
}

export function InviteMemberForm({ workspaceId, myRole }: Props) {
  const [addMember, { error, reset }] = useAddWorkspaceMemberMutation();

  const formik = useFormik<InviteMemberFormValues>({
    initialValues: { email: '', role: 'MEMBER' },
    validationSchema: inviteMemberSchema,
    onSubmit: async ({ email, role }, helpers) => {
      const result = await addMember({
        workspaceId,
        email: email.trim(),
        role,
      });
      if (result.data) helpers.resetForm();
    },
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={formik.handleSubmit}
      onChange={() => {
        if (error) reset();
      }}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      {Boolean(error) && (
        <Alert severity="error">
          {getApiErrorMessage(error, 'Не вдалося додати учасника')}
        </Alert>
      )}
      <TextField
        fullWidth
        size="small"
        type="email"
        label="Email зареєстрованого користувача"
        {...formik.getFieldProps('email')}
        error={formik.touched.email && Boolean(formik.errors.email)}
        helperText={formik.touched.email && formik.errors.email}
      />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          select
          size="small"
          label="Роль"
          sx={{ minWidth: 140 }}
          {...formik.getFieldProps('role')}
        >
          <MenuItem value="MEMBER">MEMBER</MenuItem>
          {isOwner(myRole) && <MenuItem value="ADMIN">ADMIN</MenuItem>}
        </TextField>
        <Button
          type="submit"
          variant="contained"
          loading={formik.isSubmitting}
          sx={{ flexGrow: 1 }}
        >
          Додати
        </Button>
      </Box>
    </Box>
  );
}
