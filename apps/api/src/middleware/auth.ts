import { Context, Next } from 'hono';
import { verify } from 'hono/jwt';
import { getCookie } from 'hono/cookie';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export async function authMiddleware(c: Context, next: Next) {
  const token = getCookie(c, 'auth_token') || c.req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }

  try {
    const secret = c.env.JWT_SECRET || 'fallback-secret-change-me';
    const payload = await verify(token, secret) as JwtPayload;
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ success: false, error: 'Invalid token' }, 401);
  }
}

export function requireRole(...roles: string[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user') as JwtPayload;
    if (!user || !roles.includes(user.role)) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }
    await next();
  };
}
