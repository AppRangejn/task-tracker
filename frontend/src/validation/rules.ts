import * as Yup from 'yup';

export const emailRule = Yup.string()
  .trim()
  .email('Некоректний email')
  .max(254, 'Максимум 254 символи')
  .required('Email обовʼязковий');

export const passwordRule = Yup.string()
  .min(8, 'Мінімум 8 символів')
  .max(72, 'Максимум 72 символи')
  .required('Пароль обовʼязковий');

export const nameRule = (max: number, requiredMessage: string) =>
  Yup.string()
    .trim()
    .min(2, 'Мінімум 2 символи')
    .max(max, `Максимум ${max} символів`)
    .required(requiredMessage);
