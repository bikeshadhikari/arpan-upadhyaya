/* The footer Himalaya, painted in code.
 *
 * A small terrain renderer (one ray per screen column, marching away from the
 * viewer): a ridged-noise massif in the distance, forested foothills in front,
 * lit by a low sun from the left, with snow on gentle high slopes and haze that
 * thickens with distance. Trees are drawn on the nearer hills afterwards.
 * Colours come from the theme's CSS variables. It renders once, when the footer
 * comes near the screen, and again on resize or theme change.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  // value noise, deterministic
  const P = new Uint8Array(512);
  (function () { let s = 7; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; })();
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = P[(P[xi & 255] + yi) & 511], b = P[(P[(xi + 1) & 255] + yi) & 511];
    const c = P[(P[xi & 255] + yi + 1) & 511], d = P[(P[(xi + 1) & 255] + yi + 1) & 511];
    const u = fade(xf), v = fade(yf);
    return (mix(mix(a, b, u), mix(c, d, u), v) / 255) * 2 - 1;
  }
  function fbm(x, y, oct) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
  // ridged multifractal: sharp crests, the look of high mountains
  function ridged(x, y, oct) {
    let s = 0, a = 0.5, f = 1, w = 1;
    for (let i = 0; i < oct; i++) {
      let n = 1 - Math.abs(vnoise(x * f, y * f)); n *= n; n *= w; w = clamp(n * 1.6);
      s += n * a; f *= 2.1; a *= 0.52;
    }
    return s;
  }

  // The landscape. x is across, z is distance from the viewer, both in world units.
  const RIDGES = [[105, 45, 44, 1.7], [190, 60, 62, 5.3], [300, 80, 82, 9.1], [440, 100, 100, 13.4]];
  const PEAKS = [[-0.34, 0.8], [-0.12, 1], [0.1, 0.78], [0.3, 0.92], [0.47, 0.64], [-0.5, 0.6]];
  function height(x, z, span) {
    const u = x / span; // -0.5..0.5 across the far view
    let env = 0.42;
    for (const [px, ph] of PEAKS) env = Math.max(env, ph * Math.exp(-((u - px) * (u - px)) / 0.006));
    const massif = (ridged(x * 0.0036 + 11, z * 0.0036, 6) * 0.8 + 0.2) * env * 470 * smooth(560, 860, z);
    // layered foothill ridges, one behind the other, as seen from the Kathmandu valley
    let hills = 0;
    for (const [zc, wz, hgt, seed] of RIDGES) {
      const prof = (fbm(x * 0.0045 + seed, seed * 3.1, 5) * 0.55 + 0.6) * hgt;
      const d = (z - zc - fbm(x * 0.003, seed, 3) * 40) / wz;
      hills = Math.max(hills, prof * Math.exp(-d * d) + fbm(x * 0.03 + seed, z * 0.03, 3) * 6);
    }
    if (hills > 4) hills += (vnoise(x * 0.4, z * 0.4) * 0.5 + 0.5) * 2.4; // tree canopy roughness
    return massif + hills;
  }

  function cssColours() {
    const cs = getComputedStyle(document.documentElement);
    const rgb = (name, fb) => {
      const v = (cs.getPropertyValue(name) || fb).trim();
      const m = v.match(/^#([0-9a-f]{6})$/i);
      return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)] : [128, 128, 128];
    };
    const dark = document.documentElement.dataset.theme === 'dark';
    return {
      dark,
      haze: rgb('--mist', '#F3E3D3'), sky: rgb('--sky-2', '#F1D6BF'), sun: rgb('--summit-2', '#E6BE9D'),
      snow: rgb('--snow', '#FBF8F2'), shade: rgb('--shade', '#3B3128'),
      m1: rgb('--mt1', '#CDBDA8'), m2: rgb('--mt2', '#AC9A82'), m3: rgb('--mt3', '#7B6B57'), m4: rgb('--mt4', '#2A241D'),
      leaf: rgb('--leaf', '#6E7A58')
    };
  }
  const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

  // Renders in slices of about 10 ms so scrolling stays smooth; resolves when done.
  async function render(canvas, job) {
    const wrap = canvas.parentElement;
    const cssW = wrap.clientWidth, cssH = wrap.clientHeight;
    if (!cssW || !cssH) return;
    const D = Math.min(1.5, window.devicePixelRatio || 1);
    const C = cssColours();

    // terrain at reduced resolution, then scaled up smoothly
    const W = Math.min(960, Math.round(cssW * 0.66)), H = Math.max(60, Math.round(W * cssH / cssW));
    const img = new ImageData(W, H), buf = new Uint32Array(img.data.buffer);
    const zbuf = new Float32Array(W * H).fill(1e9);
    const camH = 50, horizon = H * 0.64, scale = H * 1.5, FAR = 1250;
    const fov = 1.25; // world width at distance z is z * fov
    const span = FAR * fov;
    const ybuf = new Float32Array(W).fill(H);
    const last = new Float32Array(W * 3).fill(-1); // colour drawn last in each column, for smooth spans
    const L = [-0.85, 0.32, -0.42]; { const n = Math.hypot(...L); L[0] /= n; L[1] /= n; L[2] /= n; }
    const row = new Float32Array(W);
    const haze = lerp3(C.haze, C.sky, 0.5);
    let z = 30, dz = 1, t0 = performance.now();
    while (z < FAR) {
      if (performance.now() - t0 > 10) { await new Promise((r) => requestAnimationFrame(r)); if (job.cancelled) return; t0 = performance.now(); }
      const wx = z * fov / W; // world units per column at this distance
      for (let sx = 0; sx < W; sx++) row[sx] = height((sx / W - 0.5) * z * fov, z, span);
      const ez = Math.max(1.2, dz);
      const fog = 1 - Math.exp(-z / 650), airHills = 1 - Math.exp(-z / 420);
      for (let sx = 0; sx < W; sx++) {
        const h = row[sx];
        const sy = horizon - ((h - camH) / z) * scale;
        if (sy >= ybuf[sx]) continue;
        const xw = (sx / W - 0.5) * z * fov, ex = Math.max(1.2, wx);
        const dhdx = (height(xw + ex, z, span) - height(xw - ex, z, span)) / (2 * ex);
        const dhdz = (height(xw, z + ez, span) - h) / ez;
        let nx = -dhdx, ny = 1, nz = -dhdz; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        const lam = clamp(nx * L[0] + ny * L[1] + nz * L[2]);
        const tex = fbm(xw * 0.08, z * 0.08, 2) * 0.5 + 0.5;
        // forest below, bare rock above, snow on the gentler high slopes, blended smoothly
        const lit = smooth(0.05, 0.8, lam);
        const forestBase = lerp3(C.m4, lerp3(C.m3, C.leaf, 0.75), 0.22 + tex * 0.25);
        let col = lerp3(C.m4, lerp3(forestBase, C.sun, 0.06), 0.45 + clamp(lam) * 0.5);
        const rock = lerp3(lerp3(lerp3(C.shade, C.m4, 0.4), lerp3(C.m3, C.m2, 0.6), lit), C.m4, tex * 0.25);
        col = lerp3(col, rock, smooth(135, 185, h));
        const snowLine = 178 + fbm(xw * 0.01, z * 0.01, 3) * 40;
        const snowAmt = smooth(snowLine - 20, snowLine + 20, h) * smooth(0.12, 0.38, ny);
        if (snowAmt > 0) {
          const sl = smooth(0.08, 0.75, lam);
          const cold = lerp3(lerp3(C.shade, C.haze, 0.25), C.snow, C.dark ? 0.28 : 0.48);
          const snow = lerp3(lerp3(cold, C.snow, sl), C.sun, sl * 0.1 * (C.dark ? 0.5 : 1));
          col = lerp3(col, snow, snowAmt);
        }
        // haze: each ridge paler than the one in front, the far range fading toward the sky
        col = lerp3(col, haze, h > 135 ? fog * (C.dark ? 0.45 : 0.5) : airHills * (C.dark ? 0.5 : 0.58));
        const top = Math.max(0, Math.floor(sy)), bot = Math.min(H, Math.ceil(ybuf[sx]));
        const lr = last[sx * 3], has = lr >= 0 && bot - top > 2;
        for (let y = top; y < bot; y++) {
          // long spans fade toward the colour below them instead of one flat block
          const f = has ? (y - top) / (bot - top) : 0;
          const r = has ? mix(col[0], lr, f) : col[0], g = has ? mix(col[1], last[sx * 3 + 1], f) : col[1], b = has ? mix(col[2], last[sx * 3 + 2], f) : col[2];
          buf[y * W + sx] = (255 << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255);
          zbuf[y * W + sx] = z;
        }
        last[sx * 3] = col[0]; last[sx * 3 + 1] = col[1]; last[sx * 3 + 2] = col[2];
        ybuf[sx] = sy;
      }
      z += dz; dz = 0.3 + z * 0.0025;
    }
    // soften the silhouette edge by one pixel of alpha
    for (let sx = 0; sx < W; sx++) { const y = Math.floor(ybuf[sx]); if (y > 0 && y < H) { const f = ybuf[sx] - y; const i = (y - 1) * W + sx; const c = buf[y * W + sx]; buf[i] = (c & 0x00ffffff) | (Math.round((1 - f) * 200) << 24); } }
    if (job.cancelled) return;
    canvas.width = Math.round(cssW * D); canvas.height = Math.round(cssH * D);

    const off = document.createElement('canvas'); off.width = W; off.height = H;
    off.getContext('2d').putImageData(img, 0, 0);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, 0, 0, canvas.width, canvas.height);

    // trees on the nearer hills, drawn far to near where their ground is visible
    const k = canvas.width / W;
    const trees = [];
    let s = 99; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 22000; i++) {
      const z = 60 + Math.pow(R(), 1.1) * 300, u = R() - 0.5;
      const x = u * z * fov, h = height(x, z, span);
      if (h > 130) continue;
      if (fbm(x * 0.02, z * 0.02 + 7, 3) < -0.3) continue; // clearings between the forest
      const sx = (u + 0.5) * W, sy = horizon - ((h - camH) / z) * scale;
      const ix = sx | 0, iy = (sy | 0) - 1;
      if (iy < 0 || iy >= H || ix < 0 || ix >= W) continue;
      if (Math.abs(zbuf[iy * W + ix] - z) > z * 0.08 + 2) continue; // hidden behind a nearer hill
      trees.push({ x: sx * k, y: sy * k, z, conifer: R() < 0.7, r: R() });
    }
    trees.sort((a, b) => b.z - a.z);
    for (const t of trees) {
      const size = (canvas.height * 2.6) / t.z * (0.7 + t.r * 0.6);
      if (size < 1.6) continue;
      const fog = 1 - Math.exp(-t.z / 420);
      const body = lerp3(lerp3(C.m4, C.leaf, 0.2 + t.r * 0.12), lerp3(C.haze, C.sky, 0.5), fog * (C.dark ? 0.5 : 0.58));
      const lit = lerp3(body, C.sun, 0.22);
      const dark = lerp3(body, C.m4, 0.45);
      ctx.save(); ctx.translate(t.x, t.y);
      if (t.conifer) {
        // tiers of drooping branches, lit on the sun side
        const hgt = size * 1.6, wdt = size * 0.42;
        ctx.fillStyle = `rgb(${dark.map(Math.round)})`;
        ctx.beginPath(); ctx.moveTo(0, -hgt);
        for (let j = 1; j <= 5; j++) { const yy = -hgt + (hgt * j) / 5, ww = wdt * (0.25 + 0.75 * j / 5); ctx.lineTo(ww, yy); ctx.lineTo(ww * 0.45, yy - hgt * 0.04); }
        for (let j = 5; j >= 1; j--) { const yy = -hgt + (hgt * j) / 5, ww = wdt * (0.25 + 0.75 * j / 5); ctx.lineTo(-ww * 0.45, yy - hgt * 0.04); ctx.lineTo(-ww, yy); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(${lit.map(Math.round)},.55)`;
        ctx.beginPath(); ctx.moveTo(0, -hgt);
        for (let j = 1; j <= 5; j++) { const yy = -hgt + (hgt * j) / 5, ww = wdt * (0.25 + 0.75 * j / 5); ctx.lineTo(-ww, yy); ctx.lineTo(-ww * 0.2, yy - hgt * 0.03); }
        ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      } else {
        // a rounded broadleaf crown of a few clumps
        const rr = size * 0.42;
        ctx.fillStyle = `rgb(${dark.map(Math.round)})`;
        ctx.fillRect(-rr * 0.08, -rr * 1.1, rr * 0.16, rr * 1.1);
        for (const [cx, cy, cr] of [[0, -1.6, 0.75], [-0.5, -1.25, 0.6], [0.5, -1.2, 0.62], [0, -1.05, 0.6]]) {
          ctx.beginPath(); ctx.arc(cx * rr, cy * rr, cr * rr, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = `rgba(${lit.map(Math.round)},.5)`;
        ctx.beginPath(); ctx.arc(-0.28 * rr, -1.75 * rr, 0.45 * rr, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    // the ground the footer text sits on
    const g = ctx.createLinearGradient(0, canvas.height * 0.82, 0, canvas.height);
    g.addColorStop(0, `rgba(${C.m4.join(',')},0)`); g.addColorStop(1, `rgb(${C.m4.join(',')})`);
    ctx.fillStyle = g; ctx.fillRect(0, canvas.height * 0.82, canvas.width, canvas.height * 0.18);
  }

  function mount(canvas) {
    let seen = false, rt, job = null;
    const paint = () => { if (!seen) return; if (job) job.cancelled = true; job = {}; render(canvas, job); };
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting && !seen) { seen = true; (window.requestIdleCallback || setTimeout)(paint); io.disconnect(); }
    }, { rootMargin: '800px 0px' });
    io.observe(canvas);
    let lastW = 0;
    new ResizeObserver(() => {
      const w = canvas.parentElement.clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w;
      clearTimeout(rt); rt = setTimeout(paint, 150);
    }).observe(canvas.parentElement);
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] });
    addEventListener('pagehide', () => { if (job) job.cancelled = true; canvas.width = canvas.height = 0; });
    addEventListener('pageshow', (e) => { if (e.persisted) paint(); });
    return { redraw: paint };
  }

  window.Himalaya = { mount };
  document.querySelectorAll('canvas.himalaya').forEach(mount);
})();
