import { api } from '../api.js';
import { countUp } from '../motion.js';
import { IMAGES } from '../content.js';
import { OCCASIONS, generateOutfits, shuffleOutfits } from '../lib/outfit-engine.js';
import { CATEGORY, SEASONS } from '../lib/taxonomy.js';
import { collage } from '../parts.js';
import { $, arrow, html, notice, pad, raw } from '../ui.js';

export async function render(page) {
  const state = { season: '', occasion: '', view: 'suggestions', index: 0, list: [] };
  let items = [];
  let favorites = [];

  page.innerHTML = html`
    <section class="pagehead">
      <div class="pagehead__meta caption"><span>Ressort 03</span><span data-count></span></div>
      <h1 class="pagehead__title display" data-split>Outfits</h1>
      <img class="pagehead__img mono" data-reveal data-speed="0.12" src="${IMAGES.pageOutfits}" alt="" />
    </section>
    <div class="filters rule-top" data-filters></div>
    <div data-body><p class="loading caption">Lädt</p></div>
  `;

  try {
    [items, favorites] = await Promise.all([api.items(), api.favorites()]);
  } catch (err) {
    $('[data-body]', page).innerHTML = html`<p class="empty caption">${err.message}</p>`;
    return;
  }

  const byId = () => new Map(items.map((item) => [item.id, item]));
  const favKey = (ids) => [...ids].sort().join('|');
  const favoriteFor = (look) => favorites.find((fav) => favKey(fav.itemIds) === look.key);

  const option = (kind, key, label) =>
    html`<button type="button" class="filter ${state[kind] === key ? 'is-on' : ''}" data-${raw(kind)}="${key}">${label}</button>`;

  function drawFilters() {
    $('[data-filters]', page).innerHTML = html`
      <div class="filters__group"><span class="caption">Saison</span>${[{ key: '', label: 'Alle' }, ...SEASONS].map((s) => option('season', s.key, s.label))}</div>
      <div class="filters__group"><span class="caption">Anlass</span>${OCCASIONS.map((o) => option('occasion', o.key, o.label))}</div>
      <div class="filters__group filters__group--end">
        <button type="button" class="filter ${state.view === 'suggestions' ? 'is-on' : ''}" data-view="suggestions">Vorschläge</button>
        <button type="button" class="filter ${state.view === 'favorites' ? 'is-on' : ''}" data-view="favorites">Favoriten (${pad(favorites.length)})</button>
      </div>`;
  }

  function compute() {
    state.list = generateOutfits(items, { season: state.season, occasion: state.occasion });
    state.index = 0;
  }

  function drawSuggestions() {
    const body = $('[data-body]', page);
    $('[data-count]', page).textContent = `${pad(state.list.length)} Looks`;
    if (!state.list.length) {
      body.innerHTML = html`
        <div class="empty-big">
          <p class="display">Kein Look</p>
          <p class="caption">Für diese Auswahl passt gerade nichts zusammen. Filter lockern oder mehr Teile hinzufügen.</p>
        </div>`;
      return;
    }
    const look = state.list[state.index];
    const saved = Boolean(favoriteFor(look));
    const next = [1, 2, 3].map((step) => state.list[(state.index + step) % state.list.length]).filter((l) => l !== look);
    body.innerHTML = html`
      <section class="viewer">
        <div class="viewer__main" data-swipe>
          ${collage(look.items, { number: state.index + 1, className: 'collage--large' })}
        </div>
        <aside class="viewer__side">
          <p class="caption">Wertung</p>
          <p class="viewer__score display">${look.score}</p>
          <ul class="viewer__list">
            ${look.items.map((item) => html`<li><span class="caption">${CATEGORY[item.category]?.single}</span>${item.name}</li>`)}
          </ul>
          <div class="viewer__nav">
            <button type="button" class="iconbtn" data-prev aria-label="Vorheriger Look">${arrow('w')}</button>
            <span class="caption">${pad(state.index + 1)} / ${pad(state.list.length)}</span>
            <button type="button" class="iconbtn" data-next aria-label="Nächster Look">${arrow('e')}</button>
          </div>
          <div class="actions">
            <button type="button" class="btn ${saved ? 'is-on' : ''}" data-fav>${saved ? 'Gemerkt' : 'Merken'}</button>
            <button type="button" class="linkbtn" data-shuffle>Mischen</button>
          </div>
        </aside>
      </section>
      ${next.length
        ? html`<section class="upnext rule-top">
            <p class="caption">Als Nächstes</p>
            <div class="upnext__row">
              ${next.map((l) => html`<button type="button" class="upnext__item" data-jump="${state.list.indexOf(l)}">${collage(l.items, { number: state.list.indexOf(l) + 1, caption: false })}</button>`)}
            </div>
          </section>`
        : ''}`;
    countUp($('.viewer__score', body), look.score);
  }

  function drawFavorites() {
    const body = $('[data-body]', page);
    const map = byId();
    const looks = favorites
      .map((fav) => ({ fav, items: fav.itemIds.map((id) => map.get(id)).filter(Boolean) }))
      .filter((entry) => entry.items.length >= 2);
    $('[data-count]', page).textContent = `${pad(looks.length)} Favoriten`;
    body.innerHTML = looks.length
      ? html`<section class="favgrid">
          ${looks.map(
            (entry, i) => html`<div class="favgrid__cell">
              ${collage(entry.items, { number: i + 1 })}
              <button type="button" class="linkbtn" data-unfav="${entry.fav.id}">Entfernen</button>
            </div>`,
          )}
        </section>`
      : html`<div class="empty-big"><p class="display">Noch nichts</p><p class="caption">Looks mit "Merken" speichern.</p></div>`;
  }

  function draw() {
    drawFilters();
    if (state.view === 'favorites') drawFavorites();
    else drawSuggestions();
  }

  function step(delta) {
    if (!state.list.length) return;
    state.index = (state.index + delta + state.list.length) % state.list.length;
    drawSuggestions();
  }

  page.addEventListener('click', async (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    const { dataset } = target;
    if ('season' in dataset || 'occasion' in dataset) {
      const kind = 'season' in dataset ? 'season' : 'occasion';
      state[kind] = dataset[kind];
      state.view = 'suggestions';
      compute();
      draw();
    } else if ('view' in dataset) {
      state.view = dataset.view;
      draw();
    } else if ('prev' in dataset) step(-1);
    else if ('next' in dataset) step(1);
    else if ('jump' in dataset) {
      state.index = Number(dataset.jump);
      drawSuggestions();
    } else if ('shuffle' in dataset) {
      state.list = shuffleOutfits(state.list);
      state.index = 0;
      drawSuggestions();
    } else if ('fav' in dataset) {
      const look = state.list[state.index];
      target.disabled = true;
      try {
        const existing = favoriteFor(look);
        if (existing) await api.removeFavorite(existing.id);
        else await api.addFavorite(look.items.map((item) => item.id), look.score);
        favorites = await api.favorites();
        draw();
      } catch (err) {
        notice(err.message);
        target.disabled = false;
      }
    } else if ('unfav' in dataset) {
      try {
        await api.removeFavorite(dataset.unfav);
        favorites = await api.favorites();
        draw();
      } catch (err) {
        notice(err.message);
      }
    }
  });

  // Swipe left and right on the large card.
  let startX = null;
  page.addEventListener('touchstart', (event) => {
    startX = event.target.closest('[data-swipe]') ? event.touches[0].clientX : null;
  }, { passive: true });
  page.addEventListener('touchend', (event) => {
    if (startX === null) return;
    const dx = event.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    startX = null;
  });

  const onKey = (event) => {
    if (state.view !== 'suggestions' || document.querySelector('.sheet')) return;
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  };
  document.addEventListener('keydown', onKey);

  compute();
  draw();
  return () => document.removeEventListener('keydown', onKey);
}
