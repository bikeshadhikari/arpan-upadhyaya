import { DEFAULT_CONTENT, DEFAULT_WRITINGS } from './content-defaults.js';
import { command, getJSON, setJSON, storeReady } from './store.js';
import { slugify } from './esc.js';
import { excerptFrom } from './md.js';

const K = { content: 'site:content', writings: 'site:writings', body: (id) => `site:writing:${id}`, messages: 'site:messages' };
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- site content (settings, menu, sections) ---------- */
function mergeContent(saved) {
  const d = clone(DEFAULT_CONTENT);
  if (!saved) return d;
  const out = { settings: { ...d.settings, ...(saved.settings || {}) }, menu: saved.menu || d.menu, sections: {} };
  for (const id of Object.keys(d.sections)) out.sections[id] = { ...d.sections[id], ...(saved.sections?.[id] || {}) };
  // Lines of inquiry lost to an earlier save (they came back as empty text): use the defaults again.
  const areas = out.sections.research?.areas;
  if (Array.isArray(areas)) out.sections.research.areas = areas.map((a, i) => {
    const ok = Array.isArray(a?.topics) && a.topics.some((t) => t && typeof t === 'object' && t.title);
    if (ok || !a || typeof a !== 'object') return a;
    const def = d.sections.research.areas.find((x) => x.name === a.name) || d.sections.research.areas[i];
    return def ? { ...a, topics: clone(def.topics) } : a;
  });
  const known = Object.keys(d.sections);
  const order = (saved.order || d.order).filter((id) => known.includes(id));
  out.order = [...order, ...known.filter((id) => !order.includes(id))];
  out.updatedAt = saved.updatedAt || null;
  return out;
}

export async function getContent() {
  if (!storeReady()) return mergeContent(null);
  try { return mergeContent(await getJSON(K.content)); } catch { return mergeContent(null); }
}

export async function saveContent(next, user) {
  const value = mergeContent(next);
  value.updatedAt = new Date().toISOString();
  value.updatedBy = user;
  await setJSON(K.content, value);
  return value;
}

// Admin input: keep only plain data (strings, numbers, booleans, small arrays and objects).
function cleanValue(v, depth = 0) {
  if (typeof v === 'string') return v.slice(0, 8000);
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean' || v == null) return v ?? '';
  if (depth > 9) return ''; // deep enough for lists inside lists (research areas and their lines of inquiry)
  if (Array.isArray(v)) return v.slice(0, 60).map((x) => cleanValue(x, depth + 1));
  if (typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) if (/^[a-zA-Z][\w]{0,40}$/.test(k)) o[k] = cleanValue(x, depth + 1);
    return o;
  }
  return '';
}
export function cleanContent(input) {
  const c = cleanValue(input);
  const settings = {};
  for (const [k, v] of Object.entries(c.settings || {})) if (typeof v === 'string') settings[k] = v.slice(0, 2000);
  const menu = (Array.isArray(c.menu) ? c.menu : []).slice(0, 12).map((m, i) => ({
    id: slugify(m.id || m.label || `link-${i}`), label: String(m.label || '').slice(0, 60), href: String(m.href || '').slice(0, 400),
    enabled: m.enabled !== false, button: !!m.button
  })).filter((m) => m.label);
  const sections = {};
  for (const [id, sec] of Object.entries(c.sections || {})) sections[id] = { ...sec, enabled: sec.enabled !== false };
  return { settings, menu, sections, order: Array.isArray(c.order) ? c.order.map(String) : undefined };
}

