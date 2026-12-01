import * as Yup from 'yup';
import type { AssignableRole } from '../types/workspace.types';
import { emailRule, nameRule } from './rules';

export const workspaceSchema = Yup.object({
  name: nameRule(60, 'Назва обовʼязкова'),
});

export const inviteMemberSchema = Yup.object({
  email: emailRule,
  role: Yup.string<AssignableRole>().oneOf(['ADMIN', 'MEMBER']).required(),
});

export type WorkspaceFormValues = Yup.InferType<typeof workspaceSchema>;
export type InviteMemberFormValues = Yup.InferType<typeof inviteMemberSchema>;
