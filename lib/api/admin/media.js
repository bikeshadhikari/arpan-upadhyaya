// Media library: files uploaded to Vercel Blob. GET list · DELETE ?url=. Admin only.
import { del, list } from '@vercel/blob';
import { guard, json } from '../../http.js';
import { blobMode, blobOpts } from '../../blob.js';

const ready = () => !!blobMode();
// A private store's files are shown through the site (/media/...); a public store's directly.
const siteUrl = (b) => (/\.private\.blob\.vercel-storage\.com\//.test(b.url) ? '/media/' + b.pathname : b.url);

export async function GET(request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  if (!ready()) return json({ items: [], blob: false });
  try {
    const items = [];
    let cursor;
    do {
      const r = await list({ ...blobOpts(), prefix: 'site/', limit: 1000, cursor });
      items.push(...r.blobs.map((b) => ({ url: siteUrl(b), pathname: b.pathname, size: b.size, at: b.uploadedAt })));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor && items.length < 5000);
    items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return json({ items, blob: true });
  } catch (e) { console.error('media', String(e?.message || e)); return json({ error: 'media_failed', items: [], blob: true }, 500); }
}

export async function DELETE(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  if (!ready()) return json({ error: 'blob_not_connected' }, 503);
  const url = new URL(request.url).searchParams.get('url') || '';
  const local = url.match(/^\/media\/(site\/[\w.\-\/]+)$/);
  if (!local && !/^https:\/\/[\w.-]+\.blob\.vercel-storage\.com\/site\//.test(url)) return json({ error: 'invalid' }, 400);
  await del(local ? local[1] : url, blobOpts());
  return json({ ok: true });
}
