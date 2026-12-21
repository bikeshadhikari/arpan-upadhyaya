// Tiny key-value store on Upstash Redis (REST API), connected through
// Vercel's Storage tab. Uses fetch only, so it runs in middleware and functions.
function creds() {
  const env = globalThis.process?.env || {};
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export function storeReady() { return !!creds(); }

export async function command(...args) {
  const c = creds();
  if (!c) throw new Error('storage_not_connected');
  const res = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`storage_error_${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`storage_error: ${data.error}`);
  return data.result;
}

export async function getJSON(key) {
  const raw = await command('GET', key);
  if (raw == null) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function setJSON(key, value) {
  return command('SET', key, JSON.stringify(value));
}
