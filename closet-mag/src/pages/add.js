import { api } from '../api.js';
import { onFilePicked, pickerMarkup, processFile } from '../capture.js';
import { readTagForm, tagForm } from '../parts.js';
import { $, arrow, go, html, notice } from '../ui.js';

export function render(page) {
  page.innerHTML = html`
    <section class="pagehead pagehead--compact">
      <div class="pagehead__meta caption"><span>Ressort 02</span><span>Neues Teil</span></div>
      <h1 class="pagehead__title display" data-split>Neu</h1>
      <p class="pagehead__lead body-small">Teil flach hinlegen oder aufhängen, gutes Licht, ruhiger Hintergrund. Der Rest passiert hier.</p>
    </section>
    <div class="stage rule-top" data-stage></div>
  `;

  const stage = $('[data-stage]', page);

  function showPicker(message = '') {
    stage.innerHTML = html`${message ? html`<p class="form-error caption" role="alert">${message}</p>` : ''}${pickerMarkup()}`;
  }

  function showReview(result) {
    const notes = [
      result.cutoutFailed ? 'Freistellen hat nicht geklappt, wir nehmen das Originalfoto.' : '',
      result.tagError ? `${result.tagError} Bitte selbst ausfüllen.` : '',
    ].filter(Boolean);
    stage.innerHTML = html`
      <div class="review">
        <figure class="review__image ${result.cutout ? '' : 'is-photo'}"><img src="${result.dataUrl}" alt="Vorschau" /></figure>
        <form class="review__form">
          <p class="caption">Prüfen und anpassen</p>
          ${notes.map((note) => html`<p class="form-error caption">${note}</p>`)}
          ${tagForm(result.tags)}
          <p class="form-error caption" role="alert" data-error></p>
          <div class="actions">
            <button class="btn" type="submit">In die Garderobe ${arrow('e')}</button>
            <button class="linkbtn" type="button" data-restart>Anderes Foto</button>
          </div>
        </form>
      </div>`;
    $('form', stage).addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('button[type=submit]', stage);
      button.disabled = true;
      try {
        await api.saveItem(result.dataUrl, readTagForm(event.target));
        notice('Hängt jetzt in der Garderobe.');
        go('/garderobe');
      } catch (err) {
        $('[data-error]', stage).textContent = err.message;
        button.disabled = false;
      }
    });
  }

  onFilePicked(stage, async (file, cutout) => {
    try {
      showReview(await processFile(file, stage, { cutout }));
    } catch (err) {
      showPicker(err.message || 'Dieses Foto konnten wir nicht lesen.');
    }
  });
  stage.addEventListener('click', (event) => {
    if (event.target.closest('[data-restart]')) showPicker();
  });

  showPicker();
}
