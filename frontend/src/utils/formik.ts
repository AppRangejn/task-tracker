import type { FormikContextType } from 'formik';

export function fieldProps<Values>(
  formik: FormikContextType<Values>,
  name: keyof Values & string,
) {
  const { touched, error } = formik.getFieldMeta(name);

  return {
    ...formik.getFieldProps(name),
    error: Boolean(touched && error),
    helperText: touched ? error : undefined,
  };
}
