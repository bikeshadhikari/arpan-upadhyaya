import Shell from '../components/Shell.js';
import { NotFound } from '../components/Inner.js';
import { loadContent } from '../lib/view.js';

export async function generateMetadata() {
  const s = (await loadContent()).settings;
  return { title: `Page not found | ${s.fullName}`, description: s.seoDescription };
}

export default async function Missing() {
  return (
    <Shell content={await loadContent()} page="missing">
      <NotFound />
    </Shell>
  );
}
