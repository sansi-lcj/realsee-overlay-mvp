import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type { HonoContext } from 'hono';
import type { Context } from 'hono';

export interface AppContext extends Context {
  db: DrizzleD1Database<Record<string, unknown>>;
  env: {
    DB: D1Database;
    R2_BUCKET: R2Bucket;
    KV: KVNamespace;
    REALSEE_AK?: string;
    REALSEE_SK?: string;
    JWT_SECRET?: string;
  };
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}
