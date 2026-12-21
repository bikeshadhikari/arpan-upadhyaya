// The public "under maintenance" page. Shared by the middleware (live page)
// and the admin dashboard (preview), so both always match.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (s) => esc(s).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

export function renderMaintenancePage({ title, message, note } = {}) {
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title || 'Under maintenance')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Literata:opsz,wght@7..72,300..500&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%}
body{background:#17251F;color:#ECEFE8;font:300 18px/1.65 Literata,Georgia,serif;display:grid;place-items:center;overflow:hidden;padding:32px}
.glow{position:fixed;left:50%;bottom:-38vh;width:120vw;height:80vh;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(239,179,148,.32),rgba(239,179,148,0));animation:breathe 9s ease-in-out infinite;pointer-events:none}
@keyframes breathe{50%{opacity:.55;transform:translateX(-50%) scale(1.06)}}
svg.ridge{position:fixed;left:0;bottom:0;width:100%;height:28vh;pointer-events:none}
main{position:relative;max-width:640px;text-align:center}
.mark{width:54px;height:54px;margin:0 auto 34px;color:#EFB394}
h1{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-weight:300;font-variation-settings:'wdth' 82,'opsz' 96;font-size:clamp(36px,6vw,64px);line-height:1.02;letter-spacing:-.03em;animation:grow 2.4s cubic-bezier(.2,.7,.2,1) both}
@keyframes grow{from{font-weight:200;font-variation-settings:'wdth' 75,'opsz' 96;opacity:0}}
.msg{margin-top:22px;color:#C9D0C1}
.msg p+p{margin-top:12px}
.note{margin-top:34px;font:400 14px 'Bricolage Grotesque',system-ui,sans-serif;color:#B5BEA4;letter-spacing:.01em}
@media (prefers-reduced-motion:reduce){.glow,h1{animation:none}}
</style></head><body>
<div class="glow"></div>
<svg class="ridge" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 300 L0 210 L220 160 L380 200 L620 90 L760 160 L980 40 L1180 170 L1360 120 L1600 190 L1600 300Z" fill="#101a16"/><path d="M980 40 L1012 66 L952 70Z" fill="#EFB394" opacity=".55"/></svg>
<main>
<svg class="mark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 20c4-9 11-13 18-13s14 4 18 13"/><path d="M24 7v34"/><path d="M14 15v26M34 15v26"/><path d="M8 41h32"/></svg>
<h1>${esc(title)}</h1>
${message ? `<div class="msg">${paras(message)}</div>` : ''}
${note ? `<div class="note">${esc(note)}</div>` : ''}
</main>
</body></html>`;
}
