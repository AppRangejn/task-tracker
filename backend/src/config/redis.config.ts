import { registerAs } from '@nestjs/config';
import { parsePort } from './parse-port';

export default registerAs('redis', () => {
  const host = process.env.REDIS_HOST;
  const port = process.env.REDIS_PORT;

  if (!host || !port) {
    throw new Error('REDIS_HOST and REDIS_PORT must be defined in .env');
  }

  return {
    host,
    port: parsePort('REDIS_PORT', port),
  };
});
