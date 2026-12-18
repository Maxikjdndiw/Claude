import { requireSession } from '../lib/auth.mjs';
import { json } from '../lib/http.mjs';

export default async (req) => requireSession(req) || json({ ok: true });

export const config = { path: '/api/session', method: 'GET' };
