import { Hono } from 'hono';
import { hash, compare } from 'bcryptjs';
import { sign, verify } from 'hono/jwt';
import { setCookie, deleteCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { tenants, tenantUsers, plans } from '../schema';

const app = new Hono();

// POST /tenant/register
app.post('/register', async (c) => {
  const db = c.get('db');
  const { companyName, email, password, name } = await c.req.json();

  if (!companyName || !email || !password || !name) {
    return c.json({ success: false, error: 'All fields required' }, 400);
  }

  const [existing] = await db.select().from(tenantUsers).where(eq(tenantUsers.email, email)).limit(1);
  if (existing) return c.json({ success: false, error: 'Email already registered' }, 409);

  // Generate slug
  let slug = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').substring(0, 50) + '-' + Date.now().toString(36);
  const tenantId = nanoid();
  const userId = nanoid();
  const passwordHash = await hash(password, 12);
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const [freePlan] = await db.select().from(plans).where(eq(plans.slug, 'free')).limit(1);

  await db.insert(tenants).values({
    id: tenantId, name: companyName, slug, plan: 'free', status: 'active',
    spaces_limit: freePlan?.spaces_limit || 3, users_limit: freePlan?.users_limit || 1,
    storage_limit_bytes: freePlan?.storage_bytes || 1073741824,
    trial_ends_at: trialEndsAt,
  });

  await db.insert(tenantUsers).values({
    id: userId, tenant_id: tenantId, email, password_hash: passwordHash, name, role: 'owner',
  });

  const token = await sign(
    { sub: userId, tenant_id: tenantId, email, role: 'owner' },
    c.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '7d' }
  );

  setCookie(c, 'tenant_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'Lax', maxAge: 7 * 24 * 60 * 60, path: '/' });

  return c.json({ success: true, data: { token, tenant: { id: tenantId, name: companyName, slug, plan: 'free' }, user: { id: userId, email, name, role: 'owner' } } }, 201);
});

// POST /tenant/login
app.post('/login', async (c) => {
  const db = c.get('db');
  const { email, password } = await c.req.json();

  const [user] = await db.select().from(tenantUsers).where(eq(tenantUsers.email, email)).limit(1);
  if (!user || !user.is_active) return c.json({ success: false, error: 'Invalid credentials' }, 401);

  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, user.tenant_id)).limit(1);
  if (!tenant || tenant.status !== 'active') return c.json({ success: false, error: 'Account suspended' }, 403);

  const valid = await compare(password, user.password_hash);
  if (!valid) return c.json({ success: false, error: 'Invalid credentials' }, 401);

  await db.update(tenantUsers).set({ last_login_at: new Date() }).where(eq(tenantUsers.id, user.id));

  const token = await sign(
    { sub: user.id, tenant_id: user.tenant_id, email: user.email, role: user.role },
    c.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '7d' }
  );

  setCookie(c, 'tenant_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'Lax', maxAge: 7 * 24 * 60 * 60, path: '/' });

  return c.json({
    success: true,
    data: {
      token,
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, plan: tenant.plan, status: tenant.status, spaces_limit: tenant.spaces_limit, users_limit: tenant.users_limit },
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    }
  });
});

// POST /tenant/logout
app.post('/logout', (c) => {
  deleteCookie(c, 'tenant_token');
  return c.json({ success: true });
});

// GET /tenant/me
app.get('/me', async (c) => {
  const token = c.req.header('X-Tenant-Token') || c.get('tenant_token');
  if (!token) return c.json({ success: false, error: 'Unauthorized' }, 401);

  try {
    const payload = await verify(token, c.env.JWT_SECRET || 'dev-secret') as any;
    const db = c.get('db');
    const [user] = await db.select().from(tenantUsers).where(eq(tenantUsers.id, payload.sub)).limit(1);
    if (!user) return c.json({ success: false, error: 'Not found' }, 404);
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, payload.tenant_id)).limit(1);
    return c.json({ success: true, data: { tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, plan: tenant.plan, status: tenant.status, spaces_limit: tenant.spaces_limit, users_limit: tenant.users_limit }, user: { id: user.id, email: user.email, name: user.name, role: user.role } } });
  } catch {
    return c.json({ success: false, error: 'Invalid token' }, 401);
  }
});

// GET /tenant/plans
app.get('/plans', async (c) => {
  const db = c.get('db');
  const allPlans = await db.select().from(plans).where(eq(plans.is_active, true));
  return c.json({ success: true, data: allPlans });
});

export default app;
