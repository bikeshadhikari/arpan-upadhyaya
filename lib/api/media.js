// Public files from the site's Blob store, served by the site itself at /media/<pathname>.
// Needed because the store is private: visitors' browsers cannot read it directly.
// Uploaded names carry a random suffix, so a file never changes: it is cached for a year.
import { get } from '@vercel/blob';
import { blobMode, blobOpts } from '../blob.js';

export async function GET(request, { params }) {
  const parts = (await params).path || [];
  const pathname = parts.map((p) => decodeURIComponent(p)).join('/');
  if (!blobMode() || !/^site\/(images|pdfs|files)\/[\w.\-]+$/.test(pathname)) return new Response('Not found', { status: 404 });
  try {
    const r = await get(pathname, { ...blobOpts(), access: 'private' });
    if (!r || r.statusCode !== 200) return new Response('Not found', { status: 404 });
    return new Response(r.stream, {
      headers: {
        'content-type': r.blob.contentType || 'application/octet-stream',
        'content-length': String(r.blob.size),
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
        ...(/\.pdf$/i.test(pathname) ? { 'content-disposition': 'inline' } : {})
      }
    });
  } catch (e) {
    console.error('media get', String(e?.message || e));
    return new Response('Not found', { status: 404 });
  }
}
