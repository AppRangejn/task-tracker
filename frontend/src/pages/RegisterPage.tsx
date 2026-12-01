import { TextField } from '@mui/material';
import { useFormik } from 'formik';
import { useRegisterMutation } from '../api/authApi';
import { AuthLayout } from '../components/auth/AuthLayout';
import { ROUTES } from '../constants';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { fieldProps } from '../utils/formik';
import { registerSchema } from '../validation/auth.schemas';

export function RegisterPage() {
  useDocumentTitle('Реєстрація');
  const [register, { isLoading, error }] = useRegisterMutation();

  const formik = useFormik({
    initialValues: { name: '', email: '', password: '' },
    validationSchema: registerSchema,
    onSubmit: async ({ name, email, password }) => {
      await register({ name: name.trim(), email: email.trim(), password });
    },
  });

  return (
    <AuthLayout
      title="Реєстрація"
      error={error}
      errorFallback="Не вдалося зареєструватися"
      submitLabel="Зареєструватися"
      isLoading={isLoading}
      onSubmit={formik.handleSubmit}
      footer={{
        text: 'Вже є акаунт?',
        linkLabel: 'Увійти',
        to: ROUTES.login,
      }}
    >
      <TextField
        fullWidth
        margin="normal"
        label="Ім'я"
        autoComplete="name"
        {...fieldProps(formik, 'name')}
      />
      <TextField
        fullWidth
        margin="normal"
        type="email"
        label="Email"
        autoComplete="email"
        {...fieldProps(formik, 'email')}
      />
      <TextField
        fullWidth
        margin="normal"
        type="password"
        label="Пароль"
        autoComplete="new-password"
        {...fieldProps(formik, 'password')}
      />
    </AuthLayout>
  );
}
