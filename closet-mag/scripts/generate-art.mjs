// Generates the placeholder artwork in public/placeholders and the demo wardrobe cutouts in public/demo.
// Run with `npm run art`. The output files are plain SVG and can be replaced by real photos at any time.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from './garments.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const write = (path, svg) => {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, svg.trim() + '\n');
};

// ---------- colour helpers ----------
const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount))),
  );
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
};

// ---------- garment rendering ----------
const NS = 'xmlns="http://www.w3.org/2000/svg"';

function hatchLines(spacing = 6, angle = 1) {
  const lines = [];
  for (let c = -400; c < 700; c += spacing) lines.push(`M${c} 0 L${c + 400 * angle} 400`);
  return lines.join(' ');
}

const dot = ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;

// Coloured cutout used by the demo wardrobe.
function cutoutSvg(g, color, { stripes, dark = false, id = 'g' } = {}) {
  const line = shade(color, dark ? 0.32 : -0.34);
  const stitch = shade(color, dark ? 0.22 : -0.22);
  const body = g.outline.join(' ');
  const pattern = stripes
    ? Array.from({ length: 18 }, (_, i) => `<rect x="0" y="${66 + i * 19}" width="300" height="7" fill="${stripes}"/>`).join('')
    : '';
  return `
<svg ${NS} viewBox="0 0 300 400" width="300" height="400">
  <defs><clipPath id="${id}c"><path d="${body}"/></clipPath></defs>
  ${g.hook ? `<path d="${g.hook}" stroke="#3a3a3a" stroke-width="1.6" fill="none"/>` : ''}
  ${(g.straps || []).map((d) => `<path d="${d}" stroke="${line}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
  <path d="${body}" fill="${color}"/>
  <g clip-path="url(#${id}c)">
    ${pattern}
    <path d="${g.shade}" fill="${dark ? '#ffffff' : '#000000'}" opacity="${dark ? 0.07 : 0.09}"/>
    <g stroke="${line}" fill="none" stroke-linecap="round" opacity="0.45" stroke-width="1.1">${(g.folds || []).map((d) => `<path d="${d}"/>`).join('')}</g>
  </g>
  ${(g.fills || []).map((f) => `<path d="${f.d}" fill="${shade(color, f.tone)}"${f.tone < -0.1 ? ` stroke="${line}" stroke-width="1.6"` : ''}/>`).join('')}
  <g stroke="${stitch}" fill="none" stroke-width="1.1" stroke-dasharray="3 2.6" stroke-linecap="round">${(g.stitches || []).map((d) => `<path d="${d}"/>`).join('')}</g>
  <g stroke="${line}" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${(g.details || []).map((d) => `<path d="${d}"/>`).join('')}</g>
  <g fill="${shade(color, dark ? 0.18 : -0.18)}" stroke="${line}" stroke-width="1">${(g.buttons || []).map(dot).join('')}</g>
  <path d="${body}" fill="none" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/>
</svg>`;
}

// Pencil sketch with hatching, slight line wobble, construction marks and handwritten labels.
function sketchSvg(g, { index, title, fabric }) {
  const body = g.outline.join(' ');
  const all = [...g.outline, ...(g.fills || []).map((f) => f.d), ...(g.details || []), ...(g.straps || [])];
  const ox = 70;
  const oy = 52;
  const frame0 = { scale: 0.84 * (g.sketchFrame?.scale || 1), dy: 30 + (g.sketchFrame?.dy || 0) * 0.84 };
  const notes = (g.notes || [])
    .map(([x0, y0, label, side], i) => {
      const x = 150 + (x0 - 150) * frame0.scale;
      const y = y0 * frame0.scale + frame0.dy;
      const tx = side === 'l' ? 18 : 402;
      const ty = oy + y + (i % 2 ? 10 : -6);
      const ex = side === 'l' ? tx + 8 : tx - 8;
      return `<circle cx="${ox + x}" cy="${oy + y}" r="2" fill="#111"/>
        <path d="M${ox + x} ${oy + y} Q${(ox + x + ex) / 2} ${ty - 14} ${ex} ${ty}" stroke="#111" stroke-width="0.6" fill="none"/>
        <text x="${side === 'l' ? tx : tx}" y="${ty + 3}" text-anchor="${side === 'l' ? 'start' : 'end'}" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.6" fill="#222" stroke="#fff" stroke-width="3" paint-order="stroke">${label.toUpperCase()}</text>`;
    })
    .join('');
  const ticks = Array.from({ length: 31 }, (_, i) => `<path d="M${ox + i * 10} 496 L${ox + i * 10} ${496 - (i % 5 ? 3 : 7)}"/>`).join('');
  const frame = { scale: 0.84 * (g.sketchFrame?.scale || 1), dy: 30 + (g.sketchFrame?.dy || 0) * 0.84 };
  return `
<svg ${NS} viewBox="0 0 420 540" width="420" height="540">
  <defs>
    <filter id="w" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${index + 3}"/>
      <feDisplacementMap in="SourceGraphic" scale="2.2"/>
    </filter>
    <clipPath id="body"><path d="${body}"/></clipPath>
    <clipPath id="shade"><path d="${g.shade}"/></clipPath>
  </defs>
  <rect width="420" height="540" fill="#ffffff"/>
  <g stroke="#bbb" stroke-width="0.5" fill="none">
    <path d="M14 30 L30 30 M22 22 L22 38 M390 30 L406 30 M398 22 L398 38 M14 510 L30 510 M22 502 L22 518 M390 510 L406 510 M398 502 L398 518"/>
    <path d="M${ox + 150} ${oy - 20} L${ox + 150} ${oy + 410}" stroke-dasharray="2 5"/>
  </g>
  <g stroke="#999" stroke-width="0.6" fill="none">${ticks}<path d="M${ox} 496 L${ox + 300} 496"/></g>
  <g transform="translate(${ox + 150 - 150 * frame.scale} ${oy + frame.dy}) scale(${frame.scale})" fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#w)">
    <g clip-path="url(#body)"><g clip-path="url(#shade)"><path d="${hatchLines(5.5)}" stroke="#333" stroke-width="0.55" opacity="0.55"/></g></g>
    <g clip-path="url(#body)"><g clip-path="url(#shade)"><path d="${hatchLines(11, -1)}" stroke="#333" stroke-width="0.45" opacity="0.35"/></g></g>
    <g stroke="#444" stroke-width="0.7">${(g.folds || []).map((d) => `<path d="${d}"/>`).join('')}</g>
    <g stroke="#222" stroke-width="0.75" stroke-dasharray="2.2 2.4">${(g.stitches || []).map((d) => `<path d="${d}"/>`).join('')}</g>
    <g stroke="#111" stroke-width="1.15">${all.slice(g.outline.length).map((d) => `<path d="${d}"/>`).join('')}</g>
    <g stroke="#111" stroke-width="0.9" fill="#fff">${(g.buttons || []).map(dot).join('')}</g>
    <g stroke="#111" stroke-width="1.8">${g.outline.map((d) => `<path d="${d}"/>`).join('')}</g>
    <g stroke="#111" stroke-width="0.6" opacity="0.45" transform="translate(1.8 -1.2)">${all.map((d) => `<path d="${d}"/>`).join('')}</g>
  </g>
  ${notes}
  <text x="24" y="20" font-family="Arial, sans-serif" font-size="9" letter-spacing="2.5" fill="#888">SKIZZE ${String(index + 1).padStart(2, '0')} / ${title}</text>
  <text x="24" y="530" font-family="Georgia, serif" font-style="italic" font-size="12" fill="#444">${fabric}</text>
  <text x="396" y="530" text-anchor="end" font-family="Arial, sans-serif" font-size="8" letter-spacing="2" fill="#aaa">M 1:10</text>
</svg>`;
}

