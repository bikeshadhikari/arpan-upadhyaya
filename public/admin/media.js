// Media library: photos and PDFs stored in Vercel Blob. Also the file picker used by other views.
import { upload, uploadPresigned } from '/admin/vendor/blob-upload.js';
import { $, api, confirmBox, fail, fmtDate, fmtSize, h, icon, state, toast , fill } from './core.js';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf'];
const MAX = 40 * 1024 * 1024;
let items = null;

export const isPdf = (u) => /\.pdf($|\?)/i.test(u);
const nameOf = (it) => decodeURIComponent(it.pathname.split('/').pop()).replace(/-[A-Za-z0-9]{20,}(?=\.\w+$)/, '');

export async function loadMedia(force = false) {
  if (items && !force) return items;
  if (!state.blob) return (items = []);
  try { items = (await api('/api/admin/media')).items; } catch (e) { fail(e); items = []; }
  return items;
}

// Uploads one file straight to Blob. Returns { url, name } or throws.
export async function uploadFile(file, onProgress) {
  if (!state.blob) throw new Error('blob_not_connected');
  if (!TYPES.includes(file.type)) throw new Error('file_type');
  if (file.size > MAX) throw new Error('file_size');
  const folder = file.type === 'application/pdf' ? 'pdfs' : 'images';
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.\-]+/g, '-').replace(/^-+/, '').slice(-80) || 'file';
  try {
    const send = state.blobMode === 'oidc' ? uploadPresigned : upload;
    const b = await send(`site/${folder}/${safe}`, file, {
      access: 'public', handleUploadUrl: '/api/admin/upload', contentType: file.type,
      onUploadProgress: onProgress ? (p) => onProgress(p.percentage) : undefined
    });
    items = null;
    // files in a private store are shown through the site
    const url = /\.private\.blob\.vercel-storage\.com\//.test(b.url) ? '/media/' + b.pathname : b.url;
    return { url, name: file.name };
  } catch (e) {
    throw new Error(/blob_not_connected/.test(e.message) ? 'blob_not_connected' : 'upload_failed');
  }
}

function notConnected() {
  return h('div', { class: 'notice warn' }, icon('alert'),
    h('div', {}, h('b', {}, 'File storage is not connected yet. '),
      'Uploads need Vercel Blob. ', h('a', { href: '#setup' }, 'See Setup'), '. Until then you can paste a link to a file that is already online.'));
}

function tile(it, { onPick, onDelete } = {}) {
  const pdf = isPdf(it.url);
  return h('figure', { class: 'm-tile' + (onPick ? ' pick' : '') },
    h(onPick ? 'button' : 'a', onPick ? { type: 'button', class: 'm-thumb', onclick: () => onPick(it), 'aria-label': `Choose ${nameOf(it)}` } : { class: 'm-thumb', href: it.url, target: '_blank', rel: 'noopener' },
      pdf ? h('span', { class: 'm-pdf' }, icon('file'), 'PDF') : h('img', { src: it.url, alt: '', loading: 'lazy' })),
    h('figcaption', {},
      h('b', { title: nameOf(it) }, nameOf(it)),
      h('span', { class: 'muted' }, `${fmtSize(it.size)} · ${fmtDate(it.at, false)}`),
      !onPick && h('span', { class: 'm-actions' },
        h('button', { type: 'button', class: 'icon-btn', title: 'Copy link', 'aria-label': 'Copy link', onclick: async () => { await navigator.clipboard.writeText(it.url); toast('Link copied.'); } }, icon('copy')),
        h('button', { type: 'button', class: 'icon-btn', title: 'Delete', 'aria-label': 'Delete', onclick: () => onDelete(it) }, icon('trash')))));
}

/* ---------- the Media view ---------- */
async function uploadMany(files) {
  const list = [...files];
  if (!list.length) return;
  const grid = $('#mediaGrid');
  for (const f of list) {
    const ph = h('figure', { class: 'm-tile loading' }, h('div', { class: 'm-thumb' }, h('span', { class: 'bar' }, h('i'))), h('figcaption', {}, h('b', {}, f.name), h('span', { class: 'muted' }, 'Uploading')));
    grid.prepend(ph);
    try {
      await uploadFile(f, (p) => (ph.querySelector('.bar i').style.width = p + '%'));
      toast(`Uploaded ${f.name}.`);
    } catch (e) { fail(e); }
    ph.remove();
  }
  await showMedia(true);
}

export async function showMedia(force) {
  const grid = $('#mediaGrid');
  fill($('#mediaNotice'), state.blob ? '' : notConnected());
  $('#mediaDrop').hidden = !state.blob;
  $('#mediaInput').disabled = !state.blob;
  const list = await loadMedia(force);
  const onDelete = async (it) => {
    if (!(await confirmBox('Delete this file?', `${nameOf(it)} will be removed. Pages that link to it will show a broken image or link.`, 'Delete', true))) return;
    try { await api('/api/admin/media?url=' + encodeURIComponent(it.url), { method: 'DELETE' }); toast('File deleted.'); showMedia(true); } catch (e) { fail(e); }
  };
  fill(grid, ...(list.length ? list.map((it) => tile(it, { onDelete })) : [h('p', { class: 'muted empty' }, state.blob ? 'No files yet. Upload photos and PDFs to use them on the site.' : 'No files.')]));
}

export function initMedia() {
  $('#mediaInput').addEventListener('change', (e) => { uploadMany(e.target.files); e.target.value = ''; });
  const drop = $('#mediaDrop');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => uploadMany(e.dataTransfer.files));
}

/* ---------- picker dialog: resolves with { url, name } or null ---------- */
export function pickMedia(kind = 'image') {
  const d = $('#picker');
  const accept = kind === 'pdf' ? 'application/pdf' : 'image/*';
  const body = $('#pickerBody');
  $('#pickerTitle').textContent = kind === 'pdf' ? 'Choose a PDF' : 'Choose a photo';
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; d.close(); resolve(v); };
    const render = async (force) => {
      fill(body, h('p', { class: 'muted' }, 'Loading'));
      const list = (await loadMedia(force)).filter((it) => (kind === 'pdf') === isPdf(it.url));
      fill(body, 
        state.blob ? h('label', { class: 'btn ghost up' }, icon('upload'), kind === 'pdf' ? 'Upload a PDF' : 'Upload a photo',
          h('input', { type: 'file', accept, hidden: true, onchange: async (e) => {
            const f = e.target.files[0]; if (!f) return;
            body.prepend(h('p', { class: 'muted' }, `Uploading ${f.name}`));
            try { finish(await uploadFile(f)); } catch (err) { fail(err); render(true); }
          } })) : notConnected(),
        h('div', { class: 'media-grid sm' }, list.length ? list.map((it) => tile(it, { onPick: (x) => finish({ url: x.url, name: nameOf(x) }) })) : h('p', { class: 'muted empty' }, 'Nothing uploaded yet.')));
    };
    d.addEventListener('close', () => finish(null), { once: true });
    d.showModal();
    render();
  });
}