/* ---------- writing and research ---------- */
function normalizeWriting(w) {
  const title = String(w.title || '').trim().slice(0, 240) || 'Untitled';
  const p = w.priority === '' || w.priority == null ? null : Math.max(1, Math.min(99, parseInt(w.priority, 10) || 1));
  return {
    id: w.id || `w-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    slug: slugify(w.slug || title),
    title,
    category: w.category === 'writing' ? 'writing' : 'research',
    label: String(w.label || '').slice(0, 60),
    priority: p,
    published: !!w.published,
    date: String(w.date || '').slice(0, 10),
    authors: String(w.authors || '').slice(0, 300),
    venue: String(w.venue || '').slice(0, 300),
    excerpt: String(w.excerpt || '').slice(0, 600) || excerptFrom(w.body || ''),
    pdf: String(w.pdf || ''), pdfName: String(w.pdfName || '').slice(0, 200),
    cover: String(w.cover || ''),
    updatedAt: new Date().toISOString()
  };
}

export async function listWritings({ includeDrafts = false } = {}) {
  let list = null;
  if (storeReady()) { try { list = await getJSON(K.writings); } catch {} }
  if (!list) list = DEFAULT_WRITINGS.map(({ body, ...meta }) => meta);
  return includeDrafts ? list : list.filter((w) => w.published);
}

// Featured order: priority 1, 2, 3, ... first; then the newest of the rest.
export function sortWritings(list) {
  return [...list].sort((a, b) => {
    const pa = a.priority ?? 1e9, pb = b.priority ?? 1e9;
    if (pa !== pb) return pa - pb;
    return String(b.date || b.updatedAt || '').localeCompare(String(a.date || a.updatedAt || ''));
  });
}

export async function getWriting({ id, slug }, { includeDrafts = false } = {}) {
  const list = await listWritings({ includeDrafts: true });
  const meta = list.find((w) => (id && w.id === id) || (slug && w.slug === slug));
  if (!meta || (!includeDrafts && !meta.published)) return null;
  let body = null;
  if (storeReady()) { try { body = await command('GET', K.body(meta.id)); } catch {} }
  if (body == null) body = DEFAULT_WRITINGS.find((d) => d.id === meta.id)?.body || '';
  return { ...meta, body };
}

async function ensureWritingsSeeded() {
  const existing = await getJSON(K.writings);
  if (existing) return existing;
  const list = DEFAULT_WRITINGS.map(({ body, ...meta }) => meta);
  for (const d of DEFAULT_WRITINGS) await command('SET', K.body(d.id), d.body);
  await setJSON(K.writings, list);
  return list;
}

export async function saveWriting(input) {
  const list = await ensureWritingsSeeded();
  const w = normalizeWriting(input);
  // keep slugs unique
  let slug = w.slug, n = 2;
  while (list.some((x) => x.slug === slug && x.id !== w.id)) slug = `${w.slug}-${n++}`;
  w.slug = slug;
  // one item per featured slot: whoever held this priority gives it up
  if (w.priority != null) for (const x of list) if (x.id !== w.id && x.priority === w.priority) x.priority = null;
  const i = list.findIndex((x) => x.id === w.id);
  if (i >= 0) list[i] = w; else list.unshift(w);
  await command('SET', K.body(w.id), String(input.body || '').slice(0, 400000));
  await setJSON(K.writings, list);
  return { ...w, body: String(input.body || '') };
}

export async function deleteWriting(id) {
  const list = await ensureWritingsSeeded();
  await setJSON(K.writings, list.filter((w) => w.id !== id));
  await command('DEL', K.body(id));
}

export async function updateWritingMeta(id, patch) {
  const list = await ensureWritingsSeeded();
  const w = list.find((x) => x.id === id);
  if (w) {
    if ('published' in patch) w.published = !!patch.published;
    if ('category' in patch) w.category = patch.category === 'writing' ? 'writing' : 'research';
    w.updatedAt = new Date().toISOString();
    await setJSON(K.writings, list);
  }
  return list;
}

export async function setPriorities(map) {
  const list = await ensureWritingsSeeded();
  for (const w of list) if (w.id in map) {
    const p = map[w.id] == null || map[w.id] === '' ? null : Math.max(1, Math.min(99, parseInt(map[w.id], 10) || 1));
    if (p != null) for (const x of list) if (x.id !== w.id && x.priority === p && !(x.id in map)) x.priority = null;
    w.priority = p;
  }
  await setJSON(K.writings, list);
  return list;
}

/* ---------- messages ---------- */
export async function addMessage(msg) {
  const m = { id: `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), read: false, ...msg };
  await command('LPUSH', K.messages, JSON.stringify(m));
  await command('LTRIM', K.messages, 0, 999);
  return m;
}
export async function listMessages() {
  const raw = (await command('LRANGE', K.messages, 0, 999)) || [];
  return raw.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
}
export async function updateMessages(fn) {
  const list = fn(await listMessages());
  await command('DEL', K.messages);
  if (list.length) await command('RPUSH', K.messages, ...list.map((m) => JSON.stringify(m)));
  return list;
}
