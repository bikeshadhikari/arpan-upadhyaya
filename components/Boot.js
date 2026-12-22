'use client';
// Loads the page behaviour (GSAP, ScrollTrigger, Lenis, the hero banyan and
// site.js) in order, once React has hydrated the page, so the scripts can
// change the page freely without upsetting hydration.
import { useEffect } from 'react';

const SCRIPTS = [
  '/assets/vendor/gsap.min.js',
  '/assets/vendor/ScrollTrigger.min.js',
  '/assets/vendor/lenis.min.js',
  '/assets/js/banyan.js',
  '/assets/js/site.js'
];

export default function Boot() {
  useEffect(() => {
    if (window.__auBoot) return;
    window.__auBoot = true;
    (async () => {
      for (const src of SCRIPTS) {
        await new Promise((done) => {
          const el = document.createElement('script');
          el.src = src;
          el.onload = el.onerror = done;
          document.body.append(el);
        });
      }
    })();
  }, []);
  return null;
}
