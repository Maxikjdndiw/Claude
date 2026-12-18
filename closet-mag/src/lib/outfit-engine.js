// Outfit generator. Pure functions, runs in the browser on the saved tags only.
import { COLOR, PATTERN, SEASON_KEYS } from './taxonomy.js';

export const OCCASIONS = [
  { key: '', label: 'Alle', range: null },
  { key: 'alltag', label: 'Alltag', range: [1, 2] },
  { key: 'schule', label: 'Schule', range: [1, 3] },
  { key: 'ausgehen', label: 'Ausgehen', range: [3, 4] },
  { key: 'elegant', label: 'Elegant', range: [4, 5] },
];

const CORE = ['top', 'bottom', 'dress', 'shoes'];
const COLD = ['herbst', 'winter'];

// Pairs of strong colour families that fight each other.
const CLASHES = new Set(['red|pink', 'red|orange', 'pink|orange', 'red|purple', 'green|red', 'green|pink', 'orange|purple', 'yellow|purple', 'yellow|pink']);
const clashes = (a, b) =>
  a !== b && (CLASHES.has(`${a}|${b}`) || CLASHES.has(`${b}|${a}`) || a === 'multi' || b === 'multi');

const seasonsOf = (item) => (item.seasons?.length ? item.seasons : SEASON_KEYS);
const isStrongColor = (key) => !(COLOR[key]?.neutral ?? true);
const familyOf = (key) => COLOR[key]?.family ?? 'multi';
const isStrongPattern = (item) => PATTERN[item.pattern]?.strong ?? false;

function strongFamilies(items) {
  const families = [];
  for (const item of items) {
    if (isStrongColor(item.main_color)) families.push(familyOf(item.main_color));
  }
  return families;
}

function sharedSeasons(items) {
  return items.reduce((acc, item) => acc.filter((s) => seasonsOf(item).includes(s)), SEASON_KEYS);
}

// Returns null when the combination breaks a hard rule, otherwise a score from 0 to 100.
export function scoreOutfit(items, { season = '', occasion = '' } = {}) {
  const categories = items.map((item) => item.category);
  if (new Set(categories).size !== categories.length) return null;

  if (items.filter(isStrongPattern).length > 1) return null;

  const seasons = sharedSeasons(items);
  if (!seasons.length) return null;
  if (season && !seasons.includes(season)) return null;

  const families = strongFamilies(items);
  for (let i = 0; i < families.length; i++) {
    for (let j = i + 1; j < families.length; j++) if (clashes(families[i], families[j])) return null;
  }

  const levels = items.map((item) => item.formality || 2);
  const spread = Math.max(...levels) - Math.min(...levels);
  if (spread > 2) return null;

  const range = OCCASIONS.find((o) => o.key === occasion)?.range;
  let occasionPenalty = 0;
  if (range) {
    for (const level of levels) {
      const distance = level < range[0] ? range[0] - level : level > range[1] ? level - range[1] : 0;
      if (distance >= 2) return null;
      occasionPenalty += distance * 8;
    }
  }

  let score = 56;

  // Colours: neutrals go with everything, one accent is best, tonal looks are fine.
  const distinct = new Set(families);
  if (distinct.size === 0) score += 6;
  else if (distinct.size === 1) score += families.length === 1 ? 12 : 8;
  else score -= 8 * (distinct.size - 1);

  // One statement pattern against plain pieces reads intentional.
  if (items.some(isStrongPattern)) score += 4;

  score += [10, 5, -12][spread];
  score += Math.min(6, (seasons.length - 1) * 2);

  // Shared style tags make a look coherent.
  const tagCount = new Map();
  for (const item of items) for (const tag of item.style_tags || []) tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
  const shared = [...tagCount.values()].filter((n) => n > 1).length;
  score += Math.min(12, shared * 4);

  const hasOuter = categories.includes('outerwear');
  if (hasOuter && (COLD.includes(season) || (!season && seasons.some((s) => COLD.includes(s))))) score += 6;
  if (hasOuter && season === 'sommer') score -= 6;
  if (categories.includes('accessory')) score += 2;

  score -= occasionPenalty;
  return Math.max(1, Math.min(100, Math.round(score)));
}

