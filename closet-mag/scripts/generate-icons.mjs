// Renders the black and white monogram icons in public/icons with the pre-installed Playwright Chromium.
// Run with `npm run icons` after changing SITE_NAME in src/config.js.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_NAME } from '../src/config.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const font = readFileSync(join(root, 'fonts', 'archivo-latin-standard-italic.woff2')).toString('base64');
const monogram = SITE_NAME.split(/\s+/).map((word) => word[0]).join('').slice(0, 2);

const page = (size, inset) => `<!doctype html><html><head><style>
  @font-face { font-family: A; font-style: italic; font-weight: 100 900; font-stretch: 62% 125%; src: url(data:font/woff2;base64,${font}); }
  html, body { margin: 0; width: ${size}px; height: ${size}px; background: #000; }
  div { position: absolute; inset: ${inset}px; display: grid; place-items: center; border-bottom: ${Math.round(size / 64)}px solid #fff; }
  span { font: italic 800 ${Math.round((size - inset * 2) * 0.52)}px/1 A; font-stretch: 125%; color: #fff; letter-spacing: -0.05em; }
</style></head><body><div><span>${monogram}</span></div></body></html>`;

const targets = [
  ['icon-192.png', 192, 26],
  ['icon-512.png', 512, 70],
  ['icon-maskable-512.png', 512, 110],
  ['apple-touch-icon.png', 180, 24],
];

const browser = await chromium.launch();
for (const [file, size, inset] of targets) {
  const tab = await browser.newPage({ viewport: { width: size, height: size } });
  await tab.setContent(page(size, inset));
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: join(root, 'icons', file) });
  await tab.close();
}
await browser.close();
