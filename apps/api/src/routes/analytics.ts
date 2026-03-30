import { Hono } from 'hono';
import { eq, sql, desc, and, gte, lte } from 'drizzle-orm';
import { spaces, visits } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/overview', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');

  const [{ totalVisits }] = await db.select({ totalVisits: sql<number>`count(*)` }).from(visits).where(eq(visits.tenant_id, tenant.id));
  const [{ totalSpaces }] = await db.select({ totalSpaces: sql<number>`count(*)` }).from(spaces).where(and(eq(spaces.tenant_id, tenant.id), eq(spaces.is_published, true)));
  const [{ totalViews }] = await db.select({ totalViews: sql<number>`sum(views_count)` }).from(spaces).where(eq(spaces.tenant_id, tenant.id));
  const recentVisits = await db.select().from(visits).where(eq(visits.tenant_id, tenant.id)).orderBy(desc(visits.visited_at)).limit(10);

  return c.json({ success: true, data: { total_visits: totalVisits || 0, total_spaces: totalSpaces || 0, total_views: totalViews || 0, recent_visits: recentVisits } });
});

app.get('/spaces/:spaceId/stats', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { spaceId } = c.req.param();

  const [space] = await db.select().from(spaces).where(and(eq(spaces.id, spaceId), eq(spaces.tenant_id, tenant.id))).limit(1);
  if (!space) return c.json({ success: false, error: 'Not found' }, 404);

  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(visits).where(eq(visits.space_id, spaceId));
  const [{ avgDuration }] = await db.select({ avgDuration: sql<number>`avg(duration_seconds)` }).from(visits).where(eq(visits.space_id, spaceId));
  const devices = await db.select({ device: visits.device, count: sql<number>`count(*)` }).from(visits).where(eq(visits.space_id, spaceId)).groupBy(visits.device);
  const dailyVisits = await db.select({ date: sql<string>`date(visited_at) as date`, count: sql<number>`count(*)` }).from(visits).where(eq(visits.space_id, spaceId)).groupBy(sql`date(visited_at)`).orderBy(desc(sql`date(visited_at)`)).limit(30);

  return c.json({ success: true, data: { total_visits: total || 0, avg_duration_seconds: avgDuration || 0, devices, daily_visits: dailyVisits } });
});

export default app;
