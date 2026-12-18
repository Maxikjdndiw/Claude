import { normalizeTags } from '../../src/lib/taxonomy.js';
import { requireSession } from '../lib/auth.mjs';
import { decodeImage, fail, json, readJson } from '../lib/http.mjs';
import { closet, countUpload, loadItems, newId, saveItems, uploadAllowed } from '../lib/store.mjs';

export default async (req) => {
  const denied = requireSession(req);
  if (denied) return denied;
  if (!(await uploadAllowed())) return fail('Für heute ist das Limit erreicht.', 429);

  const body = await readJson(req, 6 * 1024 * 1024);
  const image = decodeImage(body?.image);
  if (!image) return fail('Das Bild ist ungültig oder zu groß.');

  const id = newId();
  await closet().set(`image/${id}`, image.bytes, { metadata: { type: image.type } });
  const item = {
    id,
    demo: false,
    image: `/api/image/${id}`,
    createdAt: new Date().toISOString(),
    ...normalizeTags(body.tags),
  };
  const items = await loadItems();
  await saveItems([item, ...items]);
  await countUpload();
  return json({ item }, 201);
};

export const config = { path: '/api/items', method: 'POST' };
