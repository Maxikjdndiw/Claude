// Photo picker with progress display. Shared by "Hinzufügen" and "Kaufcheck".
import { api } from './api.js';
import { prepareImage, toDataUrl } from './lib/image.js';
import { emptyTags } from './parts.js';
import { $, html } from './ui.js';

export function pickerMarkup({ cutoutLabel = 'Hintergrund entfernen', cutoutDefault = true } = {}) {
  return html`
    <div class="picker">
      <label class="picker__big">
        <input type="file" accept="image/*" capture="environment" data-file hidden />
        <span class="display">Foto</span>
        <span class="caption">Kamera öffnen</span>
      </label>
      <label class="picker__big picker__big--alt">
        <input type="file" accept="image/*" data-file hidden />
        <span class="display">Galerie</span>
        <span class="caption">Bild oder Screenshot wählen</span>
      </label>
      <label class="toggle picker__opt">
        <input type="checkbox" data-cutout ${cutoutDefault ? 'checked' : ''} />
        <span>${cutoutLabel}</span>
      </label>
    </div>`;
}

export function progressMarkup() {
  return html`
    <div class="progress" role="status" aria-live="polite">
      <span class="progress__num display" data-pct>00</span>
      <span class="progress__bar"><i data-bar></i></span>
      <span class="caption" data-step>Bereite vor</span>
    </div>`;
}

function setProgress(root, ratio, label) {
  const pct = Math.max(0, Math.min(99, Math.round(ratio * 100)));
  $('[data-pct]', root).textContent = String(pct).padStart(2, '0');
  $('[data-bar]', root).style.transform = `scaleX(${pct / 100})`;
  if (label) $('[data-step]', root).textContent = label;
}

// Processes a chosen file and tags it. Returns { dataUrl, cutout, tags, tagError }.
export async function processFile(file, stage, { cutout }) {
  stage.innerHTML = progressMarkup();
  setProgress(stage, 0.02, 'Verkleinere Foto');
  const prepared = await prepareImage(file, {
    cutout,
    onProgress: (ratio, label) => setProgress(stage, ratio * 0.8, label),
  });
  const dataUrl = await toDataUrl(prepared.blob);
  setProgress(stage, 0.85, 'Erkenne das Teil');
  let tags = emptyTags();
  let tagError = '';
  try {
    tags = (await api.tag(dataUrl)).tags;
  } catch (err) {
    tagError = err.message;
  }
  setProgress(stage, 1, 'Fertig');
  return { dataUrl, cutout: prepared.cutout, tags, tagError, cutoutFailed: cutout && !prepared.cutout };
}

export function onFilePicked(root, handler) {
  root.addEventListener('change', (event) => {
    const input = event.target.closest('[data-file]');
    if (!input?.files?.[0]) return;
    const file = input.files[0];
    input.value = '';
    handler(file, $('[data-cutout]', root)?.checked ?? true);
  });
}
