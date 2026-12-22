import Shell from '../components/Shell.js';
import Home from '../components/Home.js';
import { loadContent, loadWritings } from '../lib/view.js';
import { origin } from '../lib/origin.js';

export async function generateMetadata() {
  return { alternates: { canonical: (await origin()) + '/' } };
}

export default async function HomePage() {
  const [content, writings] = await Promise.all([loadContent(), loadWritings()]);
  const s = content.settings;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Person', name: s.name, honorificPrefix: 'Dr.', jobTitle: 'Principal, Apollo International College',
    knowsAbout: ['Family business succession', 'Next-generation leadership', 'Family business governance'],
    address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' }
  };
  return (
    <Shell content={content} page="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <Home content={content} writings={writings} />
    </Shell>
  );
}
