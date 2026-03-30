import { Hono } from 'hono';
import { eq, and, gt, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { mediaFiles, tenants } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';
import { updateStorageUsed } from '../lib/tenant';

const app = new Hono();
app.use('*', tenantAuth);

// GET /api/storage - get storage usage
app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');

  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);

  // Get total used from media files
  const [{ totalBytes }] = await db
    .select({ totalBytes: sql<number>`coalesce(sum(size_bytes), 0)` })
    .from(mediaFiles)
    .where(eq(mediaFiles.tenant_id, tenant.id));

  return c.json({
    success: true,
    data: {
      used_bytes: Number(totalBytes) || t.storage_used_bytes,
      limit_bytes: t.storage_limit_bytes,
      used_percent: Math.round(((Number(totalBytes) || t.storage_used_bytes) / t.storage_limit_bytes) * 100),
      limit_gb: Math.round(t.storage_limit_bytes / 1073741824 * 10) / 10,
      used_gb: Math.round((Number(totalBytes) || t.storage_used_bytes) / 1073741824 * 10) / 10,
    }
  });
});

// POST /api/storage/upload-url - get a presigned R2 upload URL
app.post('/upload-url', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const user = c.get('tenantUser');
  const { filename, contentType, sizeBytes } = await c.req.json();

  if (!filename || !contentType) {
    return c.json({ success: false, error: 'filename and contentType required' }, 400);
  }

  // Check storage limit
  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);
  if ((t.storage_used_bytes + (sizeBytes || 0)) > t.storage_limit_bytes) {
    return c.json({ success: false, error: 'Storage limit exceeded. Upgrade your plan.' }, 403);
  }

  const id = nanoid();
  const ext = filename.split('.').pop() || '';
  const safeName = `${id}.${ext}`;
  const r2Key = `tenants/${tenant.id}/media/${safeName}`;

  // Generate a direct R2 upload URL (using R2 public URL + signed query if needed)
  // For Cloudflare R2 without Workers: use a presigned URL approach
  // Since Workers can't generate R2 presigned URLs directly, we'll proxy through Workers:
  const uploadUrl = `/api/storage/proxy-upload?key=${encodeURIComponent(r2Key)}&filename=${encodeURIComponent(filename)}`;

  return c.json({
    success: true,
    data: {
      upload_url: uploadUrl,
      cdn_url: `https://cdn.${process.env.PLATFORM_DOMAIN || 'yourplatform.com'}/${r2Key}`,
      r2_key: r2Key,
      file_id: id,
    }
  });
});

// PUT /api/storage/files/:fileId - update file metadata
app.put('/files/:fileId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { fileId } = c.req.param();
  const { folder } = await c.req.json();

  await db.update(mediaFiles)
    .set({ folder: folder || '/' })
    .where(and(eq(mediaFiles.id, fileId), eq(mediaFiles.tenant_id, tenant.id)));

  return c.json({ success: true });
});

// DELETE /api/storage/files/:fileId
app.delete('/files/:fileId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { fileId } = c.req.param();

  const [file] = await db.select().from(mediaFiles)
    .where(and(eq(mediaFiles.id, fileId), eq(mediaFiles.tenant_id, tenant.id)))
    .limit(1);

  if (!file) return c.json({ success: false, error: 'Not found' }, 404);

  // Delete from R2
  try {
    await c.env.R2_BUCKET.delete(file.r2_key);
  } catch {}

  await db.delete(mediaFiles).where(eq(mediaFiles.id, fileId));

  // Update storage
  await updateStorageUsed(db, tenant.id, -file.size_bytes);

  return c.json({ success: true });
});

export default app;
