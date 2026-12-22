// Writing and research: the list, home-page priorities and the editor.
import { markdown } from '/lib/md.js';
import { $, $$, api, clone, confirmBox, fail, fmtDate, h, icon, slugify, toast, toggle , fill } from './core.js';
import { imageField, pdfField } from './fields.js';

const W = { items: null, filter: 'all', saved: null, draft: null, slugTouched: false };
const PRIOS = [['', 'Not on the home page'], ['1', '1 · Main feature'], ['2', '2'], ['3', '3'], ['4', '4']];
const CATS = [['research', 'Research'], ['writing', 'Writing']];

export const writingDirty = () => !!W.draft && JSON.stringify(W.draft) !== JSON.stringify(W.saved);
export async function loadWritings() { W.items = (await api('/api/admin/writings')).items; return W.items; }

/* ---------- list ---------- */
function renderFeatured() {
  const slots = [1, 2, 3, 4].map((p) => W.items.find((w) => w.priority === p && w.published));
  fill($('#featured'), ...slots.map((w, i) => h('li', { class: w ? '' : 'empty' },
    h('span', { class: 'slot' }, i + 1),
    w ? h('a', { href: `#writing/${w.id}` }, h('b', {}, w.title), h('span', { class: 'muted small' }, i === 0 ? 'Main feature' : w.category === 'research' ? 'Research' : 'Writing'))
      : h('span', { class: 'muted small' }, 'Empty. The next newest published item fills it.'))));
}

async function patch(body, msg) {
  try { W.items = (await api('/api/admin/writings', { method: 'PATCH', body: JSON.stringify(body) })).items; toast(msg); } catch (e) { fail(e); }
  renderList();
}

function renderList() {
  renderFeatured();
  $$('#wTabs button').forEach((b) => b.classList.toggle('on', b.dataset.f === W.filter));
  const rows = W.items.filter((w) => W.filter === 'all' || (W.filter === 'drafts' ? !w.published : w.category === W.filter));
  fill($('#wTable'), 
    h('div', { class: 't-row head' }, h('span', {}, 'Title'), h('span', {}, 'Type'), h('span', {}, 'Home page'), h('span', {}, 'Published'), h('span')),
    ...rows.map((w) => h('div', { class: 't-row' + (w.published ? '' : ' draft') },
      h('a', { class: 't-title', href: `#writing/${w.id}` }, h('b', {}, w.title),
        h('span', { class: 'muted small' }, [w.label, w.date && fmtDate(w.date, false), w.pdf && 'PDF', !w.published && 'Draft'].filter(Boolean).join(' · ') || ' ')),
      h('span', { class: 'tag ' + w.category }, w.category === 'research' ? 'Research' : 'Writing'),
      h('select', { 'aria-label': `Home page priority for ${w.title}`, onchange: (e) => patch({ priorities: { [w.id]: e.target.value || null } }, e.target.value ? `Set to priority ${e.target.value}.` : 'Removed from the home page.') },
        PRIOS.map(([v, l]) => h('option', { value: v, selected: String(w.priority ?? '') === v }, l))),
      toggle(w.published, (on) => patch({ id: w.id, published: on }, on ? 'Published.' : 'Moved to drafts.'), `Published: ${w.title}`),
      h('span', { class: 'li-tools' },
        w.published && h('a', { class: 'icon-btn', href: `/writing/${w.slug}`, target: '_blank', rel: 'noopener', title: 'View on site', 'aria-label': 'View on site' }, icon('ext')),
        h('a', { class: 'icon-btn', href: `#writing/${w.id}`, title: 'Edit', 'aria-label': 'Edit' }, icon('pen'))))),
    !rows.length && h('p', { class: 'muted empty' }, 'Nothing here yet.'));
}

/* ---------- editor ---------- */
function blank() {
  return { id: '', title: '', slug: '', category: 'research', label: '', priority: null, published: false, date: new Date().toISOString().slice(0, 10), authors: '', venue: '', excerpt: '', body: '', pdf: '', pdfName: '', cover: '' };
}

