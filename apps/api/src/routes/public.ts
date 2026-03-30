import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { spaces, skins, tags, tagCategories, menuItems, entryPopups, scanPoints, visits } from '../schema';
import { nanoid } from 'nanoid';

const app = new Hono();

app.get('/:tenantSlug/spaces/:spaceId', async (c) => {
  const db = c.get('db');
  const { tenantSlug, spaceId } = c.req.param();
  const skinId = c.req.query('skinId');

  const { tenants } = await import('../schema');
  const [tenant] = await db.select().from(tenants).where(eq(tenants.slug, tenantSlug)).limit(1);
  if (!tenant || tenant.status !== 'active') return c.json({ success: false, error: 'Not found' }, 404);

  const [space] = await db.select().from(spaces)
    .where(and(eq(spaces.id, spaceId), eq(spaces.tenant_id, tenant.id), eq(spaces.is_published, true))).limit(1);
  if (!space) return c.json({ success: false, error: 'Space not found' }, 404);

  let skin;
  if (skinId) {
    [skin] = await db.select().from(skins).where(and(eq(skins.id, skinId), eq(skins.tenant_id, tenant.id))).limit(1);
  } else {
    [skin] = await db.select().from(skins)
      .where(and(eq(skins.space_id, spaceId), eq(skins.tenant_id, tenant.id), eq(skins.is_active, true))).limit(1);
  }
  if (!skin) return c.json({ success: false, error: 'Skin not found' }, 404);

  const [spaceTags] = await Promise.all([
    db.select().from(tags).where(and(eq(tags.skin_id, skin.id), eq(tags.tenant_id, tenant.id))),
    db.select().from(tagCategories).where(and(eq(tagCategories.skin_id, skin.id), eq(tagCategories.tenant_id, tenant.id))),
    db.select().from(menuItems).where(and(eq(menuItems.skin_id, skin.id), eq(menuItems.tenant_id, tenant.id))),
    db.select().from(entryPopups).where(and(eq(entryPopups.skin_id, skin.id), eq(entryPopups.tenant_id, tenant.id), eq(entryPopups.is_active, true))).limit(1),
    db.select().from(scanPoints).where(and(eq(scanPoints.space_id, spaceId), eq(scanPoints.tenant_id, tenant.id))),
  ]);

  const visitId = nanoid();
  await db.insert(visits).values({
    id: visitId, tenant_id: tenant.id, space_id: spaceId, skin_id: skin.id,
    device: c.req.header('User-Agent') || 'unknown',
    referrer: c.req.header('Referer') || '',
  });

  await db.update(spaces).set({ views_count: space.views_count + 1 }).where(eq(spaces.id, spaceId));

  return c.json({
    success: true,
    data: {
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, logo_url: tenant.logo_url },
      space: { id: space.id, title: space.title, description: space.description, cover_image_url: space.cover_image_url, realsee_space_id: space.realsee_space_id },
      skin: { id: skin.id, name: skin.name, config: skin.config },
      tags: spaceTags[0] || [],
      categories: spaceTags[1] || [],
      menu: spaceTags[2] || [],
      popup: spaceTags[3] || null,
      scanPoints: spaceTags[4] || [],
    }
  });
});

export default app;
