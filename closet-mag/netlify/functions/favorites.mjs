import { requireSession } from '../lib/auth.mjs';
import { fail, json, readJson } from '../lib/http.mjs';
import { loadFavorites, loadItems, newId, saveFavorites } from '../lib/store.mjs';

export default async (req) => {
  const denied = requireSession(req);
  if (denied) return denied;

  if (req.method === 'GET') return json({ favorites: await loadFavorites() });

  const body = await readJson(req, 4096);
  const favorites = await loadFavorites();

  if (req.method === 'DELETE') {
    return saveFavorites(favorites.filter((fav) => fav.id !== body?.id)).then(() => json({ ok: true }));
  }

  const known = new Set((await loadItems()).map((item) => item.id));
  const itemIds = Array.isArray(body?.itemIds) ? body.itemIds.map(String).filter((id) => known.has(id)) : [];
  if (itemIds.length < 2 || itemIds.length > 6) return fail('Ungültiges Outfit.');

  const key = [...itemIds].sort().join('|');
  const existing = favorites.find((fav) => [...fav.itemIds].sort().join('|') === key);
  if (existing) return json({ favorite: existing });

  const favorite = { id: newId(), itemIds, score: Number(body.score) || 0, createdAt: new Date().toISOString() };
  await saveFavorites([favorite, ...favorites]);
  return json({ favorite }, 201);
};

export const config = { path: '/api/favorites', method: ['GET', 'POST', 'DELETE'] };
