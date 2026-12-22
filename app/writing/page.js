import Shell from '../../components/Shell.js';
import { WritingList } from '../../components/Inner.js';
import { loadContent, loadWritings } from '../../lib/view.js';

export async function generateMetadata() {
  const c = await loadContent(), t = c.sections.writing.title;
  return {
    title: `${t} | ${c.settings.fullName}`,
    description: c.sections.writing.intro || c.settings.seoDescription,
    alternates: { canonical: '/writing' }
  };
}

// The ?c= filter is applied in the browser (site.js), so this page can be served from the CDN.
export default async function WritingPage() {
  const filter = 'all';
  const [content, items] = await Promise.all([loadContent(), loadWritings()]);
  return (
    <Shell content={content} page="writing">
      <WritingList content={content} items={items} filter={filter} />
    </Shell>
  );
}
