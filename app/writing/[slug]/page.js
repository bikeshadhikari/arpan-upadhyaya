import { notFound } from 'next/navigation';
import { cache } from 'react';
import Shell from '../../../components/Shell.js';
import { Article } from '../../../components/Inner.js';
import { getWriting } from '../../../lib/content.js';
import { loadContent } from '../../../lib/view.js';
import { origin } from '../../../lib/origin.js';

const load = cache(async (slug) => (/^[a-z0-9-]+$/.test(slug) ? getWriting({ slug }) : null));

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [w, c] = await Promise.all([load(slug), loadContent()]);
  if (!w) return {};
  return {
    title: `${w.title} | ${c.settings.fullName}`,
    description: w.excerpt || c.settings.seoDescription,
    alternates: { canonical: `${await origin()}/writing/${w.slug}` },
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
