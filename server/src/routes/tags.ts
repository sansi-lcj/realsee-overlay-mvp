import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { tags, tagCategories, skins } from '../schema';
import { authMiddleware } from '../middleware/auth';
import { AppContext } from '../types';

const app = new Hono();

// GET /tags/:skinId - list tags for a skin
app.get('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const categoryId = c.req.query('categoryId');

  let query = db.select().from(tags).where(eq(tags.skin_id, skinId));
  if (categoryId) {
    query = db.select().from(tags).where(and(eq(tags.skin_id, skinId), eq(tags.category_id, categoryId))) as any;
  }

  const items = await query.orderBy(tags.sort_order);
  return c.json({ success: true, data: items });
});

// POST /tags/:skinId - create tag
app.post('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const body = await c.req.json();

  const id = nanoid();
  await db.insert(tags).values({
    id,
    skin_id: skinId,
    category_id: body.category_id || null,
    type: body.type || 'info',
    title: body.title,
    content: body.content || '',
    position_data: body.position_data || {},
    popup_config: body.popup_config || {},
    sort_order: body.sort_order || 0,
    visible: body.visible ?? true,
  });

  const [created] = await db.select().from(tags).where(eq(tags.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

// PUT /tags/:skinId/:tagId
app.put('/:skinId/:tagId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { tagId } = c.req.param();
  const body = await c.req.json();

  await db
    .update(tags)
    .set({
      category_id: body.category_id,
      type: body.type,
      title: body.title,
      content: body.content,
      position_data: body.position_data,
      popup_config: body.popup_config,
      sort_order: body.sort_order,
      visible: body.visible,
      updated_at: new Date(),
    })
    .where(eq(tags.id, tagId));

  const [updated] = await db.select().from(tags).where(eq(tags.id, tagId)).limit(1);
  return c.json({ success: true, data: updated });
});

// DELETE /tags/:skinId/:tagId
app.delete('/:skinId/:tagId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { tagId } = c.req.param();

  await db.delete(tags).where(eq(tags.id, tagId));
  return c.json({ success: true });
});

// PUT /tags/:skinId/reorder
app.put('/:skinId/reorder', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const { orderedIds } = await c.req.json<{ orderedIds: string[] }>();

  for (let i = 0; i < orderedIds.length; i++) {
    await db.update(tags).set({ sort_order: i }).where(eq(tags.id, orderedIds[i]));
  }

  return c.json({ success: true });
});

// GET /tags/:skinId/categories
app.get('/:skinId/categories', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();

  const items = await db
    .select()
    .from(tagCategories)
    .where(eq(tagCategories.skin_id, skinId))
    .orderBy(tagCategories.sort_order);

  return c.json({ success: true, data: items });
});

// POST /tags/:skinId/categories
app.post('/:skinId/categories', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const body = await c.req.json();

  const id = nanoid();
  await db.insert(tagCategories).values({
    id,
    skin_id: skinId,
    name: body.name,
    icon: body.icon || 'tag',
    color: body.color || '#3B82F6',
    sort_order: body.sort_order || 0,
  });

  const [created] = await db.select().from(tagCategories).where(eq(tagCategories.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

// PUT /tags/:skinId/categories/:catId
app.put('/:skinId/categories/:catId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { catId } = c.req.param();
  const body = await c.req.json();

  await db
    .update(tagCategories)
    .set({
      name: body.name,
      icon: body.icon,
      color: body.color,
      sort_order: body.sort_order,
    })
    .where(eq(tagCategories.id, catId));

  const [updated] = await db.select().from(tagCategories).where(eq(tagCategories.id, catId)).limit(1);
  return c.json({ success: true, data: updated });
});

// DELETE /tags/:skinId/categories/:catId
app.delete('/:skinId/categories/:catId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { catId } = c.req.param();

  await db.delete(tagCategories).where(eq(tagCategories.id, catId));
  return c.json({ success: true });
});

export default app;
