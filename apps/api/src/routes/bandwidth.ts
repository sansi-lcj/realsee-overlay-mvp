import { Hono } from 'hono';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { visits, spaces, tenants } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

// Bandwidth is tracked via visit records (bandwidth_bytes per visit)
// In production: track actual HTTP transfer bytes via Workers

// GET /api/bandwidth - get bandwidth usage
app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { period = 'current' } = c.req.query();

  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);

  // Calculate period bounds
  const now = new Date();
  let start: Date;
  let end = now;

  if (period === 'current') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (period === 'last_month') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
  } else {
    start = new Date(period);
    end = now;
  }

  // Sum bandwidth from visits in period
  const [{ totalBytes }] = await db
    .select({ totalBytes: sql<number>`coalesce(sum(bandwidth_bytes), 0)` })
    .from(visits)
    .where(and(
      eq(visits.tenant_id, tenant.id),
      gte(visits.visited_at, Math.floor(start.getTime())),
      lte(visits.visited_at, Math.floor(end.getTime()))
    ));

  const used = Number(totalBytes) || 0;
  const limit = t.bandwidth_limit_bytes || 5368709120;

  return c.json({
    success: true,
    data: {
      used_bytes: used,
      limit_bytes: limit,
      used_gb: Math.round(used / 1073741824 * 100) / 100,
      limit_gb: Math.round(limit / 1073741824 * 100) / 100,
      used_percent: Math.round((used / limit) * 100),
      period,
    }
  });
});

// GET /api/bandwidth/usage - daily usage breakdown
app.get('/usage', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { days = '30' } = c.req.query();

  const start = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

  const daily = await db
    .select({
      date: sql<string>`date(visited_at / 1000, 'unixepoch') as date`,
      visits: sql<number>`count(*)`,
      bandwidth_mb: sql<number>`coalesce(sum(bandwidth_bytes) / 1048576, 0)`,
    })
    .from(visits)
    .where(and(
      eq(visits.tenant_id, tenant.id),
      gte(visits.visited_at, Math.floor(start.getTime()))
    ))
    .groupBy(sql`date(visited_at / 1000, 'unixepoch')`)
    .orderBy(desc(sql`date`));

  return c.json({
    success: true,
    data: daily.map(d => ({
      date: d.date,
      visits: d.visits,
      bandwidth_mb: Math.round(d.bandwidth_mb * 100) / 100,
    }))
  });
});

export default app;
