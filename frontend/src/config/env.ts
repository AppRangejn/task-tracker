import { DEFAULT_API_URL } from '../constants';

export const env = {
  apiUrl: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
  wsUrl: import.meta.env.VITE_WS_URL || window.location.origin,
} as const;
