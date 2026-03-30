// Shared types used by both frontend and API
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'suspended' | 'cancelled';
  logo_url?: string;
  custom_domain?: string;
  spaces_limit: number;
  users_limit: number;
}

export interface TenantUser {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
}

export interface Space {
  id: string;
  tenant_id: string;
  realsee_space_id: string;
  title: string;
  description?: string;
  cover_image_url?: string;
  views_count: number;
  is_published: boolean;
  created_at: number;
  updated_at: number;
}

export interface Skin {
  id: string;
  space_id: string;
  name: string;
  is_active: boolean;
  config: SkinConfig;
}

export interface SkinConfig {
  colors?: Record<string, string>;
  fonts?: Record<string, string>;
  logo?: { url?: string; width?: number; position?: string };
  music?: { url?: string; autoplay?: boolean; volume?: number };
  branding?: { companyName?: string; companyUrl?: string; showPoweredBy?: boolean };
}

export interface Tag {
  id: string;
  skin_id: string;
  category_id?: string;
  type: 'info' | 'popup' | 'video' | 'audio' | 'link' | 'html';
  title: string;
  content: string;
  position_data: Record<string, any>;
  popup_config: Record<string, any>;
  sort_order: number;
  visible: boolean;
}

export interface MenuItem {
  id: string;
  skin_id: string;
  type: 'link' | 'tag' | 'category' | 'search' | 'media' | 'external';
  label: string;
  icon?: string;
  url?: string;
  tag_id?: string;
  parent_id?: string;
  sort_order: number;
  config: Record<string, any>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
