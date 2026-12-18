import { clearFailures, codeMatches, loginState, registerFailure, sessionCookie } from '../lib/auth.mjs';
import { fail, json, readJson } from '../lib/http.mjs';

const GENERIC = 'Das hat nicht geklappt.';

export default async (req, context) => {
  const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const { record, locked } = await loginState(ip);
  if (locked) return fail(GENERIC, 401);

  const body = await readJson(req, 1024);
  const code = String(body?.code ?? '');
  if (!/^\d{6}$/.test(code) || !codeMatches(code)) {
    await registerFailure(ip, record);
    return fail(GENERIC, 401);
  }

  await clearFailures(ip);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie() });
};

export const config = { path: '/api/login', method: 'POST' };
