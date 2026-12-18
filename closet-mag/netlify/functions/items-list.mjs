import { requireSession } from '../lib/auth.mjs';
import { json } from '../lib/http.mjs';
import { loadItems } from '../lib/store.mjs';

export default async (req) => requireSession(req) || json({ items: await loadItems() });

export const config = { path: '/api/items', method: 'GET' };
