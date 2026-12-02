import * as Yup from 'yup';
import { FIELD_LIMITS } from '../constants';

export const maxLength = (max: number) => `Максимум ${max} символів`;
const minLength = (min: number) => `Мінімум ${min} символів`;

export const emailRule = Yup.string()
  .trim()
  .email('Некоректний email')
  .max(FIELD_LIMITS.emailMax, maxLength(FIELD_LIMITS.emailMax))
  .required('Email обовʼязковий');

export const passwordRule = Yup.string()
  .min(FIELD_LIMITS.passwordMin, minLength(FIELD_LIMITS.passwordMin))
  .max(FIELD_LIMITS.passwordMax, maxLength(FIELD_LIMITS.passwordMax))
  .required('Пароль обовʼязковий');

const utf8 = new TextEncoder();


export const newPasswordRule = passwordRule.test(
  'max-bytes',
  'Пароль задовгий: до 72 байтів (кирилична літера займає 2)',
  (value) =>
    !value || utf8.encode(value).length <= FIELD_LIMITS.passwordMaxBytes,
);

export const nameRule = (max: number, requiredMessage: string) =>
  Yup.string()
    .trim()
    .min(FIELD_LIMITS.nameMin, `Мінімум ${FIELD_LIMITS.nameMin} символи`)
    .max(max, maxLength(max))
    .required(requiredMessage);
