export const REFRESH_TOKEN_KEY = 'refreshToken';

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(REFRESH_TOKEN_KEY),
};
