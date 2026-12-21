/* Dr. Arpan Upadhyaya — site behaviour (vanilla JS, no dependencies) */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let CONFIG = {};

  /* ---------- nav ---------- */
  const nav = $('#nav'), toggle = $('#navToggle'), links = $('#navLinks');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open); links.classList.toggle('open', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('a', links).forEach(a => a.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false'); links.classList.remove('open');
  }));
  // active link
  const sections = $$('a', links).map(a => $(a.getAttribute('href'))).filter(Boolean);
  const activeObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('a', links).forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => activeObs.observe(s));

  /* ---------- reveal on scroll ---------- */
  const revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const watchReveal = root => $$('.reveal:not(.in)', root).forEach((el, i) => {
    el.style.transitionDelay = (el.closest('.hero') ? i * 0.09 : (i % 6) * 0.06) + 's';
    revealObs.observe(el);
  });
  watchReveal(document);

  /* ---------- count-up ---------- */
  $$('.count').forEach(el => {
    const to = +el.dataset.to;
    if (reduce) { el.textContent = to; return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now();
      const tick = t => { const p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    io.observe(el);
  });

  /* ---------- rotating research lens ---------- */
  const words = ['succession readiness', 'next-generation leadership', 'founder–successor relationships', 'family enterprise governance', 'intergenerational transition', 'family-owned educational institutions', 'continuity across generations'];
  const lw = $('#lensWord'); let wi = 0;
  if (lw && !reduce) setInterval(() => {
    lw.classList.add('out');
    setTimeout(() => { wi = (wi + 1) % words.length; lw.textContent = words[wi]; lw.classList.remove('out'); }, 500);
  }, 3000);

  /* ---------- hero growth rings (canvas) ---------- */
  (function rings() {
    const c = $('#rings'); if (!c) return;
    const ctx = c.getContext('2d');
    let w, h, dpr, cx, cy, maxR, running = true, start = performance.now();
    const N = 26;
    const seeds = Array.from({ length: N }, (_, i) => ({ a: Math.random() * 6.28, b: Math.random() * 6.28, k: 0.6 + Math.random() * 0.8, gap: 1 + (Math.sin(i * 1.7) * 0.35) }));
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = w < 900;
      cx = mobile ? w * 0.5 : w * 0.72; cy = mobile ? h * 0.26 : h * 0.46;
      maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.02;
      if (reduce) draw(1e9);
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      const el = (t - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
      let r = 34;
      for (let i = 0; i < N; i++) {
        r += (maxR / N) * seeds[i].gap * 0.98;
        const grow = Math.min(1, Math.max(0, (el * 1.4 - i * 0.07)));      // rings appear outward
        if (grow <= 0) break;
        const s = seeds[i], R = r * (0.6 + 0.4 * easeOut(grow));
        const ox = cx + mouse.x * (i / N) * 18, oy = cy + mouse.y * (i / N) * 18;
        ctx.beginPath();
        for (let a = 0; a <= 6.2832 + 0.01; a += 0.05) {
          const wob = Math.sin(a * 3 + s.a + el * 0.15 * s.k) * 3.2 * (1 + i * 0.12)
                    + Math.sin(a * 5 + s.b - el * 0.1) * 1.8 * (1 + i * 0.06)
                    + Math.sin(a * 2 + s.a * 0.5) * R * 0.035;
          const rr = R + wob;
          const x = ox + Math.cos(a) * rr * 1.04, y = oy + Math.sin(a) * rr;
          a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        const heart = i < 3;
        const alpha = (heart ? 0.42 : 0.22 - i * 0.0055) * grow;
        ctx.strokeStyle = `rgba(214,180,117,${Math.max(alpha, 0.03)})`;
        ctx.lineWidth = heart ? 1.1 : (i % 4 === 0 ? 1 : 0.6);
        ctx.stroke();
      }
      // heartwood glow
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 220);
      g.addColorStop(0, 'rgba(214,180,117,.10)'); g.addColorStop(1, 'rgba(214,180,117,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    const easeOut = p => 1 - Math.pow(1 - p, 3);
    function loop(t) { if (running) draw(t); if (!reduce) requestAnimationFrame(loop); }
    addEventListener('resize', size); size();
    if (reduce) { draw(1e9); return; }
    addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - 0.5) * 2; mouse.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    new IntersectionObserver(([e]) => running = e.isIntersecting).observe(c);
    requestAnimationFrame(loop);
  })();

  /* ---------- three-circle model ---------- */
  const ZONES = {
    1: ['Family members outside the business', 'Spouses, children and relatives who neither own shares nor work in the enterprise, yet feel every decision it makes.', 'How do we remain one family through a transition most of us will not control?'],
    2: ['Non-family owners', 'Investors, partners or co-founders who hold equity but are not part of the family.', 'Will the next leader protect the value, and the terms, on which we invested?'],
    3: ['Non-family employees', 'Managers, faculty and staff whose careers depend on the enterprise but not on the family.', 'Will merit still count after the transition, and is there a future for me here?'],
    4: ['Family owners not in management', 'Family members who hold ownership but do not work in the enterprise.', 'How do we act as responsible owners without reaching into management?'],
    5: ['Family employees without ownership', 'Family members who work in the enterprise but hold no equity, often the next generation.', 'Is my position earned, and is there a fair path from role to ownership?'],
    6: ['Non-family owner-managers', 'Professionals who hold equity and lead day to day, but sit outside the family.', 'How do I keep authority and trust as the next generation arrives?'],
    7: ['Family owner-manager', 'The founder, in most first-generation enterprises: family member, owner and leader at once.', 'Can I separate what I own, what I lead and who I am, and hand each on separately and on purpose?']
  };
  const card = $('#zoneCard');
  function setZone(z) {
    const [t, d, q] = ZONES[z];
    $('#zN').textContent = z; $('#zT').textContent = t; $('#zD').textContent = d; $('#zQ').textContent = q;
    $$('.z').forEach(p => p.classList.toggle('on', p.dataset.z == z));
    $$('.vn text').forEach((tx, i) => tx.classList.toggle('on', i + 1 == z));
    $$('.venn__keys button').forEach(b => b.setAttribute('aria-selected', b.dataset.z == z));
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
  }
  $$('.z').forEach(p => p.addEventListener('click', () => setZone(p.dataset.z)));
  $$('.venn__keys button').forEach(b => b.addEventListener('click', () => setZone(b.dataset.z)));
  setZone(7);

  /* ---------- succession readiness lens ---------- */
  const DIMS = ['Successor', 'Incumbent', 'Governance', 'Continuity'];
  const ITEMS = [
    [0, 'A potential successor has been identified and is building experience inside and outside the enterprise.'],
    [0, 'The successor’s competence is recognised by family, staff and key stakeholders.'],
    [1, 'The current leader has a clear, shared timeline for stepping back.'],
    [1, 'The current leader has a meaningful role or purpose planned for life after the transition.'],
    [2, 'Roles, decision rights and ownership arrangements are documented and understood.'],
    [2, 'The family has a regular forum (council, meeting or charter) for discussing the business.'],
    [3, 'A written succession plan exists and is reviewed periodically.'],
    [3, 'The enterprise’s mission and values are articulated clearly enough to outlast any single leader.']
  ];
  const ADVICE = {
    0: 'Successor development is the weakest link: invest in structured experience, mentoring and visible responsibility.',
    1: 'The incumbent’s exit is unclear: a shared timeline and a meaningful post-transition role ease letting go.',
    2: 'Governance is thin: documented roles and a family forum turn private tension into managed decisions.',
    3: 'Continuity is under-planned: a written, reviewed plan and an explicit statement of values carry the enterprise beyond one leader.'
  };
  const form = $('#lensForm');
  if (form) {
    form.innerHTML = ITEMS.map(([d, t], i) => `
      <fieldset class="lq" style="border:1px solid var(--line-dark);margin:0">
        <legend class="sr" style="position:absolute;left:-9999px">${esc(t)}</legend>
        <span class="lq__dim">${DIMS[d]}</span>
        <p class="lq__t">${esc(t)}</p>
        <div class="lq__scale">
          ${[1, 2, 3, 4, 5].map(v => `<input type="radio" id="q${i}v${v}" name="q${i}" value="${v}" ${v === 3 ? 'checked' : ''}><label for="q${i}v${v}">${v}</label>`).join('')}
        </div>
        <div class="lq__ends"><span>Not at all</span><span>Fully in place</span></div>
      </fieldset>`).join('') +
      `<a href="#contact" class="btn btn--brass lens__cta" data-topic="Family business consulting" id="lensCta">Discuss your results <span aria-hidden="true">→</span></a>`;
    form.addEventListener('change', scoreLens);
    scoreLens();
  }
  function scoreLens() {
    const vals = ITEMS.map((_, i) => +(form.querySelector(`input[name=q${i}]:checked`) || { value: 3 }).value);
    const dim = DIMS.map((_, d) => ITEMS.reduce((s, [dd], i) => dd === d ? s + vals[i] : s, 0) / 2); // 1..5
    const score = Math.round((vals.reduce((a, b) => a + b, 0) - 8) / 32 * 100);
    $('#lensScore').textContent = score;
    $('#lensBand').textContent = score >= 70 ? 'Well prepared' : score >= 40 ? 'Developing' : 'Early stage';
    const weakest = dim.indexOf(Math.min(...dim));
    $('#lensAdvice').textContent = Math.min(...dim) >= 4.5 ? 'Strong across all four dimensions. The work now is to keep the plan alive and revisit it as the family changes.' : ADVICE[weakest];
    drawRadar(dim);
    window.__lensSummary = `Readiness Lens score ${score}/100 (` + DIMS.map((n, i) => `${n} ${dim[i]}/5`).join(', ') + ')';
  }
  function drawRadar(dim) {
    const svg = $('#radar'), C = 110, R = 60, n = DIMS.length;
    const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
    let s = '';
    for (let k = 1; k <= 5; k++) s += `<polygon class="grid" points="${DIMS.map((_, i) => pt(i, R * k / 5).join(',')).join(' ')}"/>`;
    DIMS.forEach((d, i) => { const [x, y] = pt(i, R); s += `<line class="axis" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`; const [lx, ly] = pt(i, R + 14); s += `<text class="lbl" x="${lx}" y="${ly + 3}" text-anchor="${i === 1 ? 'start' : i === 3 ? 'end' : 'middle'}">${d}</text>`; });
    s += `<polygon class="shape" points="${dim.map((v, i) => pt(i, R * v / 5).join(',')).join(' ')}"/>`;
    s += dim.map((v, i) => { const [x, y] = pt(i, R * v / 5); return `<circle cx="${x}" cy="${y}" r="3" fill="#D6B475"/>`; }).join('');
    svg.innerHTML = s;
  }

  /* ---------- topic prefill from cards ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-topic]'); if (!a) return;
    const sel = $('#topicSelect'); if (sel) sel.value = a.dataset.topic;
    const msg = $('#contactForm textarea');
    if (a.id === 'lensCta' && msg && !msg.value && window.__lensSummary) msg.value = window.__lensSummary + '\n\n';
  });

  /* ---------- content from data file ---------- */
  fetch('assets/data/site.json').then(r => r.json()).then(render).catch(() => {});
  function render(data) {
    CONFIG = data.config || {};
    const areas = $('#areas');
    if (areas) areas.innerHTML = data.researchAreas.map((a, i) => `
      <article class="area reveal">
        <span class="area__n">${String(i + 1).padStart(2, '0')}</span>
        <span class="area__p">${esc(a.pillar)}</span>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.text)}</p>
        <div class="tags">${a.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
      </article>`).join('');

    const ql = $('#questions');
    if (ql) ql.innerHTML = data.questions.map(q => `<li class="reveal">${esc(q)}</li>`).join('');

    const wl = $('#worklist'), fl = $('#filters');
    if (wl) {
      wl.innerHTML = data.work.map(w => `
        <article class="witem reveal" data-theme="${esc(w.theme)}">
          <span class="witem__type">${esc(w.type)}</span>
          <div><h3>${esc(w.title)}</h3><p>${esc(w.summary)}</p></div>
          <span class="witem__status" data-s="${esc(w.status)}">${esc(w.status)}</span>
        </article>`).join('');
      const themes = ['All', ...new Set(data.work.map(w => w.theme))];
      fl.innerHTML = themes.map((t, i) => `<button type="button" aria-pressed="${i === 0}" data-f="${esc(t)}">${esc(t)}</button>`).join('');
      fl.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        $$('button', fl).forEach(x => x.setAttribute('aria-pressed', x === b));
        $$('.witem', wl).forEach(it => it.classList.toggle('hide', b.dataset.f !== 'All' && it.dataset.theme !== b.dataset.f));
      });
    }

    const jr = $('#journey');
    if (jr) jr.innerHTML = data.journey.map(j => `
      <div class="jstep reveal">
        <span class="jstep__p">${esc(j.period)}</span>
        <h3>${esc(j.role)}</h3>
        <p class="jstep__o">${esc(j.org)}</p>
        <p>${esc(j.text)}</p>
      </div>`).join('');

    // contact details
    const list = $('#contactList');
    if (CONFIG.email) list.insertAdjacentHTML('beforeend', `<li><span>Email</span><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></li>`);
    [['linkedin', 'LinkedIn'], ['scholar', 'Google Scholar'], ['orcid', 'ORCID'], ['researchgate', 'ResearchGate']].forEach(([k, label]) => {
      if (CONFIG[k]) list.insertAdjacentHTML('beforeend', `<li><span>${label}</span><a href="${esc(CONFIG[k])}" target="_blank" rel="noopener">View profile ↗</a></li>`);
    });
    watchReveal(document);
  }

  /* ---------- contact form ---------- */
  const cf = $('#contactForm'), status = $('#formStatus');
  cf && cf.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(cf));
    if (fd.website) return; // honeypot
    let ok = true;
    ['name', 'email', 'message'].forEach(n => {
      const el = cf.elements[n];
      const bad = !el.value.trim() || (n === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
      el.classList.toggle('invalid', bad); if (bad) ok = false;
    });
    if (!ok) { status.textContent = 'Please add your name, a valid email and a message.'; return; }

    // 1) Back end, once configured in site.json → config.contactEndpoint
    if (CONFIG.contactEndpoint) {
      status.textContent = 'Sending…';
      try {
        const r = await fetch(CONFIG.contactEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fd) });
        if (!r.ok) throw new Error();
        cf.reset(); status.textContent = 'Thank you. Your message has been received and I will reply personally.';
        return;
      } catch { status.textContent = 'The message could not be sent just now. Opening an alternative…'; }
    }
    // 2) Fallback: email client, or WhatsApp
    const body = `${fd.message}\n\n— ${fd.name}${fd.org ? ', ' + fd.org : ''}\n${fd.email}`;
    if (CONFIG.email) {
      location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('[Website] ' + fd.topic)}&body=${encodeURIComponent(body)}`;
    } else if (CONFIG.whatsapp) {
      window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('[' + fd.topic + '] ' + body)}`, '_blank', 'noopener');
    }
    status.textContent = 'Your message is ready to send in the window that just opened.';
  });

  $('#yr').textContent = new Date().getFullYear();
})();
