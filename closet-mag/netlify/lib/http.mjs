export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

export const fail = (message, status = 400) => json({ error: message }, status);

// Reads a JSON body and rejects anything above maxBytes.
export async function readJson(req, maxBytes = 64 * 1024) {
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Decodes a data URL of an allowed image type. Returns null when it is not acceptable.
const IMAGE_TYPES = ['image/webp', 'image/png', 'image/jpeg'];
export function decodeImage(dataUrl, maxBytes = 4 * 1024 * 1024) {
  const match = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!match || !IMAGE_TYPES.includes(match[1])) return null;
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0 || bytes.length > maxBytes) return null;
  return { type: match[1], base64: match[2], bytes };
}
