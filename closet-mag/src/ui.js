// Small DOM helpers shared by all pages.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

// Tagged template: interpolated values are escaped unless they are SafeHtml (from html`` or raw()).
class SafeHtml {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}
export const raw = (value) => new SafeHtml(String(value));
const part = (value) => (value instanceof SafeHtml ? value.value : esc(value));
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += (Array.isArray(value) ? value.map(part).join('') : part(value)) + strings[i + 1];
  });
  return new SafeHtml(out);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const arrow = (direction = 'ne') => {
  const paths = {
    ne: 'M5 19 L19 5 M8 5 L19 5 L19 16',
    e: 'M3 12 L21 12 M14 5 L21 12 L14 19',
    w: 'M21 12 L3 12 M10 5 L3 12 L10 19',
  };
  return raw(
    `<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[direction]}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>`,
  );
};

export function marquee(text, repeat = 8) {
  const run = Array.from({ length: repeat }, () => `<span>${esc(text)}</span><i></i>`).join('');
  return raw(`<div class="marquee" aria-hidden="true"><div class="marquee__track">${run}${run}</div></div>`);
}

export const pad = (n) => String(n).padStart(2, '0');

// Fade and slide elements marked with data-reveal once they scroll into view.
let observer;
export function reveal(root) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  $$('[data-reveal]', root).forEach((el) => observer.observe(el));
}

let noticeTimer;
export function notice(message) {
  let el = $('#notice');
  if (!el) {
    el = document.createElement('div');
    el.id = 'notice';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.add('is-on');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => el.classList.remove('is-on'), 3200);
}

export function go(path) {
  if (path !== location.pathname) history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
