// Writing and research items. Admin only.
// GET            list (drafts included)        GET ?id=  one item with its body
// POST           create or update { ...item }  PATCH     { priorities: { id: n|null } } or { id, published }
// DELETE ?id=    remove
import { deleteWriting, getWriting, listWritings, saveWriting, setPriorities, sortWritings, updateWritingMeta } from '../../content.js';
import { purgeSite } from '../../purge.js';
import { body, guard, json } from '../../http.js';

export async function GET(request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (id) {
    const w = await getWriting({ id }, { includeDrafts: true });
    return w ? json({ item: w }) : json({ error: 'not_found' }, 404);
  }
  return json({ items: sortWritings(await listWritings({ includeDrafts: true })) });
}

export async function POST(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const input = await body(request);
  if (!String(input.title || '').trim()) return json({ error: 'title_required' }, 400);
  try { const item = await saveWriting(input); purgeSite(); return json({ item }); } catch { return json({ error: 'save_failed' }, 500); }
}

export async function PATCH(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const input = await body(request);
  try {
    if (input.priorities && typeof input.priorities === 'object') { const items = sortWritings(await setPriorities(input.priorities)); purgeSite(); return json({ items }); }
    if (input.id) { const items = sortWritings(await updateWritingMeta(input.id, input)); purgeSite(); return json({ items }); }
    return json({ error: 'invalid' }, 400);
  } catch { return json({ error: 'save_failed' }, 500); }
}

export async function DELETE(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'invalid' }, 400);
  await deleteWriting(id);
  purgeSite();
  return json({ ok: true });
}
