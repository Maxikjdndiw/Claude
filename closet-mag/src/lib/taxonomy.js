// Shared vocabulary for tags. Used by the tag function, the forms and the outfit engine.

export const CATEGORIES = [
  { key: 'top', label: 'Oberteile', single: 'Oberteil' },
  { key: 'bottom', label: 'Hosen und Röcke', single: 'Hose / Rock' },
  { key: 'dress', label: 'Kleider', single: 'Kleid' },
  { key: 'outerwear', label: 'Jacken', single: 'Jacke' },
  { key: 'shoes', label: 'Schuhe', single: 'Schuhe' },
  { key: 'accessory', label: 'Accessoires', single: 'Accessoire' },
];

export const SEASONS = [
  { key: 'fruehling', label: 'Frühling' },
  { key: 'sommer', label: 'Sommer' },
  { key: 'herbst', label: 'Herbst' },
  { key: 'winter', label: 'Winter' },
];

// family groups colors for tonal matching; neutral colors combine with everything.
export const COLORS = [
  { key: 'schwarz', label: 'Schwarz', hex: '#111111', family: 'dark', neutral: true },
  { key: 'weiss', label: 'Weiß', hex: '#f6f6f4', family: 'light', neutral: true },
  { key: 'grau', label: 'Grau', hex: '#8d8d8d', family: 'grey', neutral: true },
  { key: 'creme', label: 'Creme', hex: '#efe6d2', family: 'light', neutral: true },
  { key: 'beige', label: 'Beige', hex: '#d8c3a0', family: 'earth', neutral: true },
  { key: 'taupe', label: 'Taupe', hex: '#9d8c7c', family: 'earth', neutral: true },
  { key: 'braun', label: 'Braun', hex: '#6b4a32', family: 'earth', neutral: true },
  { key: 'camel', label: 'Camel', hex: '#b88a55', family: 'earth', neutral: true },
  { key: 'denim', label: 'Denim', hex: '#4c6a8c', family: 'blue', neutral: true },
  { key: 'navy', label: 'Navy', hex: '#1f2b44', family: 'blue', neutral: true },
  { key: 'oliv', label: 'Oliv', hex: '#6b6b3a', family: 'green', neutral: true },
  { key: 'blau', label: 'Blau', hex: '#2f5fbf', family: 'blue', neutral: false },
  { key: 'hellblau', label: 'Hellblau', hex: '#a9c6e8', family: 'blue', neutral: false },
  { key: 'gruen', label: 'Grün', hex: '#2f8a4c', family: 'green', neutral: false },
  { key: 'rot', label: 'Rot', hex: '#c62a2a', family: 'red', neutral: false },
  { key: 'bordeaux', label: 'Bordeaux', hex: '#6e1f2c', family: 'red', neutral: false },
  { key: 'rosa', label: 'Rosa', hex: '#efb6c4', family: 'pink', neutral: false },
  { key: 'pink', label: 'Pink', hex: '#e0428a', family: 'pink', neutral: false },
  { key: 'lila', label: 'Lila', hex: '#7c4fa8', family: 'purple', neutral: false },
  { key: 'gelb', label: 'Gelb', hex: '#ecc94b', family: 'yellow', neutral: false },
  { key: 'orange', label: 'Orange', hex: '#e2782f', family: 'orange', neutral: false },
  { key: 'silber', label: 'Silber', hex: '#c0c0c0', family: 'grey', neutral: true },
  { key: 'gold', label: 'Gold', hex: '#c9a54a', family: 'yellow', neutral: true },
  { key: 'bunt', label: 'Bunt', hex: '#999999', family: 'multi', neutral: false },
];

export const PATTERNS = [
  { key: 'uni', label: 'Uni', strong: false },
  { key: 'gestreift', label: 'Gestreift', strong: false },
  { key: 'kariert', label: 'Kariert', strong: true },
  { key: 'gebluemt', label: 'Geblümt', strong: true },
  { key: 'gepunktet', label: 'Gepunktet', strong: true },
  { key: 'animal', label: 'Animal-Print', strong: true },
  { key: 'grafik', label: 'Grafik / Print', strong: true },
  { key: 'sonstiges', label: 'Sonstiges', strong: true },
];

export const FORMALITY = [
  { value: 1, label: 'Sehr lässig' },
  { value: 2, label: 'Lässig' },
  { value: 3, label: 'Smart' },
  { value: 4, label: 'Schick' },
  { value: 5, label: 'Elegant' },
];

const keys = (list) => list.map((entry) => entry.key);
export const CATEGORY_KEYS = keys(CATEGORIES);
export const SEASON_KEYS = keys(SEASONS);
export const COLOR_KEYS = keys(COLORS);
export const PATTERN_KEYS = keys(PATTERNS);

const byKey = (list) => Object.fromEntries(list.map((entry) => [entry.key, entry]));
export const CATEGORY = byKey(CATEGORIES);
export const SEASON = byKey(SEASONS);
export const COLOR = byKey(COLORS);
export const PATTERN = byKey(PATTERNS);

export const labelOf = (map, key) => map[key]?.label ?? key ?? '';

// Normalises a raw tag object (from Claude or a form) into the stored shape.
// Unknown values fall back to safe defaults so the rest of the app never breaks.
export function normalizeTags(raw = {}) {
  const text = (value, max = 60) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const pick = (value, allowed, fallback) => {
    const key = text(value, 30).toLowerCase();
    return allowed.includes(key) ? key : fallback;
  };
  const list = (value, allowed, max = 6) => {
    const items = Array.isArray(value) ? value : [];
    const out = [];
    for (const item of items) {
      const key = text(item, 30).toLowerCase();
      if (!key || out.includes(key)) continue;
      if (allowed && !allowed.includes(key)) continue;
      out.push(key);
      if (out.length >= max) break;
    }
    return out;
  };
  const formality = Math.round(Number(raw.formality));
  const mainColor = pick(raw.main_color, COLOR_KEYS, 'schwarz');
  return {
    name: text(raw.name, 40) || 'Neues Teil',
    category: pick(raw.category, CATEGORY_KEYS, 'top'),
    main_color: mainColor,
    secondary_colors: list(raw.secondary_colors, COLOR_KEYS, 4).filter((c) => c !== mainColor),
    pattern: pick(raw.pattern, PATTERN_KEYS, 'uni'),
    material: text(raw.material, 30).toLowerCase(),
    seasons: list(raw.seasons, SEASON_KEYS, 4),
    formality: formality >= 1 && formality <= 5 ? formality : 2,
    style_tags: list(raw.style_tags, null, 8),
  };
}

// Strict check used by the tag function: true only if Claude's JSON already fits.
export function isValidTagJson(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
  const isArr = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
  return (
    isStr(raw.name) &&
    CATEGORY_KEYS.includes(String(raw.category).toLowerCase()) &&
    COLOR_KEYS.includes(String(raw.main_color).toLowerCase()) &&
    isArr(raw.secondary_colors) &&
    isStr(raw.pattern) &&
    typeof raw.material === 'string' &&
    isArr(raw.seasons) &&
    Number.isFinite(Number(raw.formality)) &&
    isArr(raw.style_tags)
  );
}
