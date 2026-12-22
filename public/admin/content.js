// Site content: home sections, menu and settings. One draft, one save bar.
import { $, api, clone, confirmBox, fail, h, icon, toast, toggle , fill } from './core.js';
import { renderFields } from './fields.js';

const C = { saved: null, draft: null, schema: null, settingsSchema: null, current: null };
const PALETTE_SWATCHES = { earth: ['#F3EDE3', '#231E19', '#9C5A35', '#6E7A58', '#D98E62'], indigo: ['#ECEFF2', '#131B30', '#A8560F', '#36415A', '#E8963A'] };

export const contentDirty = () => !!C.saved && JSON.stringify(C.draft) !== JSON.stringify(C.saved);
export const getContent = () => C.saved;
const changed = () => { $('#cSavebar').hidden = !contentDirty() || !['sections', 'menu', 'settings'].includes(currentView); };
let currentView = '';

export async function loadContent() {
  const r = await api('/api/admin/content');
  C.saved = r.content; C.draft = clone(r.content); C.schema = r.schema; C.settingsSchema = r.settingsSchema;
  return C.saved;
}

/* ---------- Home sections ---------- */
function renderSectionList() {
  const ol = $('#secList');
  const order = C.draft.order;
  fill(ol, ...order.map((id, i) => {
    const sec = C.draft.sections[id], meta = C.schema[id] || { label: id };
    const move = (d) => { const j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; changed(); renderSectionList(); };
    return h('li', { class: (C.current === id ? 'on ' : '') + (sec.enabled === false ? 'off' : '') },
      h('button', { type: 'button', class: 'sec-name', onclick: () => { location.hash = `sections/${id}`; } },
        h('b', {}, meta.label), h('span', { class: 'muted small' }, sec.enabled === false ? 'Hidden' : 'Shown')),
      h('span', { class: 'li-tools' },
        h('button', { type: 'button', class: 'icon-btn', title: 'Move up', 'aria-label': `Move ${meta.label} up`, disabled: i === 0, onclick: () => move(-1) }, icon('up')),
        h('button', { type: 'button', class: 'icon-btn', title: 'Move down', 'aria-label': `Move ${meta.label} down`, disabled: i === order.length - 1, onclick: () => move(1) }, icon('down')),
        toggle(sec.enabled !== false, (on) => { sec.enabled = on; changed(); renderSectionList(); if (C.current === id) renderSectionEditor(id); }, `Show ${meta.label}`)));
  }));
}

function renderSectionEditor(id) {
  const box = $('#secEditor');
  if (!id || !C.schema[id]) { fill(box, h('p', { class: 'muted' }, 'Choose a section on the left to edit its text.')); return; }
  const meta = C.schema[id], sec = C.draft.sections[id];
  fill(box, 
    h('div', { class: 'card-head' }, h('div', {}, h('h2', {}, meta.label), h('p', { class: 'muted small' }, meta.help)),
      h('a', { class: 'btn ghost sm', href: `/#${id === 'hero' ? 'top' : id}`, target: '_blank', rel: 'noopener' }, icon('ext'), 'View')),
    sec.enabled === false && h('div', { class: 'notice warn' }, icon('alert'), h('div', {}, 'This section is hidden. Switch it on in the list to show it on the site.')),
    h('div', { class: 'form' }, renderFields(meta.fields, sec, changed)));
}

