// End-to-end checks against the production build: maintenance mode, the admin
// API, the public pages and the contact form.
//   npm run build && npm test     (starts `next start` and an in-memory store)
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { startFakeKv } from './fake-kv.js';

const PORT = 3999, KV_PORT = 8099;
const base = `http://localhost:${PORT}`;
const kv = await startFakeKv(KV_PORT);
const server = spawn('npx', ['next', 'start', '-p', String(PORT)], {
  env: { ...process.env, ADMIN_PASSWORD: 'test-pass', KV_REST_API_URL: `http://localhost:${KV_PORT}`, KV_REST_API_TOKEN: 'dev', VERCEL_ENV: '', MAINTENANCE_CACHE_MS: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
  detached: true // its own process group, so the whole server stops at the end
});
await new Promise((ready) => server.stdout.on('data', (d) => { if (/Ready/i.test(String(d))) ready(); }));
server.stdout.resume();

const results = [];
async function t(name, fn) {
  if (process.env.DEBUG_TESTS) console.error("…", name);
  try { await fn(); results.push(`ok   ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); process.exitCode = 1; }
}
const req = (path, opts = {}) => fetch(base + path, { redirect: 'manual', ...opts, headers: { origin: base, 'content-type': 'application/json', ...(opts.headers || {}) } });

let cookie = '';
await t('home page shows maintenance by default (503)', async () => {
  const r = await req('/');
  assert.equal(r.status, 503);
  assert.match(await r.text(), /under maintenance/);
});
await t('assets and admin are not gated', async () => {
  assert.equal((await req('/admin')).status, 200);
  assert.equal((await req('/admin/')).status, 308, '/admin/ redirects to /admin');
  assert.equal((await req('/admin/admin.css')).status, 200);
});
await t('admin API needs a session', async () => {
  assert.equal((await req('/api/admin/maintenance')).status, 401);
});
await t('wrong password is rejected', async () => {
  const r = await req('/api/session', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'nope' }) });
  assert.equal(r.status, 401);
});
await t('cross-site login is blocked', async () => {
  const r = await req('/api/session', { method: 'POST', headers: { origin: 'https://evil.example' }, body: JSON.stringify({ username: 'admin', password: 'test-pass' }) });
  assert.equal(r.status, 403);
});
await t('correct password signs in', async () => {
  const r = await req('/api/session', { method: 'POST', body: JSON.stringify({ username: 'Admin', password: 'test-pass' }) });
  assert.equal(r.status, 200);
  cookie = r.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^au_admin=/);
});
await t('signed-in admin sees the real site during maintenance', async () => {
  const r = await req('/', { headers: { cookie } });
  assert.equal(r.status, 200);
});
await t('tampered cookie is ignored', async () => {
  const r = await req('/', { headers: { cookie: cookie.slice(0, -3) + 'abc' } });
  assert.equal(r.status, 503);
});
await t('admin edits the maintenance text', async () => {
  const r = await req('/api/admin/maintenance', { method: 'PUT', headers: { cookie }, body: JSON.stringify({ enabled: true, title: 'Back soon <b>!</b>', message: 'New site coming.', note: 'Kathmandu' }) });
  assert.equal(r.status, 200);
  const page = await (await req('/')).text();
  assert.match(page, /Back soon &lt;b&gt;!&lt;\/b&gt;/, 'text is escaped');
  assert.match(page, /New site coming\./);
});
await t('empty heading is refused', async () => {
  const r = await req('/api/admin/maintenance', { method: 'PUT', headers: { cookie }, body: JSON.stringify({ enabled: true, title: '  ' }) });
  assert.equal(r.status, 400);
});
await t('turning maintenance off makes the site public', async () => {
  await req('/api/admin/maintenance', { method: 'PUT', headers: { cookie }, body: JSON.stringify({ enabled: false, title: 'x' }) });
  assert.equal((await req('/')).status, 200);
});
await t('home page renders every section', async () => {
  const html = await (await req('/')).text();
  for (const id of ['top', 'question', 'research', 'study', 'readiness', 'practice', 'writing', 'engage', 'contact']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /<canvas id="banyan"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /data-theme="light"/);
});
await t('writing list, filter and an article render', async () => {
  const list = await (await req('/writing')).text();
  assert.match(list, /id="wList"/);
  const slug = list.match(/href="\/writing\/([a-z0-9-]+)"/)?.[1];
  assert.ok(slug, 'an article link');
  assert.equal((await req('/writing?c=research')).status, 200);
  const a = await req(`/writing/${slug}`);
  assert.equal(a.status, 200);
  assert.match(await a.text(), /class="inner article"/);
});
await t('unknown pages are 404 with the site shell', async () => {
  const r = await req('/writing/no-such-thing');
  assert.equal(r.status, 404);
  assert.match(await r.text(), /This page has moved on/);
  assert.equal((await req('/nowhere')).status, 404);
});
await t('static assets and the admin are served', async () => {
  for (const p of ['/assets/css/site.css', '/assets/js/site.js', '/assets/js/banyan.js', '/admin/admin.js', '/lib/maintenance-page.js']) assert.equal((await req(p)).status, 200, p);
  const a = await req('/admin');
  assert.equal(a.status, 200);
  assert.match(a.headers.get('x-robots-tag') || '', /noindex/);
});
await t('contact form: checks email, then accepts a message', async () => {
  const bad = await req('/api/contact', { method: 'POST', body: JSON.stringify({ name: 'A', email: 'nope', msg: 'Hello' }) });
  assert.equal(bad.status, 400);
  const ok = await req('/api/contact', { method: 'POST', body: JSON.stringify({ topic: 'Advisory', name: 'Test Person', email: 'test@example.com', phone: '123', org: 'Test Co', msg: 'Planning a succession.' }) });
  assert.equal(ok.status, 200);
});
await t('sign out clears the cookie', async () => {
  const r = await req('/api/session', { method: 'DELETE', headers: { cookie } });
  assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
});

process.kill(-server.pid);
kv.close();
console.log(results.join('\n'));
