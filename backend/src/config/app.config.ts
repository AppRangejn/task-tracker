import { registerAs } from '@nestjs/config';

export default registerAs('app', () => {
  const port = process.env.PORT;
  const nodeEnv = process.env.NODE_ENV;
  const corsOrigin = process.env.CORS_ORIGIN;

  if (!port || !nodeEnv || !corsOrigin) {
    throw new Error('PORT, NODE_ENV, and CORS_ORIGIN must be defined in .env');
  }

  return {
    port: parseInt(port, 10),
    nodeEnv,
    corsOrigin,
  };
});