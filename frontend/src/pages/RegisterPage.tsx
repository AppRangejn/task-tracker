import {
  Alert,
  Box,
  Button,
  Container,
  Link,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { useFormik } from 'formik';
import { Link as RouterLink } from 'react-router-dom';
import { useRegisterMutation } from '../api/authApi';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { registerSchema } from '../validation/auth.schemas';

export function RegisterPage() {
  const [registerUser, { isLoading, error }] = useRegisterMutation();

  const formik = useFormik({
    initialValues: {
      name: '',
      email: '',
      password: '',
    },
    validationSchema: registerSchema,
    onSubmit: async (values) => {
      await registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    },
  });

  return (
    <Container maxWidth="xs">
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography
            variant="h5"
            sx={{ fontWeight: 600, mb: 3, textAlign: 'center' }}
          >
            Реєстрація
          </Typography>

          {Boolean(error) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {getApiErrorMessage(error, 'Не вдалося зареєструватися')}
            </Alert>
          )}

          <Box component="form" onSubmit={formik.handleSubmit} noValidate>
            <TextField
              fullWidth
              margin="normal"
              id="name"
              name="name"
              label="Ім'я"
              autoComplete="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            <TextField
              fullWidth
              margin="normal"
              id="email"
              name="email"
              label="Email"
              autoComplete="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.email && Boolean(formik.errors.email)}
              helperText={formik.touched.email && formik.errors.email}
            />

            <TextField
              fullWidth
              margin="normal"
              id="password"
              name="password"
              label="Пароль"
              type="password"
              autoComplete="new-password"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={formik.touched.password && formik.errors.password}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={isLoading}
              sx={{ mt: 3, mb: 2 }}
            >
              {isLoading ? 'Створення...' : 'Зареєструватися'}
            </Button>

            <Typography variant="body2" align="center">
              Вже є акаунт?{' '}
              <Link component={RouterLink} to="/login">
                Увійти
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
