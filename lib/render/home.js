// Home page, rendered from the editable content.
import { esc, safeUrl } from '../esc.js';
import { localHref } from './layout.js';
import { KATHMANDU_MAP } from './kathmandu.js';

const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const href = (h) => esc(localHref(h, 'home'));
const fmtDate = (d) => {
  if (!d) return '';
  const t = new Date(d + 'T00:00:00Z');
  return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', timeZone: 'UTC' });
};
const catName = (c) => (c === 'writing' ? 'Writing' : 'Research');

function hero(s, settings) {
  return `<section class="hero" id="top" data-section="hero">
  <canvas id="banyan" aria-hidden="true"></canvas>
  <div class="hero-deva" id="heroDeva"><b lang="ne">${esc(settings.footerDevanagari)}</b><i>${esc(settings.footerLine)}</i></div>
  <div class="hero-copy">
    <h1 class="grow-title" id="heroTitle"><span>${esc(s.line1)}</span> <span>${esc(s.line2)}</span></h1>
    <p class="lede">${esc(s.lede)}</p>
    <div class="actions">
      ${s.primaryLabel ? `<a class="btn glow" href="${href(s.primaryHref)}">${esc(s.primaryLabel)}</a>` : ''}
      ${s.secondaryLabel ? `<a class="btn line" href="${href(s.secondaryHref)}">${esc(s.secondaryLabel)}</a>` : ''}
    </div>
  </div>
  <div class="hero-foot">
    <span>${esc(s.footLine)}</span>
    <span class="hint" id="heroHint">Move the cursor: you are the light.</span>
  </div>
</section>`;
}

// Keywords in [brackets] move into the three circles, in this order of places.
const SLOTS = [
  { x: 360, y: 180, circle: 'family' }, { x: 180, y: 470, circle: 'ownership' }, { x: 445, y: 330, circle: 'core' },
  { x: 280, y: 330, circle: 'core' }, { x: 360, y: 215, circle: 'family' }, { x: 545, y: 470, circle: 'business' }
];
function question(s) {
  const words = [];
  const html = esc(s.statement).replace(/\[([^\]]+)\]/g, (m, w) => {
    const k = `k${words.length}`, c = SLOTS[words.length]?.circle || 'core';
    words.push({ k, w });
    return `<span class="w" data-k="${k}" data-c="${c}">${w}</span>`;
  });
  const labels = words.slice(0, SLOTS.length).map((x, i) => `<text data-k="${x.k}" x="${SLOTS[i].x}" y="${SLOTS[i].y}">${x.w}</text>`).join('');
  const circle = (id, cx, cy, label, lx, ly, text) =>
    `<g class="vc" data-c="${id}" tabindex="0" role="button" aria-label="${esc(label)}: ${esc(text)}"><circle class="c" cx="${cx}" cy="${cy}" r="190"/><text class="vlabel" x="${lx}" y="${ly}">${esc(label)}</text></g>`;
  return `<section class="question" id="question" data-section="question">
  <div class="q-inner">
    <p class="q-text" id="qText">${html}</p>
    <figure class="venn" aria-label="Three-circle model: family, ownership and business overlap. ${esc(s.centre)}.">
      <svg viewBox="0 0 720 700" id="venn">
        ${circle('family', 360, 250, s.familyLabel || 'Family', 360, 112, s.familyText)}
        ${circle('ownership', 250, 440, s.ownershipLabel || 'Ownership', 140, 575, s.ownershipText)}
        ${circle('business', 470, 440, s.businessLabel || 'Business', 580, 575, s.businessText)}
        <g class="vword">${labels}</g>
        <g class="core vc" data-c="core" tabindex="0" role="button" aria-label="${esc(s.centre)}: ${esc(s.centreText)}"><circle class="hit" cx="360" cy="378" r="44"/><circle class="dot" cx="360" cy="378" r="8"/><circle class="ring" cx="360" cy="378" r="20"/>
        <text x="360" y="412">${esc(s.centre)}</text></g>
      </svg>
      <figcaption class="venn-note" id="vennNote" aria-live="polite" data-default="${esc(s.hint || 'Hover over a circle to see what it holds.')}">${esc(s.hint || 'Hover over a circle to see what it holds.')}</figcaption>
    </figure>
  </div>
  <script type="application/json" id="vennData">${JSON.stringify({
    family: [s.familyLabel || 'Family', s.familyText], ownership: [s.ownershipLabel || 'Ownership', s.ownershipText],
    business: [s.businessLabel || 'Business', s.businessText], core: [s.centre, s.centreText]
  }).replace(/</g, '\\u003c')}</script>
</section>`;
}

