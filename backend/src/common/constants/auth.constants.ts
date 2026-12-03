export const BCRYPT_ROUNDS = 10;
export const JWT_ALGORITHM = 'HS256';
export const JWT_SECRET_MIN_LENGTH = 32;
export const REFRESH_TOKEN_KEY_PREFIX = 'refresh_family';
export const MIN_REDIS_TTL_SECONDS = 1;

export const JWT_PLACEHOLDER_MARKERS = [
  'replace-with',
  'change-me',
  'local-dev-',
] as const;


export const REFRESH_COOKIE = 'refresh_token';

export const CSRF_HEADER = 'x-csrf-protection';