function renderEditor() {
  const d = W.draft, isNew = !d.id;
  const form = $('#wEditor');
  const changed = () => { $('#wSave').disabled = !writingDirty(); $('#wState').textContent = writingDirty() ? 'Unsaved changes' : isNew ? '' : 'All changes saved'; };
  const text = (key, label, attrs = {}) => h('label', { class: 'field' }, h('span', {}, label), h('input', { value: d[key] ?? '', ...attrs, oninput: (e) => { d[key] = e.target.value; attrs.after?.(e); changed(); } }));
  const slugIn = h('input', { value: d.slug, oninput: (e) => { d.slug = slugify(e.target.value); W.slugTouched = true; slugHint(); changed(); } });
  const slugHint = () => ($('#slugHint').textContent = `${location.origin}/writing/${d.slug || slugify(d.title) || '…'}`);

  // body: write / preview
  const body = h('textarea', { rows: 18, class: 'md', value: d.body, oninput: (e) => { d.body = e.target.value; changed(); } });
  const preview = h('div', { class: 'md-preview prose', hidden: true });
  const wrapSel = (before, after = before, ph = 'text') => {
    const { selectionStart: a, selectionEnd: b, value: v } = body;
    const sel = v.slice(a, b) || ph;
    body.setRangeText(before + sel + after, a, b, 'end');
    body.focus(); body.dispatchEvent(new Event('input'));
  };
  const linePrefix = (p) => {
    const a = body.value.lastIndexOf('\n', body.selectionStart - 1) + 1;
    body.setRangeText(p, a, a, 'end'); body.focus(); body.dispatchEvent(new Event('input'));
  };
  const tabs = h('div', { class: 'seg tabs' },
    h('button', { type: 'button', class: 'on', onclick: (e) => { body.hidden = false; preview.hidden = true; tools.hidden = false; seg(e); } }, 'Write'),
    h('button', { type: 'button', onclick: (e) => { preview.innerHTML = markdown(d.body) || '<p class="muted">Nothing to preview yet.</p>'; body.hidden = true; preview.hidden = false; tools.hidden = true; seg(e); } }, 'Preview'));
  const seg = (e) => $$('button', tabs).forEach((b) => b.classList.toggle('on', b === e.target));
  const tools = h('div', { class: 'md-tools' },
    h('button', { type: 'button', title: 'Heading', onclick: () => linePrefix('## ') }, 'H'),
    h('button', { type: 'button', title: 'Bold', onclick: () => wrapSel('**') }, h('b', {}, 'B')),
    h('button', { type: 'button', title: 'Italic', onclick: () => wrapSel('*') }, h('i', {}, 'I')),
    h('button', { type: 'button', title: 'Link', onclick: () => wrapSel('[', '](https://)', 'link text') }, 'Link'),
    h('button', { type: 'button', title: 'List', onclick: () => linePrefix('- ') }, 'List'),
    h('button', { type: 'button', title: 'Quote', onclick: () => linePrefix('> ') }, 'Quote'),
    h('label', { class: 'imp', title: 'Load text from a .txt or .md file' }, icon('upload'), 'Import text file',
      h('input', { type: 'file', accept: '.txt,.md,.markdown,text/plain,text/markdown', hidden: true, onchange: async (e) => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (f.size > 400000) { toast('That file is too large for the text. Attach it as a PDF instead.', true); return; }
        const t = await f.text();
        if (d.body.trim() && !(await confirmBox('Replace the text?', `The current text will be replaced with ${f.name}.`, 'Replace'))) return;
        d.body = t; body.value = t;
        if (!d.title) { d.title = f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); $('#wTitle').value = d.title; $('#wTitle').dispatchEvent(new Event('input')); }
        changed(); toast(`Imported ${f.name}.`);
      } })));

  fill(form, 
    h('div', { class: 'col' },
      h('a', { class: 'btn link back', href: '#writing' }, icon('back'), 'All writing and research'),
      h('article', { class: 'card' },
        h('label', { class: 'field' }, h('span', {}, 'Title'), h('input', { id: 'wTitle', class: 'title-in', value: d.title, required: true, placeholder: 'Title', oninput: (e) => { d.title = e.target.value; if (isNew && !W.slugTouched) { d.slug = slugify(d.title); slugIn.value = d.slug; } slugHint(); changed(); } })),
        h('div', { class: 'f2' },
          h('label', { class: 'field' }, h('span', {}, 'Type'), h('select', { onchange: (e) => { d.category = e.target.value; changed(); } }, CATS.map(([v, l]) => h('option', { value: v, selected: d.category === v }, l)))),
          text('label', 'Small label (optional)', { placeholder: 'For example Journal article, Essay, Working paper' })),
        h('div', { class: 'f2' },
          h('label', { class: 'field' }, h('span', {}, 'Date'), h('input', { type: 'date', value: d.date, oninput: (e) => { d.date = e.target.value; changed(); } })),
          h('label', { class: 'field' }, h('span', {}, 'Web address'), slugIn, h('small', { class: 'muted', id: 'slugHint' }))),
        text('authors', 'Authors (optional)', { placeholder: 'For example Upadhyaya, A. and Sharma, R.' }),
        text('venue', 'Published in (optional)', { placeholder: 'Journal, conference, book or publisher' }),
        h('label', { class: 'field' }, h('span', {}, 'Summary'), h('textarea', { rows: 3, value: d.excerpt, placeholder: 'One or two sentences shown in lists. Leave empty to use the start of the text.', oninput: (e) => { d.excerpt = e.target.value; changed(); } }))),
      h('article', { class: 'card' },
        h('div', { class: 'card-head' }, h('h2', {}, 'Text'), tabs),
        tools, body, preview,
        h('p', { class: 'muted small' }, 'Leave a blank line between paragraphs. ## starts a heading, - starts a list, **bold**, *italic*, [link](https://…). The text is optional when a PDF is attached.'))),
    h('div', { class: 'col side-col' },
      h('article', { class: 'card publish' },
        h('div', { class: 'switch-row' }, h('div', {}, h('h2', {}, 'Published'), h('p', { class: 'muted small' }, 'Drafts are only visible here.')),
          toggle(d.published, (on) => { d.published = on; changed(); }, 'Published')),
        h('label', { class: 'field' }, h('span', {}, 'Home page priority'),
          h('select', { onchange: (e) => { d.priority = e.target.value ? Number(e.target.value) : null; prioHint(); changed(); } }, PRIOS.map(([v, l]) => h('option', { value: v, selected: String(d.priority ?? '') === v }, l))),
          h('small', { class: 'muted', id: 'prioHint' })),
        h('div', { class: 'row' },
          h('button', { type: 'submit', class: 'btn primary', id: 'wSave', disabled: true }, isNew ? 'Create' : 'Save'),
          !isNew && d.published && h('a', { class: 'btn ghost', href: `/writing/${W.saved.slug}`, target: '_blank', rel: 'noopener' }, icon('ext'), 'View')),
        h('p', { class: 'muted small', id: 'wState' })),
      h('article', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'PDF')),
        h('p', { class: 'muted small' }, 'Attach the full paper. Visitors can read it on the page and download it.'),
        pdfField(d, changed)),
      h('article', { class: 'card' }, imageField({ key: 'cover', label: 'Cover image (optional)' }, d, changed)),
      !isNew && h('button', { type: 'button', class: 'btn link danger-link', onclick: async () => {
        if (!(await confirmBox('Delete this item?', `“${d.title}” will be removed from the site. This cannot be undone.`, 'Delete', true))) return;
        try { await api('/api/admin/writings?id=' + encodeURIComponent(d.id), { method: 'DELETE' }); W.saved = W.draft = null; toast('Deleted.'); await loadWritings(); location.hash = 'writing'; } catch (e) { fail(e); }
      } }, icon('trash'), 'Delete this item')));
  const prioHint = () => {
    const other = d.priority && W.items.find((w) => w.priority === d.priority && w.id !== d.id);
    $('#prioHint').textContent = other ? `“${other.title}” has this place now and will move off the home page.` : d.priority && !d.published ? 'Shown on the home page once published.' : 'Priorities 1 to 4 appear on the home page; 1 is the large feature.';
  };
  slugHint(); prioHint(); changed();
}

