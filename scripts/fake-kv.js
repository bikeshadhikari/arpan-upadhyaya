// In-memory stand-in for Upstash Redis (REST), for local development and tests.
//   node scripts/fake-kv.js            (listens on KV_PORT or 8079)
// Then run Next with KV_REST_API_URL=http://localhost:8079 KV_REST_API_TOKEN=dev
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export function startFakeKv(port = 8079) {
  const kv = new Map();
  const list = (k) => { if (!Array.isArray(kv.get(k))) kv.set(k, []); return kv.get(k); };
  function run([cmd, key, val, ...more]) {
    switch (String(cmd).toUpperCase()) {
      case 'GET': { const v = kv.get(key); return v == null || Array.isArray(v) ? null : v; }
      case 'MGET': return [key, val, ...more].filter((k) => k != null).map((k) => kv.get(k) ?? null);
      case 'LPUSH': { const l = list(key); l.unshift(...[val, ...more].reverse()); return l.length; }
      case 'RPUSH': { const l = list(key); l.push(val, ...more); return l.length; }
      case 'LTRIM': { const l = list(key); kv.set(key, l.slice(Number(val), Number(more[0]) + 1)); return 'OK'; }
      case 'LRANGE': { const l = list(key); const end = Number(more[0]); return l.slice(Number(val), end < 0 ? l.length + end + 1 : end + 1); }
      case 'SET': kv.set(key, val); return 'OK';
      case 'DEL': return kv.delete(key) ? 1 : 0;
      case 'INCR': { const n = Number(kv.get(key) || 0) + 1; kv.set(key, String(n)); return n; }
      case 'EXPIRE': return 1;
      default: throw new Error(`unsupported command ${cmd}`);
    }
  }
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let out;
    try { out = { result: run(JSON.parse(Buffer.concat(chunks).toString() || '[]')) }; } catch (e) { out = { error: e.message }; }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(out));
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.KV_PORT || 8079);
  await startFakeKv(port);
  console.log(`Fake KV on http://localhost:${port}`);
}
