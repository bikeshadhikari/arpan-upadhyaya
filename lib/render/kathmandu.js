// Hand-inked plan of Kathmandu: the hills around the valley, the Ring Road,
// the Bagmati and its tributaries, the old cities and a few landmarks.
// Schematic, north up. Generated once when the module loads.
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = (n) => n.toFixed(1);

// Smooth path through points (Catmull-Rom to Bezier), with a little hand wobble.
function smooth(pts, { closed = false, wob = 0 } = {}) {
  const p = pts.map(([x, y]) => [x + (rnd() - .5) * wob, y + (rnd() - .5) * wob]);
  const n = p.length;
  const at = (i) => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + ' Z' : d;
}

// Irregular closed contour around a centre.
function blob(cx, cy, rx, ry, k = 14, jag = .12, phase = 0) {
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2 + phase;
    const r = 1 + Math.sin(a * 3 + phase * 2) * jag * .6 + (rnd() - .5) * jag;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  return smooth(pts, { closed: true });
}

// Hills that ring the valley (only their inner slopes show).
const HILLS = [
  { name: 'Shivapuri', x: 330, y: -60, rx: 260, ry: 110, n: 6, lx: 300, ly: 22 },
  { name: 'Nagarjun', x: 40, y: 120, rx: 120, ry: 95, n: 5, lx: 38, ly: 120 },
  { name: 'Chandragiri', x: 20, y: 470, rx: 210, ry: 120, n: 6, lx: 60, ly: 418 },
  { name: 'Phulchowki', x: 640, y: 500, rx: 230, ry: 140, n: 6, lx: 548, ly: 424 }
];
const contours = HILLS.map((h, hi) => {
  let out = '';
  for (let i = 0; i < h.n; i++) {
    const s = 1 - i * .15;
    out += `<path class="km-contour${i === 0 ? ' outer' : ''}" d="${blob(h.x, h.y, h.rx * s, h.ry * s, 16, .1, hi + i * .4)}"/>`;
  }
  return out;
}).join('');

// A few faint street lines inside the ring.
const streets = [
  [[300, 92], [298, 150], [294, 210], [300, 262]],
  [[190, 232], [240, 228], [292, 222], [350, 218], [420, 208]],
  [[230, 120], [270, 168], [300, 214]],
  [[410, 112], [370, 160], [330, 205]],
  [[296, 268], [314, 290], [330, 318]],
  [[352, 230], [372, 262], [392, 298]],
  [[214, 286], [262, 280], [310, 290], [360, 292], [420, 268]]
].map((p) => `<path class="km-street" d="${smooth(p, { wob: 3 })}"/>`).join('');

// Ring Road, drawn twice for a hand-inked double line.
const ringPts = [[300, 72], [352, 78], [402, 96], [440, 134], [455, 178], [446, 226], [424, 268], [384, 304], [334, 326], [280, 330], [234, 314], [196, 282], [172, 238], [170, 190], [184, 146], [214, 106], [256, 80]];
const ring = `<path class="km-ring" d="${smooth(ringPts, { closed: true, wob: 2 })}"/><path class="km-ring thin" d="${smooth(ringPts.map(([x, y]) => [300 + (x - 300) * 1.025, 204 + (y - 204) * 1.03]), { closed: true, wob: 3 })}"/>`;

// Rivers: the Bagmati, the Bishnumati, the Dhobi Khola and the Tukucha.
const bagmati = [[560, 18], [520, 52], [492, 92], [470, 132], [446, 168], [424, 206], [398, 240], [362, 258], [326, 262], [296, 266], [268, 284], [246, 312], [232, 350], [224, 392], [214, 450]];
const bishnumati = [[226, -10], [232, 40], [236, 96], [232, 150], [240, 200], [258, 238], [294, 264]];
const dhobi = [[372, -10], [364, 60], [356, 120], [360, 180], [372, 226], [384, 250]];
const tukucha = [[318, 40], [320, 110], [326, 170], [336, 222], [350, 256]];
const river = (pts, cls, w) => `<path class="km-river ${cls}" d="${smooth(pts, { wob: w })}"/>`;
const rivers = river(bagmati, 'major', 2) + river(bishnumati, '', 2) + river(dhobi, 'minor', 2) + river(tukucha, 'minor', 1.5);

// Old cities, as hatched patches.
const patch = (x, y, r, id) => `<g class="km-old"><path d="${blob(x, y, r, r * .8, 10, .2, id)}"/></g>`;
const oldCities = patch(290, 218, 22, 1) + patch(330, 292, 18, 2);

// Landmarks: a stupa mark for Swayambhu and Boudha, a temple roof for Pashupati.
const stupa = (x, y) => `<g class="km-mark" transform="translate(${x} ${y})"><path d="M-7 3 Q0 -9 7 3 Z"/><path d="M0 -6 V-13 M-2.5 -10 H2.5"/><path d="M-9 3 H9"/></g>`;
const temple = (x, y) => `<g class="km-mark" transform="translate(${x} ${y})"><path d="M-8 -2 L0 -9 L8 -2 M-6 -2 L0 -6 L6 -2"/><path d="M-5 -2 V4 M5 -2 V4 M-8 4 H8"/></g>`;
const label = (x, y, t, cls = '') => `<text class="km-label ${cls}" x="${x}" y="${y}">${t}</text>`;
const landmarks =
  `<path class="km-contour" d="${blob(214, 196, 16, 12, 10, .15, 2)}"/><path class="km-contour" d="${blob(214, 196, 9, 7, 8, .1, 3)}"/>` +
  stupa(214, 195) + label(214, 222, 'Swayambhu') +
  stupa(488, 166) + label(488, 186, 'Boudha') +
  temple(440, 176) + label(408, 196, 'Pashupati', 'end') +
  label(290, 250, 'Kathmandu Durbar Square', 'small') +
  label(330, 323, 'Patan', 'small') +
  `<text class="km-label river"><textPath href="#km-bagmati" startOffset="60%">Bagmati</textPath></text>` +
  `<text class="km-label river"><textPath href="#km-bishnu" startOffset="30%">Bishnumati</textPath></text>`;

const hillLabels = HILLS.map((h) => label(h.lx, h.ly, h.name, 'hill')).join('');

// Compass
const compass = `<g class="km-compass" transform="translate(556 70)"><circle r="16"/><path d="M0 -24 L5 0 L0 5 L-5 0 Z" class="n"/><path d="M0 24 L5 0 L0 -5 L-5 0 Z"/><text y="-30">N</text></g>`;

// The location marker, placed by the page (the study sits in the valley).
const marker = `<g class="km-pin" transform="translate(300 214)"><circle class="pulse" r="16"/><circle r="5.5"/></g>`;

export const KATHMANDU_MAP = `<svg class="km-map" viewBox="0 0 600 440" role="img" aria-label="Map of Kathmandu: the Ring Road, the Bagmati river and the hills around the valley">
<defs>
  <path id="km-bagmati" d="${smooth(bagmati.slice(5, 12))}"/>
  <path id="km-bishnu" d="${smooth(bishnumati.slice(1, 5))}"/>
  <pattern id="km-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0 V5" class="km-hatchline"/></pattern>
  <clipPath id="km-clip"><rect width="600" height="440" rx="18"/></clipPath>
</defs>
<g clip-path="url(#km-clip)">
<rect class="km-paper" width="600" height="440"/>
${contours}
${streets}
${oldCities}
${rivers}
${ring}
${landmarks}
${hillLabels}
${compass}
${marker}
</g>
</svg>`;
