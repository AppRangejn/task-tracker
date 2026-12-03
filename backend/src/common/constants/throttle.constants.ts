const WINDOW_MS = 60_000;

export const THROTTLE = {
  global: { ttl: WINDOW_MS, limit: 60 },
  credentials: { ttl: WINDOW_MS, limit: 5 },
  refresh: { ttl: WINDOW_MS, limit: 20 },
} as const;

export const THROTTLE_KEY_PREFIX = 'throttle';
