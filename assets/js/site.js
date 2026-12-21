/* Roots to Summit: behaviour. GSAP + ScrollTrigger + Lenis (self-hosted, see /assets/vendor). */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Compact layout: phones, portrait tablets and phones in "desktop site" mode. Matches site.css.
  const COMPACT = '(max-width: 900px), (max-aspect-ratio: 4/5) and (max-width: 1400px)';
  const WIDE = '(min-width: 901px) and (min-aspect-ratio: 4/5), (min-width: 1401px)';
  const isDesktop = () => !matchMedia(COMPACT).matches;
  const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const redrawers = [];

  /* ---------------- theme ---------------- */
  const themeBtn = $('#themeBtn');
  function setThemeLabel() {
    const dark = root.dataset.theme === 'dark';
    themeBtn?.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  setThemeLabel();
  themeBtn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('au-theme', next); } catch {}
    setThemeLabel();
    redrawers.forEach((fn) => fn());
  });

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis && hasGsap) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  function goTo(hash) {
    const el = hash === '#top' ? document.body : $(hash);
    if (!el) return false;
    if (lenis) lenis.scrollTo(hash === '#top' ? 0 : el, { offset: 0, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    return true;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    if (a.getAttribute('href') !== '#top' && !$(a.getAttribute('href'))) return;
    e.preventDefault();
    closeMenu();
    if (a.dataset.topic) setTopic(a.dataset.topic);
    goTo(a.getAttribute('href'));
    history.replaceState(null, '', a.getAttribute('href') === '#top' ? location.pathname : a.getAttribute('href'));
  });

  /* ---------------- header ---------------- */
  const head = $('#head'), nav = $('#nav'), menuBtn = $('#menuBtn');
  const onScroll = () => head.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); root.style.overflow = ''; lenis?.start(); }
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    root.style.overflow = open ? 'hidden' : '';
    open ? lenis?.stop() : lenis?.start();
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  const links = $$('.nav a[href^="#"]');
  if (links.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach((s) => io.observe(s));
  }
  if (document.body.classList.contains('page-writing') || document.body.classList.contains('page-article')) {
    $$('.nav a').forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '/writing'));
  }

  /* ---------------- growing titles ---------------- */
  function growTitle(el, from = { w: 200, wd: 75 }, to = null, opts = {}) {
    if (!el) return;
    const cs = getComputedStyle(el);
    const target = to || { w: +cs.getPropertyValue('--w') || 340, wd: +cs.getPropertyValue('--wd') || 84 };
    if (reduced || !hasGsap) { el.style.setProperty('--w', target.w); el.style.setProperty('--wd', target.wd); return; }
    const st = { w: from.w, wd: from.wd };
    const apply = () => { el.style.setProperty('--w', st.w); el.style.setProperty('--wd', st.wd); };
    apply();
    gsap.to(st, { w: target.w, wd: target.wd, duration: opts.duration || 1.6, ease: 'power3.out', delay: opts.delay || 0, onUpdate: apply,
      scrollTrigger: opts.immediate ? undefined : { trigger: el, start: 'top 85%', once: true } });
  }
  $$('main .grow-title').forEach((el) => { if (el.id !== 'heroTitle') growTitle(el); });
  growTitle($('#heroTitle'), { w: 200, wd: 75 }, { w: 620, wd: 100 }, { duration: 2.6, delay: 0.3, immediate: true });
  growTitle($('#closing span:last-child'), { w: 200, wd: 78 }, { w: 700, wd: 100 }, { duration: 2 });

  /* ---------------- 1. hero: the living banyan ---------------- */
  $('#banyan') && (function banyan() {
    const c = $('#banyan'), hero = c.parentElement, x = c.getContext('2d'), deva = $('#heroDeva');
    let W, H, D = Math.min(devicePixelRatio || 1, 2), segs = [], roots = [], leaves = [], bx, gy, mobile, t0 = performance.now(), running = true;
    const m = { x: .8, y: .2, tx: .8, ty: .2, vx: 0, last: 0 };
    let col = {};
    const readColours = () => { col = { b: css('--c-branch'), l: css('--c-leaf'), g: css('--c-glow'), gr: css('--c-ground') }; };
    readColours();
    redrawers.push(readColours);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    function build(k = 1) {
      segs = []; roots = []; leaves = []; seed = 7;
      mobile = !isDesktop();
      gy = H * (mobile ? .96 : .84); bx = W * (mobile ? .5 : .70);
      let trunk = Math.min(H * .19, W * .12) * k;
      if (mobile) {
        const actions = hero.querySelector('.actions');
        const top = actions ? actions.getBoundingClientRect().bottom - hero.getBoundingClientRect().top : H * .6;
        trunk = Math.max(28, Math.min(W * .2, (gy - top - 90) / 3.4));
      }
      const leafSpread = mobile ? 34 : 60;
      function br(xa, ya, ang, len, w, d, st) {
        const xb = xa + Math.cos(ang) * len, yb = ya + Math.sin(ang) * len, dur = .32 + d * .02;
        segs.push({ xa, ya, xb, yb, w, d, st, dur });
        if (d >= 7 || len < (mobile ? 6 : 10)) { for (let i = 0; i < (mobile ? 8 : 11); i++) leaves.push({ x: xb + (rnd() - .5) * leafSpread, y: yb + (rnd() - .5) * leafSpread * .56, r: (mobile ? 1.6 : 2) + rnd() * (mobile ? 2.4 : 3.4), st: st + dur + rnd() * .6, ph: rnd() * 6 }); return; }
        const n = d < 1 ? 3 : d < 2 ? 2 : (rnd() > .45 ? 3 : 2);
        for (let i = 0; i < n; i++) {
          const spread = d < 1 ? 0.85 : d < 3 ? 0.7 : 0.5, a = ang + (i - (n - 1) / 2) * spread + (rnd() - .5) * .35;
          const target = a < -Math.PI / 2 ? -Math.PI * .97 : -0.03;
          const na = d >= 1 ? a + (target - a) * (0.1 + d * 0.025) : a;
          br(xb, yb, na, len * (d < 2 ? .74 : .72), w * .64, d + 1, st + dur * .85);
        }
      }
      br(bx, gy, -Math.PI / 2, trunk, Math.max(mobile ? 12 : 20, W * .015), 0, 0);
      const cands = segs.filter((s) => s.d >= 2 && s.d <= 4 && s.yb < gy - trunk * 1.5).sort((a, b) => a.xb - b.xb);
      const step = Math.max(1, Math.floor(cands.length / (mobile ? 16 : 26)));
      for (let i = 0, k = 0; i < cands.length; i += step, k++) {
        const s = cands[i];
        roots.push({ x: (s.xa + s.xb) / 2, y: (s.ya + s.yb) / 2, st: 2.6 + k * .09, trunk: false, wob: rnd() * 6 });
      }
      const far = roots.slice().sort((a, b) => Math.abs(b.x - bx) - Math.abs(a.x - bx));
      const off = W * (mobile ? .12 : .08);
      const left = far.find((r) => r.x < bx - off), right = far.find((r) => r.x > bx + off);
      [left, right].filter(Boolean).forEach((r, i) => { r.trunk = true; r.gen = i ? 3 : 2; r.st = 3.2 + i * .5; });
    }
    // The Nepali line sits at the top centre of the crown. On desktop the tree is
    // scaled down when needed, so the line always clears the header.
    function fit() {
      build();
      if (!deva || !leaves.length) return;
      const heroTop = hero.getBoundingClientRect().top;
      const crownTop = () => Math.min(...leaves.map((l) => l.y));
      if (!mobile) {
        const headBottom = ($('#head')?.getBoundingClientRect().bottom || 80) - heroTop;
        const need = headBottom + 18 + (deva.offsetHeight || 110) + 14; // crown top must be at or below this
        for (let i = 0, k = 1; i < 4 && crownTop() < need; i++) {
          k *= Math.max(.5, (gy - need) / (gy - crownTop()));
          build(k);
        }
      }
      const top = crownTop();
      const copyBottom = mobile ? (hero.querySelector('.actions')?.getBoundingClientRect().bottom || 0) - heroTop : 0;
      deva.style.setProperty('--tx', bx + 'px');
      deva.style.setProperty('--ty', Math.max(top - 14, copyBottom + 60) + 'px');
      deva.hidden = mobile && top - 14 < copyBottom + 20;
    }
    function size() {
      W = hero.clientWidth; H = hero.clientHeight;
      c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); fit();
    }
    new ResizeObserver(() => { const w = hero.clientWidth; if (Math.abs(w - W) > 2 || Math.abs(hero.clientHeight - H) > 80) size(); }).observe(hero);
    size();
    document.fonts?.ready.then(() => { if (deva) fit(); });
    setTimeout(() => deva?.classList.add('in'), reduced ? 0 : 2200);
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); m.tx = (e.clientX - r.left) / W; m.ty = (e.clientY - r.top) / H; m.last = performance.now(); });
    if (matchMedia('(hover: none)').matches && $('#heroHint')) $('#heroHint').textContent = 'Touch the tree: you are the light.';

    const label = (txt, px) => { x.fillStyle = `rgba(${col.b},.8)`; x.font = `italic 300 ${mobile ? 12 : 14}px Literata, serif`; x.textAlign = 'center'; x.fillText(txt, px, gy + (mobile ? 20 : 24)); };
    function frame(now) {
      const t = reduced ? 30 : (now - t0) / 1000;
      if (now - m.last > 4000 && !reduced) { m.tx = .62 + Math.sin(t * .25) * .2; m.ty = .22 + Math.cos(t * .2) * .08; }
      m.vx = m.tx - m.x; m.x += m.vx * .05; m.y += (m.ty - m.y) * .05;
      x.clearRect(0, 0, W, H);
      const lx = m.x * W, ly = m.y * H;
      let g = x.createRadialGradient(lx, ly, 0, lx, ly, W * .45);
      g.addColorStop(0, `rgba(${col.g},.16)`); g.addColorStop(1, `rgba(${col.g},0)`);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const wind = reduced ? 0 : Math.sin(t * .7) * 1.5 + m.vx * 60;
      x.strokeStyle = `rgba(${col.gr},.18)`; x.lineWidth = 1; x.beginPath(); x.moveTo(mobile ? 0 : W * .36, gy); x.lineTo(W, gy); x.stroke();
      roots.forEach((r) => {
        const p = ease((t - r.st) / 1.6); if (p <= 0) return;
        const yEnd = r.y + (gy - r.y) * p, thick = r.trunk ? ease((t - r.st - 1.4) / 2.2) : 0;
        x.strokeStyle = r.trunk ? `rgba(${col.b},${.5 + thick * .45})` : `rgba(${col.b},.22)`;
        x.lineWidth = r.trunk ? 1 + thick * (mobile ? 7 : 12) : .8;
        x.beginPath(); x.moveTo(r.x, r.y);
        for (let yy = r.y; yy <= yEnd; yy += 6) x.lineTo(r.x + Math.sin(yy * .03 + r.wob) * (r.trunk ? 1 : 2.5) + wind * .2 * (1 - (yy - r.y) / (gy - r.y)), yy);
        x.stroke();
        if (r.trunk && thick > .6 && !mobile) { x.globalAlpha = (thick - .6) / .4; label(`generation ${r.gen}`, r.x); x.globalAlpha = 1; }
      });
      x.lineCap = 'round';
      segs.forEach((s) => {
        const p = ease((t - s.st) / s.dur); if (p <= 0) return;
        const sway = wind * s.d * .25;
        x.strokeStyle = `rgba(${col.b},${s.d < 2 ? .92 : 1 - s.d * .08})`;
        x.lineWidth = Math.max(.7, s.w);
        x.beginPath(); x.moveTo(s.xa + wind * (s.d - 1) * .25 * (s.d > 0), s.ya); x.lineTo(s.xa + (s.xb - s.xa) * p + sway * p, s.ya + (s.yb - s.ya) * p); x.stroke();
      });
      if (!mobile) { x.globalAlpha = Math.max(0, Math.min(1, t - 5.4)); label('generation 1', bx); x.globalAlpha = 1; }
      leaves.forEach((l) => {
        const p = ease((t - l.st) / .8); if (p <= 0) return;
        const sx = l.x + Math.sin(t * 1.3 + l.ph) * 1.6 + wind * 1.3, sy = l.y + Math.cos(t * 1.1 + l.ph) * 1.2;
        const near = Math.max(0, 1 - Math.hypot(sx - lx, sy - ly) / 260);
        x.fillStyle = near > .45 ? `rgba(${col.g},${(.3 + near * .55) * p})` : `rgba(${col.l},${(.5 + near * .3) * p})`;
        x.beginPath(); x.ellipse(sx, sy, l.r * p, l.r * .62 * p, l.ph, 0, 7); x.fill();
      });
      if (running && !reduced) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    redrawers.push(() => { if (reduced || !running) requestAnimationFrame(frame); });
    new IntersectionObserver(([en]) => {
      const was = running; running = en.isIntersecting;
      if (running && !was && !reduced) requestAnimationFrame(frame);
    }).observe(hero);
  })();

  /* ---------------- 2. the question: words settle into the circles; circles explain themselves ---------------- */
  $('#question') && (function question() {
    const words = $$('#qText .w'), labels = $$('.vword text'), venn = $('.venn'), note = $('#vennNote');
    const data = JSON.parse($('#vennData')?.textContent || '{}');
    const show = (i) => words.forEach((w, k) => {
      const on = k < i;
      w.classList.toggle('gone', on);
      const lbl = labels.find((l) => l.dataset.k === w.dataset.k);
      if (lbl) lbl.style.opacity = on ? 1 : 0;
    });
    let last = undefined;
    function focus(c, k) {
      if (c === last && !k) return;
      last = c;
      $$('.vc', venn).forEach((g) => g.classList.toggle('on', g.dataset.c === c));
      venn.classList.toggle('hovering', !!c);
      words.forEach((w) => w.classList.toggle('hot', !!c && (w.dataset.c === c || w.dataset.k === k)));
      labels.forEach((l) => l.classList.toggle('hot', !!k && l.dataset.k === k));
      const d = c && data[c];
      note.classList.remove('swap'); void note.offsetWidth; note.classList.add('swap');
      if (d) { note.innerHTML = '<b></b><span></span>'; note.querySelector('b').textContent = d[0]; note.querySelector('span').textContent = d[1]; }
      else note.textContent = note.dataset.default;
    }
    $$('.vc', venn).forEach((g) => {
      g.addEventListener('pointerenter', () => focus(g.dataset.c));
      g.addEventListener('focus', () => focus(g.dataset.c));
      g.addEventListener('click', () => focus(g.dataset.c));
    });
    venn.addEventListener('pointerleave', () => focus(null));
    words.forEach((w) => {
      w.addEventListener('pointerenter', () => focus(w.dataset.c, w.dataset.k));
      w.addEventListener('pointerleave', () => focus(null));
    });
    if (reduced || !hasGsap) { show(words.length); return; }
    const mm = gsap.matchMedia();
    mm.add(WIDE, () => {
      const st = ScrollTrigger.create({ trigger: '#question', start: 'top top', end: '+=120%', pin: true, scrub: true,
        onUpdate: (s) => show(Math.round(s.progress * (words.length + .4))) });
      return () => st.kill();
    });
    mm.add(COMPACT, () => {
      const st = ScrollTrigger.create({ trigger: '#venn', start: 'top 80%', end: 'bottom 40%', scrub: true,
        onUpdate: (s) => show(Math.round(s.progress * words.length)) });
      return () => st.kill();
    });
    gsap.from('#venn .c', { scale: .6, opacity: 0, transformOrigin: '50% 50%', duration: 1.4, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: '#venn', start: 'top 85%', once: true } });
  })();

  /* ---------------- 3. research network: glass pop-up just above the node ---------------- */
  $('#net') && (function research() {
    const wrap = $('#net'), svg = $('#netSvg'), btns = $('#netButtons'), pop = $('#netPop');
    const nodes = $$('button.node', btns);
    let pinned = null, current = null;
    // phones: the description opens in place, under the node
    nodes.forEach((b) => { const d = document.createElement('div'); d.className = 'node-desc'; d.textContent = b.dataset.text; b.after(d); });
    function highlight(b) {
      nodes.forEach((n) => n.classList.toggle('on', n === b));
      const pi = b ? +b.dataset.p : -1, ti = b?.dataset.t;
      $$('path', svg).forEach((p) => p.classList.toggle('hl', +p.dataset.p === pi && (p.dataset.t == null || ti == null || p.dataset.t === ti)));
    }
    function place(b) {
      const wr = wrap.getBoundingClientRect(), r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2 - wr.left, top = r.top - wr.top - 6;
      const w = pop.offsetWidth, half = w / 2, minX = half + 4, maxX = wr.width - half - 4;
      const left = Math.max(minX, Math.min(maxX, cx));
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
      pop.style.setProperty('--ax', (cx - left + half) + 'px');
    }
    function show(b) {
      if (!b) { hide(); return; }
      current = b;
      highlight(b);
      if (!isDesktop()) return;
      $('b', pop).textContent = b.dataset.title;
      $('p', pop).textContent = b.dataset.text;
      $('.tag', pop).textContent = b.dataset.tag;
      pop.hidden = false;
      place(b);
      requestAnimationFrame(() => pop.classList.add('show'));
    }
    function hide() { current = null; highlight(null); pop.classList.remove('show'); }
    btns.addEventListener('pointerover', (e) => { const b = e.target.closest('button.node'); if (b && isDesktop() && b !== current) show(b); });
    wrap.addEventListener('pointerleave', () => { if (isDesktop()) { if (pinned) show(pinned); else hide(); } });
    btns.addEventListener('focusin', (e) => { const b = e.target.closest('button.node'); if (b) show(b); });
    btns.addEventListener('click', (e) => {
      const b = e.target.closest('button.node'); if (!b) return;
      if (isDesktop()) { pinned = pinned === b ? null : b; pinned ? show(b) : hide(); return; }
      const d = b.nextElementSibling, open = !d.classList.contains('open');
      $$('.node-desc.open', btns).forEach((x) => x.classList.remove('open'));
      d.classList.toggle('open', open);
      highlight(open ? b : null);
    });
    document.addEventListener('click', (e) => { if (pinned && !e.target.closest('#net')) { pinned = null; hide(); } });
    addEventListener('resize', () => { if (current && isDesktop()) place(current); });
    if (!reduced && hasGsap) {
      $$('path', svg).forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      gsap.to($$('path', svg), { strokeDashoffset: 0, duration: 1.6, stagger: .05, ease: 'power2.inOut', scrollTrigger: { trigger: wrap, start: 'top 75%', once: true },
        onComplete: () => $$('path', svg).forEach((p) => (p.style.strokeDasharray = 'none')) });
      gsap.from(nodes, { opacity: 0, scale: .8, duration: .8, stagger: .04, delay: .5, ease: 'power2.out', scrollTrigger: { trigger: wrap, start: 'top 75%', once: true } });
    }
  })();

  /* ---------------- 4. doctoral study ---------------- */
  $('#track') && (function study() {
    const track = $('#track'), cards = $$('.ch', track), bar = $('#progBar'), label = $('#progLabel');
    if (!cards.length) return;
    const setActive = (i) => {
      cards.forEach((c, k) => c.classList.toggle('on', k === i));
      label.textContent = `Question ${i + 1} of ${cards.length}`;
      bar.style.width = `${((i + 1) / cards.length) * 100}%`;
    };
    setActive(0);
    if (reduced || !hasGsap) return;
    const mm = gsap.matchMedia();
    mm.add(WIDE, () => {
      const dist = () => track.scrollWidth - track.parentElement.clientWidth + 20;
      const tw = gsap.to(track, { x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '#studyPin', start: () => ($('#studyPin').offsetHeight > innerHeight ? 'bottom bottom' : 'top top'), end: () => '+=' + dist() * 1.1, pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: (s) => setActive(Math.min(cards.length - 1, Math.floor(s.progress * cards.length * .999))) } });
      return () => { tw.scrollTrigger?.kill(); tw.kill(); gsap.set(track, { x: 0 }); };
    });
    mm.add(COMPACT, () => {
      const sc = track.parentElement;
      const fn = () => setActive(Math.round(sc.scrollLeft / (cards[0].offsetWidth + 24)));
      sc.addEventListener('scroll', fn, { passive: true });
      return () => sc.removeEventListener('scroll', fn);
    });
  })();

  /* ---------------- 5. readiness lens: a hand-drawn banyan ---------------- */
  $('#lens') && (function lens() {
    const form = $('#lens'), c = $('#lensTree'), x = c.getContext('2d');
    const v = { gov: .6, succ: .35, lead: .5, cont: .25 }, cur = { ...v };
    let raf = null, Wd = 0, Hd = 0;
    const C = {};
    const readColours = () => { ['bark', 'bark-2', 'line', 'leaf-1', 'leaf-2', 'leaf-3', 'soil', 'soil-2', 'fig', 'glow'].forEach((k) => (C[k] = css('--t-' + k))); C.muted = css('--muted'); };
    readColours();

    // The skeleton is built once, so the drawing never jumps while the sliders move.
    let seed = 41; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const GX = 430, GY = 560, FORK = 330;
    const branches = [], tips = [];
    function grow(x0, y0, ang, len, w, d) {
      const bend = (r() - .5) * .5;
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      const cx = (x0 + x1) / 2 + Math.cos(ang + Math.PI / 2) * len * bend * .3, cy = (y0 + y1) / 2 + Math.sin(ang + Math.PI / 2) * len * bend * .3;
      branches.push({ x0, y0, x1, y1, cx, cy, w0: w, w1: w * .66, d });
      if (d >= 4 || len < 26) { tips.push({ x: x1, y: y1, d }); return; }
      const n = d === 0 ? 3 : (r() > .4 ? 3 : 2);
      for (let i = 0; i < n; i++) {
        let a = ang + (i - (n - 1) / 2) * (d === 0 ? .62 : .5) + (r() - .5) * .28;
        a = a + (-Math.PI / 2 - a) * .12; // reach for the light
        grow(x1, y1, a, len * (.7 + r() * .12), w * .64, d + 1);
      }
    }
    grow(GX, FORK, -Math.PI / 2 - .05, 95, 30, 0);
    const clumps = tips.map((t) => {
      const circles = [], R = 22 + r() * 10;
      for (let k = 0; k < 12; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; circles.push({ x: t.x + Math.cos(a) * d * 1.3, y: t.y + Math.sin(a) * d * .8 - 6, r: 11 + r() * 11 }); }
      return { ...t, circles, gate: r() };
    });
    branches.filter((b) => b.d === 2).forEach((b) => {
      const circles = []; for (let k = 0; k < 8; k++) circles.push({ x: b.x1 + (r() - .5) * 50, y: b.y1 + (r() - .5) * 26 - 8, r: 10 + r() * 9 });
      clumps.push({ x: b.x1, y: b.y1, circles, gate: r() * .6, inner: true });
    });
    const roots = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (.08 + i * .105) + (r() - .5) * .08, pts = [[GX + Math.cos(a) * 20, GY + 4]];
      let px = pts[0][0], py = pts[0][1], ang = a;
      const len = 150 + r() * 70 - Math.abs(i - 4) * 6;
      for (let s = 0; s < 10; s++) { ang += (r() - .5) * .3 + (Math.PI / 2 - ang) * .06; px += Math.cos(ang) * len / 10; py += Math.sin(ang) * len / 10 * .55; pts.push([px, py]); }
      const side = []; for (let k = 2; k < 9; k += 2) side.push({ at: k, a: ang + (r() > .5 ? .9 : -.9), l: 18 + r() * 26 });
      roots.push({ pts, side, w: 9 - Math.abs(i - 4) * 1.2, gate: [0, 8, 1, 7, 2, 6, 3, 5, 4].indexOf(i) / 9 });
    }
    const limb = branches.filter((b) => b.d === 1).sort((a, b) => a.x1 - b.x1)[0];
    const prop = { x: limb.x0 + (limb.x1 - limb.x0) * .62, y: limb.y0 + (limb.y1 - limb.y0) * .62 + 4 };
    const hanging = branches.filter((b) => (b.d === 1 || b.d === 2) && b.x1 > GX + 40).slice(0, 4).map((b) => ({ x: (b.x0 + b.x1) / 2 + (r() - .5) * 10, y: (b.y0 + b.y1) / 2, l: 40 + r() * 70, wob: r() * 6 }));
    const figs = clumps.filter((cl) => !cl.inner).map((cl) => ({ x: cl.x + (r() - .5) * 40, y: cl.y + (r() - .5) * 20, gate: r() }));
    const seedlings = Array.from({ length: 7 }, (_, i) => ({ x: [140, 200, 260, 610, 660, 720, 560][i] + (r() - .5) * 20, s: .7 + r() * .5, gate: i / 7 }));
    const grass = Array.from({ length: 70 }, () => ({ x: 40 + r() * 740, h: 3 + r() * 6, a: (r() - .5) * .6 }));
    const pebbles = Array.from({ length: 40 }, () => ({ x: 40 + r() * 740, y: GY + 20 + r() * 150, r: .8 + r() * 1.8 }));

    // a filled, tapered limb along a curve
    function taper(b) {
      const steps = 10, L = [], R = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, mt = 1 - t;
        const px = mt * mt * b.x0 + 2 * mt * t * b.cx + t * t * b.x1, py = mt * mt * b.y0 + 2 * mt * t * b.cy + t * t * b.y1;
        const dx = 2 * mt * (b.cx - b.x0) + 2 * t * (b.x1 - b.cx), dy = 2 * mt * (b.cy - b.y0) + 2 * t * (b.y1 - b.cy), n = Math.hypot(dx, dy) || 1;
        const w = (b.w0 + (b.w1 - b.w0) * t) / 2;
        L.push([px - dy / n * w, py + dx / n * w]); R.push([px + dy / n * w, py - dx / n * w]);
      }
      x.beginPath(); x.moveTo(...L[0]); L.forEach((p) => x.lineTo(...p)); R.reverse().forEach((p) => x.lineTo(...p)); x.closePath();
    }
    function resize() {
      const rect = c.getBoundingClientRect(); Wd = rect.width; Hd = rect.height;
      const D = Math.min(devicePixelRatio || 1, 2); c.width = Wd * D; c.height = Hd * D; x.setTransform(D, 0, 0, D, 0, 0); draw();
    }
    const ground = () => { x.beginPath(); x.moveTo(20, GY); for (let px = 20; px <= 800; px += 20) x.lineTo(px, GY + Math.sin(px * .05) * 1.5); };
    function draw() {
      if (!Wd) return;
      const S = Math.min(Wd / 820, Hd / 740);
      x.save(); x.clearRect(0, 0, Wd, Hd); x.translate((Wd - 820 * S) / 2, (Hd - 740 * S) / 2); x.scale(S, S);
      x.lineCap = 'round'; x.lineJoin = 'round';

      // soil, cut away to show the roots
      x.fillStyle = C.soil; ground(); x.lineTo(800, 720); x.quadraticCurveTo(410, 742, 20, 720); x.closePath(); x.fill();
      x.fillStyle = C['soil-2']; pebbles.forEach((p) => { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); });
      x.strokeStyle = C.line; x.lineWidth = 1.4; ground(); x.stroke();
      x.lineWidth = 1; grass.forEach((g) => { x.beginPath(); x.moveTo(g.x, GY); x.lineTo(g.x + Math.sin(g.a) * g.h, GY - g.h); x.stroke(); });

      // roots = governance: more of them, and deeper, as governance grows
      const reach = .3 + cur.gov * .7;
      x.strokeStyle = C.bark;
      roots.forEach((rt) => {
        if (rt.gate > .25 + cur.gov * .8) return;
        const n = Math.max(2, Math.round(rt.pts.length * reach));
        for (let i = 1; i < n; i++) { x.lineWidth = Math.max(1, rt.w * (1 - i / rt.pts.length) * (.6 + cur.gov * .6)) + 2; x.beginPath(); x.moveTo(...rt.pts[i - 1]); x.lineTo(...rt.pts[i]); x.stroke(); }
        x.lineWidth = 1.2;
        rt.side.forEach((sd) => { if (sd.at >= n) return; const [px, py] = rt.pts[sd.at]; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(sd.a) * sd.l * .5, py + 6, px + Math.cos(sd.a) * sd.l, py + Math.abs(Math.sin(sd.a)) * sd.l * .5 + 4); x.stroke(); });
      });

      // trunk with a root flare, bark lines and a knot
      x.fillStyle = C.bark; x.strokeStyle = C.line; x.lineWidth = 2;
      x.beginPath();
      x.moveTo(GX - 62, GY + 2); x.bezierCurveTo(GX - 30, GY - 8, GX - 26, GY - 40, GX - 24, GY - 90);
      x.bezierCurveTo(GX - 22, GY - 150, GX - 16, FORK + 40, GX - 15, FORK);
      x.lineTo(GX + 15, FORK); x.bezierCurveTo(GX + 18, FORK + 50, GX + 26, GY - 150, GX + 25, GY - 90);
      x.bezierCurveTo(GX + 26, GY - 40, GX + 34, GY - 8, GX + 66, GY + 2);
      x.quadraticCurveTo(GX, GY + 12, GX - 62, GY + 2); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = C['bark-2']; x.lineWidth = 1.3;
      for (let i = 0; i < 6; i++) { const ox = -14 + i * 5.6; x.beginPath(); x.moveTo(GX + ox * 1.4, GY - 6); x.bezierCurveTo(GX + ox + 3, GY - 90, GX + ox - 3, GY - 160, GX + ox * .8, FORK + 12 + i * 6); x.stroke(); }
      x.strokeStyle = C.line; x.lineWidth = 1.2; x.beginPath(); x.ellipse(GX + 6, GY - 120, 4, 7, 0, 0, 7); x.stroke();

      // successor = an aerial root that thickens into a second trunk
      const sw = 1.5 + cur.succ * 20, sx = prop.x;
      if (cur.succ > .03) {
        x.fillStyle = C.bark; x.strokeStyle = C.line; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(sx - sw * .35, prop.y); x.bezierCurveTo(sx - sw * .45, prop.y + 90, sx - sw * .55, GY - 40, sx - sw * .5 - cur.succ * 14, GY + 2);
        x.lineTo(sx + sw * .5 + cur.succ * 14, GY + 2); x.bezierCurveTo(sx + sw * .55, GY - 40, sx + sw * .45, prop.y + 90, sx + sw * .35, prop.y); x.closePath(); x.fill(); if (sw > 4) x.stroke();
        if (cur.succ > .4) { x.strokeStyle = C.bark; for (let k = -1; k <= 1; k += 2) { x.lineWidth = 2 + cur.succ * 3; x.beginPath(); x.moveTo(sx, GY + 2); x.quadraticCurveTo(sx + k * 20, GY + 14, sx + k * (30 + cur.succ * 40), GY + 30 + cur.succ * 20); x.stroke(); } }
      }
      // thin hanging roots: room for the next generation
      x.strokeStyle = C.bark; x.lineWidth = 1; x.globalAlpha = .7;
      hanging.forEach((h) => { x.beginPath(); x.moveTo(h.x, h.y); for (let k = 0; k <= h.l; k += 6) x.lineTo(h.x + Math.sin(k * .06 + h.wob) * 1.5, h.y + k); x.stroke(); });
      x.globalAlpha = 1;

      // limbs, with collars where they fork
      x.fillStyle = C.bark; x.strokeStyle = C.line; x.lineWidth = 1.5;
      branches.forEach((b) => { taper(b); x.fill(); x.stroke(); });
      branches.forEach((b) => { if (b.d > 0 && b.w0 > 5) { x.beginPath(); x.arc(b.x0, b.y0, b.w0 * .52, 0, 7); x.fill(); } });

      // canopy = the current leader: fuller as the leader plans the step back
      const vis = clumps.filter((cl) => cl.gate < .3 + cur.lead * .75);
      const k = (cl) => cl.circles.slice(0, Math.round(5 + cur.lead * 7));
      const pass = (fill, fn) => { x.fillStyle = fill; vis.forEach((cl) => k(cl).forEach((q, i) => { const p = fn(q, i); if (!p) return; x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); })); };
      pass(C.line, (q) => [q.x, q.y, q.r + 1.8]);
      pass(C['leaf-1'], (q) => [q.x, q.y, q.r]);
      pass(C['leaf-2'], (q) => [q.x - q.r * .22, q.y - q.r * .28, q.r * .72]);
      pass(C['leaf-3'], (q, i) => (i % 2 ? null : [q.x - q.r * .38, q.y - q.r * .45, q.r * .3]));
      x.strokeStyle = C.line; x.lineWidth = .9; x.globalAlpha = .35;
      vis.forEach((cl) => k(cl).forEach((q, i) => { if (i % 3) return; x.beginPath(); x.arc(q.x + q.r * .1, q.y + q.r * .1, q.r * .55, .3, 1.6); x.stroke(); }));
      x.globalAlpha = 1;

      // continuity = figs in the canopy and seedlings on the ground
      x.lineWidth = 1.2; x.strokeStyle = C.line; x.fillStyle = C.fig;
      figs.forEach((f) => { if (f.gate > cur.cont) return; x.beginPath(); x.arc(f.x, f.y, 4.5, 0, 7); x.fill(); x.stroke(); });
      seedlings.forEach((sd) => {
        if (sd.gate > cur.cont * 1.05) return;
        const h = 16 * sd.s; x.strokeStyle = C['leaf-1']; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(sd.x, GY); x.quadraticCurveTo(sd.x - 2, GY - h * .6, sd.x, GY - h); x.stroke();
        x.fillStyle = C['leaf-2']; x.strokeStyle = C.line; x.lineWidth = .9;
        [[-1, -.2], [1, .2]].forEach(([dir, rot]) => { x.beginPath(); x.ellipse(sd.x + dir * 5 * sd.s, GY - h + 1, 5 * sd.s, 2.4 * sd.s, rot + dir * .5, 0, 7); x.fill(); x.stroke(); });
      });

      x.fillStyle = C.muted; x.font = 'italic 300 15px Literata, serif'; x.textAlign = 'center';
      x.fillText('governance: the roots', GX, 712);
      if (cur.succ > .03) x.fillText('successor', sx, GY + 24);
      x.restore();
    }
    redrawers.push(() => { readColours(); draw(); });

    // Phases: a common five-step maturity scale, described per dimension.
    const PH = ['Not started', 'Emerging', 'Developing', 'Established', 'Mature'];
    const DESC = {
      gov: ['Decisions rest with the founder, case by case.', 'Roles are discussed, but nothing is agreed or written.', 'Roles are defined and the family meets now and then.', 'A family council or board meets regularly; decision rights are written down.', 'A family constitution, independent advice and a yearly review are in place.'],
      succ: ['No successor has been named or considered.', 'Possible successors are being considered.', 'A successor is named and gaining experience inside and outside the business.', 'The successor leads parts of the business and is trusted by staff.', 'The successor is ready and accepted by family, staff and partners.'],
      lead: ['There is no plan to step back.', 'The leader is open to the idea of stepping back.', 'A timeline is being discussed with the family.', 'The timeline is agreed and a new role is defined.', 'The handover is under way, with the leader as mentor.'],
      cont: ['Nothing about succession is written down.', 'Ideas exist, but they are not written down.', 'A draft plan exists.', 'A written plan is shared with the family and key staff.', 'The plan is in force and reviewed every year.']
    };
    const STAGES = [[35, 'Seedling'], [60, 'Taking root'], [80, 'Growing strong'], [101, 'Ready to stand']];
    const ADVICE = {
      gov: 'The roots are shallow. Start with clear roles and a regular family forum before any handover.',
      succ: 'The successor trunk is thin. That is where most transitions break: give the successor real responsibility, early.',
      lead: 'The canopy is sparse. The current leader needs a timeline and a meaningful role after stepping back.',
      cont: 'Few seeds on the ground. Write the plan down, so the business can outlast one leader.'
    };
    function update(e) {
      $$('input', form).forEach((i) => {
        v[i.name] = i.value / 100; i.style.setProperty('--p', i.value + '%');
        const sl = i.closest('.sl'), p = Math.min(4, Math.floor(i.value / 20));
        $('.pv', sl).textContent = i.value;
        $('.st', sl).textContent = PH[p];
        $('.ph', sl).textContent = DESC[i.name][p];
        i.setAttribute('aria-valuetext', `${i.value}: ${PH[p]}`);
      });
      if (e?.target?.name) $$('.sl', form).forEach((s) => s.classList.toggle('active', s.dataset.k === e.target.name));
      const score = Math.round((v.gov * .25 + v.succ * .3 + v.lead * .2 + v.cont * .25) * 100);
      $('#score').textContent = score;
      $('#stage').textContent = STAGES.find(([n]) => score < n)[1];
      const weakest = Object.keys(v).sort((a, b) => v[a] - v[b])[0];
      $('#advice').textContent = score >= 80 ? 'Strong on every count. Keep reviewing the plan every year, and prepare the generation after next.' : ADVICE[weakest];
      if (reduced) { Object.assign(cur, v); draw(); return; }
      if (!raf) raf = requestAnimationFrame(function step() {
        let moving = false;
        for (const k in v) { cur[k] += (v[k] - cur[k]) * .18; if (Math.abs(v[k] - cur[k]) > .002) moving = true; else cur[k] = v[k]; }
        draw(); raf = moving ? requestAnimationFrame(step) : null;
      });
    }
    form.addEventListener('input', update);
    new ResizeObserver(resize).observe(c);
    update();
  })();

  /* ---------------- 6. researcher / principal, and the career rings ---------------- */
  $('#portrait') && (function practice() {
    const tabs = $$('.toggle button'), fig = $('#portrait');
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === b)));
      fig.dataset.role = b.dataset.role;
      $$('.role-copy').forEach((c) => {
        const on = c.dataset.for === b.dataset.role; c.hidden = !on;
        if (on && !reduced && hasGsap) { gsap.fromTo(c, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }); growTitle($('.grow-title', c), { w: 200, wd: 75 }, { w: 340, wd: 84 }, { immediate: true, duration: 1.2 }); }
      });
    }));
    const box = $('.rings'); if (!box) return;
    const rings = $$('.ring', box), items = $$('li', box);
    const on = (i) => { box.classList.toggle('hovering', i != null); rings.forEach((g) => g.classList.toggle('on', +g.dataset.i === i)); items.forEach((li) => li.classList.toggle('on', +li.dataset.i === i)); };
    [...rings, ...items].forEach((el) => { el.addEventListener('pointerenter', () => on(+el.dataset.i)); el.addEventListener('pointerleave', () => on(null)); });
    if (!reduced && hasGsap) {
      const arcs = $$('.arc', box);
      arcs.forEach((a) => a.setAttribute('stroke-dasharray', '0 100'));
      ScrollTrigger.create({ trigger: box, start: 'top 85%', once: true, onEnter: () => arcs.forEach((a, i) => {
        const st = { v: 0 }; gsap.to(st, { v: +a.dataset.v, duration: 1.6, delay: i * .12, ease: 'power3.out', onUpdate: () => a.setAttribute('stroke-dasharray', `${st.v} 100`) });
      }) });
    }
  })();

  /* ---------------- 8. engage routes ---------------- */
  (function engage() {
    const routes = $$('.route');
    const open = (r) => routes.forEach((x) => { const on = x === r; x.classList.toggle('open', on); $('.route-h', x).setAttribute('aria-expanded', String(on)); });
    routes.forEach((r) => {
      $('.route-h', r).addEventListener('click', () => open(r));
      r.addEventListener('pointerenter', () => { if (isDesktop()) open(r); });
    });
  })();

  /* ---------------- 9. contact ---------------- */
  function setTopic(topic) { const r = $(`#contactForm input[name=topic][value="${CSS.escape(topic || '')}"]`); if (r) r.checked = true; }
  const form = $('#contactForm');
  if (form) {
    const err = $('#formErr'), ok = $('#formOk'), btn = $('#sendBtn');
    const read = () => { const f = new FormData(form); const o = {}; f.forEach((v, k) => (o[k] = String(v).trim())); return o; };
    const valid = (d) => { const good = !!(d.name && d.msg); err.hidden = good; if (!good) err.textContent = 'Please add your name and a short message.'; return good; };
    function whatsapp(d) {
      const text = `Hello Dr. Upadhyaya,\n\nTopic: ${d.topic}\nName: ${d.name}${d.org ? `\nOrganisation: ${d.org}` : ''}${d.reply ? `\nContact: ${d.reply}` : ''}\n\n${d.msg}`;
      window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = read(); if (!valid(d)) return;
      btn.disabled = true; btn.textContent = 'Sending';
      try {
        const res = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'failed');
        ok.textContent = form.dataset.success; ok.hidden = false; err.hidden = true;
        form.reset();
      } catch (x) {
        err.hidden = false;
        err.textContent = x.message === 'too_many' ? 'Too many messages in a short time. Please try again later, or use WhatsApp.' : 'The message could not be sent just now. Please try again, or send it on WhatsApp.';
      } finally { btn.disabled = false; btn.textContent = 'Send message'; }
    });
    $('#waBtn')?.addEventListener('click', () => { const d = read(); if (valid(d)) whatsapp(d); });
  }

  /* ---------------- writing list filter ---------------- */
  const wl = $('#wList');
  if (wl) $$('.filters a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const f = a.dataset.filter;
    $$('.filters a').forEach((x) => { x.classList.toggle('on', x === a); x.setAttribute('aria-current', String(x === a)); });
    $$('li[data-cat]', wl).forEach((li) => (li.hidden = f !== 'all' && li.dataset.cat !== f));
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  /* gentle entrances */
  if (!reduced && hasGsap) {
    $$('.lede, .roles, .streams li, .feat, .contact, .sliders .sl, .w-list li, .prose, .km').forEach((el) => {
      if (el.closest('.hero')) return;
      gsap.from(el, { opacity: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
    if ($('.hero')) gsap.from('.hero .lede, .hero .actions, .hero-foot', { opacity: 0, y: 16, duration: 1.2, stagger: .15, delay: 1.2, ease: 'power3.out' });
  }
  if (location.hash.length > 1) setTimeout(() => goTo(location.hash), 300);
})();
