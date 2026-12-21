// Renders the public pages from the saved content (vercel.json rewrites
// /, /writing and /writing/<slug> here). Maintenance is checked earlier, in middleware.js.
import { getContent, listWritings, sortWritings, getWriting } from '../lib/content.js';
import { layout } from '../lib/render/layout.js';
import { renderHome } from '../lib/render/home.js';
import { renderWritingList, renderArticle, renderNotFound } from '../lib/render/writing.js';

const html = (body, status = 200) => new Response(body, {
  status,
  headers: {
    'content-type': 'text/html; charset=utf-8',
    // Short shared cache: edits in the admin show within seconds.
    'cache-control': status === 200 ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=60' : 'no-store'
  }
});

// Works out the page from the query (after a rewrite) or from the path itself.
export function pageFor(url) {
  const q = url.searchParams;
  if (q.get('page')) return { page: q.get('page'), slug: q.get('slug') || '' };
  const p = url.pathname.replace(/\/+$/, '') || '/';
  if (p === '/' || p === '/api/render') return { page: 'home' };
  if (p === '/writing') return { page: 'writing' };
  const m = p.match(/^\/writing\/([a-z0-9-]+)$/);
  return m ? { page: 'article', slug: m[1] } : { page: 'missing' };
}

export async function GET(request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const { page, slug } = pageFor(url);
  const content = await getContent();
  const s = content.settings;
  const writings = sortWritings(await listWritings());

  if (page === 'home') {
    return html(layout({
      content, page: 'home', origin, canonicalPath: '/',
      title: s.seoTitle, description: s.seoDescription,
      jsonLd: { '@context': 'https://schema.org', '@type': 'Person', name: s.name, honorificPrefix: 'Dr.', jobTitle: 'Principal, Apollo International College',
        knowsAbout: ['Family business succession', 'Next-generation leadership', 'Family business governance'],
        address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' } },
      body: renderHome(content, writings)
    }));
  }
  if (page === 'writing') {
    const c = url.searchParams.get('c');
    const filter = c === 'research' || c === 'writing' ? c : 'all';
    const t = content.sections.writing.title;
    return html(layout({
      content, page: 'writing', origin, canonicalPath: '/writing',
      title: `${t} | ${s.fullName}`, description: content.sections.writing.intro || s.seoDescription,
      body: renderWritingList(content, writings, filter)
    }));
  }
  if (page === 'article' && slug) {
    const w = await getWriting({ slug });
    if (w) {
      return html(layout({
        content, page: 'article', origin, canonicalPath: `/writing/${w.slug}`,
        title: `${w.title} | ${s.fullName}`, description: w.excerpt || s.seoDescription,
        jsonLd: { '@context': 'https://schema.org', '@type': w.category === 'research' ? 'ScholarlyArticle' : 'Article', headline: w.title,
          author: { '@type': 'Person', name: s.fullName }, ...(w.date ? { datePublished: w.date } : {}) },
        body: renderArticle(content, w)
      }));
    }
  }
  return html(layout({ content, page: 'missing', origin, title: `Page not found | ${s.fullName}`, description: s.seoDescription, body: renderNotFound() }), 404);
}
