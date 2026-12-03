import { STORAGE_KEYS } from '../constants';

export const sessionHint = {
  isSet: (): boolean => localStorage.getItem(STORAGE_KEYS.sessionHint) === '1',
  set: (): void => localStorage.setItem(STORAGE_KEYS.sessionHint, '1'),
  clear: (): void => {
    localStorage.removeItem(STORAGE_KEYS.sessionHint);
    localStorage.removeItem(STORAGE_KEYS.legacyRefreshToken);
  },
};
