import { renderMaintenancePage } from '/lib/maintenance-page.js';
import { DEFAULT_MAINTENANCE, LIMITS } from '/lib/defaults.js';

import { $, $$, api, confirmBox, errText, ERRORS, fmtDate, state as shared, toast } from './core.js';
import { contentDirty, initContent, loadContent, showContent } from './content.js';
import { initWriting, loadWritings, showWriting, writingCounts, writingDirty } from './writing.js';
import { initMedia, loadMedia, showMedia } from './media.js';
import { initMessages, loadMessages, showMessages, unreadCount } from './messages.js';

const state = { saved: null, draft: null };

/* ---------- auth ---------- */
function showLogin(setupMissing = false) {
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#setupNotice').hidden = !setupMissing;
  $('#loginBtn').disabled = setupMissing;
  setTimeout(() => $('#loginForm [name=password]').focus(), 50);
}

$('#pwToggle').addEventListener('click', () => {
  const i = $('#loginForm [name=password]');
  i.type = i.type === 'password' ? 'text' : 'password';
  $('#pwToggle').setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password');
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const btn = $('#loginBtn');
  btn.disabled = true; btn.textContent = 'Signing in';
  $('#loginError').hidden = true;
  try {
    await api('/api/session', { method: 'POST', body: JSON.stringify({ username: f.get('username'), password: f.get('password') }) });
    e.target.reset();
    await boot();
  } catch (err) {
    $('#loginError').textContent = errText(err);
    $('#loginError').hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'Sign in';
  }
});

$('#logout').addEventListener('click', async () => {
  if (anyDirty() && !(await confirmBox('Sign out?', 'You have unsaved changes. They will be lost.', 'Sign out', true))) return;
  await api('/api/session', { method: 'DELETE' }).catch(() => {});
  state.draft = state.saved;
  location.reload();
});
document.addEventListener('admin:signedout', () => showLogin());
const anyDirty = () => isDirty() || contentDirty() || writingDirty();

