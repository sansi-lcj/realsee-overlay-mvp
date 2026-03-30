import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { spaces, skins, tags, tagCategories, menuItems, entryPopups, scanPoints, visits } from '../schema';
import { nanoid } from 'nanoid';

const app = new Hono();

// GET /public/spaces/:spaceId - Get public space data
app.get('/spaces/:spaceId', async (c) => {
  const db = c.get('db');
  const { spaceId } = c.req.param();
  const skinId = c.req.query('skinId');
  const password = c.req.query('password');

  const [space] = await db.select().from(spaces).where(eq(spaces.id, spaceId)).limit(1);
  if (!space) return c.json({ success: false, error: 'Space not found' }, 404);

  // Get skin
  let skin;
  if (skinId) {
    [skin] = await db.select().from(skins).where(eq(skins.id, skinId)).limit(1);
  } else {
    [skin] = await db.select().from(skins).where(eq(skins.space_id, spaceId)).limit(1);
  }

  if (!skin) return c.json({ success: false, error: 'Skin not found' }, 404);

  // Get tags
  const spaceTags = await db.select().from(tags).where(eq(tags.skin_id, skin.id));

  // Get categories
  const categories = await db.select().from(tagCategories).where(eq(tagCategories.skin_id, skin.id));

  // Get menu
  const menus = await db.select().from(menuItems).where(eq(menuItems.skin_id, skin.id));

  // Get entry popup
  const [popup] = await db.select().from(entryPopups).where(eq(entryPopups.skin_id, skin.id)).limit(1);

  // Get scan points
  const points = await db.select().from(scanPoints).where(eq(scanPoints.space_id, spaceId));

  // Record visit
  const visitId = nanoid();
  await db.insert(visits).values({
    id: visitId,
    space_id: spaceId,
    skin_id: skin.id,
    device: c.req.header('User-Agent') || 'unknown',
    referrer: c.req.header('Referer') || '',
  });

  return c.json({
    success: true,
    data: {
      space,
      skin,
      tags: spaceTags,
      categories,
      menu: menus,
      popup: popup?.is_active ? popup : null,
      scanPoints: points,
    },
  });
});

// POST /public/spaces/:spaceId/verify-password
app.post('/spaces/:spaceId/verify-password', async (c) => {
  const db = c.get('db');
  const { spaceId } = c.req.param();
  const { password } = await c.req.json();

  const { spacePasswords, spaces } = await import('../schema');

  const [space] = await db.select().from(spaces).where(eq(spaces.id, spaceId)).limit(1);
  if (!space) return c.json({ success: false, error: 'Space not found' }, 404);

  // Check shared secret (simple password)
  if (space.shared_secret === password) {
    return c.json({ success: true, data: { valid: true } });
  }

  // Check passwords table
  const [pwRecord] = await db
    .select()
    .from(spacePasswords)
    .where(eq(spacePasswords.space_id, spaceId))
    .limit(1);

  if (pwRecord && pwRecord.is_active) {
    if (pwRecord.expires_at && new Date(pwRecord.expires_at) < new Date()) {
      return c.json({ success: false, error: 'Password expired' });
    }
    if (pwRecord.max_uses && pwRecord.use_count >= pwRecord.max_uses) {
      return c.json({ success: false, error: 'Password usage limit reached' });
    }
    // Simple hash comparison - in production use bcrypt or argon2
    if (pwRecord.password_hash === password) {
      await db.update(spacePasswords).set({ use_count: pwRecord.use_count + 1 }).where(eq(spacePasswords.id, pwRecord.id));
      return c.json({ success: true, data: { valid: true } });
    }
  }

  return c.json({ success: false, error: 'Invalid password' });
});

// POST /public/spaces/:spaceId/visit - Record visit end
app.post('/spaces/:spaceId/visit', async (c) => {
  const db = c.get('db');
  const { spaceId } = c.req.param();
  const { visitId, durationSeconds } = await c.req.json();

  if (visitId && durationSeconds) {
    await db
      .update(visits)
      .set({ duration_seconds: durationSeconds })
      .where(eq(visits.id, visitId));
  }

  return c.json({ success: true });
});

export default app;
