import { Context, Next } from 'hono';
import { verify } from 'hono/jwt';
import { eq } from 'drizzle-orm';
import { tenants } from '../schema';

// Paths that don't require auth
const PUBLIC_PATHS = ['/register', '/login', '/plans', '/me'];

export async function tenantAuth(c: Context, next: Next) {
  const path = c.req.path;
  // Allow public paths (but /me needs auth so handled in route)
  if (PUBLIC_PATHS.includes(path)) return next();

  const token = c.req.header('X-Tenant-Token');
  if (!token) return c.json({ success: false, error: 'Unauthorized' }, 401);

  try {
    const secret = c.env.JWT_SECRET || 'dev-secret';
    const payload = await verify(token, secret) as any;
    const db = c.get('db');
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, payload.tenant_id)).limit(1);
    if (!tenant || tenant.status !== 'active') return c.json({ success: false, error: 'Tenant suspended' }, 403);
    c.set('tenantUser', payload);
    c.set('tenant', tenant);
    await next();
  } catch {
    return c.json({ success: false, error: 'Invalid token' }, 401);
  }
}
