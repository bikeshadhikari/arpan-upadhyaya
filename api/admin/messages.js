// Contact form inbox. Admin only.
// GET list · PATCH { id, read } or { all: true, read } · DELETE ?id=
import { listMessages, updateMessages } from '../../lib/content.js';
import { storeReady } from '../../lib/store.js';
import { body, guard, json } from '../../lib/http.js';

export async function GET(request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  if (!storeReady()) return json({ items: [], storage: false });
  return json({ items: await listMessages(), storage: true });
}

export async function PATCH(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const { id, all, read } = await body(request);
  const items = await updateMessages((list) => list.map((m) => (all || m.id === id ? { ...m, read: !!read } : m)));
  return json({ items });
}

export async function DELETE(request) {
  const g = await guard(request, { write: true });
  if (g instanceof Response) return g;
  const id = new URL(request.url).searchParams.get('id');
  const items = await updateMessages((list) => list.filter((m) => m.id !== id));
  return json({ items });
}
