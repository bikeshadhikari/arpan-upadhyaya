// Writing and research items. Admin only.
// GET            list (drafts included)        GET ?id=  one item with its body
// POST           create or update { ...item }  PATCH     { priorities: { id: n|null } } or { id, published }
// DELETE ?id=    remove
import { deleteWriting, getWriting, listWritings, saveWriting, setPriorities, sortWritings, updateWritingMeta } from '../../lib/content.js';
import { body, guard, json } from '../../lib/http.js';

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
  try { return json({ item: await saveWriting(input) }); } catch { return json({ error: 'save_failed' }, 500); }
}

export async function PATCH(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const input = await body(request);
  try {
    if (input.priorities && typeof input.priorities === 'object') return json({ items: sortWritings(await setPriorities(input.priorities)) });
    if (input.id) return json({ items: sortWritings(await updateWritingMeta(input.id, input)) });
    return json({ error: 'invalid' }, 400);
  } catch { return json({ error: 'save_failed' }, 500); }
}

export async function DELETE(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'invalid' }, 400);
  await deleteWriting(id);
  return json({ ok: true });
}
