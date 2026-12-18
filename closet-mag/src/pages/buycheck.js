import { api } from '../api.js';
import { onFilePicked, pickerMarkup, processFile } from '../capture.js';
import { IMAGES } from '../content.js';
import { bestMatches, countOutfits, mostSimilar, outfitsWith } from '../lib/outfit-engine.js';
import { normalizeTags } from '../lib/taxonomy.js';
import { countUp, enhance } from '../motion.js';
import { collage, itemCaption, readTagForm, tagForm } from '../parts.js';
import { $, $$, arrow, go, html, notice, pad } from '../ui.js';

function verdict(similar, created) {
  if (similar) return 'Hast du schon in ähnlich';
  if (created === 0) return 'Passt zu nichts';
  if (created === 1) return 'Passt zu 1 Outfit';
  return `Passt zu ${created} Outfits`;
}

export function render(page) {
  page.innerHTML = html`
    <section class="pagehead pagehead--compact">
      <div class="pagehead__meta caption"><span>Ressort 04</span><span>Vor dem Kauf</span></div>
      <h1 class="pagehead__title display" data-split>Kaufcheck</h1>
      <img class="pagehead__img mono" data-reveal data-speed="0.12" src="${IMAGES.pageBuyCheck}" alt="" />
      <p class="pagehead__lead body-small">Screenshot aus dem Shop oder Foto in der Umkleide. Wir prüfen, was es mit deinem Schrank anstellt. Gespeichert wird nichts.</p>
    </section>
    <div class="stage rule-top" data-stage></div>
  `;

  const stage = $('[data-stage]', page);
  let current = null;

  function showPicker(message = '') {
    current = null;
    stage.innerHTML = html`${message ? html`<p class="form-error caption" role="alert">${message}</p>` : ''}${pickerMarkup({ cutoutLabel: 'Produktfoto freistellen' })}`;
  }

  async function showResult() {
    const items = await api.items();
    const candidate = { id: 'candidate', image: current.dataUrl, ...current.tags };
    const created = outfitsWith(items, candidate);
    const before = countOutfits(items);
    const similar = mostSimilar(items, candidate);
    const matches = bestMatches(items, candidate);

    stage.innerHTML = html`
      <section class="verdict">
        <p class="caption">Urteil</p>
        <h2 class="verdict__line display" data-split>${verdict(similar, created)}</h2>
      </section>
      <section class="check rule-top">
        <figure class="check__item ${current.cutout ? '' : 'is-photo'}">
          <img src="${candidate.image}" alt="${candidate.name}" />
          <figcaption class="caption"><b>${candidate.name}</b> ${itemCaption(candidate)}</figcaption>
        </figure>
        <div class="check__stats">
          <div class="stat"><span class="stat__num display">${pad(created)}</span><span class="caption">Neue Outfits</span></div>
          <div class="stat"><span class="stat__num display">${pad(before)}</span><span class="caption">Outfits bisher</span></div>
          <div class="stat"><span class="stat__num display">${pad(before + created)}</span><span class="caption">Outfits danach</span></div>
        </div>
      </section>
      ${similar
        ? html`<section class="warn rule-top">
            <p class="warn__label caption">Achtung</p>
            <p class="lead">Du hast schon etwas sehr Ähnliches: ${similar.item.name}.</p>
            <div class="warn__pair">
              <figure><img src="${candidate.image}" alt="" /><figcaption class="caption">Neu</figcaption></figure>
              <figure><img src="${similar.item.image}" alt="" /><figcaption class="caption">Im Schrank: ${similar.item.name}</figcaption></figure>
            </div>
          </section>`
        : ''}
      ${matches.length
        ? html`<section class="matches rule-top">
            <p class="caption">Passt am besten zu</p>
            ${collage([candidate, ...matches], { className: 'collage--large' })}
          </section>`
        : ''}
      <section class="rule-top check__edit">
        <details>
          <summary class="caption">Erkennung korrigieren</summary>
          <form data-retag>
            ${current.tagError ? html`<p class="form-error caption">${current.tagError}</p>` : ''}
            ${tagForm(current.tags)}
            <div class="actions"><button class="btn" type="submit">Neu berechnen</button></div>
          </form>
        </details>
      </section>
      <div class="actions actions--split rule-top">
        <button type="button" class="btn" data-keep>${similar ? 'Trotzdem hinzufügen' : 'Zur Garderobe hinzufügen'} ${arrow('e')}</button>
        <button type="button" class="linkbtn" data-restart>Neuer Check</button>
      </div>`;
    enhance(stage);
    $$('.stat__num', stage).forEach((el) => countUp(el, Number(el.textContent), 2));
  }

  onFilePicked(stage, async (file, cutout) => {
    try {
      current = await processFile(file, stage, { cutout });
      await showResult();
    } catch (err) {
      showPicker(err.message || 'Dieses Foto konnten wir nicht lesen.');
    }
  });

  stage.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-retag]')) return;
    event.preventDefault();
    current.tags = normalizeTags(readTagForm(event.target));
    current.tagError = '';
    showResult();
  });

  stage.addEventListener('click', async (event) => {
    if (event.target.closest('[data-restart]')) showPicker();
    const keep = event.target.closest('[data-keep]');
    if (keep && current) {
      keep.disabled = true;
      try {
        await api.saveItem(current.dataUrl, current.tags);
        notice('Hängt jetzt in der Garderobe.');
        go('/garderobe');
      } catch (err) {
        notice(err.message);
        keep.disabled = false;
      }
    }
  });

  showPicker();
}
