import { useEffect } from 'react';
import { APP_NAME, TITLE_SEPARATOR } from '../constants';

type Title = string | null | undefined | false;

export const formatDocumentTitle = (title?: Title) =>
  title ? `${title}${TITLE_SEPARATOR}${APP_NAME}` : APP_NAME;

export function useDocumentTitle(title?: Title): void {
  useEffect(() => {
    document.title = formatDocumentTitle(title);
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
