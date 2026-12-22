import Shell from '../../components/Shell.js';
import { WritingList } from '../../components/Inner.js';
import { loadContent, loadWritings } from '../../lib/view.js';
import { origin } from '../../lib/origin.js';

export async function generateMetadata() {
  const c = await loadContent(), t = c.sections.writing.title;
  return {
    title: `${t} | ${c.settings.fullName}`,
    description: c.sections.writing.intro || c.settings.seoDescription,
    alternates: { canonical: (await origin()) + '/writing' }
  };
}

export default async function WritingPage({ searchParams }) {
  const c = (await searchParams)?.c;
  const filter = c === 'research' || c === 'writing' ? c : 'all';
  const [content, items] = await Promise.all([loadContent(), loadWritings()]);
  return (
    <Shell content={content} page="writing">
      <WritingList content={content} items={items} filter={filter} />
    </Shell>
  );
}
