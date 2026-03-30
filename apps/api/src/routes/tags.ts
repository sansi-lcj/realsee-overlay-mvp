import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { tags, tagCategories } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const items = await db.select().from(tags).where(and(eq(tags.skin_id, c.req.param('skinId')), eq(tags.tenant_id, tenant.id))).orderBy(tags.sort_order);
  return c.json({ success: true, data: items });
});

app.post('/:skinId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const body = await c.req.json();
  const id = nanoid();
  await db.insert(tags).values({
    id, tenant_id: tenant.id, skin_id: c.req.param('skinId'),
    category_id: body.category_id || null, type: body.type || 'info',
    title: body.title, content: body.content || '',
    position_data: body.position_data || {},
    popup_config: body.popup_config || {},
    sort_order: body.sort_order || 0, visible: body.visible ?? true,
  });
  const [created] = await db.select().from(tags).where(eq(tags.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

app.put('/:skinId/:tagId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const body = await c.req.json();
  await db.update(tags).set({
    category_id: body.category_id, type: body.type, title: body.title,
    content: body.content, position_data: body.position_data,
    popup_config: body.popup_config, sort_order: body.sort_order,
    visible: body.visible, updated_at: new Date(),
  }).where(and(eq(tags.id, c.req.param('tagId')), eq(tags.tenant_id, tenant.id)));
  const [updated] = await db.select().from(tags).where(eq(tags.id, c.req.param('tagId'))).limit(1);
  return c.json({ success: true, data: updated });
});

app.delete('/:skinId/:tagId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  await db.delete(tags).where(and(eq(tags.id, c.req.param('tagId')), eq(tags.tenant_id, tenant.id)));
  return c.json({ success: true });
});

export default app;
