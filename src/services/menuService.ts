import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_MENU_ITEMS,
} from '../data/menuSeed';
import {
  Category,
  MenuItem,
  MenuPayload,
  RestaurantSettings,
} from '../types/menu';


export async function fetchPublicMenu(): Promise<MenuPayload> {
  try {
    const response = await fetch('/api/public/menu', {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`Menu API returned ${response.status}`);
    const data = await response.json() as MenuPayload;
    if (data.categories.length || data.items.length) return data;
    return {
      categories: SEED_CATEGORIES,
      items: SEED_MENU_ITEMS,
      settings: DEFAULT_SETTINGS,
      source: 'seed',
      warning: 'The database has no menu data yet.',
    };
  } catch (error) {
    console.error('Failed to load menu from backend:', error);
    return {
      categories: SEED_CATEGORIES,
      items: SEED_MENU_ITEMS,
      settings: DEFAULT_SETTINGS,
      source: 'seed',
      warning: 'Could not reach the menu server. Showing the saved starter menu.',
    };
  }
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

// --- Categories CRUD ---
export async function createCategory(
  payload: Omit<Category, 'id'>
): Promise<Category> {
  return apiRequest<Category>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCategory(
  id: string,
  payload: Partial<Omit<Category, 'id'>>
): Promise<Category> {
  return apiRequest<Category>(`/api/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
}

// --- Menu Items CRUD ---
export async function createMenuItem(
  payload: Omit<MenuItem, 'id'>
): Promise<MenuItem> {
  return apiRequest<MenuItem>('/api/admin/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMenuItem(
  id: string,
  payload: Partial<Omit<MenuItem, 'id'>>
): Promise<MenuItem> {
  return apiRequest<MenuItem>(`/api/admin/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteMenuItem(id: string): Promise<void> {
  await apiRequest(`/api/admin/items/${id}`, { method: 'DELETE' });
}

// --- Restaurant Settings ---
export async function upsertRestaurantSettings(
  payload: Partial<RestaurantSettings>
): Promise<RestaurantSettings> {
  return apiRequest<RestaurantSettings>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// --- Image Upload to Netlify Blobs ---
export async function uploadMenuImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    throw new Error('Please upload a JPEG, PNG, WebP, or GIF image.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Image size must be under 4 MB.');
  }

  const form = new FormData();
  form.append('image', file);
  const response = await fetch('/api/admin/upload', { method: 'POST', body: form });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || 'Image upload failed.');
  return data.url as string;
}
