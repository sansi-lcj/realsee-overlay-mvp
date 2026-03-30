import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { spaces, skins } from '../schema';
import { authMiddleware } from '../middleware/auth';
import { AppContext } from '../types';

const app = new Hono();

// GET /skins/:skinId
app.get('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();

  const [skin] = await db.select().from(skins).where(eq(skins.id, skinId)).limit(1);
  if (!skin) return c.json({ success: false, error: 'Not found' }, 404);

  return c.json({ success: true, data: skin });
});

// PUT /skins/:skinId
app.put('/:skinId', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const body = await c.req.json();

  await db
    .update(skins)
    .set({
      name: body.name,
      is_active: body.is_active,
      config: body.config,
      updated_at: new Date(),
    })
    .where(eq(skins.id, skinId));

  const [updated] = await db.select().from(skins).where(eq(skins.id, skinId)).limit(1);
  return c.json({ success: true, data: updated });
});

// POST /skins/:skinId/duplicate
app.post('/:skinId/duplicate', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const { name } = await c.req.json<{ name: string }>();

  const [original] = await db.select().from(skins).where(eq(skins.id, skinId)).limit(1);
  if (!original) return c.json({ success: false, error: 'Not found' }, 404);

  const newId = nanoid();
  await db.insert(skins).values({
    id: newId,
    space_id: original.space_id,
    name: name || `${original.name} (Copy)`,
    is_active: false,
    config: original.config,
  });

  const [created] = await db.select().from(skins).where(eq(skins.id, newId)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

// GET /skins/:skinId/popup
app.get('/:skinId/popup', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const { entryPopups } = await import('../schema');

  const [popup] = await db.select().from(entryPopups).where(eq(entryPopups.skin_id, skinId)).limit(1);
  return c.json({ success: true, data: popup || null });
});

// PUT /skins/:skinId/popup
app.put('/:skinId/popup', authMiddleware, async (c) => {
  const db = c.get('db');
  const { skinId } = c.req.param();
  const body = await c.req.json();
  const { entryPopups } = await import('../schema');

  const [existing] = await db.select().from(entryPopups).where(eq(entryPopups.skin_id, skinId)).limit(1);

  if (existing) {
    await db
      .update(entryPopups)
      .set({
        title: body.title,
        content: body.content,
        media_type: body.media_type,
        media_url: body.media_url,
        media_second_url: body.media_second_url,
        cta_text: body.cta_text,
        cta_url: body.cta_url,
        cta_target: body.cta_target,
        show_once: body.show_once,
        is_active: body.is_active,
      })
      .where(eq(entryPopups.id, existing.id));
    const [updated] = await db.select().from(entryPopups).where(eq(entryPopups.id, existing.id)).limit(1);
    return c.json({ success: true, data: updated });
  } else {
    const id = nanoid();
    await db.insert(entryPopups).values({
      id,
      skin_id: skinId,
      title: body.title,
      content: body.content || '',
      media_type: body.media_type || 'none',
      is_active: body.is_active ?? false,
    });
    const [created] = await db.select().from(entryPopups).where(eq(entryPopups.id, id)).limit(1);
    return c.json({ success: true, data: created }, 201);
  }
});

export default app;
