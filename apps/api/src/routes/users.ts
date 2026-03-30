import { Hono } from 'hono';
import { eq, and, sql } from 'drizzle-orm';
import { hash } from 'bcryptjs';
import { nanoid } from 'nanoid';
import { tenantUsers, tenantInvitations } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const members = await db.select({ id: tenantUsers.id, email: tenantUsers.email, name: tenantUsers.name, role: tenantUsers.role, avatar_url: tenantUsers.avatar_url, is_active: tenantUsers.is_active, last_login_at: tenantUsers.last_login_at, created_at: tenantUsers.created_at })
    .from(tenantUsers).where(and(eq(tenantUsers.tenant_id, tenant.id), eq(tenantUsers.is_active, true)));
  return c.json({ success: true, data: members });
});

app.post('/invite', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const user = c.get('tenantUser');
  const { email, role } = await c.req.json();

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(tenantUsers).where(and(eq(tenantUsers.tenant_id, tenant.id), eq(tenantUsers.is_active, true)));
  if (count >= tenant.users_limit) return c.json({ success: false, error: `User limit reached (${tenant.users_limit}). Upgrade your plan.` }, 403);

  const id = nanoid();
  const token = nanoid(32);
  await db.insert(tenantInvitations).values({
    id, tenant_id: tenant.id, email, role: role || 'member', invited_by: user.id,
    token, expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  const inviteLink = `${c.env.APP_URL || 'https://app.example.com'}/invite/${token}`;
  return c.json({ success: true, data: { id, email, role, invite_link: inviteLink } }, 201);
});

app.delete('/:userId', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const [existing] = await db.select().from(tenantUsers).where(and(eq(tenantUsers.id, c.req.param('userId')), eq(tenantUsers.tenant_id, tenant.id))).limit(1);
  if (!existing) return c.json({ success: false, error: 'Not found' }, 404);
  if (existing.role === 'owner') return c.json({ success: false, error: 'Cannot delete owner' }, 403);
  await db.update(tenantUsers).set({ is_active: false }).where(eq(tenantUsers.id, c.req.param('userId')));
  return c.json({ success: true });
});

export default app;
