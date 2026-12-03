export const REDIS_COMMAND_TIMEOUT_MS = 2_000;
export const REDIS_MAX_RETRIES_PER_REQUEST = 1;
export const DB_CONNECTION_TIMEOUT_MS = 3_000;


export const MAIL_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 5_000 },
  removeOnComplete: 1_000,
  removeOnFail: 5_000,
} as const;
