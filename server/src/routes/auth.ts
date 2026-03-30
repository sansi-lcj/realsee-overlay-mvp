import { Hono } from 'hono';
import { hash, compare } from 'bcryptjs';
import { sign, verify } from 'hono/jwt';
import { setCookie, deleteCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { users } from '../schema';
import { authMiddleware, type JwtPayload } from '../middleware/auth';
import { AppContext } from '../types';

const app = new Hono();

// POST /auth/register
app.post('/register', async (c) => {
  const db = c.get('db');
  const { email, password, name } = await c.req.json<{ email: string; password: string; name: string }>();

  if (!email || !password || !name) {
    return c.json({ success: false, error: 'Missing required fields' }, 400);
  }

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return c.json({ success: false, error: 'Email already registered' }, 409);
  }

  const id = nanoid();
  const password_hash = await hash(password, 12);

  await db.insert(users).values({
    id,
    email,
    password_hash,
    name,
    role: 'admin',
  });

  const token = await sign(
    { sub: id, email, role: 'admin' },
    c.env.JWT_SECRET || 'fallback-secret-change-me',
    { expiresIn: '7d' }
  );

  setCookie(c, 'auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  return c.json({ success: true, data: { token, user: { id, email, name, role: 'admin' } } });
});

// POST /auth/login
app.post('/login', async (c) => {
  const db = c.get('db');
  const { email, password } = await c.req.json<{ email: string; password: string }>();

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401);
  }

  const valid = await compare(password, user.password_hash);
  if (!valid) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401);
  }

  const token = await sign(
    { sub: user.id, email: user.email, role: user.role },
    c.env.JWT_SECRET || 'fallback-secret-change-me',
    { expiresIn: '7d' }
  );

  setCookie(c, 'auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  return c.json({
    success: true,
    data: { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } },
  });
});

// POST /auth/logout
app.post('/logout', (c) => {
  deleteCookie(c, 'auth_token');
  return c.json({ success: true });
});

// GET /auth/me
app.get('/me', authMiddleware, async (c) => {
  const db = c.get('db');
  const user = c.get('user') as JwtPayload;

  const [dbUser] = await db.select().from(users).where(eq(users.id, user.sub)).limit(1);
  if (!dbUser) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  return c.json({
    success: true,
    data: { id: dbUser.id, email: dbUser.email, name: dbUser.name, role: dbUser.role },
  });
});

export default app;
