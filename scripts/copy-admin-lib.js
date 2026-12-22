// The static admin (public/admin) imports a few shared modules from /lib so its
// maintenance preview matches the live page. Copy them into public/lib before
// `next dev` and `next build`. public/lib is generated: do not edit it.
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const FILES = ['maintenance-page.js', 'defaults.js', 'md.js', 'esc.js'];
await rm(`${root}public/lib`, { recursive: true, force: true });
await mkdir(`${root}public/lib`, { recursive: true });
for (const f of FILES) await cp(`${root}lib/${f}`, `${root}public/lib/${f}`);
console.log(`Copied ${FILES.join(', ')} to public/lib`);
