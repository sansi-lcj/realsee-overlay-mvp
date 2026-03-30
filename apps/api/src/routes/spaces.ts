import { Hono } from 'hono';
import { eq, desc, sql, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { spaces, skins } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';
import { checkSpaceLimit } from '../lib/tenant';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const page = parseInt(c.req.query('page') || '1');
  const pageSize = parseInt(c.req.query('pageSize') || '20');
  const offset = (page - 1) * pageSize;

  const items = await db.select().from(spaces)
    .where(eq(spaces.tenant_id, tenant.id))
    .orderBy(desc(spaces.created_at))
    .limit(pageSize).offset(offset);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(spaces)
    .where(eq(spaces.tenant_id, tenant.id));

  return c.json({ success: true, data: { items, total, page, pageSize, hasMore: offset + items.length < total } });
});

app.post('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const body = await c.req.json();

  const canCreate = await checkSpaceLimit(db, tenant.id, tenant);
  if (!canCreate) return c.json({ success: false, error: `Space limit reached (${tenant.spaces_limit}). Upgrade your plan.` }, 403);

  const id = nanoid();
  await db.insert(spaces).values({
    id, tenant_id: tenant.id,
    realsee_space_id: body.realsee_space_id,
    title: body.title,
    description: body.description || null,
    cover_image_url: body.cover_image_url || null,
  });

  // Create default skin
  const skinId = nanoid();
  await db.insert(skins).values({
    id: skinId, tenant_id: tenant.id, space_id: id,
    name: 'Default', is_active: true, config: {},
  });

  const [created] = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

app.get('/:id', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const [space] = await db.select().from(spaces)
    .where(and(eq(spaces.id, c.req.param('id')), eq(spaces.tenant_id, tenant.id))).limit(1);
  if (!space) return c.json({ success: false, error: 'Not found' }, 404);
  return c.json({ success: true, data: space });
});

app.put('/:id', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const body = await c.req.json();
  await db.update(spaces).set({
    title: body.title, description: body.description,
    cover_image_url: body.cover_image_url,
    is_published: body.is_published,
    updated_at: new Date(),
  }).where(and(eq(spaces.id, c.req.param('id')), eq(spaces.tenant_id, tenant.id)));
  const [updated] = await db.select().from(spaces).where(eq(spaces.id, c.req.param('id'))).limit(1);
  return c.json({ success: true, data: updated });
});

app.delete('/:id', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  await db.delete(spaces).where(and(eq(spaces.id, c.req.param('id')), eq(spaces.tenant_id, tenant.id)));
  return c.json({ success: true });
});

export default app;
