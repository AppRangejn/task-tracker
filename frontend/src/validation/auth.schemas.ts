import * as Yup from 'yup';
import type { LoginRequest, RegisterRequest } from '../types/auth';
import { emailRule, nameRule, passwordRule } from './rules';

export const loginSchema: Yup.ObjectSchema<LoginRequest> = Yup.object({
  email: emailRule,
  password: passwordRule,
});

export const registerSchema: Yup.ObjectSchema<RegisterRequest> = Yup.object({
  name: nameRule(50, 'Імʼя обовʼязкове'),
  email: emailRule,
  password: passwordRule,
});
