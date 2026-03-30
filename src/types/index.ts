// ============================================================
// Core Types for Realsee Overlay MVP
// ============================================================

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'member' | 'viewer';
  avatar_url?: string;
  created_at: number;
  updated_at: number;
}

export interface Space {
  id: string;
  user_id: string;
  realsee_space_id: string;
  title: string;
  description?: string;
  cover_image_url?: string;
  shared_secret?: string;
  created_at: number;
  updated_at: number;
}

export interface Skin {
  id: string;
  space_id: string;
  name: string;
  is_active: number;
  config: SkinConfig;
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
    showPowerdBy?: boolean;
  };
}

export interface TagCategory {
  id: string;
  skin_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  created_at: number;
}

export interface Tag {
  id: string;
  skin_id: string;
  category_id?: string;
  type: 'info' | 'popup' | 'video' | 'audio' | 'link' | 'html';
  title: string;
  content: string;
  position_data: PositionData;
  popup_config: PopupConfig;
  sort_order: number;
  visible: number;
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
  skin_id: string;
  type: 'link' | 'tag' | 'category' | 'search' | 'media' | 'external';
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
  skin_id: string;
  title?: string;
  content: string;
  media_type: 'none' | 'image' | 'video' | '360';
  media_url?: string;
  media_second_url?: string;
  cta_text?: string;
  cta_url?: string;
  cta_target: '_self' | '_blank';
  show_once: number;
  is_active: number;
  created_at: number;
}

export interface HighlightReel {
  id: string;
  skin_id: string;
  name: string;
  description?: string;
  thumbnail_url?: string;
  config: HighlightReelConfig;
  sort_order: number;
  is_active: number;
  created_at: number;
}

export interface HighlightReelConfig {
  waypoints: Waypoint[];
  transition: 'fade' | 'slide' | 'zoom';
  autoplay?: boolean;
  autoplayDelay?: number;
}

export interface Waypoint {
  panoramaIndex: number;
  position: { x: number; y: number; z: number };
  rotation: { yaw: number; pitch: number };
  text?: string;
}

export interface ScanPoint {
  id: string;
  space_id: string;
  name: string;
  scan_point_id: string;
  floor: number;
  is_active: number;
  sort_order: number;
  config: Record<string, unknown>;
  created_at: number;
}

export interface Visit {
  id: string;
  space_id: string;
  skin_id?: string;
  visited_at: number;
  duration_seconds?: number;
  country?: string;
  city?: string;
  device?: string;
  referrer?: string;
}

// Realsee Work Data Types
export interface RealseeWork {
  model?: object;
  data?: {
    panoramas?: Panorama[];
    floors?: Floor[];
    merged?: string;
    rooms?: Room[];
    doors?: Door[];
    windows?: Window[];
    // ... other fields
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

export interface Room {
  id: string;
  name: string;
  floor: number;
  bounds: [number, number][];
}

export interface Door {
  id: string;
  position: { x: number; y: number; z: number };
  yaw: number;
  width: number;
}

export interface Window {
  id: string;
  position: { x: number; y: number; z: number };
  yaw: number;
  width: number;
}

// API Response Types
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
