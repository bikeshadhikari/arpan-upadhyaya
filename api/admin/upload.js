// Direct-to-storage uploads (Vercel Blob). The browser asks this endpoint for a
// short-lived upload token, then sends the file straight to Blob. Admin only.
import { handleUpload } from '@vercel/blob/client';
import { body, guard, json } from '../../lib/http.js';

export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf'];
const MAX_BYTES = 40 * 1024 * 1024;

export async function POST(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: 'blob_not_connected' }, 503);
  const input = await body(request);
  if (input?.type !== 'blob.generate-client-token') return json({ error: 'invalid' }, 400);
  try {
    const result = await handleUpload({
      request,
      body: input,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^site\/(images|pdfs|files)\/[\w.\-]+$/.test(pathname)) throw new Error('bad_path');
        return { allowedContentTypes: UPLOAD_TYPES, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true };
      }
    });
    return json(result);
  } catch (e) {
    return json({ error: String(e.message || e) === 'bad_path' ? 'bad_path' : 'upload_failed' }, 400);
  }
}
