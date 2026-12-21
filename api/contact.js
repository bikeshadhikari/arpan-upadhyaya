// Public contact form: stores the message for the admin inbox.
import { addMessage } from '../lib/content.js';
import { command, storeReady } from '../lib/store.js';
import { body, clientIp, json } from '../lib/http.js';
import { sameOrigin } from '../lib/auth.js';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const d = await body(request);
  if (d.website) return json({ ok: true }); // honeypot: quietly ignore bots
  const msg = { topic: clip(d.topic, 80), name: clip(d.name, 120), email: clip(d.email, 160), phone: clip(d.phone, 40), org: clip(d.org, 160), message: clip(d.msg, 4000) };
  if (!msg.name || !msg.message) return json({ error: 'missing_fields' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email)) return json({ error: 'invalid_email' }, 400);
  if (!storeReady()) return json({ error: 'storage_not_connected' }, 503);
  try {
    const key = `rl:contact:${clientIp(request)}`;
    const n = await command('INCR', key);
    if (n === 1) await command('EXPIRE', key, 3600);
    if (n > 5) return json({ error: 'too_many' }, 429);
    await addMessage(msg);
    return json({ ok: true });
  } catch {
    return json({ error: 'save_failed' }, 500);
  }
}
