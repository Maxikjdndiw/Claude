import { normalizeTags } from '../../src/lib/taxonomy.js';
import { requireSession } from '../lib/auth.mjs';
import { fail, json, readJson } from '../lib/http.mjs';
import { loadItems, saveItems } from '../lib/store.mjs';

export default async (req, context) => {
  const denied = requireSession(req);
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return fail('Ungültige Angaben.');
  const items = await loadItems();
  const index = items.findIndex((item) => item.id === context.params.id);
  if (index === -1) return fail('Teil nicht gefunden.', 404);

  const item = { ...items[index], ...normalizeTags(body.tags) };
  items[index] = item;
  await saveItems(items);
  return json({ item });
};

export const config = { path: '/api/items/:id', method: 'PUT' };
