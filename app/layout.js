// Root layout: the document, fonts, styles and the theme script that runs before first paint.
import { Source_Sans_3, Source_Serif_4, Tiro_Devanagari_Hindi } from 'next/font/google';
import { PALETTES, paletteId } from '../lib/palettes.js';
import { loadContent } from '../lib/view.js';
import { SCRIPTS } from '../lib/scripts.js';

export const revalidate = 3600; // also purged by every admin save

const SITE = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

// Fonts are self-hosted by Next.js (no request to Google at runtime) and only the Latin
// and Devanagari subsets are shipped.
const serif = Source_Serif_4({ subsets: ['latin'], axes: ['opsz'], style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const sans = Source_Sans_3({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' });
const deva = Tiro_Devanagari_Hindi({ subsets: ['devanagari'], weight: '400', variable: '--font-deva', display: 'swap', preload: false });

// The visitor's last choice, else the admin default. `?palette=<id>` previews another palette.
function themeScript(def) {
  const d = ['light', 'dark', 'system'].includes(def) ? def : 'light';
  const ids = JSON.stringify(Object.keys(PALETTES));
  return `(function(){var r=document.documentElement,t;try{t=localStorage.getItem('au-theme')}catch(e){}if(t!=='light'&&t!=='dark'){t='${d}';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}r.dataset.theme=t;var p=new URLSearchParams(location.search).get('palette');if(p&&${ids}.indexOf(p)>-1)r.dataset.palette=p})()`;
}

export async function generateMetadata() {
  const s = (await loadContent()).settings;
  return {
    metadataBase: new URL(SITE),
    title: s.seoTitle,
    description: s.seoDescription,
    icons: { icon: { url: '/assets/img/mark.svg', type: 'image/svg+xml' } },
    openGraph: { title: s.seoTitle, description: s.seoDescription, type: 'website' }
  };
}

export async function generateViewport() {
  const pal = PALETTES[paletteId((await loadContent()).settings.palette)];
  return {
    width: 'device-width', initialScale: 1, viewportFit: 'cover',
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: pal.meta.light },
      { media: '(prefers-color-scheme: dark)', color: pal.meta.dark }
    ]
  };
}

export default async function RootLayout({ children }) {
  const s = (await loadContent()).settings;
  return (
    // The theme script sets data-theme (and maybe data-palette) before React hydrates.
    <html lang="en" className={`${serif.variable} ${sans.variable} ${deva.variable}`} data-palette={paletteId(s.palette)} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(s.defaultTheme) }} />
        <link rel="stylesheet" href="/assets/css/site.css" />
        {SCRIPTS.map((src) => <link key={src} rel="preload" href={src} as="script" />)}
      </head>
      <body>{children}</body>
    </html>
  );
}