/* ---------- Menu ---------- */
function renderMenu() {
  const menu = C.draft.menu;
  fill($('#linkTargets'), ...[['/', 'Home'], ['/writing', 'Writing and research'], ...C.draft.order.map((id) => [`/#${id === 'hero' ? 'top' : id}`, C.schema[id]?.label || id])]
    .map(([v, l]) => h('option', { value: v }, l)));
  fill($('#menuRows'), 
    h('div', { class: 'm-row head' }, h('span'), h('span', {}, 'Label'), h('span', {}, 'Link'), h('span', {}, 'Button'), h('span', {}, 'Shown'), h('span')),
    ...menu.map((m, i) => {
      const move = (d) => { const j = i + d; if (j < 0 || j >= menu.length) return; [menu[i], menu[j]] = [menu[j], menu[i]]; changed(); renderMenu(); };
      return h('div', { class: 'm-row' + (m.enabled === false ? ' off' : '') },
        h('span', { class: 'li-tools v' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: () => move(-1) }, icon('up')),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move down', disabled: i === menu.length - 1, onclick: () => move(1) }, icon('down'))),
        h('input', { value: m.label, 'aria-label': 'Label', placeholder: 'Label', oninput: (e) => { m.label = e.target.value; changed(); } }),
        h('input', { value: m.href, 'aria-label': 'Link', list: 'linkTargets', placeholder: '/#section or https://…', oninput: (e) => { m.href = e.target.value; changed(); } }),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!m.button, onchange: (e) => { menu.forEach((x) => (x.button = false)); m.button = e.target.checked; changed(); renderMenu(); } }), h('span', { class: 'sr' }, 'Highlight as button')),
        toggle(m.enabled !== false, (on) => { m.enabled = on; changed(); renderMenu(); }, 'Shown in the menu'),
        h('button', { type: 'button', class: 'icon-btn', title: 'Remove', 'aria-label': 'Remove link', onclick: () => { menu.splice(i, 1); changed(); renderMenu(); } }, icon('trash')));
    }));
}

/* ---------- Settings ---------- */
function renderSettings() {
  const s = C.draft.settings;
  fill($('#settingsForm'), ...C.settingsSchema.map((g) => {
    const card = h('article', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, g.group)), h('div', { class: 'form' }, renderFields(g.fields, s, () => { changed(); if (g.group === 'Appearance') paintSwatch(); })));
    if (g.group === 'Appearance') { card.append(h('div', { class: 'swatches', id: 'swatches' })); }
    return card;
  }));
  paintSwatch();
}
function paintSwatch() {
  const el = $('#swatches'); if (!el) return;
  const id = C.draft.settings.palette || 'earth';
  fill(el, ...(PALETTE_SWATCHES[id] || []).map((c) => h('i', { style: `background:${c}` })),
    h('a', { class: 'btn link', href: `/?palette=${id}`, target: '_blank', rel: 'noopener' }, 'Preview on the site'));
}

/* ---------- views ---------- */
export function showContent(view, arg) {
  currentView = view;
  if (!C.saved) return;
  if (view === 'sections') { C.current = arg && C.schema[arg] ? arg : C.current || C.draft.order[0]; renderSectionList(); renderSectionEditor(C.current); }
  if (view === 'menu') renderMenu();
  if (view === 'settings') renderSettings();
  changed();
}

export function initContent() {
  $('#menuAdd').addEventListener('click', () => { C.draft.menu.push({ id: '', label: 'New link', href: '/#', enabled: true }); changed(); renderMenu(); $('#menuRows .m-row:last-child input').select(); });
  $('#cDiscard').addEventListener('click', async () => {
    if (!(await confirmBox('Discard changes?', 'Your unsaved edits to sections, menu and settings will be lost.', 'Discard', true))) return;
    C.draft = clone(C.saved); showContent(currentView);
  });
  $('#cSave').addEventListener('click', saveContent);
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && !$('#cSavebar').hidden) { e.preventDefault(); saveContent(); } });
}

async function saveContent() {
  const empty = C.draft.menu.find((m) => !m.label.trim());
  if (empty) { toast('Every menu link needs a label.', true); return; }
  const btn = $('#cSave');
  btn.disabled = true; btn.textContent = 'Saving';
  try {
    const { content } = await api('/api/admin/content', { method: 'PUT', body: JSON.stringify(C.draft) });
    C.saved = content; C.draft = clone(content);
    showContent(currentView);
    toast('Saved. The site is updated.');
  } catch (e) { fail(e); }
  finally { btn.disabled = false; btn.textContent = 'Save and publish'; }
}
