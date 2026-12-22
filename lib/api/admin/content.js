// GET: the editable site content plus the form schema. PUT: save settings, menu, sections and order. Admin only.
import { getContent, saveContent, cleanContent } from '../../content.js';
import { SECTION_SCHEMA, SETTINGS_SCHEMA } from '../../schema.js';
import { storeReady } from '../../store.js';
import { purgeSite } from '../../purge.js';
import { body, guard, json } from '../../http.js';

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
    const content = await saveContent(cleanContent(input), g.user);
    purgeSite();
    return json({ content });
  } catch { return json({ error: 'save_failed' }, 500); }
}
