import { DEFAULT_MAINTENANCE, LIMITS } from './defaults.js';
import { getJSON, setJSON, storeReady } from './store.js';

export const KEY = 'site:maintenance';

export async function getMaintenance() {
  if (!storeReady()) return { ...DEFAULT_MAINTENANCE, source: 'default' };
  try {
    const saved = await getJSON(KEY);
    return saved ? { ...DEFAULT_MAINTENANCE, ...saved, source: 'saved' } : { ...DEFAULT_MAINTENANCE, source: 'default' };
  } catch {
    // If storage is down, stay on the safe side: keep the defaults.
    return { ...DEFAULT_MAINTENANCE, source: 'default' };
  }
}

export function cleanMaintenance(input = {}) {
  const t = (v, n) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, n);
  const out = {
    enabled: !!input.enabled,
    title: t(input.title, LIMITS.title),
    message: t(input.message, LIMITS.message),
    note: t(input.note, LIMITS.note)
  };
  if (!out.title) throw new Error('title_required');
  return out;
}

export async function saveMaintenance(input, user) {
  const value = { ...cleanMaintenance(input), updatedAt: new Date().toISOString(), updatedBy: user };
  await setJSON(KEY, value);
  return value;
}
