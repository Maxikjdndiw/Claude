// Reusable pieces: tag form, outfit collage and the item detail sheet.
import { CATEGORIES, COLOR, COLORS, FORMALITY, PATTERNS, SEASON, SEASONS, labelOf } from './lib/taxonomy.js';
import { $, $$, html, pad, raw } from './ui.js';

// ---------- captions ----------
export const seasonText = (item) =>
  item.seasons?.length === 4 || !item.seasons?.length ? 'Ganzjährig' : item.seasons.map((s) => labelOf(SEASON, s)).join(' / ');

export const itemCaption = (item) => [labelOf(COLOR, item.main_color), seasonText(item)].join(' — ');

// ---------- tag form ----------
const swatch = (type, name, color, checked) => html`
  <label class="swatch" title="${color.label}">
    <input type="${type}" name="${name}" value="${color.key}" ${raw(checked ? 'checked' : '')} />
    <span class="swatch__chip" style="--chip:${color.hex}"></span>
    <span class="swatch__label">${color.label}</span>
  </label>`;

export function tagForm(tags) {
  return html`
    <div class="tagform">
      <label class="field field--wide">
        <span class="caption">Name</span>
        <input name="name" type="text" maxlength="40" value="${tags.name}" required />
      </label>
      <label class="field">
        <span class="caption">Kategorie</span>
        <select name="category">
          ${CATEGORIES.map((c) => html`<option value="${c.key}" ${raw(c.key === tags.category ? 'selected' : '')}>${c.single}</option>`)}
        </select>
      </label>
      <label class="field">
        <span class="caption">Muster</span>
        <select name="pattern">
          ${PATTERNS.map((p) => html`<option value="${p.key}" ${raw(p.key === tags.pattern ? 'selected' : '')}>${p.label}</option>`)}
        </select>
      </label>
      <fieldset class="field field--wide">
        <legend class="caption">Hauptfarbe</legend>
        <div class="swatches">${COLORS.map((c) => raw(swatch('radio', 'main_color', c, c.key === tags.main_color)))}</div>
      </fieldset>
      <fieldset class="field field--wide">
        <legend class="caption">Weitere Farben</legend>
        <div class="swatches">${COLORS.map((c) => raw(swatch('checkbox', 'secondary_colors', c, tags.secondary_colors?.includes(c.key))))}</div>
      </fieldset>
      <fieldset class="field field--wide">
        <legend class="caption">Saison</legend>
        <div class="toggles">
          ${SEASONS.map(
            (s) => html`<label class="toggle"><input type="checkbox" name="seasons" value="${s.key}" ${raw(tags.seasons?.includes(s.key) ? 'checked' : '')} /><span>${s.label}</span></label>`,
          )}
        </div>
      </fieldset>
      <fieldset class="field field--wide">
        <legend class="caption">Formalität</legend>
        <div class="toggles">
          ${FORMALITY.map(
            (f) => html`<label class="toggle" title="${f.label}"><input type="radio" name="formality" value="${f.value}" ${raw(f.value === tags.formality ? 'checked' : '')} /><span>${f.value} ${f.label}</span></label>`,
          )}
        </div>
      </fieldset>
      <label class="field">
        <span class="caption">Material</span>
        <input name="material" type="text" maxlength="30" value="${tags.material}" />
      </label>
      <label class="field">
        <span class="caption">Stil (mit Komma trennen)</span>
        <input name="style_tags" type="text" maxlength="120" value="${(tags.style_tags || []).join(', ')}" />
      </label>
    </div>`;
}

export function readTagForm(form) {
  const data = new FormData(form);
  return {
    name: data.get('name'),
    category: data.get('category'),
    pattern: data.get('pattern'),
    main_color: data.get('main_color'),
    secondary_colors: data.getAll('secondary_colors'),
    seasons: data.getAll('seasons'),
    formality: Number(data.get('formality')),
    material: data.get('material'),
    style_tags: String(data.get('style_tags') || '')
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean),
  };
}

