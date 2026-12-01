import { TextField } from '@mui/material';
import { useFormik } from 'formik';
import { useLoginMutation } from '../api/authApi';
import { AuthLayout } from '../components/auth/AuthLayout';
import { ROUTES } from '../constants';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { fieldProps } from '../utils/formik';
import { loginSchema } from '../validation/auth.schemas';

export function LoginPage() {
  useDocumentTitle('Вхід');
  const [login, { isLoading, error }] = useLoginMutation();

  const formik = useFormik({
    initialValues: { email: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async ({ email, password }) => {
      await login({ email: email.trim(), password });
    },
  });

  return (
    <AuthLayout
      title="Вхід у Task Tracker"
      error={error}
      errorFallback="Невірний email або пароль"
      submitLabel="Увійти"
      isLoading={isLoading}
      onSubmit={formik.handleSubmit}
      footer={{
        text: 'Немає акаунту?',
        linkLabel: 'Зареєструватися',
        to: ROUTES.register,
      }}
    >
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
        autoComplete="current-password"
        {...fieldProps(formik, 'password')}
      />
    </AuthLayout>
  );
}
