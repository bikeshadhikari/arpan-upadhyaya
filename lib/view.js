// Small helpers shared by the page components.
import { cache } from 'react';
import { safeUrl } from './esc.js';
import { getContent, listWritings, sortWritings } from './content.js';

// One read of the content and writings per request, however many components ask.
export const loadContent = cache(() => getContent());
export const loadWritings = cache(async () => sortWritings(await listWritings()));

export const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

// On the home page, "/#research" becomes "#research" so it scrolls smoothly.
export function localHref(href, page) {
  const h = safeUrl(href) || '#';
  return page === 'home' && h.startsWith('/#') ? h.slice(1) : h;
}

export function fmtDate(d) {
  if (!d) return '';
  const t = new Date(d + 'T00:00:00Z');
  return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', timeZone: 'UTC' });
}

export const catName = (c) => (c === 'writing' ? 'Writing' : 'Research');

// "Research · Journal article · March 2026"
export const metaParts = (w) => [catName(w.category), w.label, fmtDate(w.date)].filter(Boolean);
