// ============================================================
// API Client - Cloudflare Workers Backend
// ============================================================

import type { ApiResponse, PaginatedResponse } from '../types';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  // Attach auth token if present
  const token = localStorage.getItem('auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new ApiError(
      body.message || body.error || `HTTP ${response.status}`,
      response.status,
      body.code
    );
  }

  return response.json();
}

// ============================================================
// Auth
// ============================================================

export const authApi = {
  login: (email: string, password: string) =>
    request<ApiResponse<{ token: string; user: any }>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    request<ApiResponse<{ token: string; user: any }>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),

  me: () =>
    request<ApiResponse<any>>('/auth/me'),

  logout: () =>
    request<ApiResponse<void>>('/auth/logout', { method: 'POST' }),
};

// ============================================================
// Spaces
// ============================================================

export const spacesApi = {
  list: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<ApiResponse<PaginatedResponse<any>>>('/spaces' + (qs ? `?${qs}` : ''));
  },

  get: (spaceId: string) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}`),

  create: (data: any) =>
    request<ApiResponse<any>>('/spaces', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (spaceId: string, data: any) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (spaceId: string) =>
    request<ApiResponse<void>>(`/spaces/${spaceId}`, { method: 'DELETE' }),

  syncFromRealsee: (spaceId: string) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/sync`, { method: 'POST' }),
};

// ============================================================
// Skins
// ============================================================

export const skinsApi = {
  list: (spaceId: string) =>
    request<ApiResponse<any[]>>(`/spaces/${spaceId}/skins`),

  get: (spaceId: string, skinId: string) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/skins/${skinId}`),

  create: (spaceId: string, data: any) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/skins`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (spaceId: string, skinId: string, data: any) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/skins/${skinId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (spaceId: string, skinId: string) =>
    request<ApiResponse<void>>(`/spaces/${spaceId}/skins/${skinId}`, { method: 'DELETE' }),

  duplicate: (spaceId: string, skinId: string, newName: string) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/skins/${skinId}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({ name: newName }),
    }),
};

// ============================================================
// Tags
// ============================================================

export const tagsApi = {
  list: (skinId: string, params?: { categoryId?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<ApiResponse<any[]>>(`/skins/${skinId}/tags` + (qs ? `?${qs}` : ''));
  },

  create: (skinId: string, data: any) =>
    request<ApiResponse<any>>(`/skins/${skinId}/tags`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (skinId: string, tagId: string, data: any) =>
    request<ApiResponse<any>>(`/skins/${skinId}/tags/${tagId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (skinId: string, tagId: string) =>
    request<ApiResponse<void>>(`/skins/${skinId}/tags/${tagId}`, { method: 'DELETE' }),

  reorder: (skinId: string, orderedIds: string[]) =>
    request<ApiResponse<void>>(`/skins/${skinId}/tags/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }),

  importCsv: (skinId: string, csvContent: string) =>
    request<ApiResponse<{ imported: number; errors: string[] }>>(`/skins/${skinId}/tags/import`, {
      method: 'POST',
      body: JSON.stringify({ csv: csvContent }),
    }),

  exportCsv: (skinId: string) =>
    request<ApiResponse<{ csv: string }>>(`/skins/${skinId}/tags/export`),
};

// ============================================================
// Tag Categories
// ============================================================

export const categoriesApi = {
  list: (skinId: string) =>
    request<ApiResponse<any[]>>(`/skins/${skinId}/categories`),

  create: (skinId: string, data: any) =>
    request<ApiResponse<any>>(`/skins/${skinId}/categories`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (skinId: string, catId: string, data: any) =>
    request<ApiResponse<any>>(`/skins/${skinId}/categories/${catId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (skinId: string, catId: string) =>
    request<ApiResponse<void>>(`/skins/${skinId}/categories/${catId}`, { method: 'DELETE' }),
};

// ============================================================
// Menu Items
// ============================================================

export const menuApi = {
  list: (skinId: string) =>
    request<ApiResponse<any[]>>(`/skins/${skinId}/menu`),

  update: (skinId: string, items: any[]) =>
    request<ApiResponse<any[]>>(`/skins/${skinId}/menu`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),
};

// ============================================================
// Entry Popup
// ============================================================

export const popupApi = {
  get: (skinId: string) =>
    request<ApiResponse<any>>(`/skins/${skinId}/popup`),

  update: (skinId: string, data: any) =>
    request<ApiResponse<any>>(`/skins/${skinId}/popup`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ============================================================
// Media
// ============================================================

export const mediaApi = {
  list: (params?: { folder?: string; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<ApiResponse<PaginatedResponse<any>>>('/media' + (qs ? `?${qs}` : ''));
  },

  upload: async (file: File, onProgress?: (pct: number) => void): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    const token = localStorage.getItem('auth_token');

    return new Promise((resolve, reject) => {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error(`Upload failed: ${xhr.status}`));
        }
      });
      xhr.addEventListener('error', () => reject(new Error('Upload failed')));
      xhr.open('POST', `${API_BASE}/media/upload`);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    });
  },

  delete: (mediaId: string) =>
    request<ApiResponse<void>>(`/media/${mediaId}`, { method: 'DELETE' }),

  getUploadUrl: async (filename: string, contentType: string) => {
    const res = await request<ApiResponse<{ uploadUrl: string; cdnUrl: string; key: string }>>(
      `/media/presigned-upload`,
      {
        method: 'POST',
        body: JSON.stringify({ filename, contentType }),
      }
    );
    return res.data!;
  },
};

// ============================================================
// Analytics
// ============================================================

export const analyticsApi = {
  getStats: (spaceId: string, params?: { start?: string; end?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<ApiResponse<any>>(`/spaces/${spaceId}/stats` + (qs ? `?${qs}` : ''));
  },

  getHeatmap: (spaceId: string) =>
    request<ApiResponse<any>>(`/spaces/${spaceId}/heatmap`),
};

// ============================================================
// Viewer Public APIs (no auth required)
// ============================================================

export const viewerApi = {
  getPublicSpace: (spaceId: string, skinId?: string, password?: string) => {
    const params = new URLSearchParams();
    if (skinId) params.set('skinId', skinId);
    if (password) params.set('password', password);
    const qs = params.toString();
    return request<ApiResponse<any>>(`/public/spaces/${spaceId}` + (qs ? `?${qs}` : ''));
  },

  verifyPassword: (spaceId: string, password: string) =>
    request<ApiResponse<{ valid: boolean }>>(`/public/spaces/${spaceId}/verify-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};

// ============================================================
// Realsee API Integration
// ============================================================

export const realseeApi = {
  getWorkData: (spaceId: string) =>
    request<ApiResponse<any>>(`/realsee/spaces/${spaceId}/work`),

  listSpaces: () =>
    request<ApiResponse<any[]>>('/realsee/spaces'),
};

export { ApiError };
