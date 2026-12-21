// Signed session cookie for the admin. Web Crypto only (runs in middleware and functions).
const enc = new TextEncoder();
export const COOKIE = 'au_admin';
export const SESSION_HOURS = 12;

function env() { return globalThis.process?.env || {}; }
export function adminConfigured() { return !!env().ADMIN_PASSWORD; }
export function adminUser() { return (env().ADMIN_USERNAME || 'admin').trim().toLowerCase(); }

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uText = (s) => b64u(enc.encode(s));
const fromB64uText = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

async function key() {
  // SESSION_SECRET if set; otherwise derived from the password, so changing
  // the password signs everyone out.
  const secret = env().SESSION_SECRET || `session:${env().ADMIN_PASSWORD || ''}`;
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function sign(text) { return b64u(await crypto.subtle.sign('HMAC', await key(), enc.encode(text))); }

// Constant-time comparison of two strings via their SHA-256 digests.
export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', enc.encode(String(s)))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

export async function checkLogin(username, password) {
  if (!adminConfigured()) return false;
  const okUser = await safeEqual(String(username || '').trim().toLowerCase(), adminUser());
  const okPass = await safeEqual(String(password || ''), env().ADMIN_PASSWORD);
  return okUser && okPass;
}

export async function createSession(user) {
  const body = b64uText(JSON.stringify({ u: user, exp: Date.now() + SESSION_HOURS * 3600e3 }));
  return `${body}.${await sign(body)}`;
}

export async function readSession(request) {
  if (!adminConfigured()) return null;
  const cookie = request.headers.get('cookie') || '';
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [body, sig] = m[1].split('.');
  if (!body || !sig || !(await safeEqual(sig, await sign(body)))) return null;
  try {
    const data = JSON.parse(fromB64uText(body));
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

export function sessionCookie(token, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return token
    ? `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}${secure}`
    : `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

// Mutating requests must come from this site (CSRF guard on top of SameSite).
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') !== 'cross-site';
  return origin === new URL(request.url).origin;
}