// The root network: positions are worked out here so any number of areas fits.
function research(s) {
  const areas = (s.areas || []).filter((a) => a.name).slice(0, 4);
  const n = areas.length || 1, origin = [800, 70];
  let paths = '', nodes = `<span class="node root" style="left:${origin[0] / 16}%;top:${origin[1] / 9}%"><i></i></span>`;
  areas.forEach((a, pi) => {
    const px = Math.round(1600 * (pi + .5) / n), py = pi % 2 ? 420 : 330;
    const topics = (a.topics || []).filter((t) => t.title).slice(0, 4);
    const summary = `${topics.length} ${topics.length === 1 ? 'line' : 'lines'} of inquiry: ${topics.map((t) => t.title.toLowerCase()).join(', ')}.`;
    paths += `<path data-p="${pi}" d="M${origin[0]} ${origin[1]} C ${origin[0]} ${py - 120}, ${px} ${origin[1] + 80}, ${px} ${py}" stroke-width="2.4"/>`;
    nodes += `<button type="button" class="node pillar" data-p="${pi}" data-title="${esc(a.name)}" data-text="${esc(summary)}" data-tag="Research area" style="left:${px / 16}%;top:${py / 9}%"><i></i><span>${esc(a.name)}</span></button>`;
    const spread = Math.min(190, 1500 / n / Math.max(1, topics.length));
    topics.forEach((t, ti) => {
      const kx = Math.round(px + (ti - (topics.length - 1) / 2) * spread * (n < 4 ? 1.2 : 1)), ky = py + 170 + (ti % 2) * 90;
      paths += `<path data-p="${pi}" data-t="${ti}" d="M${px} ${py} C ${px} ${py + 70}, ${kx} ${ky - 90}, ${kx} ${ky}" stroke-width="1.1"/>`;
      nodes += `<button type="button" class="node" data-p="${pi}" data-t="${ti}" data-title="${esc(t.title)}" data-text="${esc(t.text)}" data-tag="${esc(a.name)}" style="left:${kx / 16}%;top:${ky / 9}%"><i></i><span>${esc(t.title)}</span></button>`;
    });
  });
  return `<section class="research" id="research" data-section="research">
  <div class="wrap">
    <div class="sec-head">
      <h2 class="grow-title">${esc(s.title)}</h2>
      <p class="lede">${esc(s.intro)}</p>
    </div>
    <div class="net" id="net">
      <svg id="netSvg" viewBox="0 0 1600 900" aria-hidden="true">${paths}</svg>
      <div class="net-buttons" id="netButtons">${nodes}</div>
      <div class="pop" id="netPop" role="status" aria-live="polite" hidden><b></b><p></p><span class="tag"></span></div>
    </div>
  </div>
</section>`;
}

