import { Hono } from 'hono';
import { eq, desc, sql, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { mediaFiles } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';
import { updateStorageUsed } from '../lib/tenant';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const page = parseInt(c.req.query('page') || '1');
  const pageSize = parseInt(c.req.query('pageSize') || '20');
  const offset = (page - 1) * pageSize;
  const items = await db.select().from(mediaFiles).where(and(eq(mediaFiles.tenant_id, tenant.id))).orderBy(desc(mediaFiles.created_at)).limit(pageSize).offset(offset);
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(mediaFiles).where(eq(mediaFiles.tenant_id, tenant.id));
  return c.json({ success: true, data: { items, total, page, pageSize, hasMore: offset + items.length < total } });
});

app.post('/upload', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const user = c.get('tenantUser');
  const formData = await c.req.formData();
  const file = formData.get('file') as File;
  if (!file) return c.json({ success: false, error: 'No file' }, 400);

  const id = nanoid();
  const r2Key = `tenants/${tenant.id}/media/${id}-${file.name}`;
  const r2 = c.env.R2_BUCKET;
  await r2.put(r2Key, file.stream(), { httpMetadata: { contentType: file.type } });
  const cdnUrl = `https://cdn.yourdomain.com/${r2Key}`;

  await db.insert(mediaFiles).values({
    id, tenant_id: tenant.id, user_id: user.id,
    filename: r2Key, original_name: file.name,
    mime_type: file.type, size_bytes: file.size,
    r2_key: r2Key, cdn_url: cdnUrl, folder: '/',
  });

  await updateStorageUsed(db, tenant.id, file.size);
  const [created] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

app.delete('/:id', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const [file] = await db.select().from(mediaFiles).where(and(eq(mediaFiles.id, c.req.param('id')), eq(mediaFiles.tenant_id, tenant.id))).limit(1);
  if (!file) return c.json({ success: false, error: 'Not found' }, 404);
  await c.env.R2_BUCKET.delete(file.r2_key);
  await db.delete(mediaFiles).where(eq(mediaFiles.id, c.req.param('id')));
  await updateStorageUsed(db, tenant.id, -file.size_bytes);
  return c.json({ success: true });
});

export default app;
