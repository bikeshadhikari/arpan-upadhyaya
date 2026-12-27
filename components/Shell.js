// Page shell: header with menu and theme switch, the page, and the Himalaya footer.
import { safeUrl } from '../lib/esc.js';
import { PALETTES, footerArtKey } from '../lib/palettes.js';
import { DEFAULT_CONTENT } from '../lib/content-defaults.js';
import { localHref } from '../lib/view.js';
import Boot from './Boot.js';

export default function Shell({ content, page, children }) {
  const s = content.settings;
  const menu = (content.menu || []).filter((m) => m.enabled && m.label);
  const contactOn = content.sections.contact?.enabled !== false;
  const home = page === 'home' ? '#top' : '/';
  const profiles = [['LinkedIn', s.linkedin], ['Google Scholar', s.scholar], ['ORCID', s.orcid], ['ResearchGate', s.researchgate]]
    .filter(([, u]) => safeUrl(u));

  // The footer image for each palette and theme, chosen in Settings; CSS picks the one in use.
  const cssUrl = (u) => safeUrl(u).replace(/["'()\\\s<>]/g, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'));
  const art = Object.keys(PALETTES).flatMap((id) => ['light', 'dark'].map((t) => {
    const k = footerArtKey(id, t), u = cssUrl(s[k]) || cssUrl(DEFAULT_CONTENT.settings[k]);
    return u ? `[data-palette=${id}][data-theme=${t}] .himalaya-wrap{--foot-art:url("${u}")}` : '';
  })).join('');
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>

      <header className="site-head" id="head">
        <a className="brand" href={home} aria-label={`${s.name}, home`}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 15c6-7 22-7 28 0" /><path d="M20 10v26" /><path d="M11 14v22" /><path d="M29 14v22" opacity=".55" /><path d="M4 36h32" /></g></svg>
          <span><b>{s.name}</b><i>{s.tagline}</i></span>
        </a>
        <nav className="nav" id="nav" aria-label="Main">
          {menu.map((m, i) => (
            <a key={m.id || i} href={localHref(m.href, page)} className={m.button ? 'cta' : undefined} data-menu={m.id || undefined}>{m.label}</a>
          ))}
        </nav>
        <div className="head-tools">
          <button className="theme-btn" id="themeBtn" type="button" aria-label="Switch to dark theme" title="Light or dark">
            <svg viewBox="0 0 24 24" aria-hidden="true"><g className="sun" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></g><path className="moon" d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </button>
          <button className="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="nav"><span></span><span></span><b className="sr">Menu</b></button>
        </div>
      </header>

      <main id="main" data-page={page}>
        {children}
      </main>

      <footer className={`site-foot${page !== 'home' ? ' inner-foot' : ''}${contactOn && page === 'home' ? ' on-summit' : ''}`}>
        <style>{art}</style>
        <div className="himalaya-wrap" aria-hidden="true"></div>
        <div className="foot">
          <span>{s.fullName}. {s.location}</span>
          <span className="deva-line"><span lang="ne">{s.footerDevanagari}</span> {s.footerLine}</span>
          {profiles.length > 0 && (
            <span className="profiles">
              {profiles.map(([n, u]) => <a key={n} href={safeUrl(u)} target="_blank" rel="noopener">{n}</a>)}
            </span>
          )}
          <a href={home}>Back to the roots</a>
        </div>
      </footer>
      <Boot />
    </>
  );
}
