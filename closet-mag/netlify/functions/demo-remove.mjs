import { requireSession } from '../lib/auth.mjs';
import { json } from '../lib/http.mjs';
import { loadFavorites, loadItems, saveFavorites, saveItems } from '../lib/store.mjs';

export default async (req) => {
  const denied = requireSession(req);
  if (denied) return denied;

  const items = await loadItems();
  const demoIds = new Set(items.filter((item) => item.demo).map((item) => item.id));
  await saveItems(items.filter((item) => !item.demo));
  const favorites = await loadFavorites();
  await saveFavorites(favorites.filter((fav) => !fav.itemIds.some((id) => demoIds.has(id))));
  return json({ removed: demoIds.size });
};

export const config = { path: '/api/demo', method: 'DELETE' };
