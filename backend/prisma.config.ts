import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // The seed is compiled together with the app (src/database/seed.ts),
    // so it runs the same way locally (after `npm run build`) and in Docker.
    seed: 'node dist/database/seed.js',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