function study(s) {
  const qs = (s.questions || []).filter((q) => q.title);
  return `<section class="study" id="study" data-section="study">
  <div class="study-pin" id="studyPin">
    <div class="wrap study-head">
      <div>
        <h2 class="grow-title">${esc(s.title)}</h2>
        <p class="lede">${esc(s.intro)}</p>
      </div>
      <figure class="km">${KATHMANDU_MAP}</figure>
    </div>
    <div class="track-wrap">
      <ol class="track" id="track">
        ${qs.map((q, i) => `<li class="ch"><span class="n">${i + 1}</span><h3>${esc(q.title)}</h3><p>${esc(q.text)}</p></li>`).join('\n        ')}
      </ol>
    </div>
    <div class="wrap prog"><span id="progLabel">Question 1 of ${qs.length}</span><div class="bar"><i id="progBar"></i></div><span class="muted-s">Scroll to move through the study</span></div>
  </div>
</section>`;
}

function readiness(s) {
  const PH = ['Not started', 'Emerging', 'Developing', 'Established', 'Mature'];
  const sl = (name, label, em, q, v) => `<div class="sl" data-k="${name}">
        <label class="lbl" for="sl-${name}">${label} <em>${em}</em></label>
        <span class="q">${q}</span>
        <div class="track-in"><input type="range" id="sl-${name}" name="${name}" min="0" max="100" step="1" value="${v}" aria-describedby="ph-${name}"></div>
        <ol class="phases" aria-hidden="true">${PH.map((p) => `<li>${p}</li>`).join('')}</ol>
        <p class="ph" id="ph-${name}"><b class="pv">${v}</b><span><strong></strong> <em></em></span></p>
      </div>`;
  return `<section class="readiness" id="readiness" data-section="readiness">
  <div class="wrap r-grid">
    <div class="r-head">
      <h2 class="grow-title">${esc(s.title)}</h2>
      <p class="lede">${esc(s.intro)}</p>
    </div>
    <form class="sliders" id="lens" aria-label="Readiness Lens">
      ${sl('gov', 'Governance', 'the roots', 'Roles, decision rights and a family forum are in place.', 60)}
      ${sl('succ', 'Successor', 'the new trunk', 'A successor is identified, developing and accepted by others.', 35)}
      ${sl('lead', 'Current leader', 'the canopy', 'The current leader has a timeline and a role after stepping back.', 50)}
      ${sl('cont', 'Continuity', 'the seeds', 'A written plan exists, and the business can outlast one leader.', 25)}
    </form>
    <div class="tree-box">
      <canvas id="lensTree" aria-hidden="true"></canvas>
      <div class="score" aria-live="polite"><b id="score">43</b><div><span id="stage">Taking root</span><p id="advice"></p></div></div>
    </div>
  </div>
  <p class="wrap fine">${esc(s.note)}</p>
</section>`;
}

// Career rings: a radial bar chart. The first entry is the outer ring.
const RING_TONES = ['var(--accent)', 'var(--leaf)', 'var(--gurans)', 'var(--ink-2)', 'var(--river)', 'var(--muted)'];
function rings(list = []) {
  const items = list.filter((m) => m.label).slice(0, 6);
  if (!items.length) return '';
  const step = Math.min(15, 72 / items.length);
  let svg = '';
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2, r1 = 97, r2 = k % 4 ? 94.5 : 92;
    svg += `<line class="tick" x1="${(100 + Math.sin(a) * r1).toFixed(1)}" y1="${(100 - Math.cos(a) * r1).toFixed(1)}" x2="${(100 + Math.sin(a) * r2).toFixed(1)}" y2="${(100 - Math.cos(a) * r2).toFixed(1)}"/>`;
  }
  items.forEach((m, i) => {
    const r = 84 - i * step, v = Math.max(0, Math.min(100, Number(m.value ?? 100 - i * 20) || 0));
    svg += `<g class="ring" data-i="${i}" style="--tone:${RING_TONES[i % RING_TONES.length]}"><circle class="track" cx="100" cy="100" r="${r.toFixed(1)}"/><circle class="arc" cx="100" cy="100" r="${r.toFixed(1)}" pathLength="100" stroke-dasharray="${v} 100" data-v="${v}" transform="rotate(-90 100 100)" style="stroke-width:${Math.min(9, step - 3.5)}"/></g>`;
  });
  svg += '<circle class="core" cx="100" cy="100" r="5"/>';
  return `<div class="rings">
        <svg viewBox="0 0 200 200" aria-hidden="true" id="ringSvg">${svg}</svg>
        <ol>
          ${items.map((m, i) => `<li data-i="${i}" style="--tone:${RING_TONES[i % RING_TONES.length]}"><b><i></i>${esc(m.label)}</b>${esc(m.text)}</li>`).join('\n          ')}
        </ol>
      </div>`;
}

