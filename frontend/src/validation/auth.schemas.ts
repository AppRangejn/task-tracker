import * as Yup from 'yup';
import type { LoginRequest, RegisterRequest } from '../types/auth';
import { emailRule, nameRule, newPasswordRule, passwordRule } from './rules';
import { FIELD_LIMITS } from '../constants';

export const loginSchema: Yup.ObjectSchema<LoginRequest> = Yup.object({
  email: emailRule,
  password: passwordRule,
});

export const registerSchema: Yup.ObjectSchema<RegisterRequest> = Yup.object({
  name: nameRule(FIELD_LIMITS.userNameMax, 'Імʼя обовʼязкове'),
  email: emailRule,
  password: newPasswordRule,
});
