import { clearedCookie } from '../lib/auth.mjs';
import { json } from '../lib/http.mjs';

export default async () => json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });

export const config = { path: '/api/logout', method: 'POST' };