function practice(s, settings) {
  const img = safeUrl(s.portrait);
  return `<section class="practice" id="practice" data-section="practice">
  <div class="wrap p-grid">
    <figure class="portrait" id="portrait" data-role="researcher">
      ${img ? `<img src="${esc(img)}" alt="${esc(settings.fullName)}" width="800" height="987" loading="lazy">` : ''}
    </figure>
    <div>
      <div class="toggle" role="tablist" aria-label="Role">
        <button type="button" role="tab" aria-selected="true" data-role="researcher">As a researcher</button>
        <button type="button" role="tab" aria-selected="false" data-role="principal">As a principal</button>
      </div>
      <div class="role-copy" data-for="researcher">
        <h2 class="grow-title">${esc(s.researcherTitle)}</h2>
        <p class="lede">${esc(s.researcherText)}</p>
      </div>
      <div class="role-copy" data-for="principal" hidden>
        <h2 class="grow-title">${esc(s.principalTitle)}</h2>
        <p class="lede">${esc(s.principalText)}</p>
      </div>
      <ul class="roles">
        ${(s.roles || []).filter((r) => r.title).map((r) => `<li><b>${esc(r.title)}</b>${esc(r.text)}</li>`).join('\n        ')}
      </ul>
      ${rings(s.milestones)}
      </div>
    </div>
  </div>
</section>`;
}

export function writingMeta(w) {
  return [catName(w.category), w.label, fmtDate(w.date)].filter(Boolean).map(esc).join(' <i>·</i> ');
}

function writing(s, items) {
  const top = items.slice(0, 4);
  const [feat, ...rest] = top;
  const featHtml = feat ? `<a class="feat" href="/writing/${esc(feat.slug)}">
        <span class="k">${writingMeta(feat)}</span>
        <h3>${esc(feat.title)}</h3>
        <p>${esc(feat.excerpt)}</p>
        <span class="more">${feat.pdf ? 'Read, or download the PDF' : 'Read'} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </a>` : '';
  return `<section class="writing" id="writing" data-section="writing">
  <div class="wrap">
    <div class="w-head">
      <div><h2 class="grow-title">${esc(s.title)}</h2>${s.intro ? `<p class="lede">${esc(s.intro)}</p>` : ''}</div>
      <a class="btn outline" href="/writing">${esc(s.viewAllLabel || 'View all writing and research')}</a>
    </div>
    <div class="w-grid">
      ${featHtml}
      <ul class="streams">
        ${rest.map((w) => `<li><a href="/writing/${esc(w.slug)}"><h4>${esc(w.title)}</h4><span>${writingMeta(w)}</span></a></li>`).join('\n        ')}
        <li class="all"><a href="/writing"><h4>${esc(s.viewAllLabel || 'View all writing and research')}</h4><span>${items.length} published</span></a></li>
      </ul>
    </div>
  </div>
</section>`;
}

