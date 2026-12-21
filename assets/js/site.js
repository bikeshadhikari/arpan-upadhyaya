/* Roots to Summit: behaviour. GSAP + ScrollTrigger + Lenis (self-hosted, see /assets/vendor). */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COMPACT = '(max-width: 900px), (max-aspect-ratio: 4/5) and (max-width: 1400px)';
  const WIDE = '(min-width: 901px) and (min-aspect-ratio: 4/5), (min-width: 1401px)';
  const isDesktop = () => !matchMedia(COMPACT).matches;
  const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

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
    if (!el) return;
    if (lenis) lenis.scrollTo(hash === '#top' ? 0 : el, { offset: 0, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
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
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; lenis?.start(); }
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    open ? lenis?.stop() : lenis?.start();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  // active link
  const links = $$('.nav a[href^="#"]');
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => io.observe(s));

  /* ---------------- growing titles ---------------- */
  function growTitle(el, from = { w: 200, wd: 75 }, to = null, opts = {}) {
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
  (function banyan() {
    const c = $('#banyan'), hero = c.parentElement, x = c.getContext('2d');
    let W, H, D = Math.min(devicePixelRatio || 1, 2), segs = [], roots = [], leaves = [], bx, gy, mobile, t0 = performance.now(), running = true, raf;
    const m = { x: .8, y: .2, tx: .8, ty: .2, vx: 0, last: 0 };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    function build() {
      segs = []; roots = []; leaves = []; seed = 7;
      mobile = !isDesktop();
      gy = H * (mobile ? .96 : .86); bx = W * (mobile ? .5 : .70);
      let trunk = H * .2;
      if (mobile) {
        // fit the tree in the space under the buttons
        const actions = hero.querySelector('.actions');
        const top = actions ? actions.getBoundingClientRect().bottom - hero.getBoundingClientRect().top : H * .6;
        trunk = Math.max(28, Math.min(W * .2, (gy - top - 20) / 3.4));
      }
      const leafSpread = mobile ? 34 : 60;
      function br(xa, ya, ang, len, w, d, st) {
        const xb = xa + Math.cos(ang) * len, yb = ya + Math.sin(ang) * len, dur = .32 + d * .02;
        segs.push({ xa, ya, xb, yb, w, d, st, dur });
        if (d >= 7 || len < (mobile ? 6 : 10)) { for (let i = 0; i < (mobile ? 8 : 11); i++) leaves.push({ x: xb + (rnd() - .5) * leafSpread, y: yb + (rnd() - .5) * leafSpread * .56, r: (mobile ? 1.6 : 2) + rnd() * (mobile ? 2.4 : 3.4), st: st + dur + rnd() * .6, ph: rnd() * 6 }); return; }
        const n = d < 1 ? 3 : d < 2 ? 2 : (rnd() > .45 ? 3 : 2);
        for (let i = 0; i < n; i++) {
          const spread = d < 1 ? 0.85 : d < 3 ? 0.7 : 0.5, a = ang + (i - (n - 1) / 2) * spread + (rnd() - .5) * .35;
          const target = a < -Math.PI / 2 ? -Math.PI * .97 : -0.03; // banyan limbs reach sideways
          const na = d >= 1 ? a + (target - a) * (0.1 + d * 0.025) : a;
          br(xb, yb, na, len * (d < 2 ? .74 : .72), w * .64, d + 1, st + dur * .85);
        }
      }
      br(bx, gy, -Math.PI / 2, trunk, Math.max(mobile ? 12 : 22, W * .016), 0, 0);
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
    function size() {
      W = hero.clientWidth; H = hero.clientHeight;
      c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); build();
    }
    new ResizeObserver(() => { const w = hero.clientWidth; if (Math.abs(w - W) > 2 || Math.abs(hero.clientHeight - H) > 80) size(); }).observe(hero);
    size();
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); m.tx = (e.clientX - r.left) / W; m.ty = (e.clientY - r.top) / H; m.last = performance.now(); });
    if (matchMedia('(hover: none)').matches) $('#heroHint').textContent = 'Touch the tree: you are the light.';

    const label = (txt, px) => { x.fillStyle = '#D5DBC8'; x.font = `italic 300 ${mobile ? 12 : 14}px Literata, serif`; x.textAlign = 'center'; x.fillText(txt, px, gy + (mobile ? 20 : 26)); };
    function frame(now) {
      const t = reduced ? 30 : (now - t0) / 1000;
      if (now - m.last > 4000 && !reduced) { m.tx = .62 + Math.sin(t * .25) * .2; m.ty = .22 + Math.cos(t * .2) * .08; }
      m.vx = m.tx - m.x; m.x += m.vx * .05; m.y += (m.ty - m.y) * .05;
      x.clearRect(0, 0, W, H);
      const lx = m.x * W, ly = m.y * H;
      let g = x.createRadialGradient(lx, ly, 0, lx, ly, W * .45);
      g.addColorStop(0, 'rgba(239,179,148,.20)'); g.addColorStop(1, 'rgba(239,179,148,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const wind = reduced ? 0 : Math.sin(t * .7) * 1.5 + m.vx * 60;
      g = x.createLinearGradient(0, gy - 40, 0, H); g.addColorStop(0, 'rgba(181,190,164,0)'); g.addColorStop(1, 'rgba(181,190,164,.08)');
      x.fillStyle = g; x.fillRect(0, gy - 40, W, H);
      x.strokeStyle = 'rgba(181,190,164,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(mobile ? 0 : W * .34, gy); x.lineTo(W, gy); x.stroke();

      roots.forEach((r) => {
        const p = ease((t - r.st) / 1.6); if (p <= 0) return;
        const yEnd = r.y + (gy - r.y) * p, thick = r.trunk ? ease((t - r.st - 1.4) / 2.2) : 0;
        x.strokeStyle = r.trunk ? `rgba(120,140,125,${.55 + thick * .4})` : 'rgba(150,165,145,.32)';
        x.lineWidth = r.trunk ? 1 + thick * (mobile ? 7 : 13) : .8;
        x.beginPath(); x.moveTo(r.x, r.y);
        for (let yy = r.y; yy <= yEnd; yy += 6) x.lineTo(r.x + Math.sin(yy * .03 + r.wob) * (r.trunk ? 1 : 2.5) + wind * .2 * (1 - (yy - r.y) / (gy - r.y)), yy);
        x.stroke();
        if (r.trunk && thick > .6 && !mobile) { x.globalAlpha = (thick - .6) / .4; label(`generation ${r.gen}`, r.x); x.globalAlpha = 1; }
      });
      x.lineCap = 'round';
      segs.forEach((s) => {
        const p = ease((t - s.st) / s.dur); if (p <= 0) return;
        const sway = wind * s.d * .25;
        x.strokeStyle = s.d < 2 ? '#5B6F63' : `rgba(110,130,115,${1 - s.d * .07})`;
        x.lineWidth = Math.max(.7, s.w);
        x.beginPath(); x.moveTo(s.xa + wind * (s.d - 1) * .25 * (s.d > 0), s.ya); x.lineTo(s.xa + (s.xb - s.xa) * p + sway * p, s.ya + (s.yb - s.ya) * p); x.stroke();
      });
      if (!mobile) { x.globalAlpha = Math.max(0, Math.min(1, t - 5.4)); label('generation 1', bx); x.globalAlpha = 1; }
      leaves.forEach((l) => {
        const p = ease((t - l.st) / .8); if (p <= 0) return;
        const sx = l.x + Math.sin(t * 1.3 + l.ph) * 1.6 + wind * 1.3, sy = l.y + Math.cos(t * 1.1 + l.ph) * 1.2;
        const near = Math.max(0, 1 - Math.hypot(sx - lx, sy - ly) / 260);
        x.fillStyle = `rgba(${181 + near * 58},${190 - near * 11},${164 - near * 16},${(.32 + near * .55) * p})`;
        x.beginPath(); x.ellipse(sx, sy, l.r * p, l.r * .62 * p, l.ph, 0, 7); x.fill();
      });
      if (running && !reduced) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    new IntersectionObserver(([en]) => {
      const was = running; running = en.isIntersecting;
      if (running && !was && !reduced) raf = requestAnimationFrame(frame);
    }).observe(hero);
  })();

  /* ---------------- 2. the question ---------------- */
  (function question() {
    const words = $$('#qText .w'), labels = $$('.vword text');
    const show = (i) => words.forEach((w, k) => {
      const on = k < i;
      w.classList.toggle('gone', on);
      const lbl = labels.find((l) => l.dataset.k === w.dataset.k);
      if (lbl) { lbl.style.opacity = on ? 1 : 0; lbl.style.transition = 'opacity .5s'; }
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

  /* ---------------- 3. research network ---------------- */
  (function research() {
    const DATA = [
      { name: 'Succession', topics: [
        ['Succession planning', 'Whether, when and how families plan the transfer of leadership and ownership, and what makes a plan hold.'],
        ['Succession readiness', 'When is a successor ready, and who decides? The signals families, boards and employees read before a handover.'],
        ['Intergenerational transition', 'The years around a handover, when two generations share the business.']] },
      { name: 'Next-generation leadership', topics: [
        ['Founder and successor relationships', 'Trust, mentoring and letting go between the generation that built and the one that inherits.'],
        ['Next-generation leadership', 'How successors build legitimacy, competence and commitment of their own.']] },
      { name: 'Governance', topics: [
        ['Family business governance', 'Boards, family councils and decision rights that keep family and business in balance.'],
        ['Family and business dynamics', 'How relationships, values and identity shape business decisions, and the reverse.']] },
      { name: 'Continuity and context', topics: [
        ['Family business sustainability', 'What lets a family business last beyond one generation: strategy, renewal and stewardship.'],
        ['Family businesses in Nepal', 'Family firms in trade, manufacturing, hospitality, education and services: a large and little-studied part of the economy.'],
        ['South Asia and emerging economies', 'Succession in cultural and institutional settings that most research has not covered.']] }
    ];
    const wrap = $('#net'), svg = $('#netSvg'), btns = $('#netButtons'), card = $('#netCard');
    const VB = { w: 1600, h: 900 }, origin = [800, 70];
    const pillarPos = [[260, 330], [640, 420], [980, 390], [1330, 330]];
    svg.setAttribute('viewBox', `0 0 ${VB.w} ${VB.h}`);
    let paths = '', html = `<span class="node root" style="left:${origin[0] / 16}%;top:${origin[1] / 9}%"><i></i></span>`;
    const all = [];
    DATA.forEach((p, pi) => {
      const [px, py] = pillarPos[pi];
      paths += `<path data-p="${pi}" d="M${origin[0]} ${origin[1]} C ${origin[0]} ${py - 120}, ${px} ${origin[1] + 80}, ${px} ${py}" stroke-width="2.4" opacity=".75"/>`;
      html += `<button class="node pillar" data-p="${pi}" style="left:${px / 16}%;top:${py / 9}%"><i></i><span>${p.name}</span></button>`;
      p.topics.forEach(([t, d], ti) => {
        const n = p.topics.length, kx = px + (ti - (n - 1) / 2) * 190, ky = py + 170 + (ti % 2) * 90;
        paths += `<path data-p="${pi}" data-t="${ti}" d="M${px} ${py} C ${px} ${py + 70}, ${kx} ${ky - 90}, ${kx} ${ky}" stroke-width="1.1" opacity=".45"/>`;
        html += `<button class="node" data-p="${pi}" data-t="${ti}" style="left:${kx / 16}%;top:${ky / 9}%"><i></i><span>${t}</span></button>`;
        all.push({ pi, ti, t, d });
      });
    });
    svg.innerHTML = paths; btns.innerHTML = html;
    function select(pi, ti) {
      $$('.node', btns).forEach((b) => b.classList.toggle('on', +b.dataset.p === pi && (ti == null ? !b.dataset.t : +b.dataset.t === ti)));
      $$('path', svg).forEach((p) => p.classList.toggle('hl', +p.dataset.p === pi && (p.dataset.t == null || ti == null || +p.dataset.t === ti)));
      const item = ti == null ? null : all.find((a) => a.pi === pi && a.ti === ti);
      $('b', card).textContent = item ? item.t : DATA[pi].name;
      $('p', card).textContent = item ? item.d : `${DATA[pi].topics.length} lines of inquiry: ${DATA[pi].topics.map((t) => t[0].toLowerCase()).join(', ')}.`;
      $('.pillar', card).textContent = item ? DATA[pi].name : 'Research area';
    }
    btns.addEventListener('pointerover', (e) => { const b = e.target.closest('button.node'); if (b && isDesktop()) select(+b.dataset.p, b.dataset.t ? +b.dataset.t : null); });
    btns.addEventListener('focusin', (e) => { const b = e.target.closest('button.node'); if (b) select(+b.dataset.p, b.dataset.t ? +b.dataset.t : null); });
    btns.addEventListener('click', (e) => { const b = e.target.closest('button.node'); if (b) select(+b.dataset.p, b.dataset.t ? +b.dataset.t : null); });
    select(0, 1);
    if (!reduced && hasGsap) {
      $$('path', svg).forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      gsap.to($$('path', svg), { strokeDashoffset: 0, duration: 1.6, stagger: .05, ease: 'power2.inOut', scrollTrigger: { trigger: wrap, start: 'top 75%', once: true },
        onComplete: () => $$('path', svg).forEach((p) => (p.style.strokeDasharray = 'none')) });
      gsap.from($$('.node', btns), { opacity: 0, scale: .8, duration: .8, stagger: .04, delay: .5, ease: 'power2.out', scrollTrigger: { trigger: wrap, start: 'top 75%', once: true } });
    }
  })();

  /* ---------------- 4. doctoral study ---------------- */
  (function study() {
    const track = $('#track'), cards = $$('.ch', track), bar = $('#progBar'), label = $('#progLabel');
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
          scrollTrigger: { trigger: '#studyPin', start: 'top top', end: () => '+=' + dist() * 1.1, pin: true, scrub: 0.6, invalidateOnRefresh: true,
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

  /* ---------------- 5. readiness lens ---------------- */
  (function lens() {
    const form = $('#lens'), c = $('#lensTree'), x = c.getContext('2d');
    const v = { gov: .6, succ: .35, lead: .5, cont: .25 }, cur = { ...v };
    let raf = null, size = 0;
    function resize() { size = c.clientWidth; const D = Math.min(devicePixelRatio || 1, 2); c.width = size * D; c.height = size * (740 / 820) * D; x.setTransform(D, 0, 0, D, 0, 0); draw(); }
    function draw() {
      const S = size / 820; x.save(); x.clearRect(0, 0, size, size); x.scale(S, S);
      const gx = 410, gy = 610;
      const gg = x.createLinearGradient(0, gy, 0, 740); gg.addColorStop(0, 'rgba(54,64,59,.09)'); gg.addColorStop(1, 'rgba(54,64,59,0)'); x.fillStyle = gg; x.fillRect(0, gy, 820, 130);
      x.strokeStyle = 'rgba(54,64,59,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(30, gy); x.lineTo(790, gy); x.stroke();
      x.strokeStyle = '#36403B'; x.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (.12 + i * .095), f = 1 - Math.abs(i - 4) / 6, L = 60 + cur.gov * 150 * f;
        x.lineWidth = 2 + cur.gov * 6 * (1 - Math.abs(i - 4) / 5);
        x.beginPath(); x.moveTo(gx, gy); x.quadraticCurveTo(gx + Math.cos(a) * L * .5, gy + 30, gx + Math.cos(a) * L, gy + Math.sin(a) * L * .6); x.stroke();
      }
      x.strokeStyle = '#17251F'; x.lineWidth = 26; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx, 320); x.stroke();
      const sh = 320 + (1 - cur.succ) * 200;
      x.strokeStyle = '#36403B'; x.lineWidth = 2 + cur.succ * 18; x.beginPath(); x.moveTo(gx - 170, gy); x.lineTo(gx - 170, sh); x.stroke();
      x.setLineDash([4, 6]); x.lineWidth = 1.5; x.strokeStyle = 'rgba(54,64,59,.4)'; x.beginPath(); x.moveTo(gx + 170, 300); x.lineTo(gx + 170, gy); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#36403B'; x.font = 'italic 300 16px Literata, serif'; x.textAlign = 'center';
      x.fillText('successor trunk', gx - 170, gy + 28); x.fillText('room for the next', gx + 170, gy + 28);
      x.strokeStyle = '#17251F'; x.lineWidth = 9;
      [[-230, 270], [-120, 220], [0, 200], [120, 220], [230, 280]].forEach(([dx, y2]) => { x.beginPath(); x.moveTo(gx, 350); x.quadraticCurveTo(gx + dx * .5, 290, gx + dx, y2); x.stroke(); });
      let seed = 3; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 900; i++) {
        const a = r() * Math.PI, rr = r(), px = gx + Math.cos(a) * 300 * Math.sqrt(rr), py = 280 - Math.sin(a) * 200 * Math.sqrt(rr);
        const lit = r() < cur.lead * .6, keep = r() < .35 + cur.lead * .65, c1 = r(), c2 = r(), c3 = r(), rot = r() * 3;
        if (!keep) continue;
        x.fillStyle = lit ? 'rgba(239,179,148,.7)' : `rgba(${80 + c1 * 60},${100 + c2 * 50},${85 + c3 * 40},.55)`;
        x.beginPath(); x.ellipse(px, py, 5.5, 3.4, rot, 0, 7); x.fill();
      }
      const seeds = Math.round(cur.cont * 18);
      for (let i = 0; i < 18; i++) { const sx = gx - 280 + r() * 560, sy = gy - 5 - r() * 6; if (i < seeds) { x.fillStyle = '#A3243A'; x.beginPath(); x.arc(sx, sy, 4, 0, 7); x.fill(); } }
      x.restore();
    }
    const STAGES = [[35, 'Seedling'], [60, 'Taking root'], [80, 'Growing strong'], [101, 'Ready to stand']];
    const ADVICE = {
      gov: 'The roots are shallow. Start with clear roles and a regular family forum before any handover.',
      succ: 'The successor trunk is thin. That is where most transitions break: give the successor real responsibility, early.',
      lead: 'The canopy is crowded. The current leader needs a timeline and a meaningful role after stepping back.',
      cont: 'Few seeds on the ground. Write the plan down, so the mission can outlast one leader.'
    };
    function update() {
      $$('input', form).forEach((i) => { v[i.name] = i.value / 100; i.style.setProperty('--p', i.value + '%'); });
      const score = Math.round((v.gov * .25 + v.succ * .3 + v.lead * .2 + v.cont * .25) * 100);
      $('#score').textContent = score;
      $('#stage').textContent = STAGES.find(([n]) => score < n)[1];
      const weakest = Object.keys(v).sort((a, b) => v[a] - v[b])[0];
      $('#advice').textContent = score >= 80 ? 'Strong on every count. Keep reviewing the plan every year, and prepare the generation after next.' : ADVICE[weakest];
      if (reduced) { Object.assign(cur, v); draw(); return; }
      if (!raf) raf = requestAnimationFrame(function step() {
        let moving = false;
        for (const k in v) { cur[k] += (v[k] - cur[k]) * .15; if (Math.abs(v[k] - cur[k]) > .002) moving = true; else cur[k] = v[k]; }
        draw(); raf = moving ? requestAnimationFrame(step) : null;
      });
    }
    form.addEventListener('input', update);
    new ResizeObserver(resize).observe(c);
    update();
  })();

  /* ---------------- 6. researcher / principal ---------------- */
  (function practice() {
    const tabs = $$('.toggle button'), fig = $('#portrait');
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === b)));
      fig.dataset.role = b.dataset.role;
      $$('.role-copy').forEach((c) => {
        const on = c.dataset.for === b.dataset.role; c.hidden = !on;
        if (on && !reduced && hasGsap) { gsap.fromTo(c, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }); growTitle($('.grow-title', c), { w: 200, wd: 75 }, { w: 340, wd: 84 }, { immediate: true, duration: 1.2 }); }
      });
    }));
    const svg = $('#ringSvg'), items = $$('.rings li');
    svg.innerHTML = items.map((_, i) => `<circle cx="100" cy="100" r="${92 - i * 20}" fill="none" stroke="#B5BEA4" stroke-width="1.2"/>`).join('') + '<circle cx="100" cy="100" r="6" fill="#A3243A"/>';
    const circles = $$('circle', svg);
    items.forEach((li, i) => {
      const on = (s) => { circles[i].setAttribute('stroke', s ? '#A3243A' : '#B5BEA4'); circles[i].setAttribute('stroke-width', s ? 2.4 : 1.2); };
      li.addEventListener('pointerenter', () => on(true)); li.addEventListener('pointerleave', () => on(false));
    });
    if (!reduced && hasGsap) gsap.from(circles, { attr: { r: 0 }, duration: 1.4, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: svg, start: 'top 85%', once: true } });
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
  function setTopic(topic) { const r = $(`#contactForm input[name=topic][value="${topic}"]`); if (r) r.checked = true; }
  $('#contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target), name = String(f.get('name') || '').trim(), msg = String(f.get('msg') || '').trim();
    $('#formErr').hidden = !!(name && msg);
    if (!name || !msg) return;
    const org = String(f.get('org') || '').trim();
    const text = `Hello Dr. Upadhyaya,\n\nTopic: ${f.get('topic')}\nName: ${name}${org ? `\nOrganisation: ${org}` : ''}\n\n${msg}`;
    window.open(`https://wa.me/9779885065757?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });

  /* gentle entrances */
  if (!reduced && hasGsap) {
    $$('.lede, .roles, .streams li, .feat, .contact, .sliders .sl').forEach((el) => {
      if (el.closest('.hero')) return;
      gsap.from(el, { opacity: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    gsap.from('.hero .lede, .hero .actions, .hero-foot', { opacity: 0, y: 16, duration: 1.2, stagger: .15, delay: 1.2, ease: 'power3.out' });
  }
  if (location.hash.length > 1) setTimeout(() => goTo(location.hash), 300);
})();
