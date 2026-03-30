// Cloudflare Workers API Entry Point
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { drizzle } from 'drizzle-orm/d1';

import tenantAuth from './middleware/tenantAuth';
import domainRouter from './middleware/domainRouter';
import tenantAuthRoutes from './routes/tenant';
import tenantSpacesRoutes from './routes/spaces';
import tenantSkinsRoutes from './routes/skins';
import tenantTagsRoutes from './routes/tags';
import tenantMenuRoutes from './routes/menu';
import tenantMediaRoutes from './routes/media';
import tenantAnalyticsRoutes from './routes/analytics';
import tenantPublicRoutes from './routes/public';
import tenantUsersRoutes from './routes/users';
import tenantDomainsRoutes from './routes/domains';
import tenantStorageRoutes from './routes/storage';
import tenantBandwidthRoutes from './routes/bandwidth';

export interface Env {
  DB: D1Database;
  R2_BUCKET: R2Bucket;
  KV: KVNamespace;
  REALSEE_AK?: string;
  REALSEE_SK?: string;
  JWT_SECRET?: string;
  APP_URL?: string;
  PLATFORM_DOMAIN?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ZONE_ID?: string;
}

const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use('*', logger());
app.use('*', cors({ origin: (o) => o, credentials: true }));

// Attach DB to all requests
app.use('*', async (c, next) => {
  c.set('db', drizzle(c.env.DB));
  await next();
});

// Health check
app.get('/health', (c) => c.json({
  status: 'ok',
  ts: Date.now(),
  env: c.env.PLATFORM_DOMAIN || 'local',
}));

// Domain-based tenant resolution (for custom domains & subdomains)
// NOTE: This runs on all routes and sets resolvedTenant context
app.use('*', domainRouter);

// Public tenant auth routes (no auth required)
app.route('/tenant', tenantAuthRoutes);

// Public viewer routes (tenant identified by subdomain/custom domain)
app.route('/view', tenantPublicRoutes);

// Protected API routes (auth required via X-Tenant-Token)
app.use('/api/*', tenantAuth);

app.route('/api/spaces', tenantSpacesRoutes);
app.route('/api/skins', tenantSkinsRoutes);
app.route('/api/tags', tenantTagsRoutes);
app.route('/api/menu', tenantMenuRoutes);
app.route('/api/media', tenantMediaRoutes);
app.route('/api/analytics', tenantAnalyticsRoutes);
app.route('/api/tenant', tenantPublicRoutes); // /api/tenant/:slug/spaces/:id (admin view)
app.route('/api/users', tenantUsersRoutes);
app.route('/api/domains', tenantDomainsRoutes);
app.route('/api/storage', tenantStorageRoutes);
app.route('/api/bandwidth', tenantBandwidthRoutes);

export default app;