const ROUTE_TONES = ['var(--route-1)', 'var(--route-2)', 'var(--route-3)', 'var(--route-4)'];
const HILLS = [
  'M0 200 L0 150 C40 140 60 118 90 112 C120 108 130 132 150 128 C180 120 200 70 232 62 C262 70 280 112 304 116 C340 112 360 92 400 90 L400 200Z',
  'M0 200 L0 160 C50 150 90 104 124 100 C160 104 180 146 206 144 C240 138 270 92 302 90 C340 96 370 126 400 128 L400 200Z',
  'M0 200 L0 142 C60 130 110 84 152 80 C196 84 230 140 262 138 C310 132 350 104 400 100 L400 200Z',
  'M0 200 L0 150 C40 146 70 126 104 120 C150 108 190 58 222 52 C262 62 320 128 400 138 L400 200Z'
];
function engage(s) {
  const routes = (s.routes || []).filter((r) => r.title).slice(0, 4);
  return `<section class="engage" id="engage" data-section="engage">
  <div class="wrap">
    <h2 class="grow-title">${esc(s.title)}</h2>
    <p class="lede">${esc(s.intro)}</p>
    <div class="routes" id="routes">
      ${routes.map((r, i) => `<article class="route${i === 0 ? ' open' : ''}" style="--rt:${ROUTE_TONES[i]}">
        <button type="button" class="route-h" aria-expanded="${i === 0}"><h3>${esc(r.title)}</h3></button>
        <div class="route-b"><p>${esc(r.text)}</p><ul>${lines(r.points).map((p) => `<li>${esc(p)}</li>`).join('')}</ul><a class="btn light" href="#contact" data-topic="${esc(r.topic)}">Start a conversation</a></div>
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true"><path class="h1" d="${HILLS[i]}"/></svg>
      </article>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

function contact(s, settings) {
  const topics = lines(s.topics);
  const phone = settings.phone ? `<a href="tel:${esc(settings.phone.replace(/[^+\d]/g, ''))}">${esc(settings.phone)}</a>` : '';
  const email = settings.email ? `<a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>` : '';
  return `<section class="summit" id="contact" data-section="contact">
  <div class="wrap s-grid">
    <div>
      <h2 class="closing" id="closing"><span>${esc(s.line1)}</span><span>${esc(s.line2)}</span></h2>
      <p class="lede">${esc(s.intro)}</p>
      <p class="direct">${phone}${email}<span>${esc(settings.location)}</span></p>
    </div>
    <form class="contact" id="contactForm" novalidate data-wa="${esc(String(settings.whatsapp || '').replace(/\D/g, ''))}" data-success="${esc(s.success)}">
      <fieldset class="chips"><legend class="sr">Topic</legend>
        ${topics.map((t, i) => `<label><input type="radio" name="topic" value="${esc(t)}"${i === 0 ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('\n        ')}
      </fieldset>
      <div class="f2">
        <label class="f"><span>Your name</span><input name="name" autocomplete="name" required maxlength="120"></label>
        <label class="f"><span>Email or phone</span><input name="reply" autocomplete="email" maxlength="160"></label>
      </div>
      <label class="f"><span>Family business or organisation</span><input name="org" autocomplete="organization" maxlength="160"></label>
      <label class="f"><span>What are you planning for?</span><textarea name="msg" rows="4" required maxlength="4000"></textarea></label>
      <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="form-err" id="formErr" role="alert" hidden></p>
      <div class="form-actions">
        <button class="btn dark" type="submit" id="sendBtn">Send message</button>
        ${settings.whatsapp ? '<button class="btn outline" type="button" id="waBtn">Send on WhatsApp</button>' : ''}
      </div>
      <div class="form-ok" id="formOk" role="status" hidden></div>
    </form>
  </div>
</section>`;
}

export function renderHome(content, writings) {
  const S = content.sections, settings = content.settings;
  const parts = {
    hero: () => hero(S.hero, settings), question: () => question(S.question), research: () => research(S.research),
    study: () => study(S.study), readiness: () => readiness(S.readiness), practice: () => practice(S.practice, settings),
    writing: () => writing(S.writing, writings), engage: () => engage(S.engage), contact: () => contact(S.contact, settings)
  };
  return content.order.filter((id) => S[id]?.enabled !== false && parts[id]).map((id) => parts[id]()).join('\n\n');
}
