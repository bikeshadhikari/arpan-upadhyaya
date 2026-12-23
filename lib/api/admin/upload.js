// Direct-to-storage uploads (Vercel Blob). The browser asks this endpoint for permission
// for one file, then sends the file straight to Blob. Admin only.
// Older stores: a short-lived client token. Newer stores: a presigned upload URL.
import { handleUpload, handleUploadPresigned } from '@vercel/blob/client';
import { issueSignedToken } from '@vercel/blob';
import { body, guard, json } from '../../http.js';
import { blobMode, blobOpts, blobWebhookKey } from '../../blob.js';

export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf'];
const MAX_BYTES = 40 * 1024 * 1024;
const okPath = (p) => /^site\/(images|pdfs|files)\/[\w.\-]+$/.test(p);

export async function POST(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const mode = blobMode();
  if (!mode) return json({ error: 'blob_not_connected' }, 503);
  const input = await body(request);
  try {
    if (input?.type === 'blob.generate-client-token' && mode === 'token') {
      return json(await handleUpload({
        request, body: input,
        onBeforeGenerateToken: async (pathname) => {
          if (!okPath(pathname)) throw new Error('bad_path');
          return { allowedContentTypes: UPLOAD_TYPES, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true };
        }
      }));
    }
    if (input?.type === 'blob.generate-presigned-url' && mode === 'oidc') {
      return json(await handleUploadPresigned({
        request, body: input, webhookPublicKey: blobWebhookKey() || 'unused',
        getSignedToken: async (pathname) => {
          if (!okPath(pathname)) throw new Error('bad_path');
          const token = await issueSignedToken({
            ...blobOpts(), pathname, operations: ['put'], validUntil: Date.now() + 15 * 60 * 1000,
            allowedContentTypes: UPLOAD_TYPES, maximumSizeInBytes: MAX_BYTES
          });
          return { token, urlOptions: { addRandomSuffix: true, allowedContentTypes: UPLOAD_TYPES, maximumSizeInBytes: MAX_BYTES } };
        }
      }));
    }
    return json({ error: 'invalid' }, 400);
  } catch (e) {
    const msg = String(e?.message || e);
    console.error('upload', msg);
    return json({ error: msg === 'bad_path' ? 'bad_path' : 'upload_failed', detail: msg.slice(0, 200) }, 400);
  }
}
