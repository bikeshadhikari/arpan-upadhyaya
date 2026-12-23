// Home page sections, rendered from the editable content.
// The markup matches what public/assets/js/site.js and site.css expect.
import { safeUrl } from '../lib/esc.js';
import { lines, localHref } from '../lib/view.js';
import { BOUNDS, KINDS, PLACES, SOURCES, project } from '../lib/valley.js';
import Meta, { Arrow } from './Meta.js';

const href = (h) => localHref(h, 'home');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function Hero({ s, settings }) {
  return (
    <section className="hero" id="top" data-section="hero">
      <canvas id="banyan" aria-hidden="true"></canvas>
      <div className="hero-deva" id="heroDeva"><b lang="ne">{settings.footerDevanagari}</b></div>
      <div className="hero-copy">
        <h1 className="grow-title" id="heroTitle"><span>{s.line1}</span> <span>{s.line2}</span></h1>
        <p className="lede">{s.lede}</p>
        <div className="actions">
          {s.primaryLabel && <a className="btn glow" href={href(s.primaryHref)}>{s.primaryLabel}</a>}
          {s.secondaryLabel && <a className="btn line" href={href(s.secondaryHref)}>{s.secondaryLabel}</a>}
        </div>
      </div>
      <div className="hero-foot">
        <span>{s.footLine}</span>
        <span className="hint" id="heroHint">Point at the tree: the light follows you.</span>
      </div>
    </section>
  );
}

// Keywords in [brackets] move into the three circles, in this order of places.
const SLOTS = [
  { x: 360, y: 180, circle: 'family' }, { x: 180, y: 470, circle: 'ownership' }, { x: 445, y: 330, circle: 'core' },
  { x: 280, y: 330, circle: 'core' }, { x: 360, y: 215, circle: 'family' }, { x: 545, y: 470, circle: 'business' }
];
function Question({ s }) {
  const words = [];
  const text = String(s.statement || '').split(/(\[[^\]]+\])/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]$/);
    if (!m) return part;
    const k = `k${words.length}`, c = SLOTS[words.length]?.circle || 'core';
    words.push({ k, w: m[1] });
    return <span key={i} className="w" data-k={k} data-c={c}>{m[1]}</span>;
  });
  const hint = s.hint || 'Hover over a circle to see what it holds.';
  const Circle = ({ id, cx, cy, label, lx, ly, text }) => (
    <g className="vc" data-c={id} tabIndex="0" role="button" aria-label={`${label}: ${text}`}>
      <circle className="c" cx={cx} cy={cy} r="190" /><text className="vlabel" x={lx} y={ly}>{label}</text>
    </g>
  );
  return (
    <section className="question" id="question" data-section="question">
      <div className="q-inner">
        <p className="q-text" id="qText">{text}</p>
        <figure className="venn" aria-label={`Three-circle model: family, ownership and business overlap. ${s.centre}.`}>
          <svg viewBox="0 0 720 700" id="venn">
            <Circle id="family" cx="360" cy="250" label={s.familyLabel || 'Family'} lx="360" ly="112" text={s.familyText} />
            <Circle id="ownership" cx="250" cy="440" label={s.ownershipLabel || 'Ownership'} lx="140" ly="575" text={s.ownershipText} />
            <Circle id="business" cx="470" cy="440" label={s.businessLabel || 'Business'} lx="580" ly="575" text={s.businessText} />
            <g className="vword">
              {words.slice(0, SLOTS.length).map((x, i) => <text key={x.k} data-k={x.k} x={SLOTS[i].x} y={SLOTS[i].y}>{x.w}</text>)}
            </g>
            <g className="core vc" data-c="core" tabIndex="0" role="button" aria-label={`${s.centre}: ${s.centreText}`}>
              <circle className="hit" cx="360" cy="378" r="44" /><circle className="dot" cx="360" cy="378" r="8" /><circle className="ring" cx="360" cy="378" r="20" />
              <text x="360" y="412">{s.centre}</text>
            </g>
          </svg>
          <figcaption className="venn-note" id="vennNote" aria-live="polite" data-default={hint}>{hint}</figcaption>
        </figure>
      </div>
      <script type="application/json" id="vennData" dangerouslySetInnerHTML={{ __html: json({
        family: [s.familyLabel || 'Family', s.familyText], ownership: [s.ownershipLabel || 'Ownership', s.ownershipText],
        business: [s.businessLabel || 'Business', s.businessText], core: [s.centre, s.centreText]
      }) }} />
    </section>
  );
}

