// Shared bits for the hero prototypes: header, logo mark, portrait placeholder.
window.MARK = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
  <path d="M6 15c6-7 22-7 28 0"/><path d="M20 10v26"/><path d="M11 14v22"/><path d="M29 14v22" opacity=".55"/><path d="M4 36h32"/></svg>`;

window.header = (light) => `<header class="top ${light ? 'light' : ''}">
  <a class="mark" href="#">${MARK}<span><b>Arpan Upadhyaya</b><i>Family business research</i></span></a>
  <nav class="nav"><a>Research</a><a>Publications</a><a>Insights</a><a>Engage</a><a>About</a><a class="cta">Start a conversation</a></nav>
</header>`;

// Placeholder figure for the new portrait (the old photo is retired).
window.figure = (opts = {}) => {
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  const rim = opts.rim || '#EFB394', body = opts.body || '#22332C', side = opts.side || 'right';
  const rx = side === 'right' ? 1 : -1;
  return `<svg viewBox="0 0 320 520" preserveAspectRatio="xMidYMax meet" style="width:100%;height:100%;display:block">
  <defs><linearGradient id="${id}" x1="${side === 'right' ? 1 : 0}" x2="${side === 'right' ? 0 : 1}" y1="0" y2="0">
    <stop offset="0" stop-color="${rim}" stop-opacity=".9"/><stop offset=".08" stop-color="${body}"/><stop offset="1" stop-color="${body}"/></linearGradient></defs>
  <g fill="url(#${id})">
    <ellipse cx="160" cy="112" rx="40" ry="49"/>
    <path d="M140 150h40v34h-40z"/>
    <path d="M58 245c4-40 30-62 72-70l30 26 30-26c42 8 68 30 72 70l14 275H44z"/>
  </g>
  <path d="M130 175l30 90 30-90" fill="none" stroke="${rim}" stroke-opacity=".25" stroke-width="2"/>
</svg>`;
};
