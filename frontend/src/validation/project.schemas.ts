import * as Yup from 'yup';
import { FIELD_LIMITS } from '../constants';
import { maxLength, nameRule } from './rules';

export const projectSchema = Yup.object({
  name: nameRule(FIELD_LIMITS.projectNameMax, 'Назва обовʼязкова'),
  description: Yup.string()
    .trim()
    .max(
      FIELD_LIMITS.projectDescriptionMax,
      maxLength(FIELD_LIMITS.projectDescriptionMax),
    )
    .default(''),
});

export type ProjectFormValues = Yup.InferType<typeof projectSchema>;
