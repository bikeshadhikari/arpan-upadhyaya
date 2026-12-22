// Messages sent through the contact form.
import { $, api, confirmBox, fail, fmtDate, h, icon, state, toast , fill } from './core.js';

let items = null;
const open = new Set();

export const unreadCount = () => (items || []).filter((m) => !m.read).length;
function badge() {
  const n = unreadCount(), b = $('#msgBadge');
  b.hidden = !n; b.textContent = n;
}

export async function loadMessages() {
  if (!state.storage) { items = []; badge(); return items; }
  try { items = (await api('/api/admin/messages')).items; } catch (e) { fail(e); items = []; }
  badge();
  return items;
}

async function patch(body) {
  try { items = (await api('/api/admin/messages', { method: 'PATCH', body: JSON.stringify(body) })).items; } catch (e) { fail(e); }
  badge(); render();
}

function render() {
  const n = unreadCount();
  $('#msgHead').textContent = items.length ? `Messages · ${items.length}${n ? `, ${n} unread` : ''}` : 'Messages';
  $('#msgAllRead').hidden = !n;
  fill($('#inbox'), ...(items.length ? items.map((m) => {
    const isOpen = open.has(m.id);
    const reply = `mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.topic || 'your message'))}`;
    return h('article', { class: 'msg' + (m.read ? '' : ' unread') + (isOpen ? ' open' : '') },
      h('button', { type: 'button', class: 'msg-head', 'aria-expanded': isOpen, onclick: () => {
        if (isOpen) open.delete(m.id); else { open.add(m.id); if (!m.read) return patch({ id: m.id, read: true }); }
        render();
      } },
        h('i', { class: 'dot-u', 'aria-label': m.read ? 'Read' : 'Unread' }),
        h('span', { class: 'who' }, h('b', {}, m.name), h('span', { class: 'muted small' }, [m.org, m.email].filter(Boolean).join(' · '))),
        m.topic && h('span', { class: 'tag' }, m.topic),
        h('span', { class: 'muted small when' }, fmtDate(m.at)),
        h('span', { class: 'snip muted' }, m.message.slice(0, 140))),
      isOpen && h('div', { class: 'msg-body' },
        h('dl', {},
          h('dt', {}, 'Name'), h('dd', {}, m.name),
          h('dt', {}, 'Email'), h('dd', {}, h('a', { href: `mailto:${m.email}` }, m.email)),
          m.phone && [h('dt', {}, 'Phone'), h('dd', {}, h('a', { href: `tel:${m.phone.replace(/[^\d+]/g, '')}` }, m.phone))],
          m.org && [h('dt', {}, 'Organisation'), h('dd', {}, m.org)],
          m.topic && [h('dt', {}, 'Topic'), h('dd', {}, m.topic)],
          h('dt', {}, 'Received'), h('dd', {}, fmtDate(m.at))),
        h('p', { class: 'msg-text' }, m.message),
        h('div', { class: 'row' },
          h('a', { class: 'btn primary', href: reply }, icon('mail'), 'Reply by email'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => patch({ id: m.id, read: !m.read }) }, m.read ? 'Mark as unread' : 'Mark as read'),
          h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
            if (!(await confirmBox('Delete this message?', `The message from ${m.name} will be deleted. This cannot be undone.`, 'Delete', true))) return;
            try { items = (await api('/api/admin/messages?id=' + encodeURIComponent(m.id), { method: 'DELETE' })).items; toast('Message deleted.'); } catch (e) { fail(e); }
            badge(); render();
          } }, icon('trash'), 'Delete'))));
  }) : [h('div', { class: 'empty-state' }, icon('mail'), h('b', {}, 'No messages yet'), h('span', { class: 'muted' }, 'Messages sent through the contact form on the site appear here.'))]));
}

export async function showMessages() { await loadMessages(); render(); }
export function initMessages() { $('#msgAllRead').addEventListener('click', () => patch({ all: true, read: true })); }
