// Root layout: the document, fonts, styles and the theme script that runs before first paint.
import { PALETTES, paletteId } from '../lib/palettes.js';
import { loadContent } from '../lib/view.js';

export const dynamic = 'force-dynamic'; // edits in the admin show on the next visit

const FONTS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Literata:ital,opsz,wght@0,7..72,300..600;1,7..72,300..500&family=Noto+Serif+Devanagari:wght@300..700&display=swap';

// The visitor's last choice, else the admin default. `?palette=<id>` previews another palette.
function themeScript(def) {
  const d = ['light', 'dark', 'system'].includes(def) ? def : 'light';
  const ids = JSON.stringify(Object.keys(PALETTES));
  return `(function(){var r=document.documentElement,t;try{t=localStorage.getItem('au-theme')}catch(e){}if(t!=='light'&&t!=='dark'){t='${d}';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}r.dataset.theme=t;var p=new URLSearchParams(location.search).get('palette');if(p&&${ids}.indexOf(p)>-1)r.dataset.palette=p})()`;
}

export async function generateMetadata() {
  const s = (await loadContent()).settings;
  return {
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
    <html lang="en" data-palette={paletteId(s.palette)} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(s.defaultTheme) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
        <link rel="stylesheet" href="/assets/css/site.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
