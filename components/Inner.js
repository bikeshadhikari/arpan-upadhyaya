// "Writing and research": the full list, one article (text and/or PDF), and the not-found page.
import { safeUrl } from '../lib/esc.js';
import { markdown } from '../lib/md.js';
import Meta, { Arrow, Back, PdfIcon } from './Meta.js';

export function WritingList({ content, items, filter = 'all' }) {
  const s = content.sections.writing;
  const counts = { all: items.length, research: items.filter((w) => w.category === 'research').length, writing: items.filter((w) => w.category === 'writing').length };
  const Tab = ({ k, label }) => (
    <a href={`/writing${k === 'all' ? '' : `?c=${k}`}`} className={filter === k ? 'on' : ''} data-filter={k} aria-current={filter === k}>{label}<i>{counts[k]}</i></a>
  );
  return (
    <section className="inner">
      <div className="wrap">
        <header className="inner-head">
          <a className="crumb" href="/#writing"><Back /> Home</a>
          <h1 className="grow-title">{s.title}</h1>
          {s.intro && <p className="lede">{s.intro}</p>}
          <nav className="filters" aria-label="Filter"><Tab k="all" label="All" /><Tab k="research" label="Research" /><Tab k="writing" label="Writing" /></nav>
        </header>
        <ol className="w-list" id="wList">
          {items.length ? items.map((w) => (
            <li key={w.id || w.slug} data-cat={w.category} hidden={filter !== 'all' && w.category !== filter}>
              <a href={`/writing/${w.slug}`}>
                <span className="meta"><Meta w={w} /></span>
                <h2>{w.title}</h2>
                {w.excerpt && <p>{w.excerpt}</p>}
                <span className="go">{w.pdf ? <><PdfIcon /> PDF and text</> : 'Read'} <Arrow /></span>
              </a>
            </li>
          )) : <li className="empty"><p>Nothing published yet.</p></li>}
        </ol>
      </div>
    </section>
  );
}

export function Article({ w }) {
  const pdf = safeUrl(w.pdf), cover = safeUrl(w.cover);
  const byline = [w.authors, w.venue].filter(Boolean);
  return (
    <article className="inner article">
      <div className="wrap a-wrap">
        <header className="a-head">
          <a className="crumb" href="/writing"><Back /> All writing and research</a>
          <span className="meta"><Meta w={w} /></span>
          <h1>{w.title}</h1>
          {byline.length > 0 && <p className="byline">{byline.map((b, i) => <span key={i}>{i > 0 && <br />}{b}</span>)}</p>}
          {w.excerpt && <p className="standfirst">{w.excerpt}</p>}
          {pdf && (
            <div className="a-actions">
              <a className="btn dark" href={pdf} target="_blank" rel="noopener" download><PdfIcon /> Download PDF{w.pdfName && <> <small>{w.pdfName}</small></>}</a>
              <a className="btn outline" href={pdf} target="_blank" rel="noopener">Open in a new tab</a>
            </div>
          )}
        </header>
        {cover && <figure className="a-cover"><img src={cover} alt="" loading="lazy" /></figure>}
        {/* markdown() escapes all text and allows only safe links */}
        {w.body && <div className="prose" dangerouslySetInnerHTML={{ __html: markdown(w.body) }} />}
        {pdf && (
          <div className="pdf-view">
            <object data={`${pdf}#view=FitH`} type="application/pdf" aria-label={`${w.title} (PDF)`}>
              <p><a href={pdf} target="_blank" rel="noopener">Open the PDF</a></p>
            </object>
          </div>
        )}
        <footer className="a-foot">
          <a className="btn outline" href="/writing"><Back /> All writing and research</a>
          <a className="btn dark" href="/#contact">Discuss this research</a>
        </footer>
      </div>
    </article>
  );
}

export function NotFound() {
  return (
    <section className="inner nf">
      <div className="wrap">
        <a className="crumb" href="/"><Back /> Home</a>
        <h1 className="grow-title">This page has moved on.</h1>
        <p className="lede">It may have been renamed or unpublished. The writing and research list has everything that is current.</p>
        <p className="a-actions"><a className="btn dark" href="/writing">Writing and research</a><a className="btn outline" href="/">Home</a></p>
      </div>
    </section>
  );
}