// ---------- demo wardrobe cutouts ----------
const DEMO = [
  ['tee-white.svg', G.tee, '#f4f2ec'],
  ['knit-cream.svg', G.knit, '#ece1c8'],
  ['tee-stripe.svg', G.tee, '#f4f2ec', { stripes: '#1f2b44' }],
  ['jeans-denim.svg', G.jeans, '#56779c'],
  ['trousers-taupe.svg', G.trousers, '#9d8c7c'],
  ['skirt-black.svg', G.skirt, '#1c1c1c', { dark: true }],
  ['dress-black.svg', G.slipdress, '#171717', { dark: true }],
  ['dress-cream.svg', G.sundress, '#efe5cf'],
  ['trench-beige.svg', G.trench, '#cdb58c'],
  ['jacket-denim.svg', G.denimjacket, '#5d7fa6'],
  ['sneakers-white.svg', G.sneakers, '#f5f5f2'],
  ['loafers-brown.svg', G.loafers, '#6a4630'],
  ['bag-brown.svg', G.bag, '#7a5235'],
  ['scarf-cream.svg', G.scarf, '#e6dcc6'],
];

for (const [file, garment, color, opts] of DEMO) write(`demo/${file}`, cutoutSvg(garment, color, opts));

// ---------- editorial line sketches ----------
const SKETCHES = [
  ['sketch-shirt.svg', G.shirt, 'HEMD', 'Popeline, Baumwolle. Lässig über der Hose.'],
  ['sketch-trousers.svg', G.trousers, 'HOSE', 'Wollmix, weites Bein, Bundfalten.'],
  ['sketch-dress.svg', G.sundress, 'KLEID', 'Leinen, Taille gebunden, midi.'],
  ['sketch-jacket.svg', G.trench, 'MANTEL', 'Gabardine, zweireihig, mit Gürtel.'],
  ['sketch-shoes.svg', G.loafers, 'SCHUH', 'Glattleder, Pennyloafer.'],
  ['sketch-bag.svg', G.bag, 'TASCHE', 'Kalbsleder, Henkel doppelt.'],
];

