import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';

const app = new Hono();

// Realsee API proxy - forwards requests to Realsee Open Platform API
// GET /realsee/spaces
app.get('/spaces', authMiddleware, async (c) => {
  const ak = c.env.REALSEE_AK;
  const sk = c.env.REALSEE_SK;

  if (!ak || !sk) {
    return c.json({ success: false, error: 'Realsee credentials not configured' }, 500);
  }

  try {
    const response = await fetch('https://open-platform.realsee.com/developer/openapi/v1/spaces', {
      headers: {
        'X-Auth-Access-Key': ak,
        'X-Auth-Secret-Key': sk,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return c.json({ success: false, error: 'Failed to fetch from Realsee' }, 502);
    }

    const data = await response.json();
    return c.json({ success: true, data });
  } catch {
    return c.json({ success: false, error: 'Failed to connect to Realsee' }, 500);
  }
});

// GET /realsee/spaces/:spaceId/work
app.get('/spaces/:spaceId/work', authMiddleware, async (c) => {
  const { spaceId } = c.req.param();
  const ak = c.env.REALSEE_AK;
  const sk = c.env.REALSEE_SK;

  if (!ak || !sk) {
    return c.json({ success: false, error: 'Realsee credentials not configured' }, 500);
  }

  try {
    const response = await fetch(`https://open-platform.realsee.com/developer/openapi/v1/spaces/${spaceId}/work`, {
      headers: {
        'X-Auth-Access-Key': ak,
        'X-Auth-Secret-Key': sk,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return c.json({ success: false, error: 'Failed to fetch from Realsee' }, 502);
    }

    const data = await response.json();
    return c.json({ success: true, data });
  } catch {
    return c.json({ success: false, error: 'Failed to connect to Realsee' }, 500);
  }
});

export default app;