// The root network: positions are worked out here so any number of areas fits.
function Research({ s }) {
  const areas = (s.areas || []).filter((a) => a.name).slice(0, 4);
  const n = areas.length || 1, origin = [800, 70];
  const paths = [], nodes = [
    <span key="root" className="node root" style={{ left: `${origin[0] / 16}%`, top: `${origin[1] / 9}%` }}><i></i></span>
  ];
  areas.forEach((a, pi) => {
    const px = Math.round(1600 * (pi + 0.5) / n), py = pi % 2 ? 420 : 330;
    const topics = (a.topics || []).filter((t) => t.title).slice(0, 4);
    const summary = `${topics.length} ${topics.length === 1 ? 'line' : 'lines'} of inquiry: ${topics.map((t) => t.title.toLowerCase()).join(', ')}.`;
    paths.push(<path key={`p${pi}`} data-p={pi} d={`M${origin[0]} ${origin[1]} C ${origin[0]} ${py - 120}, ${px} ${origin[1] + 80}, ${px} ${py}`} strokeWidth="2.4" />);
    nodes.push(
      <button key={`n${pi}`} type="button" className="node pillar" data-p={pi} data-title={a.name} data-text={summary} data-tag="Research area" style={{ left: `${px / 16}%`, top: `${py / 9}%` }}>
        <i></i><span>{a.name}</span>
      </button>
    );
    const spread = Math.min(190, 1500 / n / Math.max(1, topics.length));
    topics.forEach((t, ti) => {
      const kx = Math.round(px + (ti - (topics.length - 1) / 2) * spread * (n < 4 ? 1.2 : 1)), ky = py + 170 + (ti % 2) * 90;
      paths.push(<path key={`p${pi}-${ti}`} data-p={pi} data-t={ti} d={`M${px} ${py} C ${px} ${py + 70}, ${kx} ${ky - 90}, ${kx} ${ky}`} strokeWidth="1.1" />);
      nodes.push(
        <button key={`n${pi}-${ti}`} type="button" className="node" data-p={pi} data-t={ti} data-title={t.title} data-text={t.text} data-tag={a.name} style={{ left: `${kx / 16}%`, top: `${ky / 9}%` }}>
          <i></i><span>{t.title}</span>
        </button>
      );
    });
  });
  return (
    <section className="research" id="research" data-section="research">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="grow-title">{s.title}</h2>
          <p className="lede">{s.intro}</p>
        </div>
        <div className="net" id="net">
          <svg id="netSvg" viewBox="0 0 1600 900" aria-hidden="true">{paths}</svg>
          <div className="net-buttons" id="netButtons">{nodes}</div>
          <div className="pop" id="netPop" role="status" aria-live="polite" hidden><b></b><p></p><span className="tag"></span></div>
        </div>
      </div>
    </section>
  );
}

function Study({ s }) {
  const qs = (s.questions || []).filter((q) => q.title);
  return (
    <section className="study" id="study" data-section="study">
      <div className="study-pin" id="studyPin">
        <div className="wrap study-head">
          <h2 className="grow-title">{s.title}</h2>
          <p className="lede">{s.intro}</p>
        </div>
        <div className="track-wrap">
          <ol className="track" id="track">
            {qs.map((q, i) => <li key={i} className="ch"><span className="n">{i + 1}</span><h3>{q.title}</h3><p>{q.text}</p></li>)}
          </ol>
        </div>
        <div className="wrap prog"><span id="progLabel">Question 1 of {qs.length}</span><div className="bar"><i id="progBar"></i></div><span className="muted-s">Scroll to move through the study</span></div>
      </div>
      <Valley s={s} />
    </section>
  );
}

