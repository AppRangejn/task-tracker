import * as Yup from 'yup';
import { nameRule } from './rules';

export const projectSchema = Yup.object({
  name: nameRule(80, 'Назва обовʼязкова'),
  description: Yup.string()
    .trim()
    .max(500, 'Максимум 500 символів')
    .default(''),
});

export type ProjectFormValues = Yup.InferType<typeof projectSchema>;
