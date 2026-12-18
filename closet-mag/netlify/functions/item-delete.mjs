import { requireSession } from '../lib/auth.mjs';
import { fail, json } from '../lib/http.mjs';
import { closet, loadFavorites, loadItems, saveFavorites, saveItems } from '../lib/store.mjs';

export default async (req, context) => {
  const denied = requireSession(req);
  if (denied) return denied;

  const { id } = context.params;
  const items = await loadItems();
  const item = items.find((entry) => entry.id === id);
  if (!item) return fail('Teil nicht gefunden.', 404);

  await saveItems(items.filter((entry) => entry.id !== id));
  if (!item.demo) await closet().delete(`image/${id}`);
  const favorites = await loadFavorites();
  await saveFavorites(favorites.filter((fav) => !fav.itemIds.includes(id)));
  return json({ ok: true });
};

export const config = { path: '/api/items/:id', method: 'DELETE' };
