import { api } from '../api.js';
import { IMAGES } from '../content.js';
import { CATEGORIES, COLOR, SEASONS, labelOf } from '../lib/taxonomy.js';
import { itemCaption, openSheet } from '../parts.js';
import { $, $$, arrow, html, notice, pad, raw } from '../ui.js';

const HANGER = raw(`<svg class="hanger" viewBox="0 0 100 40" aria-hidden="true">
  <path d="M50 21 L50 13 Q50 5 57 5 Q63 5 63 11" fill="none" stroke="#2b2b2b" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M50 21 L6 36 L94 36 Z" fill="none" stroke="#8a6440" stroke-width="3.2" stroke-linejoin="round"/>
</svg>`);

export async function render(page) {
  const filters = { season: '', color: '' };
  let items = [];
  let active = null;

  page.innerHTML = html`
    <section class="pagehead">
      <div class="pagehead__meta caption"><span>Ressort 01</span><span data-count></span></div>
      <h1 class="pagehead__title display" data-split>Garderobe</h1>
      <img class="pagehead__img mono" data-reveal data-speed="0.12" src="${IMAGES.pageWardrobe}" alt="" />
    </section>
    <div class="filters rule-top" data-filters></div>
    <div data-rails><p class="loading caption">Lädt</p></div>
    <div class="demo-line caption" data-demo></div>
  `;

  try {
    items = await api.items();
  } catch (err) {
    $('[data-rails]', page).innerHTML = html`<p class="empty caption">${err.message}</p>`;
    return;
  }

  const visible = () =>
    items.filter(
      (item) =>
        (!filters.season || !item.seasons?.length || item.seasons.includes(filters.season)) &&
        (!filters.color || item.main_color === filters.color || item.secondary_colors?.includes(filters.color)),
    );

  function filterButtons(kind, options) {
    return [{ key: '', label: 'Alle' }, ...options].map(
      (option) =>
        html`<button type="button" class="filter ${filters[kind] === option.key ? 'is-on' : ''}" data-${raw(kind)}="${option.key}">${option.label}</button>`,
    );
  }

  function drawFilters() {
    const colors = [...new Set(items.map((item) => item.main_color))].map((key) => ({ key, label: labelOf(COLOR, key) }));
    $('[data-filters]', page).innerHTML = html`
      <div class="filters__group"><span class="caption">Saison</span>${filterButtons('season', SEASONS)}</div>
      <div class="filters__group"><span class="caption">Farbe</span>${filterButtons('color', colors)}</div>`;
  }

  function drawDemoLine() {
    const demoCount = items.filter((item) => item.demo).length;
    $('[data-demo]', page).innerHTML = demoCount
      ? html`<span>${demoCount} Demo-Teile hängen noch hier.</span><button type="button" class="linkbtn" data-remove-demo>Demo-Teile entfernen</button>`
      : '';
  }

  function railItem(item, index) {
    return html`
      <button type="button" class="hang" data-id="${item.id}" style="--i:${index}" aria-label="${item.name}">
        <span class="hang__sway">
          <span class="hang__turn">
            ${HANGER}
            <span class="hang__body"><img src="${item.image}" alt="" loading="lazy" draggable="false" /></span>
          </span>
        </span>
        <span class="hang__cap caption"><b>${item.name}</b><span>${itemCaption(item)}</span></span>
      </button>`;
  }

  function drawRails() {
    const list = visible();
    $('[data-count]', page).textContent = `${pad(list.length)} Teile`;
    if (!items.length) {
      $('[data-rails]', page).innerHTML = html`
        <div class="empty-big">
          <p class="display">Noch leer</p>
          <a class="btn" href="/neu" data-link>Erstes Teil hinzufügen ${arrow('e')}</a>
        </div>`;
      return;
    }
    $('[data-rails]', page).innerHTML = html`${CATEGORIES.map((category, ci) => {
      const pieces = list.filter((item) => item.category === category.key);
      return html`
        <section class="railblock rule-top">
          <header class="railblock__head">
            <span class="caption">${pad(ci + 1)}</span>
            <h2 class="railblock__title display">${category.label}</h2>
            <span class="caption">(${pad(pieces.length)})</span>
          </header>
          ${pieces.length
            ? html`<div class="rail"><div class="rail__inner">${pieces.map(railItem)}</div></div>`
            : html`<p class="rail-empty caption">Nichts hier. <a href="/neu" data-link>Hinzufügen</a></p>`}
        </section>`;
    })}`;
  }

  function setActive(button) {
    if (active === button) return;
    active?.classList.remove('is-active');
    active?.closest('.rail')?.classList.remove('has-active');
    active = button;
    if (!button) return;
    button.classList.add('is-active');
    button.closest('.rail').classList.add('has-active');
  }

  const findItem = (button) => items.find((item) => item.id === button.dataset.id);

  function openDetail(item) {
    openSheet({
      item,
      onSave: async (current, tags) => {
        await api.updateItem(current.id, tags);
        items = await api.items();
        drawAll();
        notice('Gespeichert.');
      },
      onDelete: async (current) => {
        await api.deleteItem(current.id);
        items = await api.items();
        drawAll();
        notice('Gelöscht.');
      },
    });
  }

  function drawAll() {
    active = null;
    drawFilters();
    drawRails();
    drawDemoLine();
  }

  const onClick = async (event) => {
    const filter = event.target.closest('[data-season], [data-color]');
    if (filter) {
      const kind = 'season' in filter.dataset ? 'season' : 'color';
      filters[kind] = filter.dataset[kind];
      drawAll();
      return;
    }
    if (event.target.closest('[data-remove-demo]')) {
      if (!confirm('Alle Demo-Teile entfernen?')) return;
      try {
        await api.removeDemo();
        items = await api.items();
        drawAll();
        notice('Demo-Teile entfernt.');
      } catch (err) {
        notice(err.message);
      }
      return;
    }
    const button = event.target.closest('.hang');
    if (!button) return setActive(null);
    // First tap brings the piece to the front, the second opens the detail sheet.
    if (button === active) openDetail(findItem(button));
    else setActive(button);
  };

  const onOver = (event) => {
    if (event.pointerType !== 'mouse') return;
    setActive(event.target.closest('.hang'));
  };

  page.addEventListener('click', onClick);
  page.addEventListener('pointerover', onOver);
  drawAll();

  return () => $$('.sheet').forEach((sheet) => sheet.remove());
}
