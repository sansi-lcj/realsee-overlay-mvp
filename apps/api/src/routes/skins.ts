import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { spaces, skins } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const [skin] = await db.select().from(skins).where(and(eq(skins.id, c.req.param('skinId')), eq(skins.tenant_id, tenant.id))).limit(1);
  if (!skin) return c.json({ success: false, error: 'Not found' }, 404);
  return c.json({ success: true, data: skin });
});

app.put('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const body = await c.req.json();
  await db.update(skins).set({
    name: body.name, is_active: body.is_active, config: body.config, updated_at: new Date(),
  }).where(and(eq(skins.id, c.req.param('skinId')), eq(skins.tenant_id, tenant.id)));
  const [updated] = await db.select().from(skins).where(eq(skins.id, c.req.param('skinId'))).limit(1);
  return c.json({ success: true, data: updated });
});

export default app;
