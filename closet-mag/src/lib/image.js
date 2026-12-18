// Image pipeline for new pieces: downscale, remove background, trim, encode.

const MAX_SIDE = 1024;

async function loadBitmap(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Dieses Foto konnten wir nicht lesen.');
  }
}

function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const toBlob = (canvas, type = 'image/webp', quality = 0.9) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Bild konnte nicht gespeichert werden.'))), type, quality),
  );

// Scales the photo so its longest side is at most 1024 px.
export async function downscale(file) {
  const bitmap = await loadBitmap(file);
  if (bitmap.width < 64 || bitmap.height < 64) throw new Error('Das Foto ist zu klein.');
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = canvasOf(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return toBlob(canvas, 'image/png');
}

// Runs @imgly/background-removal in the browser. onProgress receives 0..1 and a short German label.
export async function removeBackground(blob, onProgress = () => {}) {
  const { removeBackground: run } = await import('@imgly/background-removal');
  return run(blob, {
    model: 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      const ratio = total ? current / total : 0;
      if (key.startsWith('fetch:')) onProgress(ratio * 0.7, 'Lade Werkzeug');
      else onProgress(0.7 + ratio * 0.3, 'Stelle frei');
    },
  });
}

// Crops transparent borders so every cutout hangs at the same height on the rail.
export async function trimTransparent(blob, padding = 8) {
  const bitmap = await loadBitmap(blob);
  const canvas = canvasOf(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) throw new Error('Auf dem Foto war nichts zu erkennen.');
  left = Math.max(0, left - padding);
  top = Math.max(0, top - padding);
  right = Math.min(width - 1, right + padding);
  bottom = Math.min(height - 1, bottom + padding);
  const out = canvasOf(right - left + 1, bottom - top + 1);
  out.getContext('2d').drawImage(canvas, left, top, out.width, out.height, 0, 0, out.width, out.height);
  return toBlob(out, 'image/webp', 0.88);
}

export const toWebp = async (blob) => {
  const bitmap = await loadBitmap(blob);
  const canvas = canvasOf(bitmap.width, bitmap.height);
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  return toBlob(canvas, 'image/webp', 0.88);
};

export const toDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });

// Full pipeline. Falls back to the plain photo when background removal is not possible.
export async function prepareImage(file, { cutout = true, onProgress } = {}) {
  const small = await downscale(file);
  if (!cutout) return { blob: await toWebp(small), cutout: false };
  try {
    const removed = await removeBackground(small, onProgress);
    return { blob: await trimTransparent(removed), cutout: true };
  } catch {
    return { blob: await toWebp(small), cutout: false };
  }
}
