import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { LOCK_MINUTES, MAX_LOGIN_ATTEMPTS, SESSION_DAYS } from '../../src/config.js';
import { fail } from './http.mjs';

const COOKIE_NAME = 'cm_session';
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;

const env = (name) => (globalThis.Netlify?.env?.get(name) ?? process.env[name] ?? '').trim();

function sessionSecret() {
  const secret = env('SESSION_SECRET');
  if (secret.length < 32) throw new Error('SESSION_SECRET missing or shorter than 32 characters');
  return secret;
}

const sign = (payload) => createHmac('sha256', sessionSecret()).update(payload).digest('base64url');

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function sessionCookie() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `v1.${expires}`;
  const token = `${payload}.${sign(payload)}`;
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

export const clearedCookie = () => `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

function readCookie(req) {
  const header = req.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE_NAME) return rest.join('=');
  }
  return '';
}

export function hasValidSession(req) {
  const token = readCookie(req);
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const payload = `${parts[0]}.${parts[1]}`;
  if (!safeEqual(parts[2], sign(payload))) return false;
  return Number(parts[1]) > Date.now() / 1000;
}

// Returns a 401 response when the request has no valid session, otherwise null.
export const requireSession = (req) => (hasValidSession(req) ? null : fail('Nicht angemeldet.', 401));

export function codeMatches(code) {
  const expected = env('ACCESS_CODE');
  if (!/^\d{6}$/.test(expected)) throw new Error('ACCESS_CODE must be exactly 6 digits');
  const given = createHash('sha256').update(String(code)).digest();
  const wanted = createHash('sha256').update(expected).digest();
  return timingSafeEqual(given, wanted);
}

// ---------- brute-force protection ----------
const attemptsStore = () => getStore({ name: 'login-attempts', consistency: 'strong' });
const ipKey = (ip) => 'ip-' + createHash('sha256').update(`${ip}|${sessionSecret()}`).digest('hex').slice(0, 40);

export async function loginState(ip) {
  const record = (await attemptsStore().get(ipKey(ip), { type: 'json' })) || { count: 0, lockedUntil: 0 };
  return { record, locked: record.lockedUntil > Date.now() };
}

export async function registerFailure(ip, record) {
  const count = (record.lockedUntil && record.lockedUntil <= Date.now() ? 0 : record.count) + 1;
  const next = { count, lockedUntil: 0 };
  if (count >= MAX_LOGIN_ATTEMPTS) {
    next.count = 0;
    next.lockedUntil = Date.now() + LOCK_MINUTES * 60 * 1000;
  }
  await attemptsStore().setJSON(ipKey(ip), next);
}

export const clearFailures = (ip) => attemptsStore().delete(ipKey(ip));
