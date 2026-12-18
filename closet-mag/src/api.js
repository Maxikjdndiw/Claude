// Thin client for the Netlify Functions. Keeps wardrobe data in memory between pages.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Keine Verbindung. Bitte später nochmal.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/api/login') window.dispatchEvent(new Event('session-expired'));
  if (!res.ok) throw new ApiError(data.error || 'Das hat nicht geklappt.', res.status);
  return data;
}

const cache = { items: null, favorites: null };

export const api = {
  session: () => request('/api/session'),
  login: (code) => request('/api/login', { method: 'POST', body: { code } }),
  logout: () => request('/api/logout', { method: 'POST' }),

  async items(force = false) {
    if (!cache.items || force) cache.items = (await request('/api/items')).items;
    return cache.items;
  },
  async saveItem(image, tags) {
    const { item } = await request('/api/items', { method: 'POST', body: { image, tags } });
    if (cache.items) cache.items = [item, ...cache.items];
    return item;
  },
  async updateItem(id, tags) {
    const { item } = await request(`/api/items/${encodeURIComponent(id)}`, { method: 'PUT', body: { tags } });
    if (cache.items) cache.items = cache.items.map((entry) => (entry.id === id ? item : entry));
    return item;
  },
  async deleteItem(id) {
    await request(`/api/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (cache.items) cache.items = cache.items.filter((entry) => entry.id !== id);
    cache.favorites = null;
  },
  async removeDemo() {
    await request('/api/demo', { method: 'DELETE' });
    if (cache.items) cache.items = cache.items.filter((entry) => !entry.demo);
    cache.favorites = null;
  },
  tag: (image) => request('/api/tag', { method: 'POST', body: { image } }),

  async favorites(force = false) {
    if (!cache.favorites || force) cache.favorites = (await request('/api/favorites')).favorites;
    return cache.favorites;
  },
  async addFavorite(itemIds, score) {
    const { favorite } = await request('/api/favorites', { method: 'POST', body: { itemIds, score } });
    if (cache.favorites) cache.favorites = [favorite, ...cache.favorites.filter((fav) => fav.id !== favorite.id)];
    return favorite;
  },
  async removeFavorite(id) {
    await request('/api/favorites', { method: 'DELETE', body: { id } });
    if (cache.favorites) cache.favorites = cache.favorites.filter((fav) => fav.id !== id);
  },

  clear() {
    cache.items = null;
    cache.favorites = null;
  },
};