async function saveWriting(e) {
  e.preventDefault();
  const d = W.draft;
  if (!d.title.trim()) { toast('Please give it a title.', true); $('#wTitle').focus(); return; }
  const btn = $('#wSave'); btn.disabled = true; btn.textContent = 'Saving';
  try {
    const { item } = await api('/api/admin/writings', { method: 'POST', body: JSON.stringify(d) });
    const wasNew = !d.id;
    W.saved = clone(item); W.draft = clone(item); W.slugTouched = true;
    await loadWritings();
    toast(item.published ? 'Saved and published.' : 'Saved as a draft.');
    if (wasNew) history.replaceState(null, '', `#writing/${item.id}`);
    renderEditor();
  } catch (err) { fail(err); btn.disabled = false; btn.textContent = 'Save'; }
}

export async function showWriting(arg) {
  const listView = $('#wListView'), form = $('#wEditor');
  try { if (!W.items) await loadWritings(); } catch (e) { fail(e); return; }
  if (!arg) { W.draft = W.saved = null; listView.hidden = false; form.hidden = true; renderList(); return; }
  listView.hidden = true; form.hidden = false;
  if (W.draft && (W.draft.id === arg || (arg === 'new' && !W.draft.id))) return; // already open
  if (arg === 'new') { W.saved = blank(); W.slugTouched = false; }
  else {
    fill(form, h('p', { class: 'muted' }, 'Loading'));
    try { W.saved = (await api('/api/admin/writings?id=' + encodeURIComponent(arg))).item; } catch (e) { fail(e); location.hash = 'writing'; return; }
    W.slugTouched = true;
  }
  W.draft = clone(W.saved);
  renderEditor();
}

export function initWriting() {
  $$('#wTabs button').forEach((b) => b.addEventListener('click', () => { W.filter = b.dataset.f; renderList(); }));
  $('#wEditor').addEventListener('submit', saveWriting);
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && !$('#wEditor').hidden && writingDirty()) { e.preventDefault(); $('#wEditor').requestSubmit(); } });
}
export const writingCounts = () => W.items ? { published: W.items.filter((w) => w.published).length, drafts: W.items.filter((w) => !w.published).length, pdfs: W.items.filter((w) => w.pdf).length } : null;
