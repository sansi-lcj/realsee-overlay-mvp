-- ============================================================
-- Realsee Overlay MVP - D1 Database Schema
-- ============================================================

-- 用户 / 租户
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin', 'member', 'viewer')),
  avatar_url TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 空间（关联 Realsee Space）
CREATE TABLE IF NOT EXISTS spaces (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  realsee_space_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  shared_secret TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 皮肤配置（一空间一皮肤或多皮肤）
CREATE TABLE IF NOT EXISTS skins (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  is_active INTEGER NOT NULL DEFAULT 0,
  config TEXT NOT NULL DEFAULT '{}',  -- JSON: colors, fonts, logo, music, etc.
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 标签分类
CREATE TABLE IF NOT EXISTS tag_categories (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'tag',
  color TEXT DEFAULT '#3B82F6',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 标签
CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES tag_categories(id) ON DELETE SET NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK(type IN ('info', 'popup', 'video', 'audio', 'link', 'html')),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  position_data TEXT NOT NULL DEFAULT '{}',  -- JSON: floor, x, y, z, panoramaIndex
  popup_config TEXT DEFAULT '{}',  -- JSON: width, height, etc.
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 菜单项
CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'link' CHECK(type IN ('link', 'tag', 'category', 'search', 'media', 'external')),
  label TEXT NOT NULL,
  icon TEXT,
  url TEXT,
  tag_id TEXT REFERENCES tags(id) ON DELETE SET NULL,
  parent_id TEXT REFERENCES menu_items(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  config TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 入口弹窗
CREATE TABLE IF NOT EXISTS entry_popups (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT DEFAULT '',
  media_type TEXT DEFAULT 'none' CHECK(media_type IN ('none', 'image', 'video', '360')),
  media_url TEXT,
  media_second_url TEXT,
  cta_text TEXT,
  cta_url TEXT,
  cta_target TEXT DEFAULT '_self' CHECK(cta_target IN ('_self', '_blank')),
  show_once INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Highlight Reels
CREATE TABLE IF NOT EXISTS highlight_reels (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  config TEXT NOT NULL DEFAULT '{}',  -- JSON: waypoints, transition
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 访问统计
CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  skin_id TEXT REFERENCES skins(id) ON DELETE SET NULL,
  visited_at INTEGER NOT NULL DEFAULT (unixepoch()),
  duration_seconds INTEGER,
  country TEXT,
  city TEXT,
  device TEXT,
  referrer TEXT
);

-- 扫描点（楼层）配置
CREATE TABLE IF NOT EXISTS scan_points (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scan_point_id TEXT NOT NULL,
  floor INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  config TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 密码保护
CREATE TABLE IF NOT EXISTS space_passwords (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  max_uses INTEGER,
  use_count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 多语言文案
CREATE TABLE IF NOT EXISTS multilingual_texts (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  value TEXT NOT NULL,
  UNIQUE(skin_id, key, lang)
);

-- 媒体文件
CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  cdn_url TEXT,
  folder TEXT DEFAULT '/',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Sweep Point Actions
CREATE TABLE IF NOT EXISTS sweep_actions (
  id TEXT PRIMARY KEY,
  skin_id TEXT NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  sweep_point_id TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK(action_type IN ('show_tag', 'play_video', 'navigate', 'popup')),
  action_config TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_spaces_user ON spaces(user_id);
CREATE INDEX IF NOT EXISTS idx_skins_space ON skins(space_id);
CREATE INDEX IF NOT EXISTS idx_tags_skin ON tags(skin_id);
CREATE INDEX IF NOT EXISTS idx_tags_category ON tags(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_skin ON menu_items(skin_id);
CREATE INDEX IF NOT EXISTS idx_visits_space ON visits(space_id);
CREATE INDEX IF NOT EXISTS idx_visits_skin ON visits(skin_id);
CREATE INDEX IF NOT EXISTS idx_scanpoints_space ON scan_points(space_id);
CREATE INDEX IF NOT EXISTS idx_multilang_skin ON multilingual_texts(skin_id, lang);
CREATE INDEX IF NOT EXISTS idx_media_user ON media_files(user_id);
