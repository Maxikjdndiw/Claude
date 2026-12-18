import Anthropic from '@anthropic-ai/sdk';
import { TAG_MODEL } from '../../src/config.js';
import { CATEGORY_KEYS, COLOR_KEYS, PATTERN_KEYS, SEASON_KEYS, isValidTagJson, normalizeTags } from '../../src/lib/taxonomy.js';
import { requireSession } from '../lib/auth.mjs';
import { decodeImage, fail, json, readJson } from '../lib/http.mjs';

const SYSTEM = `Du katalogisierst Kleidungsstücke für eine private Garderoben-App.
Du bekommst ein Foto von genau einem Kleidungsstück oder Accessoire.
Antworte ausschließlich mit einem JSON-Objekt, ohne Erklärung und ohne Markdown, mit genau diesen Feldern:
{
  "name": kurzer deutscher Name, höchstens 3 Wörter, z. B. "Strickpulli Creme",
  "category": einer von ${JSON.stringify(CATEGORY_KEYS)},
  "main_color": einer von ${JSON.stringify(COLOR_KEYS)},
  "secondary_colors": Liste aus ${JSON.stringify(COLOR_KEYS)}, leer wenn keine,
  "pattern": einer von ${JSON.stringify(PATTERN_KEYS)},
  "material": ein deutsches Wort in Kleinbuchstaben, z. B. "baumwolle", "wolle", "denim", "leder",
  "seasons": Liste aus ${JSON.stringify(SEASON_KEYS)},
  "formality": ganze Zahl 1 bis 5 (1 sehr lässig, 3 smart, 5 elegant),
  "style_tags": 1 bis 4 kurze Stil-Begriffe in Kleinbuchstaben, z. B. "minimal", "casual", "klassisch", "sportlich"
}
Kategorien: top = Oberteile, bottom = Hosen und Röcke, dress = Kleider und Jumpsuits, outerwear = Jacken und Mäntel, shoes = Schuhe, accessory = Taschen, Schals, Gürtel, Schmuck, Mützen.
Wenn kein Kleidungsstück erkennbar ist, antworte mit {"error": "no_clothing"}.`;

let client;

function parseReply(message) {
  if (message.stop_reason === 'refusal') return { refused: true };
  const text = message.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  try {
    return { data: JSON.parse(text), text };
  } catch {
    return { data: null, text };
  }
}

async function ask(image, retryNote) {
  const messages = [
    {
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: image.type, data: image.base64 } },
        { type: 'text', text: 'Katalogisiere dieses Teil. Nur JSON.' },
      ],
    },
  ];
  if (retryNote) messages.push({ role: 'user', content: retryNote });
  client ??= new Anthropic();
  const message = await client.messages.create({
    model: TAG_MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: SYSTEM,
    messages,
  });
  return parseReply(message);
}

export default async (req) => {
  const denied = requireSession(req);
  if (denied) return denied;

  const body = await readJson(req, 6 * 1024 * 1024);
  const image = decodeImage(body?.image);
  if (!image) return fail('Dieses Foto konnten wir nicht lesen.');

  try {
    let reply = await ask(image);
    if (!reply.refused && reply.data?.error !== 'no_clothing' && !isValidTagJson(reply.data)) {
      reply = await ask(
        image,
        'Deine letzte Antwort war kein gültiges JSON im verlangten Format. Antworte jetzt nur mit dem JSON-Objekt und nutze nur die erlaubten Werte.',
      );
    }
    if (reply.refused || reply.data?.error === 'no_clothing') {
      return fail('Auf dem Foto ist kein Kleidungsstück zu erkennen.', 422);
    }
    if (!isValidTagJson(reply.data)) return fail('Die Erkennung hat nicht geklappt. Bitte selbst ausfüllen.', 502);
    return json({ tags: normalizeTags(reply.data) });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return fail('Gerade zu viele Anfragen. Bitte gleich nochmal.', 503);
    if (error instanceof Anthropic.AuthenticationError) return fail('Die Erkennung ist nicht eingerichtet.', 503);
    return fail('Die Erkennung ist gerade nicht erreichbar.', 502);
  }
};

export const config = { path: '/api/tag', method: 'POST' };
