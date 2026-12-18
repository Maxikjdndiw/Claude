// Scroll-driven motion: progress bar, hiding nav, parallax, marquee speed, rail swing, word reveals, count-ups.
import { $$, pad, reveal } from './ui.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Wrap every word of [data-split] elements so CSS can slide them up one after another.
function splitWords(root) {
  for (const el of $$('[data-split]:not([data-split="done"])', root)) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    for (const node of nodes) {
      const parts = node.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.append(part);
          continue;
        }
        const outer = document.createElement('span');
        const inner = document.createElement('span');
        outer.className = 'w';
        inner.style.setProperty('--i', index++);
        inner.textContent = part;
        outer.append(inner);
        frag.append(outer);
      }
      node.replaceWith(frag);
    }
    el.dataset.split = 'done';
    el.setAttribute('data-reveal', '');
  }
}

// Counts a number up from zero once it is on screen.
export function countUp(el, to = Number(el.textContent), digits = 0) {
  const show = (n) => (el.textContent = digits ? pad(n) : String(n));
  if (reduced.matches || !to) return show(to);
  const start = performance.now();
  const duration = 900;
  const frame = (now) => {
    const t = Math.min(1, (now - start) / duration);
    show(Math.round(to * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(frame);
  };
  show(0);
  requestAnimationFrame(frame);
}

// Apply entrance effects to freshly rendered content.
export function enhance(root) {
  splitWords(root);
  reveal(root);
}

// ---------- page-wide scroll loop ----------
const state = { lastY: 0, velocity: 0, rate: 1, running: false, rails: new Map() };

function parallax() {
  const mid = innerHeight / 2;
  for (const el of $$('#page [data-speed]')) {
    const box = el.getBoundingClientRect();
    const current = Number(el.dataset.py || 0);
    const center = box.top + box.height / 2 - current;
    if (center < -innerHeight || center > innerHeight * 2) continue;
    const py = Math.round((center - mid) * -Number(el.dataset.speed) * 10) / 10;
    el.dataset.py = py;
    el.style.setProperty('--py', `${py}px`);
  }
}

function marquees() {
  const target = clamp(1 + state.velocity * 0.12, -5, 7);
  state.rate += (target - state.rate) * 0.12;
  const skew = clamp(state.velocity * -0.35, -9, 9);
  for (const track of $$('.marquee__track')) {
    for (const animation of track.getAnimations()) animation.playbackRate = state.rate;
    track.style.setProperty('--skew', `${skew.toFixed(2)}deg`);
  }
}

// Each rail swings its hangers like a spring when it is flicked sideways.
function rails() {
  let moving = false;
  for (const [rail, s] of state.rails) {
    if (!rail.isConnected) {
      state.rails.delete(rail);
      continue;
    }
    s.speed += -s.angle * 0.08;
    s.speed *= 0.86;
    s.angle += s.speed;
    if (Math.abs(s.angle) < 0.02 && Math.abs(s.speed) < 0.02) {
      s.angle = 0;
      s.speed = 0;
    } else moving = true;
    rail.style.setProperty('--swing', `${s.angle.toFixed(2)}deg`);
  }
  return moving;
}

function tick() {
  const y = scrollY;
  const delta = y - state.lastY;
  state.lastY = y;
  state.velocity += (delta - state.velocity) * 0.3;

  const doc = document.documentElement;
  const max = doc.scrollHeight - innerHeight;
  doc.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);

  if (!document.body.classList.contains('no-scroll')) {
    if (y < 80 || delta < -6) document.body.classList.remove('nav-hidden');
    else if (delta > 6) document.body.classList.add('nav-hidden');
  }

  if (!reduced.matches) {
    parallax();
    marquees();
  }
  const swinging = rails();
  const settled = Math.abs(state.velocity) < 0.05 && Math.abs(state.rate - 1) < 0.01 && !swinging;
  if (settled) {
    state.velocity = 0;
    state.running = false;
    return;
  }
  requestAnimationFrame(tick);
}

function wake() {
  if (state.running) return;
  state.running = true;
  requestAnimationFrame(tick);
}

export function startMotion() {
  state.lastY = scrollY;
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake, { passive: true });
  if (reduced.matches) return;
  document.addEventListener(
    'scroll',
    (event) => {
      const rail = event.target;
      if (!(rail instanceof Element) || !rail.classList.contains('rail')) return;
      const s = state.rails.get(rail) || { last: rail.scrollLeft, angle: 0, speed: 0 };
      const dx = rail.scrollLeft - s.last;
      s.last = rail.scrollLeft;
      s.speed += clamp(dx * -0.05, -1.2, 1.2);
      state.rails.set(rail, s);
      wake();
    },
    { capture: true, passive: true },
  );
}

// Call after a page renders so parallax and the progress bar start in the right place.
export function settle() {
  state.lastY = scrollY;
  wake();
}
