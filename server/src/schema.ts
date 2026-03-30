import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['admin', 'member', 'viewer'] }).notNull().default('member'),
  avatar_url: text('avatar_url'),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const spaces = sqliteTable('spaces', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id),
  realsee_space_id: text('realsee_space_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  cover_image_url: text('cover_image_url'),
  shared_secret: text('shared_secret'),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const skins = sqliteTable('skins', {
  id: text('id').primaryKey(),
  space_id: text('space_id').notNull().references(() => spaces.id, { onDelete: 'cascade' }),
  name: text('name').notNull().default('Default'),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  config: text('config', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const tagCategories = sqliteTable('tag_categories', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  icon: text('icon').default('tag'),
  color: text('color').default('#3B82F6'),
  sort_order: integer('sort_order').notNull().default(0),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  category_id: text('category_id').references(() => tagCategories.id, { onDelete: 'set null' }),
  type: text('type', { enum: ['info', 'popup', 'video', 'audio', 'link', 'html'] }).notNull().default('info'),
  title: text('title').notNull(),
  content: text('content').notNull().default(''),
  position_data: text('position_data', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  popup_config: text('popup_config', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  sort_order: integer('sort_order').notNull().default(0),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const menuItems = sqliteTable('menu_items', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['link', 'tag', 'category', 'search', 'media', 'external'] }).notNull().default('link'),
  label: text('label').notNull(),
  icon: text('icon'),
  url: text('url'),
  tag_id: text('tag_id').references(() => tags.id, { onDelete: 'set null' }),
  parent_id: text('parent_id'),
  sort_order: integer('sort_order').notNull().default(0),
  config: text('config', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const entryPopups = sqliteTable('entry_popups', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  title: text('title'),
  content: text('content').default(''),
  media_type: text('media_type', { enum: ['none', 'image', 'video', '360'] }).default('none'),
  media_url: text('media_url'),
  media_second_url: text('media_second_url'),
  cta_text: text('cta_text'),
  cta_url: text('cta_url'),
  cta_target: text('cta_target', { enum: ['_self', '_blank'] }).default('_self'),
  show_once: integer('show_once', { mode: 'boolean' }).notNull().default(true),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const highlightReels = sqliteTable('highlight_reels', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  thumbnail_url: text('thumbnail_url'),
  config: text('config', { mode: 'json' }).notNull().$defaultFn(() => ({ waypoints: [], transition: 'fade' })),
  sort_order: integer('sort_order').notNull().default(0),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const visits = sqliteTable('visits', {
  id: text('id').primaryKey(),
  space_id: text('space_id').notNull().references(() => spaces.id, { onDelete: 'cascade' }),
  skin_id: text('skin_id').references(() => skins.id, { onDelete: 'set null' }),
  visited_at: integer('visited_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  duration_seconds: integer('duration_seconds'),
  country: text('country'),
  city: text('city'),
  device: text('device'),
  referrer: text('referrer'),
});

export const scanPoints = sqliteTable('scan_points', {
  id: text('id').primaryKey(),
  space_id: text('space_id').notNull().references(() => spaces.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  scan_point_id: text('scan_point_id').notNull(),
  floor: integer('floor').default(0),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  sort_order: integer('sort_order').notNull().default(0),
  config: text('config', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const spacePasswords = sqliteTable('space_passwords', {
  id: text('id').primaryKey(),
  space_id: text('space_id').notNull().references(() => spaces.id, { onDelete: 'cascade' }),
  password_hash: text('password_hash').notNull(),
  max_uses: integer('max_uses'),
  use_count: integer('use_count').notNull().default(0),
  expires_at: integer('expires_at', { mode: 'timestamp' }),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const multilingualTexts = sqliteTable('multilingual_texts', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  key: text('key').notNull(),
  lang: text('lang').notNull().default('en'),
  value: text('value').notNull(),
});

export const mediaFiles = sqliteTable('media_files', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id),
  filename: text('filename').notNull(),
  original_name: text('original_name').notNull(),
  mime_type: text('mime_type').notNull(),
  size_bytes: integer('size_bytes').notNull(),
  r2_key: text('r2_key').notNull(),
  cdn_url: text('cdn_url'),
  folder: text('folder').default('/'),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const sweepActions = sqliteTable('sweep_actions', {
  id: text('id').primaryKey(),
  skin_id: text('skin_id').notNull().references(() => skins.id, { onDelete: 'cascade' }),
  sweep_point_id: text('sweep_point_id').notNull(),
  action_type: text('action_type', { enum: ['show_tag', 'play_video', 'navigate', 'popup'] }).notNull(),
  action_config: text('action_config', { mode: 'json' }).notNull().$defaultFn(() => ({})),
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});
