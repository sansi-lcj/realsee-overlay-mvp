import type { Config } from 'drizzle-kit';

export default {
  schema: './server/src/schema.ts',
  out: './data/drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: '.dev.vars',
  },
} satisfies Config;
