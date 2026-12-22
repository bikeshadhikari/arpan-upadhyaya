// Small helpers shared by the page components.
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { safeUrl } from './esc.js';
import { getContent, getWriting, listWritings, sortWritings } from './content.js';

// Reads are cached across requests (and once per request) under one tag;
// every admin save clears the tag, so changes still show at once (lib/purge.js).
export const SITE_TAG = 'site';
const cached = (fn, key) => cache(unstable_cache(fn, [key], { tags: [SITE_TAG], revalidate: 3600 }));
export const loadContent = cached(() => getContent(), 'content');
export const loadWritings = cached(async () => sortWritings(await listWritings()), 'writings');
export const loadWriting = cached((slug) => getWriting({ slug }), 'writing');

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
