-- ============================================================
-- Realsee Overlay SaaS - Full Multi-Tenant Schema
-- Cloudflare D1 / SQLite
-- ============================================================

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK(plan IN ('free','pro','enterprise')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','cancelled')),
  logo_url TEXT,
  custom_domain TEXT,
  domain_verified INTEGER NOT NULL DEFAULT 0,
  domain_txt_challenge TEXT,
  domain_cname_target TEXT,
  storage_used_bytes INTEGER NOT NULL DEFAULT 0,
  storage_limit_bytes INTEGER NOT NULL DEFAULT 1073741824,
  spaces_limit INTEGER NOT NULL DEFAULT 3,
  users_limit INTEGER NOT NULL DEFAULT 1,
  bandwidth_used_bytes INTEGER NOT NULL DEFAULT 0,
  bandwidth_limit_bytes INTEGER NOT NULL DEFAULT 5368709120,
  expires_at INTEGER,
  trial_ends_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('owner','admin','member','viewer')),
  avatar_url TEXT,
  last_login_at INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  price_monthly_cents INTEGER NOT NULL DEFAULT 0,
  price_yearly_cents INTEGER NOT NULL DEFAULT 0,
  storage_bytes INTEGER NOT NULL DEFAULT 1073741824,
  spaces_limit INTEGER NOT NULL DEFAULT 3,
  users_limit INTEGER NOT NULL DEFAULT 1,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 5368709120,
  custom_domain INTEGER NOT NULL DEFAULT 0,
  white_label INTEGER NOT NULL DEFAULT 0,
  api_access INTEGER NOT NULL DEFAULT 0,
  features TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','past_due','cancelled','trialing')),
  current_period_start INTEGER NOT NULL,
  current_period_end INTEGER NOT NULL,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  external_subscription_id TEXT,
  external_customer_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_invitations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  invited_by TEXT NOT NULL REFERENCES tenant_users(id),
  token TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  accepted_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  stripe_invoice_id TEXT,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS spaces (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  realsee_space_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  shared_secret TEXT,
  views_count INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  slug TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS skins (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  is_active INTEGER NOT NULL DEFAULT 0,
  config TEXT NOT NULL DEFAULT '{}',
  views_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  category_id TEXT,
  type TEXT NOT NULL DEFAULT 'info' CHECK(type IN ('info','popup','video','audio','link','html')),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  position_data TEXT NOT NULL DEFAULT '{}',
  popup_config TEXT NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tag_categories (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'tag',
  color TEXT DEFAULT '#3B82F6',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'link' CHECK(type IN ('link','tag','category','search','media','external')),
  label TEXT NOT NULL,
  icon TEXT,
  url TEXT,
  tag_id TEXT,
  parent_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  config TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS entry_popups (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT DEFAULT '',
  media_type TEXT DEFAULT 'none',
  media_url TEXT,
  media_second_url TEXT,
  cta_text TEXT,
  cta_url TEXT,
  cta_target TEXT DEFAULT '_self',
  show_once INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS highlight_reels (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  config TEXT NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  skin_id TEXT,
  visited_at INTEGER NOT NULL,
  duration_seconds INTEGER,
  country TEXT,
  city TEXT,
  device TEXT,
  referrer TEXT,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scan_points (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scan_point_id TEXT NOT NULL,
  floor INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  config TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS space_passwords (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  max_uses INTEGER,
  use_count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES tenant_users(id),
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  cdn_url TEXT,
  folder TEXT DEFAULT '/',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS multilingual_texts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  value TEXT NOT NULL,
  UNIQUE(skin_id, key, lang),
  created_at INTEGER NOT NULL
);

-- ============================================================
-- SEED: Plans
-- ============================================================
INSERT OR IGNORE INTO plans (id, name, slug, price_monthly_cents, price_yearly_cents, storage_bytes, spaces_limit, users_limit, bandwidth_bytes, custom_domain, white_label, api_access, features, sort_order) VALUES
  ('plan_free', 'Free', 'free', 0, 0,
    1073741824, 3, 1, 5368709120,
    0, 0, 0,
    '["branding","tags","menu","multilingual","basic_analytics"]',
    1),

  ('plan_pro', 'Pro', 'pro', 990, 9900,
    53687091200, 50, 10, 53687091200,
    1, 1, 0,
    '["branding","tags","menu","multilingual","analytics","passwords","white_label","custom_domain","highlight_reels"]',
    2),

  ('plan_enterprise', 'Enterprise', 'enterprise', 4990, 49900,
    536870912000, -1, -1, 536870912000,
    1, 1, 1,
    '["*"]',
    3);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_tenant_users_tenant ON tenant_users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_users_email ON tenant_users(email);
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_custom_domain ON tenants(custom_domain);
CREATE INDEX IF NOT EXISTS idx_spaces_tenant ON spaces(tenant_id);
CREATE INDEX IF NOT EXISTS idx_skins_space ON skins(space_id);
CREATE INDEX IF NOT EXISTS idx_tags_skin ON tags(skin_id);
CREATE INDEX IF NOT EXISTS idx_menu_skin ON menu_items(skin_id);
CREATE INDEX IF NOT EXISTS idx_visits_space ON visits(space_id);
CREATE INDEX IF NOT EXISTS idx_visits_tenant ON visits(tenant_id);
CREATE INDEX IF NOT EXISTS idx_visits_date ON visits(visited_at);
CREATE INDEX IF NOT EXISTS idx_media_tenant ON media_files(tenant_id);
CREATE INDEX IF NOT EXISTS idx_media_user ON media_files(user_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON tenant_invitations(token);
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions(tenant_id);
