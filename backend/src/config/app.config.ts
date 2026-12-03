import { registerAs } from '@nestjs/config';
import { parsePort } from './parse-port';

export default registerAs('app', () => {
  const port = process.env.PORT;
  const nodeEnv = process.env.NODE_ENV;
  const corsOrigin = process.env.CORS_ORIGIN;
  const swaggerEnabled = process.env.SWAGGER_ENABLED;
  const trustProxy = process.env.TRUST_PROXY?.trim();
  const cookieSecure = process.env.COOKIE_SECURE;

  if (!port || !nodeEnv || !corsOrigin) {
    throw new Error('PORT, NODE_ENV, and CORS_ORIGIN must be defined in .env');
  }
  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, production, or test');
  }
  if (swaggerEnabled && !['true', 'false'].includes(swaggerEnabled)) {
    throw new Error('SWAGGER_ENABLED must be true or false');
  }
  if (cookieSecure && !['true', 'false'].includes(cookieSecure)) {
    throw new Error('COOKIE_SECURE must be true or false');
  }

  return {
    port: parsePort('PORT', port),
    nodeEnv,
    corsOrigin: corsOrigin
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    swaggerEnabled: swaggerEnabled
      ? swaggerEnabled === 'true'
      : nodeEnv !== 'production',
    trustProxy: parseTrustProxy(trustProxy),

    cookieSecure: cookieSecure
      ? cookieSecure === 'true'
      : nodeEnv === 'production',
  };
});

function parseTrustProxy(value: string | undefined): boolean | number | string {
  if (!value || value === 'false') return false;
  if (value === 'true') return true;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}
