import type { ComponentProps, ReactNode } from 'react';
import { Box, Button, Container, Link, Paper, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { FormError } from '../common/FormError';

interface Props {
  title: string;
  error: unknown;
  errorFallback: string;
  submitLabel: string;
  isLoading: boolean;
  onSubmit: ComponentProps<'form'>['onSubmit'];
  footer: { text: string; linkLabel: string; to: string };
  children: ReactNode;
}

export function AuthLayout({
  title,
  error,
  errorFallback,
  submitLabel,
  isLoading,
  onSubmit,
  footer,
  children,
}: Props) {

  const state: unknown = useLocation().state;
  return (
    <Container maxWidth="xs">
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography
            variant="h5"
            component="h1"
            sx={{ fontWeight: 600, mb: 3, textAlign: 'center' }}
          >
            {title}
          </Typography>
          <FormError error={error} fallback={errorFallback} />
          <Box component="form" onSubmit={onSubmit} noValidate>
            {children}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              loading={isLoading}
              sx={{ mt: 3, mb: 2 }}
            >
              {submitLabel}
            </Button>
            <Typography variant="body2" align="center">
              {footer.text}{' '}
              <Link component={RouterLink} to={footer.to} state={state}>
                {footer.linkLabel}
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