SKETCHES.forEach(([file, garment, title, fabric], index) => write(`placeholders/${file}`, sketchSvg(garment, { index, title, fabric })));

// ---------- tonal "fashion photos" ----------
const GRAIN = `
  <filter id="g" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="table" tableValues="0 0.18"/></feComponentTransfer>
    <feBlend in2="SourceGraphic" mode="multiply"/>
  </filter>`;

function figure({ x, y, s, tone, coat, legs = true, bag = false }) {
  return `
  <g transform="translate(${x} ${y}) scale(${s})" >
    <ellipse cx="0" cy="-196" rx="26" ry="32" fill="${tone}"/>
    <path d="M-30 -214 Q0 -250 32 -212 Q36 -170 30 -150 L-28 -150 Q-38 -180 -30 -214 Z" fill="${shade(tone, -0.35)}"/>
    <rect x="-10" y="-168" width="20" height="26" fill="${tone}"/>
    <path d="M-62 -146 L62 -146 L84 120 L-84 120 Z" fill="${coat}"/>
    <path d="M-62 -146 L-92 60 L-74 64 L-50 -60 Z" fill="${shade(coat, -0.15)}"/>
    <path d="M62 -146 L92 60 L74 64 L50 -60 Z" fill="${shade(coat, -0.15)}"/>
    ${legs ? `<path d="M-44 120 L-34 330 L-14 330 L-6 120 Z M6 120 L14 330 L34 330 L44 120 Z" fill="${shade(tone, -0.55)}"/>
    <path d="M-40 330 L-6 330 L-6 344 L-48 344 Z M8 330 L42 330 L50 344 L8 344 Z" fill="#111"/>` : ''}
    ${bag ? `<rect x="70" y="20" width="56" height="64" fill="${shade(coat, -0.45)}"/><path d="M80 20 Q98 -20 116 20" stroke="${shade(coat, -0.45)}" stroke-width="5" fill="none"/>` : ''}
  </g>`;
}

