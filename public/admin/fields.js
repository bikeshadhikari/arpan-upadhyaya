// Builds editing forms from the field schema in lib/schema.js.
// Every change writes straight into `obj` and calls onChange().
import { h, icon , fill } from './core.js';
import { isPdf, pickMedia, uploadFile } from './media.js';
import { fail } from './core.js';

let uid = 0;

export function imageField(f, obj, onChange) {
  const id = `f${++uid}`;
  const input = h('input', { id, value: obj[f.key] || '', placeholder: 'https://… or /assets/…', oninput: (e) => { obj[f.key] = e.target.value; paint(); onChange(); } });
  const thumb = h('div', { class: 'img-thumb' });
  const paint = () => {
    const u = obj[f.key] || '';
    fill(thumb, u && !isPdf(u) ? h('img', { src: u, alt: '' }) : h('span', { class: 'muted' }, icon('image')));
  };
  const set = (u) => { obj[f.key] = u; input.value = u; paint(); onChange(); };
  paint();
  return h('div', { class: 'field' }, h('span', {}, h('label', { for: id }, f.label)),
    h('div', { class: 'img-field' }, thumb,
      h('div', {}, input,
        h('div', { class: 'row tight' },
          h('button', { type: 'button', class: 'btn ghost sm', onclick: async () => { const r = await pickMedia('image'); if (r) set(r.url); } }, icon('image'), 'Choose or upload'),
          obj[f.key] && h('button', { type: 'button', class: 'btn link', onclick: () => set('') }, 'Remove')))));
}

export function pdfField(obj, onChange) {
  const input = h('input', { value: obj.pdf || '', placeholder: 'Upload a PDF, or paste a link', oninput: (e) => { obj.pdf = e.target.value; onChange(); paint(); } });
  const nameIn = h('input', { value: obj.pdfName || '', placeholder: 'File name shown to visitors', oninput: (e) => { obj.pdfName = e.target.value; onChange(); } });
  const status = h('div', { class: 'pdf-status' });
  const paint = () => fill(status, obj.pdf ? h('a', { href: obj.pdf, target: '_blank', rel: 'noopener', class: 'pdf-chip' }, icon('file'), obj.pdfName || 'PDF attached') : h('span', { class: 'muted small' }, 'No PDF attached.'));
  const set = (url, name) => { obj.pdf = url; input.value = url; if (name !== undefined) { obj.pdfName = name; nameIn.value = name; } paint(); onChange(); };
  const fileIn = h('input', { type: 'file', accept: 'application/pdf', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    fill(status, h('span', { class: 'bar' }, h('i')));
    try { const r = await uploadFile(f, (p) => (status.querySelector('.bar i').style.width = p + '%')); set(r.url, r.name); } catch (err) { fail(err); paint(); }
  } });
  paint();
  return h('div', { class: 'pdf-field' }, status,
    h('div', { class: 'row tight' },
      h('label', { class: 'btn ghost sm' }, icon('upload'), 'Upload PDF', fileIn),
      h('button', { type: 'button', class: 'btn ghost sm', onclick: async () => { const r = await pickMedia('pdf'); if (r) set(r.url, obj.pdfName || r.name); } }, 'Choose from media'),
      h('button', { type: 'button', class: 'btn link', onclick: () => set('', '') }, 'Remove')),
    h('details', { class: 'more' }, h('summary', {}, 'Link and file name'),
      h('label', { class: 'field' }, h('span', {}, 'PDF link'), input),
      h('label', { class: 'field' }, h('span', {}, 'File name'), nameIn)));
}

function listField(f, obj, onChange) {
  if (!Array.isArray(obj[f.key])) obj[f.key] = [];
  const arr = obj[f.key];
  const wrap = h('div', { class: 'list-field' });
  const blank = () => Object.fromEntries(f.fields.map((x) => [x.key, x.type === 'list' ? [] : x.type === 'number' ? 0 : '']));
  const render = (openIndex) => {
    fill(wrap, 
      h('div', { class: 'list-head' }, h('b', {}, f.label), h('span', { class: 'muted small' }, `${arr.length} of ${f.max || '∞'}`)),
      ...arr.map((item, i) => {
        const title = h('span', { class: 'li-title' });
        const paintTitle = () => (title.textContent = item[f.itemLabel] || `Item ${i + 1}`);
        paintTitle();
        const move = (d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; onChange(); render(j); };
        return h('details', { class: 'li', open: openIndex === i },
          h('summary', {}, h('span', { class: 'li-n' }, i + 1), title,
            h('span', { class: 'li-tools' },
              h('button', { type: 'button', class: 'icon-btn', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: (e) => { e.preventDefault(); move(-1); } }, icon('up')),
              h('button', { type: 'button', class: 'icon-btn', title: 'Move down', 'aria-label': 'Move down', disabled: i === arr.length - 1, onclick: (e) => { e.preventDefault(); move(1); } }, icon('down')),
              h('button', { type: 'button', class: 'icon-btn', title: 'Remove', 'aria-label': 'Remove', onclick: (e) => { e.preventDefault(); arr.splice(i, 1); onChange(); render(); } }, icon('trash')))),
          h('div', { class: 'li-body' }, renderFields(f.fields, item, () => { paintTitle(); onChange(); })));
      }),
      (!f.max || arr.length < f.max) && h('button', { type: 'button', class: 'btn ghost sm add', onclick: () => { arr.push(blank()); onChange(); render(arr.length - 1); } }, icon('plus'), 'Add'));
  };
  render();
  return wrap;
}

export function field(f, obj, onChange) {
  if (f.type === 'list') return listField(f, obj, onChange);
  if (f.type === 'image') return imageField(f, obj, onChange);
  const id = `f${++uid}`;
  let input;
  if (f.type === 'textarea') input = h('textarea', { id, rows: f.rows || 3, value: obj[f.key] ?? '', oninput: (e) => { obj[f.key] = e.target.value; onChange(); } });
  else if (f.type === 'select') input = h('select', { id, onchange: (e) => { obj[f.key] = e.target.value; onChange(); } },
    f.options.map(([v, l]) => h('option', { value: v, selected: (obj[f.key] ?? f.options[0][0]) === v }, l)));
  else if (f.type === 'number') input = h('input', { id, type: 'number', min: f.min, max: f.max, value: obj[f.key] ?? '', oninput: (e) => { obj[f.key] = e.target.value === '' ? '' : Number(e.target.value); onChange(); } });
  else input = h('input', { id, value: obj[f.key] ?? '', oninput: (e) => { obj[f.key] = e.target.value; onChange(); } });
  return h('div', { class: 'field' }, h('span', {}, h('label', { for: id }, f.label)), input, f.help && h('small', { class: 'muted' }, f.help));
}

export const renderFields = (fields, obj, onChange) => fields.map((f) => field(f, obj, onChange));
