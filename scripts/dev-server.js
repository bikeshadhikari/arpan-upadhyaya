// Local stand-in for Vercel: static files, /api functions, and middleware.js.
//   ADMIN_PASSWORD=secret FAKE_KV=1 node scripts/dev-server.js
// FAKE_KV=1 runs an in-memory Upstash-compatible store, so saving works offline.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain' };

const kv = new Map();
if (process.env.FAKE_KV) {
  process.env.KV_REST_API_URL = `http://localhost:${PORT}/__kv`;
  process.env.KV_REST_API_TOKEN = 'dev';
}
function fakeKv([cmd, key, val]) {
  switch (String(cmd).toUpperCase()) {
    case 'GET': return kv.get(key) ?? null;
    case 'SET': kv.set(key, val); return 'OK';
    case 'DEL': return kv.delete(key) ? 1 : 0;
    case 'INCR': { const n = Number(kv.get(key) || 0) + 1; kv.set(key, String(n)); return n; }
    case 'EXPIRE': return 1;
    default: throw new Error('unsupported');
  }
}

const mw = await import(pathToFileURL(join(ROOT, 'middleware.js')));
const matcher = new RegExp(`^${mw.config.matcher[0]}$`);

async function toWebRequest(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  return new Request(`http://localhost:${PORT}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
}
async function send(res, response) {
  const headers = {};
  response.headers.forEach((v, k) => { headers[k] = v; });
  const setCookie = response.headers.getSetCookie?.();
  if (setCookie?.length) headers['set-cookie'] = setCookie;
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function staticFile(pathname) {
  let p = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const candidates = p.endsWith('/') ? [join(p, 'index.html')] : [p, `${p}.html`, join(p, 'index.html')];
  for (const c of candidates) {
    const full = join(ROOT, c);
    if (!full.startsWith(ROOT)) continue;
    try { if ((await stat(full)).isFile()) return { full, type: TYPES[extname(full)] || 'application/octet-stream' }; } catch {}
  }
  return null;
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname === '/__kv') {
      const r = await toWebRequest(req);
      return send(res, Response.json({ result: fakeKv(await r.json()) }));
    }
    if (url.pathname.startsWith('/api/')) {
      const mod = await import(pathToFileURL(join(ROOT, `${url.pathname.replace(/\/$/, '')}.js`)) + `?t=${Date.now()}`).catch(() => null);
      const handler = mod?.[req.method];
      if (!handler) return send(res, new Response('Not found', { status: mod ? 405 : 404 }));
      return send(res, await handler(await toWebRequest(req)));
    }
    if (matcher.test(url.pathname)) {
      const r = await mw.default(await toWebRequest(req));
      if (r && !r.headers.get('x-middleware-next')) return send(res, r);
    }
    const f = await staticFile(url.pathname);
    if (!f) return send(res, new Response('Not found', { status: 404 }));
    res.writeHead(200, { 'content-type': f.type });
    res.end(await readFile(f.full));
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end('Server error');
  }
}).listen(PORT, () => console.log(`Dev server on http://localhost:${PORT}`));
