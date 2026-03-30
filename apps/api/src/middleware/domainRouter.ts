import { Context, Next } from 'hono';
import { eq } from 'drizzle-orm';
import { tenants } from '../schema';

/**
 * Domain Router Middleware
 *
 * Extracts tenant from hostname:
 * - Subdomain pattern: {tenantSlug}.tours.example.com
 * - Custom domain: {customDomain}
 *
 * Sets:
 *   c.set('resolvedTenant', tenant)
 *   c.set('isCustomDomain', boolean)
 */
export async function domainRouter(c: Context, next: Next) {
  const hostname = c.req.header('Host') || '';
  const db = c.get('db');

  // Parse hostname (remove port if present)
  const host = hostname.split(':')[0];

  // Get platform domain from env
  const platformDomain = process.env.PLATFORM_DOMAIN || 'yourplatform.com';
  const toursSubdomain = `tours.${platformDomain}`;

  let resolvedTenant: any = null;
  let isCustomDomain = false;

  if (host.endsWith(`.${toursSubdomain}`)) {
    // Subdomain pattern: acme.tours.example.com
    const slug = host.replace(`.${toursSubdomain}`, '').replace(/^https?:\/\//, '');
    if (slug && slug !== 'www' && slug !== 'api') {
      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, slug))
        .limit(1);
      if (tenant && tenant.status === 'active') {
        resolvedTenant = tenant;
      }
    }
  } else if (!host.endsWith(platformDomain) && host !== platformDomain && !host.startsWith('www.')) {
    // Custom domain: tours.acme.com
    const customDomain = host.startsWith('www.') ? host.slice(4) : host;
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.custom_domain, customDomain))
      .limit(1);
    if (tenant && tenant.status === 'active' && tenant.domain_verified) {
      resolvedTenant = tenant;
      isCustomDomain = true;
    }
  }

  // Store on context
  c.set('resolvedTenant', resolvedTenant);
  c.set('isCustomDomain', isCustomDomain);
  c.set('requestHost', host);

  await next();
}

/**
 * Serve tenant's public viewer for custom domain / subdomain requests
 * When resolvedTenant is set and path is /view/*, serve without tenant slug in URL
 */
export async function tenantViewerRouter(c: Context, next: Next) {
  const resolvedTenant = c.get('resolvedTenant');
  const path = c.req.path;

  if (resolvedTenant && (path.startsWith('/view/') || path === '/')) {
    // Rewrite path to include tenant slug (needed for API calls)
    c.req.path = `/tenant/${resolvedTenant.slug}${path}`;
  }

  await next();
}