/* ---------- routing ---------- */
const VIEWS = {
  overview: ['Dashboard', 'Overview'], status: ['Site', 'Site status'],
  sections: ['Content', 'Home sections'], menu: ['Content', 'Menu'], writing: ['Content', 'Writing and research'],
  media: ['Content', 'Media'], messages: ['Content', 'Messages'], settings: ['System', 'Settings'], setup: ['System', 'Setup']
};
let lastHash = location.hash;
async function route() {
  const [v, arg] = (location.hash || '#overview').slice(1).split('/');
  const view = VIEWS[v] ? v : 'overview';
  // leaving the writing editor with unsaved changes
  const [pv, parg] = lastHash.slice(1).split('/');
  if (pv === 'writing' && parg && (view !== 'writing' || arg !== parg) && writingDirty()) {
    if (!(await confirmBox('Leave without saving?', 'Your changes to this item will be lost.', 'Leave', true))) { history.replaceState(null, '', lastHash); return; }
  }
  lastHash = location.hash;
  $$('.view').forEach((s) => (s.hidden = s.dataset.view !== view));
  $$('.side nav a[data-view]').forEach((a) => a.classList.toggle('on', a.dataset.view === view));
  $('#crumb').textContent = VIEWS[view][0];
  $('#title').textContent = VIEWS[view][1];
  $('#side').classList.remove('open');
  $('#savebar').hidden = !(view === 'status' && isDirty());
  if (view === 'status') renderPreview();
  showContent(view, arg);
  if (view === 'writing') showWriting(arg || '');
  if (view === 'media') showMedia();
  if (view === 'messages') showMessages();
  if (view === 'overview') paintOverview();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
$('#burger').addEventListener('click', (e) => { e.stopPropagation(); $('#side').classList.toggle('open'); });
document.addEventListener('click', (e) => { if (!e.target.closest('#side')) $('#side').classList.remove('open'); });

/* ---------- status display ---------- */
function paintStatus() {
  const on = state.saved?.enabled;
  for (const p of [$('#statusPill'), $('#ovPill')]) {
    p.className = 'pill ' + (on ? 'maint' : 'live');
    p.querySelector('span').textContent = on ? 'Under maintenance' : 'Live';
  }
  $('#navDot').className = 'dot ' + (on ? 'maint' : '');
  $('#ovText').textContent = on
    ? 'The site is under maintenance. Visitors see the maintenance page; you see the full site while signed in.'
    : 'The site is live. Everyone can see it.';
  const when = fmtDate(state.saved?.updatedAt);
  $('#ovUpdated').textContent = when ? `Last changed ${when}${state.saved.updatedBy ? ` by ${state.saved.updatedBy}` : ''}.` : 'Using the built-in default settings.';
  $('#ovToggle').textContent = on ? 'Take the site live' : 'Put the site under maintenance';
  $('#ovToggle').disabled = !shared.storage;

  $('#storageBanner').hidden = shared.storage;

  const checks = [
    [true, 'Admin password', 'Set, and you are signed in.'],
    [shared.storage, 'Storage', shared.storage ? 'Connected. Changes are saved and published instantly.' : 'Not connected yet. Changes cannot be saved. See Setup.'],
    [true, 'Maintenance page', 'Ready, with editable text.'],
    [true, 'Content editor', 'Sections, menu, writing, messages and settings can be edited.'],
    [shared.blob, 'File storage (uploads)', shared.blob ? 'Connected. You can upload photos and PDFs.' : 'Not connected yet, so photos and PDFs cannot be uploaded. See Setup.']
  ];
  $('#checks').innerHTML = checks.map(([ok, t, s]) => `<li class="${ok ? '' : 'todo'}"><i class="ic"><svg><use href="#${ok ? 'i-check' : 'i-alert'}"/></svg></i><div><b></b><span></span></div></li>`).join('');
  $$('#checks li').forEach((li, i) => { li.querySelector('b').textContent = checks[i][1]; li.querySelector('span').textContent = checks[i][2]; });
  $('#stepPw').classList.add('done');
  $('#stepKv').classList.toggle('done', shared.storage);
  $('#stepBlob').classList.toggle('done', shared.blob);
  $('#setupDot').hidden = shared.storage && shared.blob;
}

$('#ovToggle').addEventListener('click', async () => {
  const turnOn = !state.saved.enabled;
  const ok = await confirmBox(
    turnOn ? 'Put the site under maintenance?' : 'Take the site live?',
    turnOn ? 'Visitors will see the maintenance page until you turn it off.' : 'Everyone will be able to see the full website straight away.',
    turnOn ? 'Turn maintenance on' : 'Go live',
    turnOn
  );
  if (!ok) return;
  await save({ ...state.saved, enabled: turnOn });
});

/* ---------- maintenance editor ---------- */
const form = $('#mForm');
const fields = ['title', 'message', 'note'];

function fillForm(m) {
  $('#mEnabled').checked = !!m.enabled;
  fields.forEach((k) => (form.elements[k].value = m[k] || ''));
  counts();
}
function readForm() {
  return { enabled: $('#mEnabled').checked, title: form.elements.title.value, message: form.elements.message.value, note: form.elements.note.value };
}
function isDirty() {
  if (!state.saved || !state.draft) return false;
  return ['enabled', ...fields].some((k) => (state.draft[k] ?? '') !== (state.saved[k] ?? ''));
}
function counts() {
  $$('.count').forEach((c) => {
    const k = c.dataset.for, n = form.elements[k].value.length;
    c.textContent = `${n} / ${LIMITS[k]}`;
    c.classList.toggle('over', n >= LIMITS[k]);
  });
}
let previewTimer;
function renderPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    const d = state.draft || DEFAULT_MAINTENANCE;
    $('#preview').srcdoc = renderMaintenancePage(d);
  }, 120);
}
function onEdit() {
  state.draft = readForm();
  counts();
  renderPreview();
  $('#savebar').hidden = !isDirty();
  $('#mHelp').textContent = state.draft.enabled
    ? 'On: visitors see the maintenance page. You still see the full site while signed in.'
    : 'Off: the full website is visible to everyone.';
}
form.addEventListener('input', onEdit);
form.addEventListener('submit', (e) => e.preventDefault());

