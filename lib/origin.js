// The site's own origin, from the request, for canonical links.
import { headers } from 'next/headers';

export async function origin() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  if (!host) return '';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
