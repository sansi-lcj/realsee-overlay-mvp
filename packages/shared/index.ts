import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const tenants = sqliteTable('tenants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),           // URL identifier, e.g. "acme"
  plan: text('plan').notNull().default('free'),
  status: text('status').notNull().default('active'),
  logo_url: text('logo_url'),
  custom_domain: text('custom_domain'),              // e.g. "tours.acme.com"
  domain_verified: integer('domain_verified', { mode: 'boolean' }).notNull().default(false),
  domain_txt_challenge: text('domain_txt_challenge'), // TXT record for verification
  domain_cname_target: text('domain_cname_target'),  // CNAME target to give tenant
  storage_used_bytes: integer('storage_used_bytes').notNull().default(0),
  storage_limit_bytes: integer('storage_limit_bytes').notNull().default(1073741824),
  spaces_limit: integer('spaces_limit').notNull().default(3),
  users_limit: integer('users_limit').notNull().default(1),
  bandwidth_used_bytes: integer('bandwidth_used_bytes').notNull().default(0),
  bandwidth_limit_bytes: integer('bandwidth_limit_bytes').notNull().default(5368709120), // 5GB/mo default
  expires_at: integer('expires_at'),
  trial_ends_at: integer('trial_ends_at'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const tenantUsers = sqliteTable('tenant_users', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  email: text('email').notNull(),
  password_hash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('member'),
  avatar_url: text('avatar_url'),
  last_login_at: integer('last_login_at'),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const plans = sqliteTable('plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  price_monthly_cents: integer('price_monthly_cents').notNull().default(0),
  price_yearly_cents: integer('price_yearly_cents').notNull().default(0),
  storage_bytes: integer('storage_bytes').notNull().default(1073741824),
  spaces_limit: integer('spaces_limit').notNull().default(3),
  users_limit: integer('users_limit').notNull().default(1),
  bandwidth_bytes: integer('bandwidth_bytes').notNull().default(5368709120),
  custom_domain: integer('custom_domain', { mode: 'boolean' }).notNull().default(false),
  white_label: integer('white_label', { mode: 'boolean' }).notNull().default(false),
  api_access: integer('api_access', { mode: 'boolean' }).notNull().default(false),
  features: text('features').notNull().default('[]'),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  sort_order: integer('sort_order').notNull().default(0),
});

export const subscriptions = sqliteTable('subscriptions', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  plan_id: text('plan_id').notNull().references(() => plans.id),
  status: text('status').notNull().default('active'),
  current_period_start: integer('current_period_start').notNull(),
  current_period_end: integer('current_period_end').notNull(),
  cancel_at_period_end: integer('cancel_at_period_end', { mode: 'boolean' }).notNull().default(false),
  external_subscription_id: text('external_subscription_id'),
  external_customer_id: text('external_customer_id'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const tenantInvitations = sqliteTable('tenant_invitations', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  email: text('email').notNull(),
  role: text('role').notNull().default('member'),
  invited_by: text('invited_by').notNull().references(() => tenantUsers.id),
  token: text('token').notNull().unique(),
  expires_at: integer('expires_at').notNull(),
  accepted_at: integer('accepted_at'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

// Billing (Stripe integration ready)
export const invoices = sqliteTable('invoices', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  stripe_invoice_id: text('stripe_invoice_id'),
  amount_cents: integer('amount_cents').notNull(),
  status: text('status').notNull().default('pending'),
  paid_at: integer('paid_at'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

// Application tables
export const spaces = sqliteTable('spaces', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  realsee_space_id: text('realsee_space_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  cover_image_url: text('cover_image_url'),
  shared_secret: text('shared_secret'),
  views_count: integer('views_count').notNull().default(0),
  is_published: integer('is_published', { mode: 'boolean' }).notNull().default(true),
  slug: text('slug'),  // URL-friendly identifier within tenant
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const skins = sqliteTable('skins', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  space_id: text('space_id').notNull().references(() => spaces.id),
  name: text('name').notNull().default('Default'),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  config: text('config').notNull().default('{}'),
  views_count: integer('views_count').notNull().default(0),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  category_id: text('category_id'),
  type: text('type').notNull().default('info'),
  title: text('title').notNull(),
  content: text('content').notNull().default(''),
  position_data: text('position_data').notNull().default('{}'),
  popup_config: text('popup_config').notNull().default('{}'),
  sort_order: integer('sort_order').notNull().default(0),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updated_at: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const tagCategories = sqliteTable('tag_categories', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  name: text('name').notNull(),
  icon: text('icon').default('tag'),
  color: text('color').default('#3B82F6'),
  sort_order: integer('sort_order').notNull().default(0),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const menuItems = sqliteTable('menu_items', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  type: text('type').notNull().default('link'),
  label: text('label').notNull(),
  icon: text('icon'),
  url: text('url'),
  tag_id: text('tag_id'),
  parent_id: text('parent_id'),
  sort_order: integer('sort_order').notNull().default(0),
  config: text('config').notNull().default('{}'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const entryPopups = sqliteTable('entry_popups', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  title: text('title'),
  content: text('content').default(''),
  media_type: text('media_type').default('none'),
  media_url: text('media_url'),
  media_second_url: text('media_second_url'),
  cta_text: text('cta_text'),
  cta_url: text('cta_url'),
  cta_target: text('cta_target').default('_self'),
  show_once: integer('show_once', { mode: 'boolean' }).notNull().default(true),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const highlightReels = sqliteTable('highlight_reels', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  name: text('name').notNull(),
  description: text('description'),
  thumbnail_url: text('thumbnail_url'),
  config: text('config').notNull().default('{}'),
  sort_order: integer('sort_order').notNull().default(0),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const visits = sqliteTable('visits', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  space_id: text('space_id').notNull().references(() => spaces.id),
  skin_id: text('skin_id'),
  visited_at: integer('visited_at').notNull().$defaultFn(() => Date.now()),
  duration_seconds: integer('duration_seconds'),
  country: text('country'),
  city: text('city'),
  device: text('device'),
  referrer: text('referrer'),
  bandwidth_bytes: integer('bandwidth_bytes').notNull().default(0),
});

export const scanPoints = sqliteTable('scan_points', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  space_id: text('space_id').notNull().references(() => spaces.id),
  name: text('name').notNull(),
  scan_point_id: text('scan_point_id').notNull(),
  floor: integer('floor').default(0),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  sort_order: integer('sort_order').notNull().default(0),
  config: text('config').notNull().default('{}'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const spacePasswords = sqliteTable('space_passwords', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  space_id: text('space_id').notNull().references(() => spaces.id),
  password_hash: text('password_hash').notNull(),
  max_uses: integer('max_uses'),
  use_count: integer('use_count').notNull().default(0),
  expires_at: integer('expires_at'),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const mediaFiles = sqliteTable('media_files', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  user_id: text('user_id').notNull().references(() => tenantUsers.id),
  filename: text('filename').notNull(),
  original_name: text('original_name').notNull(),
  mime_type: text('mime_type').notNull(),
  size_bytes: integer('size_bytes').notNull(),
  r2_key: text('r2_key').notNull(),
  cdn_url: text('cdn_url'),
  folder: text('folder').default('/'),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const multilingualTexts = sqliteTable('multilingual_texts', {
  id: text('id').primaryKey(),
  tenant_id: text('tenant_id').notNull().references(() => tenants.id),
  skin_id: text('skin_id').notNull().references(() => skins.id),
  key: text('key').notNull(),
  lang: text('lang').notNull().default('en'),
  value: text('value').notNull(),
  UNIQUE(skin_id, key, lang),
  created_at: integer('created_at').notNull().$defaultFn(() => Date.now()),
});
