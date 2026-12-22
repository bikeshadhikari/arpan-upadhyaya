// Shared helpers for the admin dashboard.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Shared state, filled at sign-in.
export const state = { session: null, storage: false, blob: false };

// h('div', { class: 'x', onclick }, child, 'text', [more]) builds DOM without innerHTML.
export function h(tag, attrs = {}, ...kids) {
  const el = tag.includes(':') ? document.createElementNS('http://www.w3.org/2000/svg', tag.split(':')[1]) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.setAttribute('class', v);
    else if (k === 'value' && 'value' in el) el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'hidden') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
export const icon = (name) => {
  const s = h('svg:svg', { 'aria-hidden': 'true' });
  s.append(h('svg:use', { href: `#i-${name}` }));
  return s;
};

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
    credentials: 'same-origin'
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (res.status === 401 && path !== '/api/session') { document.dispatchEvent(new Event('admin:signedout')); throw new Error('unauthorized'); }
  if (!res.ok) throw Object.assign(new Error(data.error || `http_${res.status}`), { status: res.status });
  return data;
}

export const ERRORS = {
  invalid_credentials: 'That username and password do not match.',
  too_many_attempts: 'Too many attempts. Please wait 15 minutes and try again.',
  admin_not_configured: 'The admin password has not been set up yet.',
  storage_not_connected: 'Storage is not connected yet, so this cannot be saved. See Setup.',
  blob_not_connected: 'File storage is not connected yet, so files cannot be uploaded. See Setup.',
  title_required: 'Please give it a title.',
  forbidden: 'This request was blocked for security. Reload the page and try again.',
  save_failed: 'Saving failed. Please try again.',
  upload_failed: 'The upload failed. Check the file type and size, then try again.',
  file_type: 'That file type is not supported. Use JPG, PNG, WebP, AVIF, GIF or PDF.',
  file_size: 'That file is larger than 40 MB.'
};
export const errText = (e) => ERRORS[e?.message] || 'Something went wrong. Please try again.';
export const fail = (e) => { if (e?.message !== 'unauthorized') toast(errText(e), true); };

export function toast(msg, err = false) {
  const t = h('div', { class: 'toast' + (err ? ' err' : '') }, icon(err ? 'alert' : 'check'), h('span', {}, msg));
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 4200);
}

export function confirmBox(title, text, okLabel, danger = false) {
  const d = $('#confirm');
  $('#cTitle').textContent = title;
  $('#cText').textContent = text;
  $('#cOk').textContent = okLabel;
  $('#cOk').className = 'btn ' + (danger ? 'danger' : 'primary');
  d.returnValue = '';
  d.showModal();
  return new Promise((r) => d.addEventListener('close', () => r(d.returnValue === 'ok'), { once: true }));
}

export const fmtDate = (iso, time = true) => iso ? new Date(iso).toLocaleString(undefined, time ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '';
export const fmtSize = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// A switch (toggle) with a visible or hidden label.
export function toggle(checked, onchange, label) {
  return h('label', { class: 'switch sm' },
    h('input', { type: 'checkbox', checked, onchange: (e) => onchange(e.target.checked) }),
    h('span'), h('b', { class: 'sr' }, label));
}

// replaceChildren that skips empty values (false, null, '') from conditional parts.
export function fill(el, ...kids) {
  el.replaceChildren(...kids.flat(Infinity).filter((c) => c != null && c !== false && c !== ''));
  return el;
}