// The Kathmandu Valley, drawn (public/assets/art/valley.svg, loaded when near),
// with the places where family enterprise is easy to see.
function Valley({ s }) {
  const { W, H } = BOUNDS;
  const pct = (x, y) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const first = PLACES.some((p) => p.id === s.mapDefault) ? s.mapDefault : PLACES[0].id;
  const pts = PLACES.map((p) => { const [x, y] = project(p.lat, p.lon); return { ...p, x, y, X: x + (p.hx || 0), Y: y + (p.hy || 0) }; });
  return (
    <div className="valley" id="valley">
      <div className="wrap">
        <div className="valley-head">
          <p className="eyebrow">Kathmandu Valley</p>
          <h3 className="valley-title">{s.mapTitle}</h3>
          <p className="lede">{s.mapIntro}</p>
        </div>
        <div className="v-filters" role="group" aria-label="Show places">
          <button type="button" aria-pressed="true" data-f="all">All places</button>
          {Object.entries(KINDS).map(([k, v]) => <button key={k} type="button" aria-pressed="false" data-f={k}><i className={`k-${k}`}></i>{v}</button>)}
        </div>
        <div className="valley-stage">
        <div className="valley-scroll">
          <div className="valley-map" id="valleyMap" data-f="all">
            <div className="valley-art" id="valleyArt" data-src="/assets/art/valley.svg" aria-hidden="true"></div>
            <svg className="v-leads" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {pts.map((p) => (
                <g key={p.id} className={`k-${p.kind}`} data-id={p.id}>
                  {p.hx ? <path d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${p.X.toFixed(1)} ${p.Y.toFixed(1)}`} /> : null}
                  <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="5" />
                </g>
              ))}
            </svg>
            {pts.map((p, i) => (
              <button key={p.id} type="button" className={`v-pin k-${p.kind}${(p.hx || 0) < 0 ? ' left' : ''}`} data-id={p.id} data-kind={p.kind} style={{ ...pct(p.X, p.Y), '--d': `${i * 90}ms` }}
                aria-label={`${p.name}: ${p.trade}`} aria-controls={`vc-${p.id}`} aria-pressed={p.id === first ? 'true' : 'false'}>
                <b>{i + 1}</b><span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="v-cards" aria-live="polite">
          {pts.map((p, i) => (
            <article key={p.id} id={`vc-${p.id}`} className={`v-card k-${p.kind}`} data-id={p.id} hidden={p.id !== first}>
              <p className="v-kind"><i></i>{KINDS[p.kind]}</p>
              <h4>{p.name} <span lang="ne">{p.np}</span></h4>
              <p className="v-trade">{p.trade}</p>
              <p>{p.text}</p>
              <p className="v-lens"><b>Through the succession lens</b>{p.lens}</p>
            </article>
          ))}
        </div>
        </div>
        <ol className="v-list">
          {pts.map((p, i) => (
            <li key={p.id}><button type="button" className={`k-${p.kind}`} data-id={p.id} data-kind={p.kind} aria-pressed={p.id === first ? 'true' : 'false'}><b>{i + 1}</b><span>{p.name}<small>{p.trade}</small></span></button></li>
          ))}
        </ol>
        <details className="v-src">
          <summary>Sources for the places on this map</summary>
          <ol>{SOURCES.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a></li>)}</ol>
          <p>The map is drawn for this site and is schematic: positions are true, details are simplified.</p>
        </details>
      </div>
    </div>
  );
}

function Slider({ name, label, em, q, v }) {
  return (
    <div className="sl" data-k={name}>
      <div className="sl-top">
        <label className="lbl" htmlFor={`sl-${name}`}>{label} <em>{em}</em></label>
        <span className="sl-val"><span className="st"></span><b className="pv">{v}</b></span>
      </div>
      <span className="vh" id={`q-${name}`}>{q}</span>
      <input type="range" id={`sl-${name}`} name={name} min="0" max="100" step="1" defaultValue={v} aria-describedby={`q-${name} ph-${name}`} />
      <p className="ph" id={`ph-${name}`}></p>
    </div>
  );
}
function Readiness({ s }) {
  return (
    <section className="readiness" id="readiness" data-section="readiness">
      <div className="wrap r-grid">
        <div className="r-head">
          <h2 className="grow-title">{s.title}</h2>
          <p className="lede">{s.intro}</p>
        </div>
        <form className="sliders" id="lens" aria-label="Readiness Lens">
          <Slider name="gov" label="Governance" em="the roots" q="Roles, decision rights and a family forum are in place." v={60} />
          <Slider name="succ" label="Successor" em="the new trunk" q="A successor is identified, developing and accepted by others." v={35} />
          <Slider name="lead" label="Current leader" em="the canopy" q="The current leader has a timeline and a role after stepping back." v={50} />
          <Slider name="cont" label="Continuity" em="the seeds" q="A written plan exists, and the business can outlast one leader." v={25} />
        </form>
        <div className="tree-box">
          <canvas id="lensTree" aria-hidden="true"></canvas>
          <div className="score" aria-live="polite"><b id="score">43</b><div><span id="stage">Taking root</span><p id="advice"></p></div></div>
        </div>
      </div>
      <p className="wrap fine">{s.note}</p>
    </section>
  );
}

// Career rings: a radial bar chart. The first entry is the outer ring.
const RING_TONES = ['var(--accent)', 'var(--leaf)', 'var(--gurans)', 'var(--ink-2)', 'var(--river)', 'var(--muted)'];
function Rings({ list = [] }) {
  const items = list.filter((m) => m.label).slice(0, 6);
  if (!items.length) return null;
  const step = Math.min(15, 72 / items.length);
  const ticks = [];
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2, r1 = 97, r2 = k % 4 ? 94.5 : 92;
    ticks.push(<line key={k} className="tick" x1={(100 + Math.sin(a) * r1).toFixed(1)} y1={(100 - Math.cos(a) * r1).toFixed(1)} x2={(100 + Math.sin(a) * r2).toFixed(1)} y2={(100 - Math.cos(a) * r2).toFixed(1)} />);
  }
  return (
    <div className="rings">
      <svg viewBox="0 0 200 200" aria-hidden="true" id="ringSvg">
        {ticks}
        {items.map((m, i) => {
          const r = (84 - i * step).toFixed(1), v = Math.max(0, Math.min(100, Number(m.value ?? 100 - i * 20) || 0));
          return (
            <g key={i} className="ring" data-i={i} style={{ '--tone': RING_TONES[i % RING_TONES.length] }}>
              <circle className="track" cx="100" cy="100" r={r} />
              <circle className="arc" cx="100" cy="100" r={r} pathLength="100" strokeDasharray={`${v} 100`} data-v={v} transform="rotate(-90 100 100)" style={{ strokeWidth: Math.min(9, step - 3.5) }} />
            </g>
          );
        })}
        <circle className="core" cx="100" cy="100" r="5" />
      </svg>
      <ol>
        {items.map((m, i) => <li key={i} data-i={i} style={{ '--tone': RING_TONES[i % RING_TONES.length] }}><b><i></i>{m.label}</b>{m.text}</li>)}
      </ol>
    </div>
  );
}

function Practice({ s, settings }) {
  const img = safeUrl(s.portrait);
  return (
    <section className="practice" id="practice" data-section="practice">
      <div className="wrap p-grid">
        <figure className="portrait" id="portrait" data-role="researcher">
          {img && <img src={img} alt={settings.fullName} width="649" height="811" loading="lazy" />}
        </figure>
        <div>
          <div className="toggle" role="tablist" aria-label="Role">
            <button type="button" role="tab" aria-selected="true" data-role="researcher">As a researcher</button>
            <button type="button" role="tab" aria-selected="false" data-role="principal">As a principal</button>
          </div>
          <div className="role-copy" data-for="researcher">
            <h2 className="grow-title">{s.researcherTitle}</h2>
            <p className="lede">{s.researcherText}</p>
          </div>
          <div className="role-copy" data-for="principal" hidden>
            <h2 className="grow-title">{s.principalTitle}</h2>
            <p className="lede">{s.principalText}</p>
          </div>
          <ul className="roles">
            {(s.roles || []).filter((r) => r.title).map((r, i) => <li key={i}><b>{r.title}</b>{r.text}</li>)}
          </ul>
          <Rings list={s.milestones} />
        </div>
      </div>
    </section>
  );
}

function Writing({ s, items }) {
  const [feat, ...rest] = items.slice(0, 4);
  const all = s.viewAllLabel || 'View all writing and research';
  return (
    <section className="writing" id="writing" data-section="writing">
      <div className="wrap">
        <div className="w-head">
          <div><h2 className="grow-title">{s.title}</h2>{s.intro && <p className="lede">{s.intro}</p>}</div>
          <a className="btn outline" href="/writing">{all}</a>
        </div>
        <div className="w-grid">
          {feat && (
            <a className="feat" href={`/writing/${feat.slug}`}>
              <span className="k"><Meta w={feat} /></span>
              <h3>{feat.title}</h3>
              <p>{feat.excerpt}</p>
              <span className="more">{feat.pdf ? 'Read, or download the PDF' : 'Read'} <Arrow /></span>
            </a>
          )}
          <ul className="streams">
            {rest.map((w) => <li key={w.id || w.slug}><a href={`/writing/${w.slug}`}><h4>{w.title}</h4><span><Meta w={w} /></span></a></li>)}
            <li className="all"><a href="/writing"><h4>{all}</h4><span>{items.length} published</span></a></li>
          </ul>
        </div>
      </div>
    </section>
  );
}

const ROUTE_TONES = ['var(--route-1)', 'var(--route-2)', 'var(--route-3)', 'var(--route-4)'];
const HILLS = [
  'M0 200 L0 150 C40 140 60 118 90 112 C120 108 130 132 150 128 C180 120 200 70 232 62 C262 70 280 112 304 116 C340 112 360 92 400 90 L400 200Z',
  'M0 200 L0 160 C50 150 90 104 124 100 C160 104 180 146 206 144 C240 138 270 92 302 90 C340 96 370 126 400 128 L400 200Z',
  'M0 200 L0 142 C60 130 110 84 152 80 C196 84 230 140 262 138 C310 132 350 104 400 100 L400 200Z',
  'M0 200 L0 150 C40 146 70 126 104 120 C150 108 190 58 222 52 C262 62 320 128 400 138 L400 200Z'
];
function Engage({ s }) {
  const routes = (s.routes || []).filter((r) => r.title).slice(0, 4);
  return (
    <section className="engage" id="engage" data-section="engage">
      <div className="wrap">
        <h2 className="grow-title">{s.title}</h2>
        <p className="lede">{s.intro}</p>
        <div className="routes" id="routes">
          {routes.map((r, i) => (
            <article key={i} className={`route${i === 0 ? ' open' : ''}`} style={{ '--rt': ROUTE_TONES[i] }}>
              <button type="button" className="route-h" aria-expanded={i === 0}><h3>{r.title}</h3></button>
              <div className="route-b">
                <p>{r.text}</p>
                <ul>{lines(r.points).map((p, j) => <li key={j}>{p}</li>)}</ul>
                <a className="btn light" href="#contact" data-topic={r.topic}>Start a conversation</a>
              </div>
              <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true"><path className="h1" d={HILLS[i]} /></svg>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact({ s, settings }) {
  const topics = lines(s.topics);
  return (
    <section className="summit" id="contact" data-section="contact">
      <div className="wrap s-grid">
        <div>
          <h2 className="closing" id="closing"><span>{s.line1}</span><span>{s.line2}</span></h2>
          <p className="lede">{s.intro}</p>
          <p className="direct">{settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}<span>{settings.location}</span></p>
        </div>
        <form className="contact" id="contactForm" noValidate data-success={s.success}>
          <fieldset className="chips"><legend className="sr">Topic</legend>
            {topics.map((t, i) => <label key={i}><input type="radio" name="topic" value={t} defaultChecked={i === 0} /><span>{t}</span></label>)}
          </fieldset>
          <label className="f"><span>Your full name</span><input name="name" autoComplete="name" required maxLength="120" /></label>
          <div className="f2">
            <label className="f"><span>Email address</span><input name="email" type="email" autoComplete="email" required maxLength="160" /></label>
            <label className="f"><span>Phone number</span><input name="phone" type="tel" autoComplete="tel" maxLength="40" /></label>
          </div>
          <label className="f"><span>Your business, organisation or company</span><input name="org" autoComplete="organization" maxLength="160" /></label>
          <label className="f"><span>What are you planning?</span><textarea name="msg" rows="4" required maxLength="4000"></textarea></label>
          <label className="hp" aria-hidden="true">Website<input name="website" tabIndex="-1" autoComplete="off" /></label>
          <p className="form-err" id="formErr" role="alert" hidden></p>
          <div className="form-actions">
            <button className="btn dark" type="submit" id="sendBtn">Send message</button>
          </div>
          <div className="form-ok" id="formOk" role="status" hidden></div>
        </form>
      </div>
    </section>
  );
}

export default function Home({ content, writings }) {
  const S = content.sections, settings = content.settings;
  const parts = {
    hero: () => <Hero key="hero" s={S.hero} settings={settings} />,
    question: () => <Question key="question" s={S.question} />,
    research: () => <Research key="research" s={S.research} />,
    study: () => <Study key="study" s={S.study} />,
    readiness: () => <Readiness key="readiness" s={S.readiness} />,
    practice: () => <Practice key="practice" s={S.practice} settings={settings} />,
    writing: () => <Writing key="writing" s={S.writing} items={writings} />,
    engage: () => <Engage key="engage" s={S.engage} />,
    contact: () => <Contact key="contact" s={S.contact} settings={settings} />
  };
  return content.order.filter((id) => S[id]?.enabled !== false && parts[id]).map((id) => parts[id]());
}
