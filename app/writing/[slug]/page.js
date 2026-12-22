import { notFound } from 'next/navigation';
import Shell from '../../../components/Shell.js';
import { Article } from '../../../components/Inner.js';
import { loadContent, loadWriting, loadWritings } from '../../../lib/view.js';

const load = (slug) => (/^[a-z0-9-]+$/.test(slug) ? loadWriting(slug) : null);

// Published items are built ahead; new ones are built on first visit.
export async function generateStaticParams() {
  return (await loadWritings()).map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [w, c] = await Promise.all([load(slug), loadContent()]);
  if (!w) return {};
  return {
    title: `${w.title} | ${c.settings.fullName}`,
    description: w.excerpt || c.settings.seoDescription,
    alternates: { canonical: `/writing/${w.slug}` },
    openGraph: { title: `${w.title} | ${c.settings.fullName}`, description: w.excerpt || c.settings.seoDescription, type: 'article' }
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const [w, content] = await Promise.all([load(slug), loadContent()]);
  if (!w) notFound();
  const ld = {
    '@context': 'https://schema.org', '@type': w.category === 'research' ? 'ScholarlyArticle' : 'Article', headline: w.title,
    author: { '@type': 'Person', name: content.settings.fullName }, ...(w.date ? { datePublished: w.date } : {})
  };
  return (
    <Shell content={content} page="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <Article w={w} />
    </Shell>
  );
}