function groupByCategory(items) {
  const groups = { top: [], bottom: [], dress: [], outerwear: [], shoes: [], accessory: [] };
  for (const item of items) groups[item.category]?.push(item);
  return groups;
}

// Every valid base look: top + bottom or dress, plus shoes when there are any.
function cores(items, options) {
  const g = groupByCategory(items);
  const bases = [...g.top.flatMap((top) => g.bottom.map((bottom) => [top, bottom])), ...g.dress.map((dress) => [dress])];
  const shoes = g.shoes.length ? g.shoes : [null];
  const out = [];
  for (const base of bases) {
    for (const shoe of shoes) {
      const look = shoe ? [...base, shoe] : base;
      const score = scoreOutfit(look, options);
      if (score !== null) out.push({ items: look, score });
    }
  }
  return out;
}

// Adds the best optional piece of a category if it improves the look.
function addBest(look, candidates, options) {
  let best = look;
  for (const piece of candidates) {
    const items = [...look.items, piece];
    const score = scoreOutfit(items, options);
    if (score !== null && score > best.score) best = { items, score };
  }
  return best;
}

export function generateOutfits(items, options = {}) {
  const g = groupByCategory(items);
  return cores(items, options)
    .map((look) => addBest(addBest(look, g.outerwear, options), g.accessory, options))
    .map((look) => ({ ...look, key: look.items.map((item) => item.id).sort().join('|') }))
    .sort((a, b) => b.score - a.score);
}

// Score-weighted shuffle: good looks stay near the top, but the order changes.
export function shuffleOutfits(outfits) {
  return outfits
    .map((look) => ({ look, key: look.score + Math.random() * 30 }))
    .sort((a, b) => b.key - a.key)
    .map((entry) => entry.look);
}

// Number of valid looks that use the given piece.
export function outfitsWith(items, piece) {
  if (CORE.includes(piece.category)) {
    return cores([...items.filter((item) => item.id !== piece.id), piece]).filter((look) => look.items.includes(piece)).length;
  }
  return cores(items.filter((item) => item.id !== piece.id)).filter((look) => scoreOutfit([...look.items, piece]) !== null).length;
}

export const countOutfits = (items) => cores(items).length;

// Pieces from other categories that go best with the given piece.
export function bestMatches(items, piece, limit = 3) {
  const blocked = piece.category === 'dress' ? ['top', 'bottom', 'dress'] : piece.category === 'top' || piece.category === 'bottom' ? [piece.category, 'dress'] : [piece.category];
  const scored = items
    .filter((item) => item.id !== piece.id && !blocked.includes(item.category))
    .map((item) => ({ item, score: scoreOutfit([piece, item]) }))
    .filter((entry) => entry.score !== null)
    .sort((a, b) => b.score - a.score);

  const picked = [];
  const used = new Set();
  for (const entry of scored) {
    if (used.has(entry.item.category)) continue;
    picked.push(entry.item);
    used.add(entry.item.category);
    if (picked.length === limit) return picked;
  }
  for (const entry of scored) {
    if (picked.length === limit) break;
    if (!picked.includes(entry.item)) picked.push(entry.item);
  }
  return picked;
}

// 0..1 similarity between two pieces of the same category.
export function similarity(a, b) {
  if (a.category !== b.category) return 0;
  let value = 0.25;
  if (a.main_color === b.main_color) value += 0.35;
  else if (familyOf(a.main_color) === familyOf(b.main_color)) value += 0.2;
  if (a.pattern === b.pattern) value += 0.15;
  if (Math.abs((a.formality || 2) - (b.formality || 2)) <= 1) value += 0.1;
  const tagsA = new Set(a.style_tags || []);
  const tagsB = new Set(b.style_tags || []);
  const union = new Set([...tagsA, ...tagsB]).size;
  if (union) value += 0.15 * ([...tagsA].filter((t) => tagsB.has(t)).length / union);
  return Math.min(1, value);
}

export function mostSimilar(items, piece, threshold = 0.75) {
  let best = null;
  for (const item of items) {
    if (item.id === piece.id) continue;
    const value = similarity(item, piece);
    if (value >= threshold && (!best || value > best.value)) best = { item, value };
  }
  return best;
}
