import { Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ROUTES } from '../constants';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Сторінку не знайдено');

  return (
    <EmptyState
      title="Сторінку не знайдено"
      description="Можливо, посилання застаріле або містить помилку."
      action={
        <Button variant="contained" component={Link} to={ROUTES.workspaces}>
          До робочих просторів
        </Button>
      }
    />
  );
}
