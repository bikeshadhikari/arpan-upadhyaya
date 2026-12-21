// GET: current maintenance settings. PUT: save them. Admin only.
import { readSession, sameOrigin } from '../../lib/auth.js';
import { getMaintenance, saveMaintenance } from '../../lib/maintenance.js';
import { storeReady } from '../../lib/store.js';
import { LIMITS } from '../../lib/defaults.js';
import { body, json } from '../../lib/http.js';

export async function GET(request) {
  if (!(await readSession(request))) return json({ error: 'unauthorized' }, 401);
  return json({ maintenance: await getMaintenance(), limits: LIMITS, storage: storeReady() });
}

export async function PUT(request) {
  const s = await readSession(request);
  if (!s) return json({ error: 'unauthorized' }, 401);
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  if (!storeReady()) return json({ error: 'storage_not_connected' }, 503);
  try {
    const saved = await saveMaintenance(await body(request), s.u);
    return json({ maintenance: { ...saved, source: 'saved' } });
  } catch (e) {
    const msg = String(e.message || e);
    return json({ error: msg === 'title_required' ? 'title_required' : 'save_failed' }, msg === 'title_required' ? 400 : 500);
  }
}
