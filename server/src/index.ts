// Server entry point
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { etag } from 'hono/etag';
import { secureHeaders } from 'hono/secure-headers';
import { drizzle } from 'drizzle-orm/d1';
import { nanoid } from 'nanoid';

import authRoutes from './routes/auth';
import spacesRoutes from './routes/spaces';
import skinsRoutes from './routes/skins';
import tagsRoutes from './routes/tags';
import menuRoutes from './routes/menu';
import mediaRoutes from './routes/media';
import analyticsRoutes from './routes/analytics';
import publicRoutes from './routes/public';
import realseeRoutes from './routes/realsee';
import { type AppContext } from './types';

export interface Env {
  DB: D1Database;
  R2_BUCKET: R2Bucket;
  KV: KVNamespace;
  REALSEE_AK?: string;
  REALSEE_SK?: string;
  JWT_SECRET?: string;
}

const app = new Hono<{ Bindings: Env }>();

// Middleware
app.use('*', logger());
app.use('*', cors({
  origin: (origin) => origin,
  credentials: true,
}));
app.use('*', etag());
app.use('*', secureHeaders());

// Database helper - attaches to context
app.use('*', async (c, next) => {
  const db = drizzle(c.env.DB);
  c.set('db', db);
  await next();
});

// Health check
app.get('/health', (c) => c.json({ status: 'ok', ts: Date.now() }));

// Mount routes
app.route('/auth', authRoutes);
app.route('/spaces', spacesRoutes);
app.route('/skins', skinsRoutes);
app.route('/tags', tagsRoutes);
app.route('/menu', menuRoutes);
app.route('/media', mediaRoutes);
app.route('/analytics', analyticsRoutes);
app.route('/public', publicRoutes);
app.route('/realsee', realseeRoutes);

export default app;
