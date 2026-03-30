import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { tenants, plans } from '../schema';
import { tenantAuth } from '../middleware/tenantAuth';

const app = new Hono();
app.use('*', tenantAuth);

// GET /api/domains - get current domain config
app.get('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');

  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);

  // Get plan features
  const [plan] = await db.select().from(plans).where(eq(plans.slug, t.plan)).limit(1);
  const features = JSON.parse(plan?.features || '[]');
  const canCustomDomain = features.includes('custom_domain') || features.includes('*');

  return c.json({
    success: true,
    data: {
      current: {
        domain: t.custom_domain,
        verified: t.domain_verified,
        cname_target: t.domain_cname_target,
        txt_challenge: t.domain_txt_challenge,
      },
      available: canCustomDomain,
      plan: t.plan,
      instructions: t.custom_domain ? null : canCustomDomain ? {
        step1: `Add a CNAME record for your domain pointing to: ${tenant.slug}.tours.yourplatform.com`,
        step2: 'Wait for DNS propagation (usually a few minutes)',
        step3: 'Click "Verify Domain" below to check verification status',
      } : null,
    }
  });
});

// POST /api/domains - set custom domain
app.post('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');
  const { domain } = await c.req.json();

  if (!domain) return c.json({ success: false, error: 'Domain is required' }, 400);

  // Validate domain format
  const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-_.]+\.[a-zA-Z]{2,}$/;
  if (!domainRegex.test(domain)) {
    return c.json({ success: false, error: 'Invalid domain format' }, 400);
  }

  // Check plan
  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);
  const [plan] = await db.select().from(plans).where(eq(plans.slug, t.plan)).limit(1);
  const features = JSON.parse(plan?.features || '[]');
  if (!features.includes('custom_domain') && !features.includes('*')) {
    return c.json({ success: false, error: 'Custom domain requires Pro or Enterprise plan' }, 403);
  }

  // Check domain isn't taken by another tenant
  const [existing] = await db.select().from(tenants)
    .where(eq(tenants.custom_domain, domain)).limit(1);
  if (existing && existing.id !== tenant.id) {
    return c.json({ success: false, error: 'Domain already in use' }, 409);
  }

  // Generate CNAME target for this tenant
  const cnameTarget = `${tenant.slug}.tours.${process.env.PLATFORM_DOMAIN || 'yourplatform.com'}`;

  // Generate TXT challenge for verification
  const txtChallenge = `realsee-verify=${nanoid(16)}`;

  await db.update(tenants).set({
    custom_domain: domain,
    domain_verified: false,
    domain_txt_challenge: txtChallenge,
    domain_cname_target: cnameTarget,
    updated_at: new Date(),
  }).where(eq(tenants.id, tenant.id));

  return c.json({
    success: true,
    data: {
      domain,
      cname_target: cnameTarget,
      txt_challenge: txtChallenge,
      instructions: {
        cname: `Add a CNAME record: ${domain} → ${cnameTarget}`,
        txt: `Add a TXT record: _realsee.${domain} → ${txtChallenge}`,
        note: 'CNAME is required for SSL. TXT is optional for extra verification.',
      }
    }
  }, 201);
});

// DELETE /api/domains - remove custom domain
app.delete('/', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');

  await db.update(tenants).set({
    custom_domain: null,
    domain_verified: false,
    domain_txt_challenge: null,
    domain_cname_target: null,
    updated_at: new Date(),
  }).where(eq(tenants.id, tenant.id));

  return c.json({ success: true });
});

// POST /api/domains/verify - check domain verification status
app.post('/verify', async (c) => {
  const db = c.get('db');
  const tenant = c.get('tenant');

  const [t] = await db.select().from(tenants).where(eq(tenants.id, tenant.id)).limit(1);

  if (!t.custom_domain) {
    return c.json({ success: false, error: 'No domain configured' }, 400);
  }

  if (!t.domain_cname_target) {
    return c.json({ success: false, error: 'CNAME target not set' }, 400);
  }

  // In production: query Cloudflare API to check DNS status
  // For now: simulate verification by checking if CNAME resolves
  const cfToken = c.env.CLOUDFLARE_API_TOKEN;
  const cfZoneId = c.env.CLOUDFLARE_ZONE_ID;

  if (cfToken && cfZoneId && t.custom_domain) {
    try {
      // Check CNAME via Cloudflare API
      const dnsRes = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${cfZoneId}/dns_records?type=CNAME&name=${t.custom_domain}`,
        { headers: { Authorization: `Bearer ${cfToken}` } }
      );
      const dnsData = await dnsRes.json();

      const cnameRecord = dnsData.result?.find((r: any) => r.type === 'CNAME');
      const cnameOk = cnameRecord?.content === t.domain_cname_target;

      if (cnameOk) {
        await db.update(tenants).set({
          domain_verified: true,
          domain_txt_challenge: null,
          updated_at: new Date(),
        }).where(eq(tenants.id, tenant.id));

        return c.json({
          success: true,
          data: { verified: true, domain: t.custom_domain }
        });
      }

      return c.json({
        success: true,
        data: {
          verified: false,
          domain: t.custom_domain,
          checks: {
            cname: cnameRecord ? (cnameRecord.content === t.domain_cname_target ? 'OK' : `Points to ${cnameRecord.content}, expected ${t.domain_cname_target}`) : 'Not found',
            dns_prop: 'Pending (may take a few minutes)',
          }
        }
      });
    } catch {
      // Fall through to simulation
    }
  }

  // Simulation mode (no Cloudflare credentials)
  return c.json({
    success: true,
    data: {
      verified: false,
      domain: t.custom_domain,
      simulated: true,
      message: 'Cloudflare API not configured. In production, set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID env vars.',
    }
  });
});

export default app;
