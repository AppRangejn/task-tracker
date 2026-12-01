import { STORAGE_KEYS } from '../constants';

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(STORAGE_KEYS.refreshToken),
  set: (token: string): void =>
    localStorage.setItem(STORAGE_KEYS.refreshToken, token),
  clear: (): void => localStorage.removeItem(STORAGE_KEYS.refreshToken),
};
