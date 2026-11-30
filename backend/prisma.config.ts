import dotenv from 'dotenv';
import { defineConfig, env } from 'prisma/config';

dotenv.config({ override: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'npx prisma generate && npm run build && node dist/prisma/seed.js',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
