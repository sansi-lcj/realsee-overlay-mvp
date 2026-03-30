import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { menuItems } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';
import { nanoid } from 'nanoid';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const items = await db.select().from(menuItems).where(and(eq(menuItems.skin_id, c.req.param('skinId')), eq(menuItems.tenant_id, tenant.id))).orderBy(menuItems.sort_order);
  return c.json({ success: true, data: items });
});

app.put('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { items } = await c.req.json();
  await db.delete(menuItems).where(and(eq(menuItems.skin_id, c.req.param('skinId')), eq(menuItems.tenant_id, tenant.id)));
  for (const item of items) {
    await db.insert(menuItems).values({
      id: item.id || nanoid(), tenant_id: tenant.id, skin_id: c.req.param('skinId'),
      type: item.type || 'link', label: item.label, icon: item.icon || null,
      url: item.url || null, tag_id: item.tag_id || null,
      parent_id: item.parent_id || null, sort_order: item.sort_order || 0, config: item.config || {},
    });
  }
  const updated = await db.select().from(menuItems).where(and(eq(menuItems.skin_id, c.req.param('skinId')), eq(menuItems.tenant_id, tenant.id))).orderBy(menuItems.sort_order);
  return c.json({ success: true, data: updated });
});

export default app;
