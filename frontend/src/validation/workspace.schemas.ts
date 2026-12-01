import * as Yup from 'yup';
import type { AssignableRole } from '../types/workspace.types';
import { emailRule, nameRule } from './rules';
import { ASSIGNABLE_ROLES, FIELD_LIMITS } from '../constants';

export const workspaceSchema = Yup.object({
  name: nameRule(FIELD_LIMITS.workspaceNameMax, 'Назва обовʼязкова'),
});

export const inviteMemberSchema = Yup.object({
  email: emailRule,
  role: Yup.string<AssignableRole>().oneOf(ASSIGNABLE_ROLES).required(),
});

export type WorkspaceFormValues = Yup.InferType<typeof workspaceSchema>;
export type InviteMemberFormValues = Yup.InferType<typeof inviteMemberSchema>;