$('#mReset').addEventListener('click', () => {
  fields.forEach((k) => (form.elements[k].value = DEFAULT_MAINTENANCE[k]));
  onEdit();
});
$('#mDiscard').addEventListener('click', () => { fillForm(state.saved); onEdit(); });
$('#mSave').addEventListener('click', async () => {
  const d = readForm();
  if (!d.title.trim()) { toast(ERRORS.title_required, true); form.elements.title.focus(); return; }
  if (d.enabled !== state.saved.enabled && !d.enabled) {
    if (!(await confirmBox('Take the site live?', 'Everyone will be able to see the full website straight away.', 'Save and go live'))) return;
  }
  await save(d);
});
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && !$('#savebar').hidden && !$('.view[data-view=status]').hidden) { e.preventDefault(); $('#mSave').click(); }
});
addEventListener('beforeunload', (e) => { if (anyDirty()) { e.preventDefault(); e.returnValue = ''; } });

$$('.preview-card .seg button').forEach((b) => b.addEventListener('click', () => {
  $$('.preview-card .seg button').forEach((x) => x.classList.toggle('on', x === b));
  $('#frame').classList.toggle('mobile', b.dataset.size === 'mobile');
}));

async function save(values) {
  const btn = $('#mSave');
  btn.disabled = true; btn.textContent = 'Saving';
  try {
    const { maintenance } = await api('/api/admin/maintenance', { method: 'PUT', body: JSON.stringify(values) });
    state.saved = maintenance;
    state.draft = { ...maintenance };
    fillForm(maintenance);
    onEdit();
    paintStatus();
    toast(maintenance.enabled ? 'Saved. The site is under maintenance.' : 'Saved. The site is live.');
  } catch (e) {
    if (e.message !== 'unauthorized') toast(errText(e), true);
  } finally {
    btn.disabled = false; btn.textContent = 'Save and publish';
  }
}

/* ---------- overview ---------- */
async function paintOverview() {
  const w = writingCounts();
  const stats = [
    [w ? w.published : '…', 'Published items', '#writing'],
    [w ? w.drafts : '…', 'Drafts', '#writing'],
    [unreadCount(), 'Unread messages', '#messages'],
    [shared.blob ? (await loadMedia()).length : '–', 'Files in media', '#media']
  ];
  $('#stats').replaceChildren(...stats.map(([n, l, href]) => {
    const a = document.createElement('a'); a.href = href; a.className = 'stat';
    const b = document.createElement('b'); b.textContent = n;
    const sp = document.createElement('span'); sp.textContent = l;
    a.append(b, sp); return a;
  }));
}

/* ---------- boot ---------- */
initContent(); initWriting(); initMedia(); initMessages();
async function boot() {
  const s = await api('/api/session').catch(() => null);
  if (!s) { showLogin(); return; }
  shared.session = s;
  if (!s.signedIn) { showLogin(!s.setup.adminPassword); return; }

  const { maintenance, storage } = await api('/api/admin/maintenance');
  state.saved = maintenance;
  state.draft = { ...maintenance };
  shared.storage = storage;
  shared.blob = !!s.setup.blob;
  shared.blobMode = s.setup.blobMode || null;
  await Promise.all([loadContent().catch(() => null), loadWritings().catch(() => null), loadMessages()]);

  $('#meName').textContent = s.user;
  $('#avatar').textContent = (s.user || 'a')[0];
  $('#login').hidden = true;
  $('#app').hidden = false;
  $$('[data-wip]').forEach((el) => (el.hidden = false));
  fillForm(maintenance);
  onEdit();
  paintStatus();
  route();
}
boot();
