// "Writing and research": the full list, and one article (text and/or PDF).
import { esc, safeUrl } from '../esc.js';
import { markdown } from '../md.js';
import { writingMeta } from './home.js';

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PDF = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M12 10v7M9 14l3 3 3-3" stroke-linecap="round"/></g></svg>';

export function renderWritingList(content, items, filter = 'all') {
  const s = content.sections.writing;
  const counts = { all: items.length, research: items.filter((w) => w.category === 'research').length, writing: items.filter((w) => w.category === 'writing').length };
  const tab = (k, label) => `<a href="/writing${k === 'all' ? '' : `?c=${k}`}" class="${filter === k ? 'on' : ''}" data-filter="${k}" aria-current="${filter === k}">${label}<i>${counts[k]}</i></a>`;
  const list = items.map((w) => `<li data-cat="${esc(w.category)}"${filter !== 'all' && w.category !== filter ? ' hidden' : ''}>
      <a href="/writing/${esc(w.slug)}">
        <span class="meta">${writingMeta(w)}</span>
        <h2>${esc(w.title)}</h2>
        ${w.excerpt ? `<p>${esc(w.excerpt)}</p>` : ''}
        <span class="go">${w.pdf ? `${PDF} PDF and text` : 'Read'} ${ARROW}</span>
      </a>
    </li>`).join('\n    ');
  return `<section class="inner">
  <div class="wrap">
    <header class="inner-head">
      <a class="crumb" href="/#writing">${BACK} Home</a>
      <h1 class="grow-title">${esc(s.title)}</h1>
      ${s.intro ? `<p class="lede">${esc(s.intro)}</p>` : ''}
      <nav class="filters" aria-label="Filter">${tab('all', 'All')}${tab('research', 'Research')}${tab('writing', 'Writing')}</nav>
    </header>
    <ol class="w-list" id="wList">
    ${list || '<li class="empty"><p>Nothing published yet.</p></li>'}
    </ol>
  </div>
</section>`;
}

export function renderArticle(content, w) {
  const pdf = safeUrl(w.pdf);
  const cover = safeUrl(w.cover);
  const byline = [w.authors, w.venue].filter(Boolean).map(esc).join('<br>');
  return `<article class="inner article">
  <div class="wrap a-wrap">
    <header class="a-head">
      <a class="crumb" href="/writing">${BACK} All writing and research</a>
      <span class="meta">${writingMeta(w)}</span>
      <h1>${esc(w.title)}</h1>
      ${byline ? `<p class="byline">${byline}</p>` : ''}
      ${w.excerpt ? `<p class="standfirst">${esc(w.excerpt)}</p>` : ''}
      ${pdf ? `<div class="a-actions"><a class="btn dark" href="${esc(pdf)}" target="_blank" rel="noopener" download>${PDF} Download PDF${w.pdfName ? ` <small>${esc(w.pdfName)}</small>` : ''}</a><a class="btn outline" href="${esc(pdf)}" target="_blank" rel="noopener">Open in a new tab</a></div>` : ''}
    </header>
    ${cover ? `<figure class="a-cover"><img src="${esc(cover)}" alt="" loading="lazy"></figure>` : ''}
    ${w.body ? `<div class="prose">${markdown(w.body)}</div>` : ''}
    ${pdf ? `<div class="pdf-view"><object data="${esc(pdf)}#view=FitH" type="application/pdf" aria-label="${esc(w.title)} (PDF)"><p><a href="${esc(pdf)}" target="_blank" rel="noopener">Open the PDF</a></p></object></div>` : ''}
    <footer class="a-foot">
      <a class="btn outline" href="/writing">${BACK} All writing and research</a>
      <a class="btn dark" href="/#contact">Discuss this research</a>
    </footer>
  </div>
</article>`;
}

export function renderNotFound() {
  return `<section class="inner nf">
  <div class="wrap">
    <a class="crumb" href="/">${BACK} Home</a>
    <h1 class="grow-title">This page has moved on.</h1>
    <p class="lede">It may have been renamed or unpublished. The writing and research list has everything that is current.</p>
    <p class="a-actions"><a class="btn dark" href="/writing">Writing and research</a><a class="btn outline" href="/">Home</a></p>
  </div>
</section>`;
}
