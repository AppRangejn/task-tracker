import { registerAs } from '@nestjs/config';
import { parsePort } from './parse-port';

export default registerAs('app', () => {
  const port = process.env.PORT;
  const nodeEnv = process.env.NODE_ENV;
  const corsOrigin = process.env.CORS_ORIGIN;

  if (!port || !nodeEnv || !corsOrigin) {
    throw new Error('PORT, NODE_ENV, and CORS_ORIGIN must be defined in .env');
  }
  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, production, or test');
  }

  return {
    port: parsePort('PORT', port),
    nodeEnv,
    corsOrigin,
  };
});
