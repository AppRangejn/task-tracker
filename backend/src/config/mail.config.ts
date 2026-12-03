import { registerAs } from '@nestjs/config';
import { parsePort } from './parse-port';

export default registerAs('mail', () => {
  const host = process.env.SMTP_HOST?.trim();
  const port = process.env.SMTP_PORT;
  const from =
    process.env.MAIL_FROM ?? 'Task Tracker <no-reply@tasktracker.local>';
  const appUrl = process.env.APP_URL ?? process.env.CORS_ORIGIN?.split(',')[0];

  if (!appUrl) {
    throw new Error('APP_URL (or CORS_ORIGIN) must be defined for email links');
  }

  return {

    smtp: host
      ? {
          host,
          port: port ? parsePort('SMTP_PORT', port) : 587,
          user: process.env.SMTP_USER || undefined,
          pass: process.env.SMTP_PASS || undefined,
          secure: process.env.SMTP_SECURE === 'true',
        }
      : null,
    from,
    appUrl: appUrl.replace(/\/+$/, ''),
  };
});
