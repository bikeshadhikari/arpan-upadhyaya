// End-to-end checks for maintenance mode and the admin API, against the dev server.
//   node scripts/test.js     (starts its own server on a spare port)
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const PORT = 3999;
const base = `http://localhost:${PORT}`;
const server = spawn(process.execPath, ['scripts/dev-server.js'], {
  env: { ...process.env, PORT: String(PORT), ADMIN_PASSWORD: 'test-pass', FAKE_KV: '1' },
  stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise((r) => server.stdout.once('data', r));

const results = [];
async function t(name, fn) {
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
  assert.equal((await req('/admin/')).status, 200);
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
await t('sign out clears the cookie', async () => {
  const r = await req('/api/session', { method: 'DELETE', headers: { cookie } });
  assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
});

server.kill();
console.log(results.join('\n'));
