import { getStore } from '@netlify/blobs';
import { DAILY_UPLOAD_LIMIT } from '../../src/config.js';
import { SEED_ITEMS } from './seed.mjs';

// One private store. Keys:
//   items             JSON array with every wardrobe item (metadata only)
//   favorites         JSON array of saved outfits
//   image/<id>        cutout image bytes
//   uploads/<date>    upload counter, only used when DAILY_UPLOAD_LIMIT is set
export const closet = () => getStore({ name: 'closet', consistency: 'strong' });

export async function loadItems() {
  const store = closet();
  const items = await store.get('items', { type: 'json' });
  if (Array.isArray(items)) return items;
  await store.setJSON('items', SEED_ITEMS);
  return SEED_ITEMS;
}

export const saveItems = (items) => closet().setJSON('items', items);

export async function loadFavorites() {
  const favorites = await closet().get('favorites', { type: 'json' });
  return Array.isArray(favorites) ? favorites : [];
}

export const saveFavorites = (favorites) => closet().setJSON('favorites', favorites);

export const newId = () => `${Date.now().toString(36)}${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;

// ---------- optional daily upload limit ----------
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());

export async function uploadAllowed() {
  if (DAILY_UPLOAD_LIMIT === null) return true;
  const count = Number(await closet().get(`uploads/${today()}`)) || 0;
  return count < DAILY_UPLOAD_LIMIT;
}

export async function countUpload() {
  if (DAILY_UPLOAD_LIMIT === null) return;
  const key = `uploads/${today()}`;
  const count = Number(await closet().get(key)) || 0;
  await closet().set(key, String(count + 1));
}
