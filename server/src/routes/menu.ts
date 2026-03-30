import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { menuItems } from '../schema';
import { authMiddleware } from '../middleware/auth';
import { nanoid } from 'nanoid';

const app = new Hono();

// GET /menu/:skinId
app.get('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();

  const items = await db
    .select()
    .from(menuItems)
    .where(eq(menuItems.skin_id, skinId))
    .orderBy(menuItems.sort_order);

  return c.json({ success: true, data: items });
});

// PUT /menu/:skinId
app.put('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const { items } = await c.req.json<{ items: any[] }>();

  // Delete existing and re-insert
  await db.delete(menuItems).where(eq(menuItems.skin_id, skinId));

  for (const item of items) {
    await db.insert(menuItems).values({
      id: item.id || nanoid(),
      skin_id: skinId,
      type: item.type || 'link',
      label: item.label,
      icon: item.icon || null,
      url: item.url || null,
      tag_id: item.tag_id || null,
      parent_id: item.parent_id || null,
      sort_order: item.sort_order || 0,
      config: item.config || {},
    });
  }

  const updated = await db
    .select()
    .from(menuItems)
    .where(eq(menuItems.skin_id, skinId))
    .orderBy(menuItems.sort_order);

  return c.json({ success: true, data: updated });
});

export default app;
