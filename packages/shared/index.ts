// ============================================================
// Shared Types - used by both Frontend and API
// ============================================================

// ============================================================
// TENANT / SAAS CORE
// ============================================================

export type PlanSlug = 'free' | 'pro' | 'enterprise';
export type TenantStatus = 'active' | 'suspended' | 'cancelled';
export type UserRole = 'owner' | 'admin' | 'member' | 'viewer';
export type TagType = 'info' | 'popup' | 'video' | 'audio' | 'link' | 'html';
export type MenuItemType = 'link' | 'tag' | 'category' | 'search' | 'media' | 'external';
export type MediaType = 'none' | 'image' | 'video' | '360';

// ============================================================
// ENTITIES
// ============================================================

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: PlanSlug;
  status: TenantStatus;
  logo_url?: string;
  custom_domain?: string;
  storage_used_bytes: number;
  storage_limit_bytes: number;
  spaces_limit: number;
  users_limit: number;
  expires_at?: number;
  trial_ends_at?: number;
  created_at: number;
  updated_at: number;
}

export interface TenantUser {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url?: string;
  is_active: boolean;
  last_login_at?: number;
  created_at: number;
  updated_at: number;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  price_monthly_cents: number;
  price_yearly_cents: number;
  storage_bytes: number;
  spaces_limit: number;
  users_limit: number;
  bandwidth_gb_monthly: number;
  features: string[];
  is_active: boolean;
  sort_order: number;
}

export interface Space {
  id: string;
  tenant_id: string;
  realsee_space_id: string;
  title: string;
  description?: string;
  cover_image_url?: string;
  shared_secret?: string;
  views_count: number;
  is_published: boolean;
  created_at: number;
  updated_at: number;
}

export interface Skin {
  id: string;
  tenant_id: string;
  space_id: string;
  name: string;
  is_active: boolean;
  config: SkinConfig;
  views_count: number;
  created_at: number;
  updated_at: number;
}

export interface SkinConfig {
  colors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    text?: string;
    menuBg?: string;
    menuText?: string;
  };
  fonts?: {
    family?: string;
    heading?: string;
  };
  logo?: {
    url?: string;
    width?: number;
    height?: number;
    position?: 'top-left' | 'top-center' | 'top-right';
  };
  music?: {
    url?: string;
    autoplay?: boolean;
    volume?: number;
  };
  branding?: {
    companyName?: string;
    companyUrl?: string;
    showPoweredBy?: boolean;
  };
}

export interface TagCategory {
  id: string;
  tenant_id: string;
  skin_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  created_at: number;
}

export interface Tag {
  id: string;
  tenant_id: string;
  skin_id: string;
  category_id?: string;
  type: TagType;
  title: string;
  content: string;
  position_data: PositionData;
  popup_config: PopupConfig;
  sort_order: number;
  visible: boolean;
  created_at: number;
  updated_at: number;
}

export interface PositionData {
  floor?: number;
  x: number;
  y: number;
  z: number;
  panoramaIndex: number;
}

export interface PopupConfig {
  width?: number;
  height?: number;
  autoClose?: boolean;
  closeOnBackdrop?: boolean;
}

export interface MenuItem {
  id: string;
  tenant_id: string;
  skin_id: string;
  type: MenuItemType;
  label: string;
  icon?: string;
  url?: string;
  tag_id?: string;
  parent_id?: string;
  sort_order: number;
  config: Record<string, unknown>;
  created_at: number;
}

export interface EntryPopup {
  id: string;
  tenant_id: string;
  skin_id: string;
  title?: string;
  content: string;
  media_type: MediaType;
  media_url?: string;
  cta_text?: string;
  cta_url?: string;
  cta_target: '_self' | '_blank';
  show_once: boolean;
  is_active: boolean;
  created_at: number;
}

export interface ScanPoint {
  id: string;
  tenant_id: string;
  space_id: string;
  name: string;
  scan_point_id: string;
  floor: number;
  is_active: boolean;
  sort_order: number;
  config: Record<string, unknown>;
  created_at: number;
}

export interface Visit {
  id: string;
  tenant_id: string;
  space_id: string;
  skin_id?: string;
  visited_at: number;
  duration_seconds?: number;
  country?: string;
  city?: string;
  device?: string;
  referrer?: string;
}

// ============================================================
// API RESPONSE
// ============================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================================
// REALSEE WORK DATA
// ============================================================

export interface RealseeWork {
  model?: object;
  data?: {
    panoramas?: Panorama[];
    floors?: Floor[];
    merged?: string;
    rooms?: Room[];
  };
  floorplanServerData?: FloorplanData;
  modelRoomLabels?: RoomLabel[];
}

export interface Panorama {
  id: string;
  index: number;
  pose: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number };
  image?: { thumbnail: string; original: string; print?: string };
  visible?: boolean;
}

export interface Floor {
  id: string;
  name: string;
  index: number;
}

export interface FloorplanData {
  width: number;
  height: number;
  image: string;
  scale: number;
  origin: { x: number; y: number };
  rotation: number;
}

export interface RoomLabel {
  id: string;
  roomName: string;
  polygon: [number, number][];
  centroid: { x: number; y: number };
}
