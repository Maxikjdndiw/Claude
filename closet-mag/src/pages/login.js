import { api } from '../api.js';
import { SITE_NAME } from '../config.js';
import { IMAGES, TEXT } from '../content.js';
import { $, $$, html } from '../ui.js';

export function renderLogin(root, onSuccess) {
  const [first, ...rest] = SITE_NAME.split(' ');
  root.innerHTML = html`
    <section class="login">
      <div class="login__top caption">
        <span>${TEXT.issue}</span>
        <span>Privat</span>
        <span>${TEXT.season}</span>
      </div>
      <figure class="login__cover"><img src="${IMAGES.loginCover}" alt="" /></figure>
      <h1 class="login__mark display">
        <span>${first}</span>
        <span>${rest.join(' ')}</span>
      </h1>
      <form class="login__form" autocomplete="off" novalidate>
        <label class="caption" for="code-0">Zugangscode</label>
        <div class="code">
          ${Array.from({ length: 6 }, (_, i) =>
            html`<input id="code-${i}" class="code__box" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="${i === 0 ? 'one-time-code' : 'off'}" aria-label="Ziffer ${i + 1}" />`,
          )}
        </div>
        <p class="login__error caption" role="alert"></p>
        <p class="caption login__hint">Sechs Ziffern. Nur für dich.</p>
      </form>
    </section>
  `;

  const boxes = $$('.code__box', root);
  const error = $('.login__error', root);
  let busy = false;

  const value = () => boxes.map((box) => box.value).join('');

  async function submit() {
    if (busy || !/^\d{6}$/.test(value())) return;
    busy = true;
    error.textContent = '';
    root.querySelector('.code').classList.add('is-busy');
    try {
      await api.login(value());
      onSuccess();
    } catch (err) {
      error.textContent = err.status === 0 ? err.message : 'Das hat nicht geklappt.';
      boxes.forEach((box) => (box.value = ''));
      const code = root.querySelector('.code');
      code.classList.remove('is-error');
      void code.offsetWidth;
      code.classList.add('is-error');
      boxes[0].focus();
    } finally {
      busy = false;
      root.querySelector('.code')?.classList.remove('is-busy');
    }
  }

  function fill(from, digits) {
    digits.split('').forEach((digit, offset) => {
      if (boxes[from + offset]) boxes[from + offset].value = digit;
    });
    boxes[Math.min(from + digits.length, 5)].focus();
    submit();
  }

  boxes.forEach((box, i) => {
    box.addEventListener('input', () => {
      const digits = box.value.replace(/\D/g, '');
      box.value = '';
      if (digits) fill(i, digits.slice(0, 6 - i));
    });
    box.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !box.value && i > 0) {
        boxes[i - 1].value = '';
        boxes[i - 1].focus();
        event.preventDefault();
      }
      if (event.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
      if (event.key === 'ArrowRight' && i < 5) boxes[i + 1].focus();
    });
    box.addEventListener('paste', (event) => {
      event.preventDefault();
      const digits = (event.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (digits) fill(0, digits);
    });
    box.addEventListener('focus', () => box.select());
  });
  $('form', root).addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  boxes[0].focus();
}
