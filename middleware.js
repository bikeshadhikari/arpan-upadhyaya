// Maintenance gate. Runs before every page request on Vercel.
// - Production: when maintenance is on, visitors get the maintenance page (HTTP 503).
// - A signed-in admin (and Vercel preview deployments) still see the real site.
import { getMaintenance } from './lib/maintenance.js';
import { DEFAULT_MAINTENANCE } from './lib/defaults.js';
import { readSession } from './lib/auth.js';
import { renderMaintenancePage } from './lib/maintenance-page.js';

export const config = {
  matcher: ['/((?!api/|admin|lib/|assets/|_vercel|favicon|robots\\.txt|.*\\.(?:css|js|mjs|map|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|woff2?|ttf|json|xml|txt|pdf)$).*)']
};

const next = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default async function middleware(request) {
  const env = globalThis.process?.env || {};
  if (env.VERCEL_ENV && env.VERCEL_ENV !== 'production') return next();

  let m = DEFAULT_MAINTENANCE;
  try {
    m = await getMaintenance();
    if (!m.enabled) return next();
    if (await readSession(request)) return next();
  } catch {
    // On any unexpected error, fail safe: show the maintenance page.
  }

  return new Response(renderMaintenancePage(m), {
    status: 503,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'retry-after': '3600',
      'x-robots-tag': 'noindex'
    }
  });
}
