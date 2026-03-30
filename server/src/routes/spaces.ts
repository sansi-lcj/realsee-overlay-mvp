import { Hono } from 'hono';
import { eq, desc, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { spaces, skins } from '../schema';
import { authMiddleware } from '../middleware/auth';
import { AppContext } from '../types';

const app = new Hono();

// GET /spaces
app.get('/', authMiddleware, async (c) => {
  const db = c.get('db');
  const user = c.get('user');
  const page = parseInt(c.req.query('page') || '1');
  const pageSize = parseInt(c.req.query('pageSize') || '20');

  const offset = (page - 1) * pageSize;

  const items = await db
    .select()
    .from(spaces)
    .where(eq(spaces.user_id, user.sub))
    .orderBy(desc(spaces.created_at))
    .limit(pageSize)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(spaces)
    .where(eq(spaces.user_id, user.sub));

  return c.json({
    success: true,
    data: { items, total, page, pageSize, hasMore: offset + items.length < total },
  });
});

// GET /spaces/:id
app.get('/:id', authMiddleware, async (c) => {
  const db = c.get('db');
  const { id } = c.req.param();

  const [space] = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);
  if (!space) return c.json({ success: false, error: 'Not found' }, 404);

  return c.json({ success: true, data: space });
});

// POST /spaces
app.post('/', authMiddleware, async (c) => {
  const db = c.get('db');
  const user = c.get('user');
  const body = await c.req.json();

  const id = nanoid();
  await db.insert(spaces).values({
    id,
    user_id: user.sub,
    realsee_space_id: body.realsee_space_id,
    title: body.title,
    description: body.description || null,
    cover_image_url: body.cover_image_url || null,
  });

  // Create default skin
  const skinId = nanoid();
  await db.insert(skins).values({
    id: skinId,
    space_id: id,
    name: 'Default',
    is_active: true,
    config: {},
  });

  const [created] = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

// PUT /spaces/:id
app.put('/:id', authMiddleware, async (c) => {
  const db = c.get('db');
  const { id } = c.req.param();
  const body = await c.req.json();

  await db
    .update(spaces)
    .set({
      title: body.title,
      description: body.description,
      cover_image_url: body.cover_image_url,
      updated_at: new Date(),
    })
    .where(eq(spaces.id, id));

  const [updated] = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);
  return c.json({ success: true, data: updated });
});

// DELETE /spaces/:id
app.delete('/:id', authMiddleware, async (c) => {
  const db = c.get('db');
  const { id } = c.req.param();

  await db.delete(spaces).where(eq(spaces.id, id));
  return c.json({ success: true });
});

// POST /spaces/:id/sync - Sync from Realsee
app.post('/:id/sync', authMiddleware, async (c) => {
  const db = c.get('db');
  const { id } = c.req.param();

  const [space] = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);
  if (!space) return c.json({ success: false, error: 'Space not found' }, 404);

  // Fetch latest data from Realsee API
  const realseeAK = c.env.REALSEE_AK;
  const realseeSK = c.env.REALSEE_SK;

  if (!realseeAK || !realseeSK) {
    return c.json({ success: false, error: 'Realsee credentials not configured' }, 500);
  }

  try {
    const response = await fetch(`https://open-platform.realsee.com/developer/openapi/v1/spaces/${space.realsee_space_id}`, {
      headers: {
        'X-Auth-Access-Key': realseeAK,
        'X-Auth-Secret-Key': realseeSK,
      },
    });

    if (!response.ok) {
      return c.json({ success: false, error: 'Failed to fetch from Realsee' }, 502);
    }

    const realseeData = await response.json();

    // Update local space data
    await db
      .update(spaces)
      .set({
        title: realseeData.title || space.title,
        description: realseeData.description,
        cover_image_url: realseeData.cover_image_url,
        updated_at: new Date(),
      })
      .where(eq(spaces.id, id));

    return c.json({ success: true, data: { synced: true, data: realseeData } });
  } catch (err) {
    return c.json({ success: false, error: 'Sync failed' }, 500);
  }
});

export default app;
