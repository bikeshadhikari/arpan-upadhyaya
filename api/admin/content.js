// GET: the editable site content plus the form schema. PUT: save settings, menu, sections and order. Admin only.
import { getContent, saveContent, cleanContent } from '../../lib/content.js';
import { SECTION_SCHEMA, SETTINGS_SCHEMA } from '../../lib/schema.js';
import { storeReady } from '../../lib/store.js';
import { body, guard, json } from '../../lib/http.js';

export async function GET(request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  return json({ content: await getContent(), schema: SECTION_SCHEMA, settingsSchema: SETTINGS_SCHEMA, storage: storeReady() });
}

export async function PUT(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const input = await body(request);
  if (!input || typeof input !== 'object' || !input.settings || !input.sections) return json({ error: 'invalid' }, 400);
  try {
    return json({ content: await saveContent(cleanContent(input), g.user) });
  } catch { return json({ error: 'save_failed' }, 500); }
}
