// Renders the painted Himalaya art into footer images, one per palette and theme:
// public/assets/art/foot/<palette>-<theme>.webp (3:1, clear sky). These are the
// defaults; any palette's footer image can be replaced in the admin (Settings >
// Appearance). Re-run after changing the art or a palette's colours:
//   npm run build && npx next start -p 3200   (in another terminal)
//   node scripts/gen-footer.cjs
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3200';
const OUT = path.join(__dirname, '../public/assets/art/foot');
const ART = fs.readFileSync(path.join(__dirname, 'art/himalaya.js'), 'utf8').replace('Math.min(1.5, window.devicePixelRatio || 1)', '(window.devicePixelRatio || 1)');
const ONLY = process.argv[2] ? process.argv[2].split(',') : ['earth']; // palettes to paint (the others use photos)
const PALETTES = Object.keys(require('fs').readFileSync(path.join(__dirname, '../lib/palettes.js'), 'utf8').match(/PALETTES = \{([\s\S]*?)\n\};/)[1].match(/^\s*(\w+):/gm).reduce((o, k) => ((o[k.trim().slice(0, -1)] = 1), o), {}));
// painted at 1600 x 440 CSS px (x1.5), then placed on a 3:1 image with clear sky above
const SIZES = [['', { width: 1600, height: 900 }, 1.5]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const pal of PALETTES.filter((x) => ONLY.includes(x))) for (const theme of ['light', 'dark']) for (const [suffix, viewport, scale] of SIZES) {
    const ctx = await b.newContext({ viewport, deviceScaleFactor: scale });
    await ctx.addInitScript((t) => localStorage.setItem('au-theme', t), theme);
    const p = await ctx.newPage();
    await p.goto(`${BASE}/?palette=${pal}`, { waitUntil: 'load' });
    await p.waitForTimeout(1500); // let the page settle, then paint in a box of its own
    await p.evaluate(() => { const w = document.createElement('div'); w.id = 'paintBox'; w.style.cssText = 'position:fixed;left:0;top:0;width:1600px;height:440px;z-index:99'; w.innerHTML = '<canvas class="himalaya" style="display:block;width:100%;height:100%" width="0" height="0"></canvas>'; document.body.append(w); });
    await p.addScriptTag({ content: ART });
    await p.waitForFunction(() => document.querySelector('#paintBox canvas').width > 0, null, { timeout: 60000 });
    const url = await p.evaluate(() => { const a = document.querySelector('#paintBox canvas'), c = document.createElement('canvas'); c.width = a.width; c.height = Math.round(a.width / 3); c.getContext('2d').drawImage(a, 0, c.height - a.height); return c.toDataURL('image/webp', 0.84); });
    const file = path.join(OUT, `${pal}-${theme}${suffix}.webp`);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(path.basename(file), Math.round(fs.statSync(file).size / 1024) + ' KB');
    await ctx.close();
  }
  await b.close();
})();
