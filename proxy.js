// Maintenance gate (Next.js proxy). Runs before every page request.
// - Production: when maintenance is on, visitors get the maintenance page (HTTP 503).
// - A signed-in admin (and Vercel preview deployments) still see the real site.
import { NextResponse } from 'next/server';
import { getMaintenance } from './lib/maintenance.js';
import { DEFAULT_MAINTENANCE } from './lib/defaults.js';
import { readSession } from './lib/auth.js';
import { renderMaintenancePage } from './lib/maintenance-page.js';

export const config = {
  matcher: ['/((?!api/|admin|lib/|assets/|_next/|_vercel|favicon|robots\\.txt|.*\\.(?:css|js|mjs|map|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|woff2?|ttf|json|xml|txt|pdf)$).*)']
};

// The setting is read at most every 10 seconds per server instance, so pages
// are not slowed by a database call on every visit.
let memo = { at: 0, value: null };
async function maintenanceSetting() {
  const ttl = Number(process.env.MAINTENANCE_CACHE_MS ?? 10000);
  if (memo.value && Date.now() - memo.at < ttl) return memo.value;
  const value = await getMaintenance();
  memo = { at: Date.now(), value };
  return value;
}

export async function proxy(request) {
  const env = process.env;
  if (env.VERCEL_ENV && env.VERCEL_ENV !== 'production') return NextResponse.next();

  let m = DEFAULT_MAINTENANCE;
  try {
    m = await maintenanceSetting();
    if (!m.enabled) return NextResponse.next();
    if (await readSession(request)) return NextResponse.next();
  } catch {
    // On any unexpected error, fail safe: show the maintenance page.
  }

  return new NextResponse(renderMaintenancePage(m), {
    status: 503,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'retry-after': '3600',
      'x-robots-tag': 'noindex'
    }
  });
}
