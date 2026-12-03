import { Alert, Box, Button, MenuItem, TextField } from '@mui/material';
import { useState } from 'react';
import { useFormik } from 'formik';
import { useInviteMemberMutation } from '../../api/workspacesApi';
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
  const [inviteMember, { error, reset }] = useInviteMemberMutation();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const formik = useFormik<InviteMemberFormValues>({
    initialValues: { email: '', role: WORKSPACE_ROLES.member },
    validationSchema: inviteMemberSchema,
    onSubmit: async ({ email, role }, helpers) => {
      setSentTo(null);
      const result = await inviteMember({
        workspaceId,
        email: email.trim(),
        role,
      });
      if (result.data) {
        setSentTo(result.data.email);
        helpers.resetForm();
      }
    },
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={formik.handleSubmit}
      onChange={() => {
        if (error) reset();
        setSentTo(null);
      }}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      <FormError error={error} fallback="Не вдалося надіслати запрошення" />
      {sentTo && (
        <Alert severity="success" onClose={() => setSentTo(null)}>
          Запрошення надіслано на {sentTo}. Посилання дійсне 7 днів.
        </Alert>
      )}
      <TextField
        fullWidth
        size="small"
        type="email"
        label="Email"
        {...fieldProps(formik, 'email')}
        helperText={
          fieldProps(formik, 'email').helperText ??
          'Можна запросити й того, хто ще не зареєстрований'
        }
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
          Запросити
        </Button>
      </Box>
    </Box>
  );
}
