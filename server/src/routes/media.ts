import { Hono } from 'hono';
import { eq, desc, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { mediaFiles } from '../schema';
import { authMiddleware } from '../middleware/auth';

const app = new Hono();

// GET /media
app.get('/', authMiddleware, async (c) => {
  const db = c.get('db');
  const user = c.get('user');
  const page = parseInt(c.req.query('page') || '1');
  const pageSize = parseInt(c.req.query('pageSize') || '20');
  const folder = c.req.query('folder');

  const offset = (page - 1) * pageSize;

  let query = db
    .select()
    .from(mediaFiles)
    .where(eq(mediaFiles.user_id, user.sub))
    .orderBy(desc(mediaFiles.created_at))
    .limit(pageSize)
    .offset(offset);

  const items = await query;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(mediaFiles)
    .where(eq(mediaFiles.user_id, user.sub));

  return c.json({
    success: true,
    data: { items, total, page, pageSize, hasMore: offset + items.length < total },
  });
});

// POST /media/presigned-upload
app.post('/presigned-upload', authMiddleware, async (c) => {
  const { filename, contentType } = await c.req.json();

  const key = `media/${nanoid()}-${filename}`;
  const uploadUrl = `https://your-r2-account.r2.dev/${key}`; // Replace with actual R2 public URL

  return c.json({
    success: true,
    data: { uploadUrl, cdnUrl: uploadUrl, key },
  });
});

// POST /media/upload (direct to R2 via presigned URL)
app.post('/upload', authMiddleware, async (c) => {
  const db = c.get('db');
  const user = c.get('user');

  const formData = await c.req.formData();
  const file = formData.get('file') as File;
  if (!file) return c.json({ success: false, error: 'No file provided' }, 400);

  const id = nanoid();
  const r2Key = `media/${id}-${file.name}`;

  // Upload to R2
  const r2 = c.env.R2_BUCKET;
  await r2.put(r2Key, file.stream(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { user_id: user.sub },
  });

  const cdnUrl = `https://cdn.yourdomain.com/${r2Key}`; // Replace with actual CDN

  await db.insert(mediaFiles).values({
    id,
    user_id: user.sub,
    filename: r2Key,
    original_name: file.name,
    mime_type: file.type,
    size_bytes: file.size,
    r2_key: r2Key,
    cdn_url: cdnUrl,
    folder: '/',
  });

  const [created] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id)).limit(1);
  return c.json({ success: true, data: created }, 201);
});

// DELETE /media/:id
app.delete('/:id', authMiddleware, async (c) => {
  const db = c.get('db');
  const { id } = c.req.param();

  const [file] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id)).limit(1);
  if (!file) return c.json({ success: false, error: 'Not found' }, 404);

  // Delete from R2
  const r2 = c.env.R2_BUCKET;
  await r2.delete(file.r2_key);

  await db.delete(mediaFiles).where(eq(mediaFiles.id, id));
  return c.json({ success: true });
});

export default app;
