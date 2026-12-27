/* Roots to Summit: behaviour. GSAP + ScrollTrigger + Lenis (self-hosted, see /assets/vendor). */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js'); // the page's script is running: motion-only states may hide things
  // The footer art is a still image per theme; fetch the other theme's one when idle, so switching is instant.
  (window.requestIdleCallback || setTimeout)(() => {
    const other = root.dataset.theme === 'dark' ? 'light' : 'dark', css = $('.site-foot style')?.textContent || '';
    const m = css.match(new RegExp(`\\[data-palette=${root.dataset.palette}\\]\\[data-theme=${other}\\][^{]*\\{--foot-art:url\\("([^"]+)"\\)`));
    if (m) new Image().src = m[1];
  }, { timeout: 4000 });
  // Blend the footer image into the page: read the colour of its sky, and let the last section and the footer fade into it (any uploaded image).
  const footWrap = $('.himalaya-wrap');
  const footSky = () => {
    const u = getComputedStyle(footWrap).getPropertyValue('--foot-art').match(/url\("?([^")]+)"?\)/)?.[1];
    if (!u) return root.style.removeProperty('--foot-sky');
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 3).data; let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        if (n > 12) root.style.setProperty('--foot-sky', `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`); else root.style.removeProperty('--foot-sky');
      } catch { root.style.removeProperty('--foot-sky'); }
    };
    img.src = u;
  };
  if (footWrap) { footSky(); new MutationObserver(footSky).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] }); }
  // Compact layout: phones, portrait tablets and phones in "desktop site" mode. Matches site.css.
  const COMPACT = '(max-width: 900px), (max-aspect-ratio: 4/5) and (max-width: 1400px)';
  const WIDE = '(min-width: 901px) and (min-aspect-ratio: 4/5), (min-width: 1401px)';
  const isDesktop = () => !matchMedia(COMPACT).matches;
  const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const redrawers = [];
  // The page is set up in short pieces, so the browser can draw and scroll in between.
  const breathe = () => new Promise((r) => setTimeout(r, 0));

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
  if ($('main[data-page=writing], main[data-page=article]')) {
    $$('.nav a').forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '/writing'));
  }

  /* ---------------- writing list: filter by type without a reload ---------------- */
  if ($('#wList')) {
    const tabs = $$('.filters a');
    const apply = (f) => {
      tabs.forEach((t) => { const on = t.dataset.filter === f; t.classList.toggle('on', on); t.setAttribute('aria-current', on); });
      $$('#wList > li[data-cat]').forEach((li) => (li.hidden = f !== 'all' && li.dataset.cat !== f));
    };
    const fromUrl = () => { const c = new URLSearchParams(location.search).get('c'); return c === 'research' || c === 'writing' ? c : 'all'; };
    apply(fromUrl());
    tabs.forEach((t) => t.addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState(null, '', t.getAttribute('href'));
      apply(t.dataset.filter);
    }));
    addEventListener('popstate', () => apply(fromUrl()));
  }

  /* ---------------- headings: a quiet fade-up as they enter ---------------- */
  function growTitle(el, opts = {}) {
    if (!el || reduced || !hasGsap) return;
    gsap.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: opts.duration || 0.9, ease: 'power2.out', delay: opts.delay || 0,
      scrollTrigger: opts.immediate ? undefined : { trigger: el, start: 'top 88%', once: true } });
  }
  $$('main .grow-title').forEach((el) => { if (el.id !== 'heroTitle') growTitle(el); });
  growTitle($('#heroTitle'), { duration: 1.1, delay: 0.2, immediate: true });
  growTitle($('#closing'));

  /* ---------------- 1. hero: the living banyan (assets/js/banyan.js) ---------------- */
  $('#banyan') && window.Banyan && (function banyan() {
    const c = $('#banyan'), hero = c.parentElement, deva = $('#heroDeva');
    const tree = window.Banyan.mount(c, {
      hero, reduced,
      isMobile: () => !isDesktop(),
      ceiling: () => ($('#head')?.getBoundingClientRect().bottom || 80) + 18 + (deva?.offsetHeight || 60) + 10,
      copyBottom: () => hero.querySelector('.actions')?.getBoundingClientRect().bottom || 0,
      // The Nepali line sits at the top centre of the crown.
      onShift: (x) => deva?.style.setProperty('--tx', x + 'px'),
      onLayout: ({ x, top, mobile, copyBottom }) => {
        if (!deva) return;
        deva.style.setProperty('--tx', x + 'px');
        deva.style.setProperty('--ty', Math.max(top - 6, mobile ? copyBottom + 50 : 0) + 'px');
        deva.hidden = mobile && top - 6 < copyBottom + 14;
      }
    });
    // The web fonts can move the heading; lay the tree out again only if they did (relayout repaints only when the size changed).
    document.fonts?.ready.then(() => tree.relayout());
    redrawers.push(() => tree.redraw());
    setTimeout(() => deva?.classList.add('in'), reduced ? 0 : 2400);
    if (matchMedia('(hover: none)').matches && $('#heroHint')) $('#heroHint').textContent = 'Touch the tree: the light follows you.';
  })();

  await breathe();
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

  await breathe();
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

  await breathe();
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
        scrollTrigger: { trigger: '#studyPin', start: () => ($('#studyPin').offsetHeight > innerHeight - 90 ? 'bottom bottom' : 'center center+=40'), end: () => '+=' + dist() * 1.1, pin: true, scrub: 0.6, invalidateOnRefresh: true,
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

  /* ---------------- 4b. the Kathmandu Valley map ---------------- */
  $('#valley') && (function valley() {
    const root = $('#valley'), map = $('#valleyMap'), art = $('#valleyArt');
    const pins = $$('.v-pin', map), items = $$('.v-list button', root), cards = $$('.v-card', root), leads = $$('.v-leads g', map), filters = $$('.v-filters button', root);
    // the drawing is a separate file, fetched once the map is near
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      fetch(art.dataset.src).then((r) => (r.ok ? r.text() : '')).then((t) => { if (t.startsWith('<svg')) art.innerHTML = t; }).catch(() => {});
      // on phones the map scrolls sideways: start on the old city
      const sc = map.parentElement; if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) * 0.18;
    }, { rootMargin: '900px 0px' }).observe(root);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { root.classList.add('in'); o.disconnect(); } }, { threshold: 0.2 }).observe(map);
    if (reduced) root.classList.add('in');

    const on0 = pins.find((b) => b.getAttribute('aria-pressed') === 'true') || pins[0];
    let cur = on0 && on0.dataset.id;
    const select = (id) => {
      if (!id) return; cur = id;
      [...pins, ...items].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'));
      cards.forEach((c) => { c.hidden = c.dataset.id !== id; });
    };
    [...pins, ...items].forEach((b) => {
      b.addEventListener('click', () => select(b.dataset.id));
      b.addEventListener('focus', () => select(b.dataset.id));
    });
    // on a mouse, pointing at a pin is enough
    pins.forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(b.dataset.id); }));
    filters.forEach((f) => f.addEventListener('click', () => {
      const k = f.dataset.f; map.dataset.f = k;
      filters.forEach((x) => x.setAttribute('aria-pressed', x === f ? 'true' : 'false'));
      const on = (el) => k === 'all' || el.dataset.kind === k || el.classList.contains('k-' + k);
      pins.forEach((p) => p.classList.toggle('on-f', on(p)));
      leads.forEach((g) => g.classList.toggle('on-f', on(g)));
      items.forEach((b) => b.classList.toggle('off', !on(b)));
      const sel = pins.find((p) => p.dataset.id === cur);
      if (sel && !on(sel)) { const first = pins.find(on); if (first) select(first.dataset.id); }
    }));
  })();

  await breathe();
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

    // Painted with the hero banyan's own bark and leaf painters (banyan.js).
    const B = window.Banyan && window.Banyan.paint;
    const rng = (sd) => { let q = sd; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
    const col = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    const quad = (b, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, mt = 1 - t;
      return { x: mt * mt * b.x0 + 2 * mt * t * b.cx + t * t * b.x1, y: mt * mt * b.y0 + 2 * mt * t * b.cy + t * t * b.y1, w: b.w0 + (b.w1 - b.w0) * Math.pow(t, .8) };
    });
    const cubic = (p0, p1, p2, p3, w0, w1, n = 16, flare = 0) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, u = 1 - t;
      return { x: u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], y: u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1], w: (w0 + (w1 - w0) * Math.pow(t, .8)) * (1 + flare * Math.pow(u, 5)) };
    });
    // the braided trunk: five stems from the ground to the fork
    const stems = [-2, -1, 0, 1, 2].map((f) => cubic([GX + f * 13, GY + 4], [GX + f * 9, GY - 80], [GX + f * 4, FORK + 90], [GX + f * 6, FORK + 4], 22 - Math.abs(f) * 3, 12, 16, .9));
    // every leaf circle, back to front, each knowing its clump
    let topY = 1e9, botY = -1e9;
    clumps.forEach((cl) => cl.circles.forEach((q) => { topY = Math.min(topY, q.y); botY = Math.max(botY, q.y); }));
    const leafs = [];
    clumps.forEach((cl) => cl.circles.forEach((q, i) => {
      const up = 1 - (q.y - topY) / (botY - topY), left = (GX - q.x) / 420;
      leafs.push({ cl, i, q, light: Math.max(0, Math.min(1, up * .75 + left * .3 + (cl.inner ? -.25 : .1))), sp: (leafs.length * 7) % 8 });
    }));
    leafs.sort((a, b) => a.light - b.light);

    let stat = null, sprites = [], OX = 0, OY = 0, S = 1, D = 1;
    function prepare() {
      if (!B || !Wd) return;
      D = Math.min(devicePixelRatio || 1, 1.5); S = Math.min(Wd / 820, Hd / 810); OX = (Wd - 820 * S) / 2; OY = (Hd - 810 * S) / 2 + 66 * S; // room above for the crown
      stat = document.createElement('canvas'); stat.width = c.width; stat.height = c.height;
      const g = stat.getContext('2d'); g.setTransform(D * S, 0, 0, D * S, D * OX, D * OY);
      const R = rng(97);
      stems.forEach((pts) => B.tube(g, pts, R, 1, GY + 2));
      branches.slice().sort((a, b) => a.d - b.d).forEach((b) => B.tube(g, quad(b), R, 1));
      // the clusters are painted once per light level, at the screen's real resolution
      sprites = Array.from({ length: 8 }, (_, k) => B.sprites(311 + k * 977, Math.max(8, Math.round(22 * S * D)), S * D));
    }
    // Nothing is painted until the tree is close to the screen: the page loads without this work.
    let near = false;
    function resize() {
      if (!near) return;
      const rect = c.getBoundingClientRect(); Wd = rect.width; Hd = rect.height;
      const d = Math.min(devicePixelRatio || 1, 1.5); c.width = Wd * d; c.height = Hd * d; x.setTransform(d, 0, 0, d, 0, 0);
      prepare(); draw();
    }
    const ground = () => { x.beginPath(); x.moveTo(20, GY); for (let px = 20; px <= 800; px += 20) x.lineTo(px, GY + Math.sin(px * .05) * 1.5); };
    const SOIL = [[122, 88, 58], [84, 58, 36], [58, 40, 26]];
    function draw() {
      if (!near || !Wd || !B) return;
      if (!stat) prepare();
      x.save(); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, Wd, Hd); x.translate(OX, OY); x.scale(S, S);
      x.lineCap = 'round'; x.lineJoin = 'round';
      const R = rng(53);

      // soil, cut away to show the roots: darker with depth, with faint layers and stones
      const sg = x.createLinearGradient(0, GY, 0, 735);
      sg.addColorStop(0, col(SOIL[0])); sg.addColorStop(.35, col(SOIL[1])); sg.addColorStop(1, col(SOIL[2]));
      x.fillStyle = sg; ground(); x.lineTo(800, 720); x.quadraticCurveTo(410, 742, 20, 720); x.closePath(); x.fill();
      x.save(); ground(); x.lineTo(800, 720); x.quadraticCurveTo(410, 742, 20, 720); x.closePath(); x.clip();
      for (let k = 0; k < 7; k++) { const y = GY + 22 + k * 24; x.strokeStyle = `rgba(30,18,8,${.12 + R() * .1})`; x.lineWidth = 1 + R() * 2.5; x.beginPath(); x.moveTo(20, y); for (let px = 20; px <= 800; px += 40) x.lineTo(px, y + Math.sin(px * .013 + k * 2) * 5 + (R() - .5) * 3); x.stroke(); }
      pebbles.forEach((p) => { const pg = x.createRadialGradient(p.x - p.r * .4, p.y - p.r * .4, 0, p.x, p.y, p.r * 1.3); pg.addColorStop(0, 'rgba(214,190,150,.9)'); pg.addColorStop(1, 'rgba(70,50,30,.9)'); x.fillStyle = pg; x.beginPath(); x.ellipse(p.x, p.y, p.r * 1.3, p.r, 0, 0, 7); x.fill(); });
      // the grass mat along the top of the soil
      const tg = x.createLinearGradient(0, GY - 4, 0, GY + 12); tg.addColorStop(0, 'rgba(70,96,34,1)'); tg.addColorStop(1, 'rgba(70,96,34,0)');
      x.fillStyle = tg; x.fillRect(20, GY - 4, 780, 16);
      x.restore();
      // shade of the crown on the ground
      const shade = x.createRadialGradient(GX, GY, 10, GX, GY, 300); shade.addColorStop(0, 'rgba(20,14,6,.35)'); shade.addColorStop(1, 'rgba(20,14,6,0)');
      x.fillStyle = shade; x.beginPath(); x.ellipse(GX, GY, 300 * (.5 + cur.lead * .5), 16, 0, 0, 7); x.fill();

      // roots = governance: more of them, and deeper, as governance grows
      const reach = .3 + cur.gov * .7;
      roots.forEach((rt) => {
        if (rt.gate > .25 + cur.gov * .8) return;
        const n = Math.max(2, Math.round(rt.pts.length * reach));
        const pts = rt.pts.slice(0, n).map(([px, py], i) => ({ x: px, y: py, w: Math.max(1.4, rt.w * (1 - i / rt.pts.length) * (.6 + cur.gov * .6)) + 2.5 }));
        B.tube(x, pts, R, 1);
        rt.side.forEach((sd) => {
          if (sd.at >= n) return; const [px, py] = rt.pts[sd.at];
          x.strokeStyle = col(B.bark.mid); x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py);
          x.quadraticCurveTo(px + Math.cos(sd.a) * sd.l * .5, py + 6, px + Math.cos(sd.a) * sd.l, py + Math.abs(Math.sin(sd.a)) * sd.l * .5 + 4); x.stroke();
        });
      });

      // trunk and limbs, painted once
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(stat, 0, 0); x.restore();

      // successor = an aerial root that thickens into a second trunk
      const sw = 2 + cur.succ * 22, sx = prop.x;
      if (cur.succ > .03) {
        if (cur.succ > .4) for (let k = -1; k <= 1; k += 2) B.tube(x, cubic([sx, GY - 2], [sx + k * 14, GY + 8], [sx + k * 28, GY + 20], [sx + k * (30 + cur.succ * 40), GY + 30 + cur.succ * 20], 3 + cur.succ * 5, 1.5, 8), R, 1);
        B.tube(x, cubic([sx, prop.y], [sx - 2, prop.y + 90], [sx + 2, GY - 60], [sx, GY + 4], sw * .55, sw, 18, .5 + cur.succ * .6), R, 1, GY + 2);
      }
      // thin hanging roots: room for the next generation
      x.strokeStyle = col(B.bark.mid, .8); x.lineWidth = 1.2;
      hanging.forEach((h) => { x.beginPath(); x.moveTo(h.x, h.y); for (let k = 0; k <= h.l; k += 6) x.lineTo(h.x + Math.sin(k * .06 + h.wob) * 1.5, h.y + k); x.stroke(); });

      // canopy = the current leader: fuller as the leader plans the step back
      const gate = .3 + cur.lead * .75, per = Math.round(5 + cur.lead * 7), L = B.levels - 1;
      leafs.forEach((lf) => {
        if (lf.cl.gate >= gate || lf.i >= per) return;
        const sp = sprites[lf.sp], img = sp.levels[Math.round(lf.light * L)], size = lf.q.r * 4.4;
        x.drawImage(img, lf.q.x - size / 2, lf.q.y - size / 2, size, size);
      });

      // continuity = figs in the canopy and seedlings on the ground
      figs.forEach((f) => {
        if (f.gate > cur.cont) return;
        const fg = x.createRadialGradient(f.x - 1.6, f.y - 1.6, .5, f.x, f.y, 5); fg.addColorStop(0, '#f0a070'); fg.addColorStop(.6, '#b8482a'); fg.addColorStop(1, '#6a2414');
        x.fillStyle = fg; x.beginPath(); x.arc(f.x, f.y, 4.6, 0, 7); x.fill();
      });
      seedlings.forEach((sd) => {
        if (sd.gate > cur.cont * 1.05) return;
        const h = 16 * sd.s; x.strokeStyle = 'rgb(92,120,44)'; x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(sd.x, GY); x.quadraticCurveTo(sd.x - 2, GY - h * .6, sd.x, GY - h); x.stroke();
        [[-1, -.2], [1, .2]].forEach(([dir, rot]) => {
          const lg = x.createLinearGradient(sd.x, GY - h - 3, sd.x + dir * 10, GY - h + 3); lg.addColorStop(0, 'rgb(150,186,64)'); lg.addColorStop(1, 'rgb(62,96,30)');
          x.fillStyle = lg; x.beginPath(); x.ellipse(sd.x + dir * 5 * sd.s, GY - h + 1, 5.4 * sd.s, 2.5 * sd.s, rot + dir * .5, 0, 7); x.fill();
        });
      });

      x.fillStyle = C.muted; x.font = 'italic 400 15px ' + getComputedStyle(document.body).fontFamily; x.textAlign = 'center';
      x.fillText('governance: the roots', GX, 712);
      if (cur.succ > .03) { x.fillStyle = 'rgba(245,232,210,.92)'; x.fillText('successor', sx, GY + 24); }
      x.restore();
    }
    redrawers.push(() => { readColours(); draw(); });
    addEventListener('pagehide', () => { [stat, c].forEach((k) => { if (k) k.width = k.height = 0; }); stat = null; sprites = []; });
    addEventListener('pageshow', (e) => { if (e.persisted) resize(); });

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
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); near = true; resize(); }, { rootMargin: '700px 0px' }).observe(c);
    update();
  })();

  await breathe();
  /* ---------------- 6. researcher / principal, and the career rings ---------------- */
  $('#portrait') && (function practice() {
    const tabs = $$('.toggle button'), fig = $('#portrait');
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === b)));
      fig.dataset.role = b.dataset.role;
      $$('.role-copy').forEach((c) => {
        const on = c.dataset.for === b.dataset.role; c.hidden = !on;
        if (on && !reduced && hasGsap) { gsap.fromTo(c, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' });  }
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
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const valid = (d) => {
      const msg = !d.name ? 'Please add your full name.' : !EMAIL.test(d.email || '') ? 'Please add a valid email address.' : !d.msg ? 'Please tell us what you are planning.' : '';
      err.hidden = !msg; err.textContent = msg; return !msg;
    };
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
        err.textContent = x.message === 'too_many' ? 'Too many messages in a short time. Please try again later.' : x.message === 'invalid_email' ? 'Please add a valid email address.' : 'The message could not be sent just now. Please try again in a moment.';
      } finally { btn.disabled = false; btn.textContent = 'Send message'; }
    });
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

  await breathe();
  /* gentle entrances */
  if (!reduced && hasGsap) {
    $$('.lede, .roles, .streams li, .feat, .contact, .sliders .sl, .w-list li, .prose, .valley-head').forEach((el) => {
      if (el.closest('.hero')) return;
      gsap.from(el, { opacity: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
    if ($('.hero')) gsap.from('.hero .lede, .hero .actions, .hero-foot', { opacity: 0, y: 16, duration: 1.2, stagger: .15, delay: 1.2, ease: 'power3.out' });
  }
  if (hasGsap) ScrollTrigger.refresh();
  if (location.hash.length > 1) setTimeout(() => goTo(location.hash), 300);
})();
