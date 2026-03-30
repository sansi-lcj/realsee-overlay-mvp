import { Hono } from 'hono';
import { eq, sql, desc, and, gte, lte } from 'drizzle-orm';
import { spaces, visits } from '../schema';
import { authMiddleware } from '../middleware/auth';

const app = new Hono();

// GET /analytics/spaces/:spaceId/stats
app.get('/spaces/:spaceId/stats', authMiddleware, async (c) => {
  const db = c.get('db');
  const { spaceId } = c.req.param();
  const start = c.req.query('start');
  const end = c.req.query('end');

  let whereClause = eq(visits.space_id, spaceId);
  if (start && end) {
    whereClause = and(
      eq(visits.space_id, spaceId),
      gte(visits.visited_at, new Date(start)),
      lte(visits.visited_at, new Date(end))
    ) as any;
  }

  // Total visits
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(visits)
    .where(whereClause);

  // Unique visitors (by date)
  const [{ unique }] = await db
    .select({ unique: sql<number>`count(distinct date(visited_at))` })
    .from(visits)
    .where(whereClause);

  // Avg duration
  const [{ avgDuration }] = await db
    .select({ avgDuration: sql<number>`avg(duration_seconds)` })
    .from(visits)
    .where(whereClause);

  // Devices breakdown
  const devices = await db
    .select({
      device: visits.device,
      count: sql<number>`count(*)`,
    })
    .from(visits)
    .where(whereClause)
    .groupBy(visits.device);

  // Daily visits (last 30 days)
  const dailyVisits = await db
    .select({
      date: sql<string>`date(visited_at) as date`,
      count: sql<number>`count(*)`,
    })
    .from(visits)
    .where(whereClause)
    .groupBy(sql`date(visited_at)`)
    .orderBy(desc(sql`date(visited_at)`))
    .limit(30);

  // Countries
  const countries = await db
    .select({
      country: visits.country,
      count: sql<number>`count(*)`,
    })
    .from(visits)
    .where(whereClause)
    .groupBy(visits.country)
    .orderBy(desc(sql<number>`count(*)`))
    .limit(10);

  return c.json({
    success: true,
    data: {
      total_visits: total || 0,
      unique_visitors: unique || 0,
      avg_duration_seconds: avgDuration || 0,
      devices,
      daily_visits: dailyVisits,
      countries,
    },
  });
});

// GET /analytics/spaces/:spaceId/heatmap
app.get('/spaces/:spaceId/heatmap', authMiddleware, async (c) => {
  const db = c.get('db');
  const { spaceId } = c.req.param();

  // Get visit counts per scan point
  const heatmapData = await db
    .select({
      scanPointId: sql<string>`json_extract(visits.config, '$.scan_point_id') as scan_point_id`,
      count: sql<number>`count(*)`,
    })
    .from(visits)
    .where(eq(visits.space_id, spaceId))
    .groupBy(sql`json_extract(visits.config, '$.scan_point_id')`);

  return c.json({ success: true, data: heatmapData });
});

export default app;
