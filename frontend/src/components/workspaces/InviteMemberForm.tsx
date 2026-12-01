import { Box, Button, MenuItem, TextField } from '@mui/material';
import { useFormik } from 'formik';
import { useAddWorkspaceMemberMutation } from '../../api/workspacesApi';
import type { WorkspaceRole } from '../../types/workspace.types';
import { isOwner } from '../../utils/permissions';
import {
  inviteMemberSchema,
  type InviteMemberFormValues,
} from '../../validation/workspace.schemas';
import { FormError } from '../common/FormError';
import { fieldProps } from '../../utils/formik';
import { ASSIGNABLE_ROLES, WORKSPACE_ROLES } from '../../constants';

interface Props {
  workspaceId: string;
  myRole: WorkspaceRole;
}

export function InviteMemberForm({ workspaceId, myRole }: Props) {
  const [addMember, { error, reset }] = useAddWorkspaceMemberMutation();

  const formik = useFormik<InviteMemberFormValues>({
    initialValues: { email: '', role: WORKSPACE_ROLES.member },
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
      <FormError error={error} fallback={'Не вдалося додати учасника'} />
      <TextField
        fullWidth
        size="small"
        type="email"
        label="Email зареєстрованого користувача"
        {...fieldProps(formik, 'email')}
      />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          select
          size="small"
          label="Роль"
          sx={{ minWidth: 140 }}
          {...formik.getFieldProps('role')}
        >
          {ASSIGNABLE_ROLES.filter(
            (role) => role !== WORKSPACE_ROLES.admin || isOwner(myRole),
          ).map((role) => (
            <MenuItem key={role} value={role}>
              {role}
            </MenuItem>
          ))}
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
