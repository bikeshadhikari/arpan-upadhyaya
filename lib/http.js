export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export async function body(request) {
  try { return await request.json(); } catch { return {}; }
}

export function clientIp(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

// Admin guard: signed in, same-origin for writes, storage connected for writes.
// Returns { user } or a Response to send back.
export async function guard(request, { write = false } = {}) {
  const { readSession, sameOrigin } = await import('./auth.js');
  const { storeReady } = await import('./store.js');
  const s = await readSession(request);
  if (!s) return json({ error: 'unauthorized' }, 401);
  if (write && !sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  if (write && !storeReady()) return json({ error: 'storage_not_connected' }, 503);
  return { user: s.u };
}
