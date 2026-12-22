'use client';
// Runs the page behaviour (GSAP, ScrollTrigger, Lenis, the painted art and
// site.js) once React has hydrated, so the scripts can change the page freely
// without upsetting hydration. The files are preloaded in <head>, download in
// parallel, and run in this order (async = false keeps the order).
import { useEffect } from 'react';
import { SCRIPTS } from '../lib/scripts.js';


export default function Boot() {
  useEffect(() => {
    if (window.__auBoot) return;
    window.__auBoot = true;
    for (const src of SCRIPTS) {
      const el = document.createElement('script');
      el.src = src;
      el.async = false;
      document.body.append(el);
    }
  }, []);
  return null;
}
