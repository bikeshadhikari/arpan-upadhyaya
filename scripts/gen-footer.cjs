// Renders the Himalaya footer art into still images, one per palette and theme,
// for wide screens and phones: public/assets/art/foot/<palette>-<theme>[-phone].webp
// The site shows these images, so the footer appears at once instead of being
// painted in the browser. Re-run after changing the art or a palette's colours:
//   npm run build && npx next start -p 3200   (in another terminal)
//   node scripts/gen-footer.cjs
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3200';
const OUT = path.join(__dirname, '../public/assets/art/foot');
const ART = fs.readFileSync(path.join(__dirname, 'art/himalaya.js'), 'utf8').replace('Math.min(1.5, window.devicePixelRatio || 1)', '(window.devicePixelRatio || 1)');
const PALETTES = Object.keys(require('fs').readFileSync(path.join(__dirname, '../lib/palettes.js'), 'utf8').match(/PALETTES = \{([\s\S]*?)\n\};/)[1].match(/^\s*(\w+):/gm).reduce((o, k) => ((o[k.trim().slice(0, -1)] = 1), o), {}));
// wide: the footer is 27.5vw tall, so one shape fits every desktop width; phone: 190px tall
const SIZES = [['', { width: 1600, height: 900 }, 1.5], ['-phone', { width: 420, height: 800 }, 2.5]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const pal of PALETTES) for (const theme of ['light', 'dark']) for (const [suffix, viewport, scale] of SIZES) {
    const ctx = await b.newContext({ viewport, deviceScaleFactor: scale });
    await ctx.addInitScript((t) => localStorage.setItem('au-theme', t), theme);
    const p = await ctx.newPage();
    await p.goto(`${BASE}/?palette=${pal}`, { waitUntil: 'load' });
    await p.evaluate(() => { const w = document.querySelector('.himalaya-wrap'); w.style.background = 'none'; w.innerHTML = '<canvas class="himalaya" width="0" height="0"></canvas>'; w.scrollIntoView(); });
    await p.addScriptTag({ content: ART });
    await p.waitForFunction(() => document.querySelector('canvas.himalaya').width > 0, null, { timeout: 60000 });
    const url = await p.evaluate(() => document.querySelector('canvas.himalaya').toDataURL('image/webp', 0.82));
    const file = path.join(OUT, `${pal}-${theme}${suffix}.webp`);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(path.basename(file), Math.round(fs.statSync(file).size / 1024) + ' KB');
    await ctx.close();
  }
  await b.close();
})();