const PHOTOS = [
  { file: 'photo-01.svg', w: 800, h: 1000, bg: '#bdbdbd', floor: '#9a9a9a', horizon: 780, fig: { x: 400, y: 640, s: 1.9, tone: '#e0e0e0', coat: '#2e2e2e', bag: true }, label: 'FOTO 01' },
  { file: 'photo-02.svg', w: 800, h: 1000, bg: '#5c5c5c', floor: '#474747', horizon: 820, fig: { x: 360, y: 700, s: 2.1, tone: '#c9c9c9', coat: '#e6e6e6' }, label: 'FOTO 02' },
  { file: 'photo-03.svg', w: 800, h: 1000, bg: '#d8d8d8', floor: '#cfcfcf', horizon: 1000, fig: { x: 420, y: 980, s: 3.4, tone: '#a8a8a8', coat: '#6d6d6d', legs: false }, label: 'FOTO 03' },
  { file: 'photo-04.svg', w: 1000, h: 750, bg: '#8f8f8f', floor: '#7a7a7a', horizon: 600, fig: { x: 620, y: 520, s: 1.35, tone: '#dcdcdc', coat: '#1f1f1f' }, label: 'FOTO 04' },
  { file: 'photo-05.svg', w: 800, h: 1000, bg: '#2a2a2a', floor: '#1c1c1c', horizon: 860, fig: { x: 430, y: 720, s: 2.0, tone: '#bfbfbf', coat: '#9c9c9c', bag: true }, label: 'FOTO 05' },
  { file: 'photo-06.svg', w: 800, h: 1000, bg: '#e9e9e9', floor: '#d2d2d2', horizon: 760, fig: { x: 380, y: 620, s: 1.75, tone: '#8c8c8c', coat: '#4a4a4a' }, label: 'FOTO 06' },
];

function photoSvg({ w, h, bg, floor, horizon, fig, label }) {
  const labelTone = parseInt(bg.slice(1, 3), 16) > 128 ? '#00000055' : '#ffffff55';
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>${GRAIN}</defs>
  <g filter="url(#g)">
    <rect width="${w}" height="${h}" fill="${bg}"/>
    <rect y="${horizon}" width="${w}" height="${h - horizon}" fill="${floor}"/>
    <rect x="${w * 0.08}" y="0" width="${w * 0.04}" height="${horizon}" fill="${shade(bg, -0.06)}"/>
    <ellipse cx="${fig.x}" cy="${horizon + 6}" rx="${110 * fig.s * 0.6}" ry="${10 * fig.s}" fill="#000" opacity="0.18"/>
    ${figure(fig)}
  </g>
  <text x="28" y="${h - 28}" font-family="Arial, sans-serif" font-size="14" letter-spacing="3" fill="${labelTone}">${label}</text>
</svg>`;
}

PHOTOS.forEach((photo) => write(`placeholders/${photo.file}`, photoSvg(photo)));

// ---------- plain grey blocks ----------
const BLOCKS = [
  ['block-01.svg', '#cfcfcf', 'BILD 01'],
  ['block-02.svg', '#9e9e9e', 'BILD 02'],
  ['block-03.svg', '#3d3d3d', 'BILD 03'],
];

BLOCKS.forEach(([file, tone, label]) =>
  write(
    `placeholders/${file}`,
    `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <rect width="800" height="1000" fill="${tone}"/>
  <text x="400" y="510" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" letter-spacing="6" fill="${parseInt(tone.slice(1, 3), 16) > 128 ? '#00000040' : '#ffffff40'}">${label}</text>
</svg>`,
  ),
);
