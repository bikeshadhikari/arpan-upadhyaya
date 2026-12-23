/* The hero banyan, painted in code so every part can live: leaf clusters sway
   and flutter near the cursor, hanging roots swing, and the cursor is the sun
   (it lights the crown, warms the bark and moves the cast shadows).
   Classic script: defines window.Banyan.mount(canvas, options). */
(function () {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const backOut = (t) => { t = clamp(t); const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  /* ---------- colours ---------- */
  const BARK = { dark: [64, 40, 22], mid: [132, 92, 54], light: [198, 150, 98], high: [236, 200, 146] };
  const LEAF_SHADE = [[30, 52, 20], [52, 84, 28], [78, 112, 36]];
  const LEAF_LIT = [[86, 124, 34], [138, 176, 52], [196, 214, 96]];

  /* ---------- shape of the tree, in units of its width (ground at y = 0, up is negative) ---------- */
  const TOP = (x) => -(0.24 + 0.31 * Math.pow(Math.max(0, 1 - (x / 0.5) ** 2), 0.7));
  const BOTTOM = (x) => -(0.36 - 0.15 * Math.min(1, (x / 0.5) ** 2));
  const CROWN = { x: 0, y: -0.4 };
  // On load the tree grows in stages: generation 1 alone, then 2, then 3.
  // A side generation starts as a limb reaching out; its trunk then grows down
  // to the ground, the way a banyan's aerial root becomes a new trunk.
  const STAGE = { [-1]: 3.3, [1]: 6.1 }; // start times in seconds
  const STAGE_LEN = 2.6;
  const leafTime = (side, x, y, rd) => side
    ? STAGE[side] + 0.35 + Math.hypot(x - 0.18 * side, y + 0.42) * 1.6 + rd * 0.35
    : 1.2 + Math.hypot(x, y + 0.28) * 1.5 + rd * 0.35;

  function bez(p0, p1, p2, p3, w0, w1, n = 24) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push({
        x: u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        y: u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        w: lerp(w0, w1, Math.pow(t, 0.8))
      });
    }
    return out;
  }

  function design(seed) {
    const R = rng(seed);
    const tubes = [], roots = [], tips = [], hang = [], trunks = [];
    const tube = (pts, z = 1, side = 0) => {
      // trunks flare out where they meet the ground
      if (z === 2) pts.forEach((p, i) => { p.w *= 1 + 0.85 * Math.pow(1 - i / (pts.length - 1), 5); });
      tubes.push({ pts, z, side }); return pts;
    };
    const sideOf = (x, edge) => (Math.abs(x) > edge ? Math.sign(x) : 0);

    // Generation 1: a braided centre trunk of several stems.
    const stems = 6;
    for (let i = 0; i < stems; i++) {
      const f = i / (stems - 1) - 0.5, x0 = f * 0.15, top = -0.34 - R() * 0.08, xe = f * 0.22 + (R() - 0.5) * 0.03;
      tube(bez([x0, 0.006], [x0 * 0.5 + (R() - 0.5) * 0.02, -0.1], [x0 * 0.1 + (R() - 0.5) * 0.02, -0.22], [xe, top], 0.05 - Math.abs(f) * 0.016, 0.014), 2);
    }
    trunks.push({ x: 0, gen: 1, side: 0 });

    // Generations 2 and 3: side trunks joined to the centre by great arching limbs.
    [-1, 1].forEach((g) => {
      const sx = 0.29 * g;
      tube(bez([sx, 0.006], [sx + 0.012 * g, -0.08], [sx - 0.008 * g, -0.18], [sx + 0.01 * g, -0.31], 0.056, 0.022), 2, g);
      tube(bez([sx - 0.016 * g, 0.004], [sx - 0.012 * g, -0.1], [sx + 0.004 * g, -0.2], [sx + 0.05 * g, -0.33], 0.028, 0.012), 2, g);
      tube(bez([0.015 * g, -0.27], [0.09 * g, -0.37], [0.23 * g, -0.37], [sx, -0.25], 0.044, 0.03), 1, g);
      tube(bez([0.01 * g, -0.29], [0.06 * g, -0.36], [0.12 * g, -0.4], [0.17 * g, -0.44], 0.03, 0.016), 1);
      tube(bez([0.17 * g, -0.355], [0.2 * g, -0.41], [0.23 * g, -0.45], [0.26 * g, -0.48], 0.022, 0.012), 1, g);
      tube(bez([sx, -0.25], [sx + 0.06 * g, -0.29], [sx + 0.11 * g, -0.3], [sx + 0.17 * g, -0.29], 0.024, 0.012), 1, g);
      tube(bez([sx, -0.25], [sx + 0.02 * g, -0.32], [sx + 0.04 * g, -0.37], [sx + 0.06 * g, -0.42], 0.022, 0.012), 1, g);
      trunks.push({ x: sx, gen: g < 0 ? 2 : 3, side: g });
    });
    tube(bez([0, -0.27], [0.01, -0.34], [-0.01, -0.4], [0.01, -0.47], 0.04, 0.02), 1);

    // Recursive crown branches from the limb ends.
    function grow(x, y, ang, len, w, d, side) {
      ang = clamp(ang, -Math.PI * 0.94, -Math.PI * 0.06);
      let ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
      if (ey > BOTTOM(ex) + 0.02) ey = BOTTOM(ex) + 0.02;
      if (ey < TOP(ex) + 0.03) { ey = TOP(ex) + 0.03; }
      if (Math.abs(ex) > 0.49) ex = 0.49 * Math.sign(ex);
      const nx = -(ey - y), ny = ex - x, bend = (R() - 0.5) * 0.35;
      const mx = (x + ex) / 2 + nx * bend, my = (y + ey) / 2 + ny * bend;
      tube(bez([x, y], [mx, my], [mx, my], [ex, ey], w, w * 0.7, 10), 0, side || sideOf(ex, 0.33));
      if (d >= 4 || w < 0.0035) { tips.push({ x: ex, y: ey, side: side || sideOf(ex, 0.33) }); return; }
      const n = R() < 0.4 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        let a = ang + (i - (n - 1) / 2) * (0.6 + R() * 0.25) + (R() - 0.5) * 0.3;
        a = lerp(a, -Math.PI / 2, 0.1);
        if (ey < TOP(ex) + 0.08) a = lerp(a, Math.cos(ang) < 0 ? -Math.PI * 0.95 : -0.05, 0.45);
        grow(ex, ey, a, len * (0.7 + R() * 0.12), w * 0.66, d + 1, side);
      }
    }
    tubes.slice().forEach((t) => {
      if (t.z !== 1) return;
      const a = t.pts[t.pts.length - 1], b = t.pts[t.pts.length - 4];
      const ang = Math.atan2(a.y - b.y, a.x - b.x);
      const up = Math.cos(ang) < 0 ? -Math.PI * 0.7 : -Math.PI * 0.3;
      grow(a.x, a.y, lerp(ang, up, 0.6), 0.075, a.w * 0.9, 1, t.side);
      if (R() < 0.8) grow(a.x, a.y, lerp(ang, -Math.PI / 2, 0.5) + (R() - 0.5) * 0.6, 0.06, a.w * 0.7, 2, t.side);
    });

    // Buttress roots flowing out over the ground.
    const rootFan = (cx, n, spread, w) => {
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, reach = (0.35 + R() * 0.65) * spread * side;
        const x0 = cx + side * (0.006 + R() * 0.02), x1 = cx + reach;
        const pts = bez([x0, -0.03 - R() * 0.02], [x0 + reach * 0.12, -0.012], [x0 + reach * 0.55, 0.002], [x1, 0.008 + R() * 0.006], w * (0.6 + R() * 0.5), 0.0025, 18);
        pts.side = sideOf(cx, 0.1); roots.push(pts);
      }
    };
    rootFan(0, 14, 0.24, 0.04);
    rootFan(-0.29, 8, 0.11, 0.028);
    rootFan(0.29, 8, 0.11, 0.028);

    // Leaf clusters fill the crown shell, denser and brighter at the top.
    const clusters = [];
    for (let tries = 0; clusters.length < 250 && tries < 5000; tries++) {
      const x = (R() * 2 - 1) * 0.5, top = TOP(x), bot = BOTTOM(x);
      if (bot <= top) continue;
      const u = Math.pow(R(), 0.8), y = lerp(top + 0.015, bot, u);
      const f = 1 - u; // 1 at the top surface
      clusters.push({
        x, y, f, r: 0.042 + R() * 0.024, side: sideOf(x, 0.3), rd: R(),
        sprite: (R() * 1e6) | 0, ph: R() * TAU, front: f > 0.35 || R() > 0.5
      });
    }
    // A few low sprays at the crown's edges, as in a real banyan.
    for (let i = 0; i < 24; i++) {
      const g = i % 2 ? 1 : -1, x = g * (0.36 + R() * 0.14), y = BOTTOM(x) + R() * 0.04;
      clusters.push({ x, y, f: 0.2, r: 0.036 + R() * 0.016, side: sideOf(x, 0.3), rd: R(), sprite: (R() * 1e6) | 0, ph: R() * TAU, front: true });
    }
    clusters.forEach((c) => { c.at = leafTime(c.side, c.x, c.y, c.rd); });
    clusters.sort((a, b) => a.f - b.f);

    // Twigs to the front clusters, from the nearest branch tip.
    clusters.forEach((c) => {
      if (!c.front || c.f > 0.85) return;
      let best = null, bd = 1e9;
      tips.forEach((t) => { const d = (t.x - c.x) ** 2 + (t.y - c.y) ** 2; if (d < bd) { bd = d; best = t; } });
      if (best && bd < 0.012) tube(bez([best.x, best.y], [best.x, (best.y + c.y) / 2], [(best.x + c.x) / 2, c.y], [c.x, c.y + c.r * 0.3], 0.004, 0.0018, 8), 0, c.side || best.side);
    });

    // Aerial roots hanging from the limbs; some reach the ground.
    for (let i = 0; i < 46; i++) {
      const x = (R() * 2 - 1) * 0.42;
      if (Math.abs(x) < 0.04 || Math.abs(Math.abs(x) - 0.29) < 0.025) continue;
      const y = BOTTOM(x) + 0.03 + R() * 0.05;
      const toGround = R() < 0.18;
      hang.push({ side: sideOf(x, 0.12), x, y, len: toGround ? -y : -y * (0.2 + R() * 0.55), w: 0.0008 + R() * 0.0012, ph: R() * TAU, ground: toGround, at: (sideOf(x, 0.12) ? STAGE[sideOf(x, 0.12)] + 1.3 : 2.4) + R() * 1.2, a: 0.45 + R() * 0.45, wave: 0.004 + R() * 0.006 });
    }

    // Ground details.
    const tufts = [], stones = [];
    for (let i = 0; i < 46; i++) {
      const near = R() < 0.5 ? [0, -0.29, 0.29][(R() * 3) | 0] + (R() - 0.5) * 0.18 : (R() * 2 - 1) * 0.5;
      tufts.push({ side: sideOf(near, 0.2), x: near, n: 4 + ((R() * 6) | 0), h: 0.008 + R() * (R() < 0.15 ? 0.03 : 0.014), fern: R() < 0.12, ph: R() * TAU });
    }
    for (let i = 0; i < 16; i++) stones.push({ x: (R() * 2 - 1) * 0.46, r: 0.003 + R() * 0.004 });

    return { tubes, roots, tips, clusters, hang, tufts, stones, trunks, seed };
  }

  /* ---------- painting helpers ---------- */
  const L3 = (() => { const v = [-0.5, -0.65, 0.58], m = Math.hypot(...v); return v.map((a) => a / m); })();

  function paintTube(ctx, pts, R, k, groundY = Infinity, startCap = true) {
    // pts in px: {x, y, w}. Shaded as a cylinder lit from the upper left, then bark fibres.
    const n = pts.length; if (n < 2) return;
    const N = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
      return { x: -dy / m, y: dx / m };
    });
    const outline = () => {
      ctx.beginPath();
      pts.forEach((p, i) => { const q = N[i]; i ? ctx.lineTo(p.x + q.x * p.w / 2, p.y + q.y * p.w / 2) : ctx.moveTo(p.x + q.x * p.w / 2, p.y + q.y * p.w / 2); });
      for (let i = n - 1; i >= 0; i--) { const p = pts[i], q = N[i]; ctx.lineTo(p.x - q.x * p.w / 2, p.y - q.y * p.w / 2); }
      ctx.closePath();
    };
    // round, shaded caps, so joints never show gaps or flat discs
    (startCap ? [pts[0], pts[n - 1]] : [pts[n - 1]]).forEach((p) => {
      if (p.y >= groundY) return;
      const r = p.w / 2, g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, 0, p.x, p.y, r);
      g.addColorStop(0, rgb(mix(BARK.mid, BARK.light, 0.45))); g.addColorStop(0.7, rgb(BARK.mid)); g.addColorStop(1, rgb(mix(BARK.mid, BARK.dark, 0.6)));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    });
    outline(); ctx.fillStyle = rgb(BARK.mid); ctx.fill();
    const maxW = Math.max(...pts.map((p) => p.w));
    ctx.save(); outline(); ctx.clip();
    const bands = maxW > 6 * k ? 9 : maxW > 2.5 * k ? 5 : 3;
    ctx.lineCap = 'round';
    for (let b = 0; b < bands; b++) {
      const f = (b + 0.5) / bands - 0.5, s = f * 2, c = Math.sqrt(Math.max(0, 1 - s * s));
      for (let i = 1; i < n; i++) {
        const p = pts[i - 1], q = pts[i], nn = N[i];
        const lam = clamp(s * (nn.x * L3[0] + nn.y * L3[1]) + c * L3[2]);
        const edge = Math.pow(Math.abs(s), 3);
        let col = lam < 0.5 ? mix(BARK.dark, BARK.mid, lam * 2) : mix(BARK.mid, BARK.light, (lam - 0.5) * 2);
        if (lam > 0.85) col = mix(col, BARK.high, (lam - 0.85) / 0.15 * 0.6);
        col = mix(col, BARK.dark, edge * 0.55);
        ctx.strokeStyle = rgb(col);
        ctx.lineWidth = (p.w / bands) * 1.5 + 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x + N[i - 1].x * f * p.w, p.y + N[i - 1].y * f * p.w);
        ctx.lineTo(q.x + nn.x * f * q.w, q.y + nn.y * f * q.w);
        ctx.stroke();
      }
    }
    // bark fibres: long, wandering, mostly along the grain
    if (maxW > 3 * k) {
      const count = Math.min(70, Math.round(maxW / k * 1.4));
      for (let j = 0; j < count; j++) {
        let f = (R() - 0.5) * 0.95; const ph = R() * TAU, amp = 0.03 + R() * 0.08;
        const i0 = (R() * n * 0.6) | 0, i1 = Math.min(n - 1, i0 + 3 + ((R() * n) | 0));
        const dark = R() < 0.62;
        ctx.strokeStyle = dark ? `rgba(52,30,14,${0.22 + R() * 0.25})` : `rgba(245,214,160,${0.12 + R() * 0.2})`;
        ctx.lineWidth = (0.5 + R() * 1.1) * k;
        ctx.beginPath();
        for (let i = i0; i <= i1; i++) {
          const p = pts[i], q = N[i], g = f + Math.sin(i * 0.5 + ph) * amp;
          const X = p.x + q.x * g * p.w, Y = p.y + q.y * g * p.w;
          i === i0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function paintLeaf(ctx, x, y, ang, L, col, k) {
    const w = L * 0.44;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const path = () => {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(L * 0.22, -w * 0.62, L * 0.68, -w * 0.62, L, 0);
      ctx.bezierCurveTo(L * 0.68, w * 0.62, L * 0.22, w * 0.62, 0, 0);
    };
    ctx.translate(0.6 * k, 1.2 * k); path(); ctx.fillStyle = 'rgba(18,30,8,.28)'; ctx.fill(); ctx.translate(-0.6 * k, -1.2 * k);
    const lg = ctx.createLinearGradient(0, 0, L, 0);
    lg.addColorStop(0, rgb(mix(col, [16, 30, 8], 0.22))); lg.addColorStop(0.6, rgb(col)); lg.addColorStop(1, rgb(mix(col, [250, 250, 190], 0.12)));
    path(); ctx.fillStyle = lg; ctx.fill();
    ctx.beginPath(); ctx.moveTo(L * 0.15, -w * 0.12); ctx.bezierCurveTo(L * 0.35, -w * 0.42, L * 0.62, -w * 0.4, L * 0.82, -w * 0.12);
    ctx.strokeStyle = 'rgba(255,255,220,.16)'; ctx.lineWidth = w * 0.22; ctx.lineCap = 'round'; ctx.stroke();
    // the far half of the leaf, folded slightly away from the light
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(L * 0.22, w * 0.62, L * 0.68, w * 0.62, L, 0); ctx.closePath();
    ctx.fillStyle = rgb(mix(col, [20, 36, 10], 0.28)); ctx.fill();
    ctx.strokeStyle = rgb(mix(col, [255, 250, 200], 0.35), 0.6); ctx.lineWidth = 0.6 * k;
    ctx.beginPath(); ctx.moveTo(-L * 0.12, 0); ctx.lineTo(L * 0.92, 0); ctx.stroke();
    ctx.restore();
  }

  // One cluster of leaves, painted twice with the same layout: in shade, and in sunlight.
  function clusterSprites(seed, R0, k) {
    const R = rng(seed % 2147483646 + 1), size = Math.ceil(R0 * 2.6);
    const leaves = [], n = 16 + ((R() * 9) | 0);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, d = R0 * Math.sqrt(R()) * 0.78;
      const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.78;
      const out = Math.atan2(y - R0 * 0.3, x);
      leaves.push({ x, y, ang: lerp(out, -Math.PI / 2, 0.25) + (R() - 0.5) * 1.1, L: R0 * (0.42 + R() * 0.22), v: clamp(0.55 - (y / R0) * 0.45 + (R() - 0.5) * 0.35) });
    }
    leaves.sort((a, b) => b.y - a.y);
    const paint = (pal) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'); g.translate(size / 2, size / 2);
      leaves.forEach((l) => {
        const col = l.v < 0.5 ? mix(pal[0], pal[1], l.v * 2) : mix(pal[1], pal[2], (l.v - 0.5) * 2);
        paintLeaf(g, l.x - Math.cos(l.ang) * l.L * 0.3, l.y - Math.sin(l.ang) * l.L * 0.3, l.ang, l.L, col, k);
      });
      return c;
    };
    // Six light levels, from full shade to full sun, so each cluster is drawn once per frame.
    const shade = paint(LEAF_SHADE), lit = paint(LEAF_LIT), levels = [];
    for (let j = 0; j < LEVELS; j++) {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'); g.drawImage(shade, 0, 0);
      g.globalAlpha = j / (LEVELS - 1); g.drawImage(lit, 0, 0); levels.push(c);
    }
    return { levels, size };
  }

  const LEVELS = 6;

  /* ---------- the live scene ---------- */
  function mount(canvas, opts = {}) {
    const hero = opts.hero || canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const reduced = !!opts.reduced;
    const tree = design(opts.seed || 11);
    const buf = { width: 0, height: 0 }; // the tree's rectangle on the canvas
    const shadow = document.createElement('canvas'), sx = shadow.getContext('2d');
    // a small warm glow on the wall where the cursor is
    const glow = document.createElement('div'); glow.className = 'hero-sun'; glow.setAttribute('aria-hidden', 'true');
    canvas.before(glow);
    let W = 0, H = 0, D = 1, S = 0, X0 = 0, G0 = 0, BX = 0, BY = 0, mobile = false;
    let wood = null, woods = {}, ground = null, sprites = [], running = true, t0 = performance.now(), XB = 0, lastT = 0, lastShift = 0;
    // m: the cursor, and the small spotlight it carries (a: 0 off, 1 on). sun: the daylight, drifting on its own.
    const m = { x: 0.8, y: 0.15, tx: 0.8, ty: 0.15, vx: 0, gust: 0, last: 0, px: -9999, py: -9999, a: 0, on: 0, off: 0 };
    const sun = { x: 0.72, y: 0.12 };
    const isDark = () => document.documentElement.dataset.theme === 'dark';

    // Generations 2 and 3 can be taken away (and brought back) from a button beside their trunk.
    const gens = {};
    const live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite'); hero.append(live);
    [[-1, 2], [1, 3]].forEach(([side, n]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'gen-btn'; b.dataset.gen = n;
      const g = gens[side] = { n, on: true, a: 1, btn: b, until: 0 };
      const label = () => { b.textContent = g.on ? `Remove generation ${n}` : `Bring back generation ${n}`; };
      label();
      b.addEventListener('click', () => {
        g.on = !g.on; label(); g.until = performance.now() + 2200; if (typeof wake === 'function') wake();
        live.textContent = g.on ? `Generation ${n} is back.` : `Generation ${n} removed. The tree is smaller.`;
        if (reduced) { g.a = g.on ? 1 : 0; requestAnimationFrame(frame); }
      });
      b.addEventListener('focus', () => { g.until = Infinity; place(); b.classList.add('show'); });
      b.addEventListener('blur', () => { g.until = performance.now() + 1200; });
      hero.append(b);
    });
    const ga = (side) => (side ? gens[side].a : 1);
    function place() {
      [-1, 1].forEach((side) => {
        const g = gens[side];
        g.btn.style.transform = `translate(${X0 + 0.29 * side * S}px,${G0 - 0.17 * S}px) translate(-50%,-50%)`;
      });
    }
    function nearTrunk(px, py) {
      const u = (px - X0) / S, v = (py - G0) / S;
      [-1, 1].forEach((side) => {
        if (Math.abs(u - 0.29 * side) < 0.09 && v > -0.36 && v < 0.08) gens[side].until = Math.max(gens[side].until, performance.now() + 1400);
      });
    }

    const P = (x, y) => [(X0 + x * S) * D - BX, (G0 + y * S) * D - BY]; // tree units -> buffer px

    function layout() {
      mobile = opts.isMobile ? opts.isMobile() : innerWidth <= 900;
      const r = hero.getBoundingClientRect();
      let need = 0, copyBottom = 0;
      if (mobile) {
        G0 = H * 0.955; X0 = W / 2;
        copyBottom = (opts.copyBottom ? opts.copyBottom() : 0) - r.top;
        S = Math.min(W * 0.84, (G0 - copyBottom - 64) / 0.56);
        S = Math.max(S, Math.min(W * 0.84, 260));
      } else {
        G0 = H * 0.83; X0 = W * 0.695;
        // the fixed header's room, measured from the hero's top on the page (the page may open scrolled down)
        need = (opts.ceiling ? opts.ceiling() : 80) - (r.top + scrollY);
        S = Math.max(160, Math.min(W * 0.53, (W - X0 - 16) / 0.53, (G0 - need) / 0.56));
      }
      return { top: G0 - 0.56 * S, copyBottom, need };
    }

    // The tree's paint is made in slices of a few milliseconds between frames, so the page never
    // freezes while it loads: the ground and the first trunk first, then the leaves, then the other two.
    let job = null, ready = false, built = '';
    function* prerender() {
      const k = D * S / 900; // stroke scale relative to a 900px-wide tree
      const pw = Math.ceil(1.14 * S * D), ph = Math.ceil(0.64 * S * D);
      const ox = 0.57 * S * D, oy = 0.6 * S * D; // origin inside the layer
      const toPx = (pts) => pts.map((p) => ({ x: ox + p.x * S * D, y: oy + p.y * S * D, w: Math.max(0.7 * D, p.w * S * D) }));
      const R = rng(tree.seed * 7 + 3);

      // ground: a low mound of earth with grass, ferns and stones
      ground = document.createElement('canvas'); ground.width = pw; ground.height = ph;
      let g = ground.getContext('2d');
      const gy = oy;
      let grd = g.createRadialGradient(ox, gy, 0, ox, gy, 0.56 * S * D);
      grd.addColorStop(0, 'rgba(40,26,12,.26)'); grd.addColorStop(0.7, 'rgba(40,26,12,.1)'); grd.addColorStop(1, 'rgba(40,26,12,0)');
      g.save(); g.translate(0, gy); g.scale(1, 0.07); g.fillStyle = grd; g.beginPath(); g.arc(ox, 0, 0.58 * S * D, 0, TAU); g.fill(); g.restore();
      g.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = -0.5 + i / 80, y = -0.003 - 0.028 * Math.pow(Math.max(0, 1 - (x / 0.5) ** 2), 1.6) + (R() - 0.5) * 0.003;
        const [X, Y] = [ox + x * S * D, gy + y * S * D];
        i ? g.lineTo(X, Y) : g.moveTo(X, Y);
      }
      for (let i = 80; i >= 0; i--) { const x = -0.5 + i / 80; g.lineTo(ox + x * S * D, gy + (0.012 * Math.pow(1 - (x / 0.5) ** 2, 1.2)) * S * D); }
      g.closePath();
      grd = g.createLinearGradient(0, gy - 0.02 * S * D, 0, gy + 0.014 * S * D);
      grd.addColorStop(0, '#93763f'); grd.addColorStop(0.3, '#7d5e36'); grd.addColorStop(1, '#5e432a');
      g.fillStyle = grd; g.fill();
      // feather the mound's ends into the page
      g.save(); g.globalCompositeOperation = 'destination-out';
      [[-1, ox - 0.5 * S * D], [1, ox + 0.5 * S * D]].forEach(([d, e]) => {
        const f = g.createLinearGradient(e, 0, e - d * 0.16 * S * D, 0);
        f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = f; g.fillRect(d < 0 ? e - 0.02 * S * D : e - 0.16 * S * D, gy - 0.05 * S * D, 0.18 * S * D, 0.08 * S * D);
      });
      g.restore();
      for (let i = 0; i < 260; i++) { // soil grain and moss
        const x = (R() * 2 - 1) * 0.48, y = -0.012 * (1 - (x / 0.5) ** 2) + R() * 0.014;
        g.fillStyle = R() < 0.35 ? `rgba(92,120,40,${0.25 + R() * 0.3})` : `rgba(${R() < 0.5 ? '40,26,14' : '160,128,86'},${0.2 + R() * 0.3})`;
        g.beginPath(); g.arc(ox + x * S * D, gy + y * S * D, (0.6 + R() * 1.4) * k * 1.4, 0, TAU); g.fill();
      }
      tree.stones.forEach((s) => {
        const X = ox + s.x * S * D, Y = gy - 0.002 * S * D, r = s.r * S * D;
        g.fillStyle = '#8d8576'; g.beginPath(); g.ellipse(X, Y, r, r * 0.65, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,250,235,.35)'; g.beginPath(); g.ellipse(X - r * 0.3, Y - r * 0.25, r * 0.45, r * 0.25, 0, 0, TAU); g.fill();
      });
      yield;

      // wood: roots, trunks, limbs and twigs, one layer per generation so each can leave on its own
      const gl = oy - 0.012 * S * D;
      woods = {}; wood = { ox, oy, width: pw, height: ph }; woodAll = null;
      sprites = new Array(tree.clusters.length); sprites.R0 = 0.06 * S * D;
      // Each layer is painted out of sight and shown only when it is whole.
      function* woodLayer(side) {
      const layer = document.createElement('canvas'); layer.width = pw; layer.height = ph;
      const w = layer.getContext('2d'), R = rng(tree.seed * 7 + 3 + (side + 2) * 101);
      const mine = (o) => (o.side || 0) === side;
      for (const z of [0, 1]) for (const t of tree.tubes) if (t.z === z && mine(t)) { paintTube(w, toPx(t.pts), R, k, gl); yield; }
      for (const r of tree.roots) if (mine(r)) { paintTube(w, toPx(r), R, k, gl, false); yield; } // roots emerge from under the trunks
      for (const t of tree.tubes) if (t.z === 2 && mine(t)) { paintTube(w, toPx(t.pts), R, k, gl); yield; }
      // grass and ferns in front of the roots
      tree.tufts.filter(mine).forEach((tf) => {
        const X = ox + tf.x * S * D, Y = gy - 0.004 * S * D;
        for (let i = 0; i < tf.n * (tf.fern ? 2 : 1); i++) {
          const a = -Math.PI / 2 + (i / (tf.n * (tf.fern ? 2 : 1) - 1 || 1) - 0.5) * (tf.fern ? 2.4 : 1.4) + (R() - 0.5) * 0.3;
          const len = tf.h * S * D * (0.6 + R() * 0.6);
          w.strokeStyle = rgb(mix([60, 92, 28], [150, 182, 70], R()), 0.9);
          w.lineWidth = (tf.fern ? 1.6 : 1.1) * k * 1.3; w.lineCap = 'round';
          w.beginPath(); w.moveTo(X, Y);
          w.quadraticCurveTo(X + Math.cos(a) * len * 0.5, Y + Math.sin(a) * len * 0.7, X + Math.cos(a) * len, Y + Math.sin(a) * len * (tf.fern ? 0.75 : 1));
          w.stroke();
          if (tf.fern) for (let j = 1; j < 6; j++) {
            const t = j / 6, px = X + Math.cos(a) * len * t, py = Y + Math.sin(a) * len * t * 0.8, l = len * 0.18 * (1 - t * 0.6);
            w.lineWidth = 0.9 * k * 1.3;
            w.beginPath(); w.moveTo(px, py); w.lineTo(px + Math.cos(a - 1.1) * l, py + Math.sin(a - 1.1) * l); w.moveTo(px, py); w.lineTo(px + Math.cos(a + 1.1) * l, py + Math.sin(a + 1.1) * l); w.stroke();
          }
        }
      });
      woods[side] = layer;
      }
      yield* woodLayer(0);
      ready = true; yield; // the scene can start: the first trunk grows while the rest is made

      // leaf cluster sprites, twelve designs shared by all the clusters
      for (let id = 0; id < 12; id++) {
        const sp = clusterSprites(id * 9973 + tree.seed, sprites.R0, k);
        tree.clusters.forEach((c, i) => { if (c.sprite % 12 === id) sprites[i] = sp; });
        yield;
      }
      yield* woodLayer(-1);
      yield* woodLayer(1);
    }
    // Work through the job until the time is up.
    function pump(ms) {
      const end = performance.now() + ms;
      while (job && performance.now() < end) if (job.next().done) job = null;
    }

    function size() {
      D = Math.min(devicePixelRatio || 1, 1.5); // sharper is not visible here, and costs memory
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = W * D; canvas.height = H * D;
      shadow.width = Math.max(1, (W / 10) | 0); shadow.height = Math.max(1, (H / 10) | 0);
      const L = layout();
      // Moving the tree costs nothing; only a new size or resolution needs new paint.
      const key = S.toFixed(2) + '@' + D;
      if (key !== built || !wood) {
        built = key; ready = false; job = prerender(); pump(12);
      }
      XB = X0; X0 = XB + lastShift;
      buf.width = Math.ceil(1.24 * S * D); buf.height = Math.ceil(0.74 * S * D);
      BX = Math.round((X0 - 0.62 * S) * D); BY = Math.round((G0 - 0.66 * S) * D);
      place();
      if (opts.onLayout) opts.onLayout({ x: X0, top: L.top, mobile, copyBottom: L.copyBottom, need: L.need });
    }

    function wind(t) { return Math.sin(t * 0.55) * 0.6 + Math.sin(t * 1.6 + 1) * 0.22 + Math.sin(t * 0.21) * 0.3 + m.gust; }

    let lastDraw = 0, woodAll = null, sleeping = false, force = false;
    const wake = () => { if (sleeping && running) { sleeping = false; requestAnimationFrame(frame); } };
    // cost: how much longer than a normal frame the browser takes after the tree is drawn (most of
    // the work happens after the script, when the drawing is turned into pixels)
    let started = false, cost = 0, scrolled = 0, drew = false, prevNow = 0;
    addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
    function frame(now) {
      if (drew && prevNow) cost = cost * 0.75 + Math.max(0, now - prevNow - 17) * 0.25;
      drew = false; prevNow = now;
      if (job) pump(ready ? 7 : 14);
      if (!ready) { if (running) requestAnimationFrame(frame); return; }
      if (!started) { started = true; t0 = now; lastT = now; m.last = Math.max(m.last, now); }
      if (job) force = true; // keep turning frames until all the paint is made
      // The growth and the sway need no more than 30 frames a second (15 when idle); only a moving
      // spotlight gets every frame. With nobody moving the pointer for a while, the tree rests.
      if (!reduced) {
        const busy = now < gens[-1].until || now < gens[1].until || (gens[-1].a % 1) || (gens[1].a % 1) || Math.abs(m.a - m.on) > 0.01;
        if (now - t0 > 9000 && !busy && !force && now - Math.max(m.last, t0 + 9000) > 15000) { sleeping = true; return; }
        let gap = m.a && now - m.last < 800 ? 0 : now - m.last > 5000 && !busy && now - t0 > 9000 ? 66 : 33;
        // On a slow machine, the tree takes at most about half of the time, and steps back while the page scrolls.
        gap = Math.max(gap, cost * 2.2, now - scrolled < 250 ? Math.max(100, cost * 6) : 0);
        if (now - lastDraw < gap - 4) { if (running) requestAnimationFrame(frame); return; }
      }
      lastDraw = now; const once = force; force = false;
      const t = reduced ? 60 : (now - t0) / 1000, dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      // generations leaving or returning, and the smaller tree settling back to the centre
      [-1, 1].forEach((side) => {
        const g = gens[side], to = g.on ? 1 : 0;
        if (!reduced) g.a = g.a < to ? Math.min(to, g.a + dt / 1.6) : Math.max(to, g.a - dt / 1.6);
        const show = now < g.until;
        if (show !== g.btn.classList.contains('show')) { if (show) place(); g.btn.classList.toggle('show', show); }
      });
      const grown = (side) => (reduced ? 1 : clamp((t - STAGE[side]) / STAGE_LEN));
      const away = (side) => 1 - easeInOut(Math.min(gens[side].a, clamp(grown(side) * 2.2)));
      const shift = S * 0.1 * (away(1) - away(-1));
      if (Math.abs(shift - lastShift) > 0.01 || X0 !== XB + shift) {
        lastShift = shift; X0 = XB + shift; BX = Math.round((X0 - 0.62 * S) * D); place();
        if (opts.onShift) opts.onShift(X0);
      }
      // how far each leaf cluster has gone: leaves fall first, the wood fades after
      const gone = (c) => (c.side ? clamp((1 - gens[c.side].a) * 1.7 - c.rd * 0.7) : 0);
      // the daylight drifts slowly over the crown; the spotlight follows the cursor and fades when it goes
      sun.x = 0.7 + Math.sin(t * 0.17) * 0.1; sun.y = 0.12 + Math.cos(t * 0.13) * 0.05;
      if (m.off && now > m.off) { m.on = 0; m.off = 0; }
      const ox = m.x;
      m.x += (m.tx - m.x) * 0.16; m.y += (m.ty - m.y) * 0.16;
      m.a += (m.on - m.a) * (reduced ? 1 : 0.12); if (Math.abs(m.on - m.a) < 0.01) m.a = m.on;
      m.vx = m.x - ox; m.gust = m.gust * 0.96 + m.vx * 9;
      const dark = isDark(), lx = m.x * W * D, ly = m.y * H * D;
      const w0 = reduced ? 0 : wind(t);

      ctx.clearRect(0, 0, W * D, H * D);
      glow.style.transform = `translate(${m.x * W}px,${m.y * H}px)`; glow.style.opacity = m.a.toFixed(3);
      let g;

      const grow = reduced ? 1 : easeOut((t - 0.15) / 1.9);
      const crownIn = reduced ? 1 : clamp((t - 1.3) / 2.2);

      // leaf shadows cast on the wall behind, falling away from the light
      const cx = X0 + CROWN.x * S, cy = G0 + CROWN.y * S;
      const dx = (cx - sun.x * W) * 0.22, dy = (cy - sun.y * H) * 0.12 + S * 0.03;
      sx.clearRect(0, 0, shadow.width, shadow.height);
      sx.fillStyle = '#000';
      const q = shadow.width / W;
      tree.clusters.forEach((c, i) => {
        const a = clamp((t - c.at) / 0.6) * (1 - gone(c)); if (a <= 0) return;
        const sw = Math.sin(t * 1.1 + c.ph) * 0.004 + w0 * 0.006;
        sx.globalAlpha = a; sx.beginPath();
        sx.arc((X0 + (c.x + sw) * S * 1.06 + dx) * q, (G0 + c.y * S * 1.03 + dy) * q, c.r * S * 0.42 * q, 0, TAU); sx.fill();
      });
      sx.globalAlpha = grow; sx.lineCap = 'round';
      tree.trunks.forEach((tr) => { sx.globalAlpha = (tr.side ? easeOut(grown(tr.side) * 1.5 - 0.5) : grow) * ga(tr.side); sx.lineWidth = S * 0.035 * q; sx.beginPath(); sx.moveTo((X0 + tr.x * S + dx * 0.4) * q, G0 * q); sx.lineTo((X0 + tr.x * S + dx * 0.8) * q, (G0 - 0.26 * S + dy * 0.6) * q); sx.stroke(); });
      sx.globalAlpha = 1;
      ctx.save();
      ctx.globalAlpha = (dark ? 0.28 : 0.075) * crownIn;
      ctx.imageSmoothingQuality = 'high';
      { // only the part of the wall around the tree
        const x0 = Math.max(0, X0 - 0.85 * S), y0 = Math.max(0, G0 - 0.85 * S), x1 = Math.min(W, X0 + 0.75 * S), y1 = Math.min(H, G0 + 0.06 * S);
        if (x1 > x0 && y1 > y0) ctx.drawImage(shadow, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, x0 * D, y0 * D, (x1 - x0) * D, (y1 - y0) * D);
      }
      ctx.restore();

      // The tree is painted straight onto the canvas, in its own rectangle; the light is laid over
      // the tree's own pixels ('source-atop'), so the wall behind stays as it is.
      const bx = ctx; ctx.save(); ctx.translate(BX, BY);
      const lbx = lx - BX, lby = ly - BY;
      const [GX, GY] = P(0, 0);
      bx.globalAlpha = reduced ? 1 : easeOut(t / 0.7);
      {
        const L = -0.57 + 0.2 * away(-1), Rt = 0.57 - 0.2 * away(1);
        bx.drawImage(ground, GX + L * S * D, GY - wood.oy, (Rt - L) * S * D, ground.height);
      }
      bx.globalAlpha = 1;
      // contact shadow of the crown on the ground, pushed away from the light
      const sh = (X0 - sun.x * W) * 0.18 * D;
      g = bx.createRadialGradient(GX + sh, GY, 0, GX + sh, GY, 0.5 * S * D);
      g.addColorStop(0, `rgba(30,20,8,${0.22 * crownIn})`); g.addColorStop(1, 'rgba(30,20,8,0)');
      bx.save(); bx.translate(0, GY); bx.scale(1, 0.06); bx.translate(0, -GY);
      bx.fillStyle = g; bx.beginPath(); bx.arc(GX + sh, GY, 0.5 * S * D, 0, TAU); bx.fill(); bx.restore();

      const spotR = (mobile ? 64 : 78) / S; // the spotlight's radius, in tree units
      const lit = (c) => {
        const ux = c.x - CROWN.x, uy = (c.y - CROWN.y) * 1.6, um = Math.hypot(ux, uy) || 1;
        const lX = (sun.x * W - (X0 + c.x * S)) / S, lY = (sun.y * H - (G0 + c.y * S)) / S, lm = Math.hypot(lX, lY) || 1;
        const facing = (ux * lX + uy * lY) / (um * lm);
        const day = 0.02 + c.f * 0.38 + facing * 0.36 + Math.max(0, 1 - lm / 0.5) * 0.25;
        // leaves inside the spotlight turn to full sun; the rest of the crown settles a little into shade
        const md = Math.hypot(m.x * W - (X0 + c.x * S), m.y * H - (G0 + c.y * S)) / S;
        return clamp(day * (1 - 0.3 * m.a) + m.a * Math.max(0, 1 - md / (spotR * 1.6)) * 0.9);
      };
      const drawClusters = (front) => {
        tree.clusters.forEach((c, i) => {
          if (c.front !== front) return;
          const k = gone(c);
          const p = (reduced ? 1 : backOut((t - c.at) / 0.7)) * (1 - k * k); if (p <= 0.001) return;
          const h = clamp(-c.y / 0.5);
          // near the cursor, leaves flutter
          const cxp = X0 + c.x * S, cyp = G0 + c.y * S, md = Math.hypot(cxp - m.px, cyp - m.py) / S;
          const flutter = reduced ? 0 : Math.max(0, 1 - md / 0.14) * Math.sin(t * 11 + c.ph) * 0.006;
          const sway = reduced ? 0 : (w0 * 0.007 + Math.sin(t * 1.25 + c.ph) * 0.0025) * h + flutter;
          const sp = sprites[i]; if (!sp) return; // still being made
          const sc = (c.r / 0.06) * p, size = sp.size * sc;
          const [X, Y] = P(c.x + sway + c.side * k * 0.03, c.y + Math.cos(t * 1.05 + c.ph) * 0.0015 * h + k * k * 0.12);
          // Unrotated draws keep this cheap; each sprite already has leaves in every direction.
          bx.globalAlpha = clamp(p * 1.5) * (1 - k);
          bx.drawImage(sp.levels[Math.round(lit(c) * (LEVELS - 1))], X - size / 2, Y - size / 2, size, size);
        });
        bx.globalAlpha = 1;
      };
      drawClusters(false);

      // hanging aerial roots, swinging from their tops
      bx.lineCap = 'round';
      tree.hang.forEach((r) => {
        const a = (reduced ? 1 : easeOut((t - r.at) / 1.6)) * easeOut(ga(r.side) * 1.4 - 0.2); if (a <= 0) return;
        const len = r.len * a, sw = r.ground && a >= 1 ? 0 : (w0 * 0.014 + Math.sin(t * 0.8 + r.ph) * 0.005) * (len / 0.3);
        bx.strokeStyle = rgb(mix(BARK.mid, BARK.light, 0.45), r.a * Math.min(1, a * 1.5)); bx.lineWidth = Math.max(0.7 * D, r.w * S * D);
        bx.beginPath();
        for (let j = 0; j <= 8; j++) {
          const u = j / 8, [X, Y] = P(r.x + sw * u * u + Math.sin(u * 7 + r.ph) * r.wave * u, r.y + len * u);
          j ? bx.lineTo(X, Y) : bx.moveTo(X, Y);
        }
        bx.stroke();
      });

      // the wood, revealed from the ground up while the tree grows
      const top = Math.floor(wood.height * (1 - grow));
      const settled = grow >= 1 && grown(-1) >= 0.85 && grown(1) >= 0.85 && gens[-1].a === 1 && gens[1].a === 1;
      if (settled && woods[-1] && woods[1]) {
        if (!woodAll) {
          woodAll = document.createElement('canvas'); woodAll.width = wood.width; woodAll.height = wood.height;
          const wg = woodAll.getContext('2d'); [-1, 1, 0].forEach((sd) => wg.drawImage(woods[sd], 0, 0));
        }
        bx.drawImage(woodAll, GX - wood.ox, GY - wood.oy);
      } else [-1, 1, 0].forEach((side) => {
        const wa = side ? easeOut(gens[side].a / 0.6) : 1; if (wa <= 0 || !woods[side]) return;
        bx.globalAlpha = wa;
        const sink = GY - wood.oy + (1 - wa) * 0.015 * S * D;
        if (!side) { if (grow > 0) bx.drawImage(woods[0], 0, top, wood.width, wood.height - top, GX - wood.ox, sink + top, wood.width, wood.height - top); return; }
        const h = Math.floor(wood.height * easeOut(grown(side) / 0.85));
        if (h > 0) bx.drawImage(woods[side], 0, 0, wood.width, h, GX - wood.ox, sink, wood.width, h);
      });
      bx.globalAlpha = 1;
      drawClusters(true);

      bx.globalCompositeOperation = 'source-atop';
      bx.beginPath(); bx.rect(0, 0, buf.width, buf.height); bx.clip(); // the light stays on the tree
      // the far side of the crown, away from the daylight, in shade
      const sbx = sun.x * W * D - BX, sby = sun.y * H * D - BY;
      const ax = GX - (sbx - GX), ay = (GY - 0.3 * S * D) - (sby - (GY - 0.3 * S * D)) * 0.4;
      g = bx.createLinearGradient(sbx, sby, ax, ay);
      g.addColorStop(0, 'rgba(20,28,10,0)'); g.addColorStop(1, dark ? 'rgba(6,10,4,.4)' : 'rgba(26,34,12,.24)');
      bx.fillStyle = g; bx.fillRect(0, 0, buf.width, buf.height);
      // the spotlight: a small bright pool where the cursor is, and the rest of the tree a shade darker
      if (m.a > 0.004) {
        const r = spotR * S * D, A = m.a;
        g = bx.createRadialGradient(lbx, lby, 0, lbx, lby, r * 3);
        // golden light on the tree's own pixels: sunlit leaves turn yellow-green, the bark warms
        const warm = dark ? '255,196,92' : '255,212,96';
        g.addColorStop(0, `rgba(${warm},${0.42 * A})`); g.addColorStop(0.1, `rgba(${warm},${0.26 * A})`);
        g.addColorStop(0.3, `rgba(${warm},0)`); g.addColorStop(1, `rgba(${warm},0)`);
        bx.fillStyle = g; bx.fillRect(lbx - r, lby - r, 2 * r, 2 * r);
        // and the rest of the tree a shade darker, so the eye goes to the light
        g = bx.createRadialGradient(lbx, lby, 0, lbx, lby, r * 3);
        g.addColorStop(0.3, 'rgba(12,10,4,0)'); g.addColorStop(1, `rgba(12,10,4,${(dark ? 0.32 : 0.18) * A})`);
        bx.fillStyle = g; bx.fillRect(0, 0, buf.width, buf.height);
      }
      bx.globalCompositeOperation = 'source-over';
      ctx.restore();

      // generation labels beneath the three trunks
      if (!mobile) {
        const la = reduced ? 1 : clamp((t - 2.8) / 0.8);
        if (la > 0) {
          ctx.save(); ctx.globalAlpha = la;
          ctx.fillStyle = ctx.strokeStyle = dark ? 'rgba(236,224,204,.78)' : 'rgba(42,30,20,.82)';
          ctx.font = `italic 400 ${15 * D}px ${getComputedStyle(document.body).fontFamily}`; ctx.textAlign = 'center'; ctx.lineWidth = 1.2 * D;
          tree.trunks.forEach((tr) => {
            const born = tr.side ? clamp((t - STAGE[tr.side] - STAGE_LEN + 0.2) / 0.8) : 1;
            ctx.globalAlpha = la * born * easeOut(ga(tr.side) * 1.5 - 0.5); if (ctx.globalAlpha <= 0) return;
            const X = (X0 + tr.x * S) * D, Y = (G0 + 0.022 * S) * D;
            ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + 14 * D); ctx.stroke();
            ctx.fillText(`generation ${tr.gen}`, X, Y + 38 * D);
          });
          ctx.restore();
        }
      }
      drew = true;
      if (running && (job || (!reduced && !(once && sleeping)))) requestAnimationFrame(frame);
    }

    size();
    let rt = 0;
    new ResizeObserver(() => {
      if (Math.abs(hero.clientWidth - W) < 3 && Math.abs(hero.clientHeight - H) < 80) return;
      clearTimeout(rt); rt = setTimeout(() => { size(); if (reduced) requestAnimationFrame(frame); }, 120);
    }).observe(hero);
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      m.tx = (e.clientX - r.left) / W; m.ty = (e.clientY - r.top) / H; m.px = e.clientX - r.left; m.py = e.clientY - r.top; m.last = performance.now();
      if (!m.a) { m.x = m.tx; m.y = m.ty; } // a new spotlight appears where the cursor is, without sliding in
      m.on = 1; m.off = e.pointerType === 'mouse' ? 0 : m.last + 1800; // a touch light fades soon after the finger lifts
      nearTrunk(m.px, m.py);
      if (reduced) requestAnimationFrame(frame); else wake();
    });
    hero.addEventListener('pointerleave', () => { m.px = m.py = -9999; m.on = 0; m.last = performance.now(); wake(); });
    hero.addEventListener('pointerdown', (e) => {
      const r = hero.getBoundingClientRect(); m.last = performance.now();
      m.tx = (e.clientX - r.left) / W; m.ty = (e.clientY - r.top) / H; if (!m.a) { m.x = m.tx; m.y = m.ty; }
      m.on = 1; m.off = e.pointerType === 'mouse' ? 0 : m.last + 1800;
      nearTrunk(e.clientX - r.left, e.clientY - r.top); wake();
    });
    hero.addEventListener('focusin', () => { m.last = performance.now(); wake(); });
    new IntersectionObserver(([en]) => {
      const was = running; running = en.isIntersecting;
      if (running && !was && !reduced) { m.last = performance.now(); sleeping = false; requestAnimationFrame(frame); }
    }).observe(hero);
    requestAnimationFrame(frame);
    // Give the drawing memory back as the page goes, so a reload never holds two copies.
    addEventListener('pagehide', () => {
      running = false;
      [canvas, shadow, ground, woodAll, ...Object.values(woods)].forEach((c) => { if (c) c.width = c.height = 0; });
      sprites = []; woods = {}; woodAll = null; job = null; built = ''; wood = null;
    });
    addEventListener('pageshow', (e) => { if (e.persisted) { size(); running = true; requestAnimationFrame(frame); } });
    // Paint once more when the animation loop is not running (reduced motion, or off screen).
    // Never start a second loop while one runs.
    const paint = () => { if (reduced || !running || sleeping) { force = true; requestAnimationFrame(frame); } };
    // Resizing clears the canvas, so it always needs a paint.
    // A relayout with the same size only moves the tree; nothing is painted again.
    return { redraw: paint, relayout: () => { const k = built, x = X0, y = G0; size(); if (k !== built || x !== X0 || y !== G0) paint(); } };
  }

  // The painters are shared with the Readiness Lens tree, so both trees look alike.
  window.Banyan = { mount, paint: { tube: paintTube, sprites: clusterSprites, levels: LEVELS, bark: BARK } };
})();
