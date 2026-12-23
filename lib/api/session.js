import { blobMode } from '../blob.js';
// GET: who is signed in (and whether setup is complete)
// POST: sign in   { username, password }
// DELETE: sign out
import { adminConfigured, adminUser, checkLogin, createSession, readSession, sameOrigin, sessionCookie } from '../auth.js';
import { command, storeReady } from '../store.js';
import { body, clientIp, json } from '../http.js';

const MAX_ATTEMPTS = 8; // per IP per 15 minutes

export async function GET(request) {
  const s = await readSession(request);
  return json({
    signedIn: !!s,
    user: s?.u || null,
    setup: { adminPassword: adminConfigured(), storage: storeReady(), blob: !!blobMode(), blobMode: blobMode() }
  });
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  if (!adminConfigured()) return json({ error: 'admin_not_configured' }, 503);

  const ip = clientIp(request);
  const rlKey = `rl:login:${ip}`;
  if (storeReady()) {
    try {
      const n = await command('INCR', rlKey);
      if (n === 1) await command('EXPIRE', rlKey, 900);
      if (n > MAX_ATTEMPTS) return json({ error: 'too_many_attempts' }, 429);
    } catch { /* rate limiting is best effort */ }
  }

  const { username, password } = await body(request);
  if (!(await checkLogin(username, password))) {
    await new Promise((r) => setTimeout(r, 600));
    return json({ error: 'invalid_credentials' }, 401);
  }
  if (storeReady()) { try { await command('DEL', rlKey); } catch {} }
  const token = await createSession(adminUser());
  return json({ signedIn: true, user: adminUser() }, 200, { 'set-cookie': sessionCookie(token, request) });
}

export async function DELETE(request) {
  return json({ signedIn: false }, 200, { 'set-cookie': sessionCookie(null, request) });
}