export const emptyTags = () => ({
  name: '',
  category: 'top',
  pattern: 'uni',
  main_color: 'schwarz',
  secondary_colors: [],
  seasons: [],
  formality: 2,
  material: '',
  style_tags: [],
});

// ---------- outfit collage ----------
// Slot positions (percent of the card) and tilt per category.
const SLOTS = {
  outerwear: { x: 0, y: 6, w: 40, r: -5, z: 1 },
  top: { x: 24, y: 2, w: 40, r: 4, z: 3 },
  dress: { x: 22, y: 2, w: 46, r: -3, z: 3 },
  bottom: { x: 42, y: 28, w: 36, r: -4, z: 2 },
  shoes: { x: 50, y: 78, w: 28, r: 5, z: 4 },
  accessory: { x: 72, y: 46, w: 26, r: -6, z: 5 },
};

export function collage(items, { number, caption = true, className = '' } = {}) {
  return html`
    <figure class="collage ${className}">
      <div class="collage__stage">
        <span class="collage__block"></span>
        ${items.map((item, n) => {
          const s = SLOTS[item.category] || SLOTS.top;
          // direction each piece drifts when the collage is hovered: away from the centre
          const dx = ((s.x + s.w / 2 - 50) * 0.09).toFixed(1);
          const dy = ((s.y + 18 - 45) * 0.07).toFixed(1);
          return html`<img class="collage__piece collage__piece--${item.category}" src="${item.image}" alt="${item.name}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;z-index:${s.z};--r:${s.r}deg;--n:${n};--dx:${dx};--dy:${dy}" />`;
        })}
        ${number !== undefined ? html`<span class="collage__num display">${pad(number)}</span>` : ''}
      </div>
      ${caption ? html`<figcaption class="caption">${items.map((item) => item.name).join(' + ')}</figcaption>` : ''}
    </figure>`;
}

// ---------- detail sheet ----------
export function openSheet({ item, onSave, onDelete }) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.innerHTML = html`
    <div class="sheet__panel">
      <div class="sheet__head caption">
        <span>${item.demo ? 'Demo-Teil' : 'Dein Teil'}</span>
        <button type="button" class="linkbtn" data-close>Schließen</button>
      </div>
      <figure class="sheet__image"><img src="${item.image}" alt="${item.name}" /></figure>
      <h2 class="sheet__title display">${item.name}</h2>
      <p class="caption">${itemCaption(item)}</p>
      <form class="sheet__form">
        ${raw(tagForm(item))}
        <p class="form-error caption" role="alert"></p>
        <div class="actions">
          <button class="btn" type="submit">Speichern</button>
          <button class="linkbtn linkbtn--danger" type="button" data-delete>Teil löschen</button>
        </div>
      </form>
    </div>`;
  document.body.append(sheet);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => sheet.classList.add('is-open'));

  const close = () => {
    sheet.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => sheet.remove(), 300);
  };
  const onKey = (event) => event.key === 'Escape' && close();
  document.addEventListener('keydown', onKey);

  const error = $('.form-error', sheet);
  const busy = (on) => $$('button', sheet).forEach((b) => (b.disabled = on));

  sheet.addEventListener('click', async (event) => {
    if (event.target === sheet || event.target.closest('[data-close]')) close();
    if (event.target.closest('[data-delete]')) {
      if (!confirm(`"${item.name}" wirklich löschen?`)) return;
      busy(true);
      try {
        await onDelete(item);
        close();
      } catch (err) {
        error.textContent = err.message;
        busy(false);
      }
    }
  });
  $('form', sheet).addEventListener('submit', async (event) => {
    event.preventDefault();
    busy(true);
    try {
      await onSave(item, readTagForm(event.target));
      close();
    } catch (err) {
      error.textContent = err.message;
      busy(false);
    }
  });
  return close;
}
