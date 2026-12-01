export function getApiErrorMessage(
  error: unknown,
  fallback = 'Сталася помилка',
): string {
  if (typeof error !== 'object' || error === null) return fallback;

  if ('status' in error && error.status === 'FETCH_ERROR') {
    return 'Немає зʼєднання з сервером';
  }
  if ('message' in error) {
    const { message } = error;
    if (Array.isArray(message) && message.length > 0) {
      return message.map(String).join('; ');
    }
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
