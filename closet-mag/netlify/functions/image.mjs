import { requireSession } from '../lib/auth.mjs';
import { closet } from '../lib/store.mjs';

export default async (req, context) => {
  const denied = requireSession(req);
  if (denied) return denied;

  const id = String(context.params.id || '');
  if (!/^[a-z0-9]{6,40}$/.test(id)) return new Response('Not found', { status: 404 });
  const entry = await closet().getWithMetadata(`image/${id}`, { type: 'arrayBuffer' });
  if (!entry) return new Response('Not found', { status: 404 });

  return new Response(entry.data, {
    headers: {
      'Content-Type': entry.metadata?.type || 'image/webp',
      // Image ids are never reused, so the browser may keep them forever, but only privately.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
};

export const config = { path: '/api/image/:id', method: 'GET' };
