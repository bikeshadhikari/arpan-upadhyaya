// Shared page shell: head, header with menu and theme switch, footer.
import { esc, safeUrl } from '../esc.js';
import { HIMALAYA } from './himalaya.js';
import { PALETTES, paletteId } from '../palettes.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Literata:ital,opsz,wght@0,7..72,300..600;1,7..72,300..500&family=Noto+Serif+Devanagari:wght@300..700&display=swap';

// On the home page, "/#research" becomes "#research" so it scrolls smoothly.
export function localHref(href, page) {
  const h = safeUrl(href) || '#';
  return page === 'home' && h.startsWith('/#') ? h.slice(1) : h;
}

function themeScript(def) {
  const d = ['light', 'dark', 'system'].includes(def) ? def : 'light';
  // Theme: the visitor's last choice, else the admin default. `?palette=<id>` previews another palette.
  const ids = JSON.stringify(Object.keys(PALETTES));
  return `<script>(function(){var r=document.documentElement,t;try{t=localStorage.getItem('au-theme')}catch(e){}if(t!=='light'&&t!=='dark'){t='${d}';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}r.dataset.theme=t;var p=new URLSearchParams(location.search).get('palette');if(p&&${ids}.indexOf(p)>-1)r.dataset.palette=p})()</script>`;
}

export function layout({ content, page, title, description, body, canonicalPath = '/', jsonLd = null, origin = '' }) {
  const s = content.settings;
  const palette = paletteId(s.palette), pal = PALETTES[palette];
  const menu = (content.menu || []).filter((m) => m.enabled && m.label);
  const sectionOn = (id) => content.sections[id]?.enabled !== false;
  const links = menu.map((m) => {
    const href = localHref(m.href, page);
    return `<a href="${esc(href)}"${m.button ? ' class="cta"' : ''}${m.id ? ` data-menu="${esc(m.id)}"` : ''}>${esc(m.label)}</a>`;
  }).join('\n    ');
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : '';
  const profiles = [['LinkedIn', s.linkedin], ['Google Scholar', s.scholar], ['ORCID', s.orcid], ['ResearchGate', s.researchgate]]
    .filter(([, u]) => safeUrl(u)).map(([n, u]) => `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${n}</a>`).join('');
  const home = page === 'home' ? '#top' : '/';

  return `<!DOCTYPE html>
<html lang="en" data-palette="${palette}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${pal.meta.light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${pal.meta.dark}" media="(prefers-color-scheme: dark)">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${page === 'article' ? 'article' : 'website'}">
${origin ? `<link rel="canonical" href="${esc(origin + canonicalPath)}">` : ''}
${themeScript(s.defaultTheme)}
<link rel="icon" href="/assets/img/mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/site.css">
${ld}
</head>
<body class="page-${page}">
<a class="skip" href="#main">Skip to content</a>

<header class="site-head" id="head">
  <a class="brand" href="${home}" aria-label="${esc(s.name)}, home">
    <svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 15c6-7 22-7 28 0"/><path d="M20 10v26"/><path d="M11 14v22"/><path d="M29 14v22" opacity=".55"/><path d="M4 36h32"/></g></svg>
    <span><b>${esc(s.name)}</b><i>${esc(s.tagline)}</i></span>
  </a>
  <nav class="nav" id="nav" aria-label="Main">
    ${links}
  </nav>
  <div class="head-tools">
    <button class="theme-btn" id="themeBtn" type="button" aria-label="Switch to dark theme" title="Light or dark">
      <svg viewBox="0 0 24 24" aria-hidden="true"><g class="sun" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g><path class="moon" d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
    </button>
    <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="nav"><span></span><span></span><b class="sr">Menu</b></button>
  </div>
</header>

<main id="main">
${body}
</main>

<footer class="site-foot${sectionOn('contact') && page === 'home' ? ' on-summit' : ''}">
  <div class="himalaya-wrap" aria-hidden="true">${HIMALAYA}</div>
  <div class="foot">
    <span>${esc(s.fullName)}. ${esc(s.location)}</span>
    <span class="deva-line"><span lang="ne">${esc(s.footerDevanagari)}</span> ${esc(s.footerLine)}</span>
    ${profiles ? `<span class="profiles">${profiles}</span>` : ''}
    <a href="${home}">Back to the roots</a>
  </div>
</footer>

<script src="/assets/vendor/gsap.min.js" defer></script>
<script src="/assets/vendor/ScrollTrigger.min.js" defer></script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/js/banyan.js" defer></script>
<script src="/assets/js/site.js" defer></script>
</body>
</html>`;
}
