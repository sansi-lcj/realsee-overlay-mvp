import { eq, sql } from 'drizzle-orm';

export async function checkSpaceLimit(db: any, tenantId: string, tenant: any): Promise<boolean> {
  const { spaces } = await import('../schema');
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(spaces)
    .where(eq(spaces.tenant_id, tenantId));
  return count < (tenant?.spaces_limit || 3);
}

export async function updateStorageUsed(db: any, tenantId: string, deltaBytes: number) {
  const { tenants } = await import('../schema');
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
  if (!tenant) return;
  await db.update(tenants).set({
    storage_used_bytes: Math.max(0, tenant.storage_used_bytes + deltaBytes),
    updated_at: new Date(),
  }).where(eq(tenants.id, tenantId));
}

export const PLAN_LIMITS: Record<string, any> = {
  free: { spaces: 3, users: 1, storageGb: 1, features: ['branding', 'tags', 'menu', 'multilingual'] },
  pro: { spaces: 50, users: 10, storageGb: 50, features: ['*'] },
  enterprise: { spaces: -1, users: -1, storageGb: 500, features: ['*'] },
};
