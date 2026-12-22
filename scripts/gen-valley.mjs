// Draws the Kathmandu Valley map: real coordinates, contour lines computed from a
// height field, rivers, the Ring Road, highways, the old cities and landmarks.
// Colours come from CSS variables, so the map follows every palette and theme.
//   node scripts/gen-valley.mjs   ->  public/assets/art/valley.svg
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOUNDS, project, PX_PER_KM } from '../lib/valley.js';

const { W, H } = BOUNDS;
const f = (n) => (Math.round(n * 10) / 10).toString();
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- noise ----------
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = sm(xf), v = sm(yf);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, fq = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * fq, y * fq); fq *= 2.03; a *= 0.5; } return s; };

// ---------- terrain: the hills that ring the valley ----------
// [lat, lon, sigma lat, sigma lon, height]
const HILLS = [
  [27.765, 85.258, 0.020, 0.024, 720],  // Nagarjun
  [27.812, 85.360, 0.030, 0.140, 950],  // Shivapuri, beyond the north edge
  [27.668, 85.200, 0.050, 0.028, 820],  // Chandragiri, beyond the west edge
  [27.632, 85.238, 0.020, 0.030, 620],  // Champadevi
  [27.560, 85.400, 0.060, 0.070, 900],  // Phulchowki, beyond the south-east
  [27.775, 85.450, 0.025, 0.040, 420],  // hills north of Bhaktapur
  [27.679, 85.278, 0.004, 0.011, 70],   // the Kirtipur ridge
  [27.7149, 85.2903, 0.0022, 0.0028, 60] // Swayambhu hillock
];
function height(lat, lon) {
  let h = 0;
  for (const [la, lo, sa, so, hh] of HILLS) h += hh * Math.exp(-(((lat - la) / sa) ** 2 + ((lon - lo) / so) ** 2) / 2);
  const n = fbm(lon * 70, lat * 70, 3);
  return h * (1 + n * 0.3) + Math.max(0, h - 60) * 0.08 * fbm(lon * 180, lat * 180, 2);
}

// ---------- marching squares, chained into smooth lines ----------
function contours(levels, step = 7) {
  const nx = Math.ceil(W / step) + 1, ny = Math.ceil(H / step) + 1;
  const g = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [lat, lon] = project.inv(i * step, j * step);
    g[j * nx + i] = height(lat, lon);
  }
  const out = [];
  for (const L of levels) {
    const segs = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i + 1], d = g[(j + 1) * nx + i];
      const k = (a > L) | ((b > L) << 1) | ((c > L) << 2) | ((d > L) << 3);
      if (k === 0 || k === 15) continue;
      const x = i * step, y = j * step;
      const e = {
        t: [x + step * (L - a) / (b - a), y], r: [x + step, y + step * (L - b) / (c - b)],
        b: [x + step * (L - d) / (c - d), y + step], l: [x, y + step * (L - a) / (d - a)]
      };
      const T = {
        1: ['l', 't'], 2: ['t', 'r'], 3: ['l', 'r'], 4: ['r', 'b'], 5: ['l', 't', 'r', 'b'], 6: ['t', 'b'], 7: ['l', 'b'],
        8: ['b', 'l'], 9: ['b', 't'], 10: ['t', 'r', 'b', 'l'], 11: ['b', 'r'], 12: ['r', 'l'], 13: ['r', 't'], 14: ['t', 'l']
      }[k];
      for (let s = 0; s < T.length; s += 2) segs.push([e[T[s]], e[T[s + 1]]]);
    }
    // chain the segments end to end
    const key = (p) => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4);
    const ends = new Map();
    segs.forEach((s, i) => { for (const p of s) { const k2 = key(p); (ends.get(k2) || ends.set(k2, []).get(k2)).push(i); } });
    const used = new Uint8Array(segs.length);
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      used[i] = 1; const line = [segs[i][0], segs[i][1]];
      for (const dir of [1, -1]) {
        for (;;) {
          const tip = dir > 0 ? line[line.length - 1] : line[0];
          const next = (ends.get(key(tip)) || []).find((n) => !used[n]);
          if (next == null) break;
          used[next] = 1;
          const [p, q] = segs[next], far = key(p) === key(tip) ? q : p;
          dir > 0 ? line.push(far) : line.unshift(far);
        }
      }
      if (line.length > 6) out.push({ L, pts: simplify(line, 1.4) });
    }
  }
  return out;
}
function simplify(pts, tol) { // Ramer-Douglas-Peucker
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = 0, md = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > md) { md = d; idx = i; }
  }
  if (md <= tol) return [a, b];
  return simplify(pts.slice(0, idx + 1), tol).slice(0, -1).concat(simplify(pts.slice(idx), tol));
}
// Smooth path through points (Catmull-Rom as Bezier).
function smooth(p, closed = false) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}
const geo = (pts) => pts.map(([lat, lon]) => project(lat, lon));

// ---------- features (lat, lon) ----------
const RIVERS = {
  bagmati: [[27.775, 85.392], [27.752, 85.391], [27.738, 85.383], [27.727, 85.370], [27.716, 85.356], [27.7105, 85.3492], [27.704, 85.3455], [27.695, 85.343], [27.6865, 85.336], [27.6855, 85.326], [27.6885, 85.318], [27.6935, 85.308], [27.6935, 85.299], [27.686, 85.293], [27.675, 85.2925], [27.6625, 85.2955], [27.648, 85.293]],
  bishnumati: [[27.772, 85.300], [27.755, 85.302], [27.742, 85.3035], [27.730, 85.304], [27.719, 85.3035], [27.708, 85.3025], [27.6985, 85.3035], [27.6935, 85.306]],
  manohara: [[27.772, 85.425], [27.752, 85.418], [27.733, 85.405], [27.716, 85.392], [27.701, 85.377], [27.6915, 85.367], [27.6845, 85.3555], [27.6815, 85.344], [27.6845, 85.336]],
  hanumante: [[27.662, 85.448], [27.6665, 85.432], [27.6695, 85.418], [27.674, 85.402], [27.679, 85.385], [27.6835, 85.370], [27.6865, 85.362]],
  dhobi: [[27.765, 85.335], [27.745, 85.334], [27.728, 85.333], [27.712, 85.330], [27.698, 85.327], [27.6895, 85.322]],
  tukucha: [[27.748, 85.323], [27.732, 85.321], [27.718, 85.3195], [27.706, 85.318], [27.6955, 85.3185]],
  nakkhu: [[27.640, 85.318], [27.652, 85.312], [27.664, 85.305], [27.675, 85.296]]
};
const RING = [[27.7347, 85.3005], [27.7355, 85.3125], [27.7390, 85.3240], [27.7405, 85.3360], [27.7330, 85.3440], [27.7195, 85.3460], [27.7085, 85.3445], [27.6965, 85.3470], [27.6865, 85.3485], [27.6775, 85.3490], [27.6655, 85.3395], [27.6585, 85.3245], [27.6625, 85.3110], [27.6705, 85.3020], [27.6840, 85.2975], [27.6930, 85.2815], [27.7050, 85.2840], [27.7160, 85.2858], [27.7255, 85.2925]];
const ROADS = [
  [[27.6775, 85.3490], [27.6760, 85.3640], [27.6760, 85.3800], [27.6780, 85.3950], [27.6760, 85.4100], [27.6740, 85.4250], [27.6720, 85.4420]], // Arniko Highway
  [[27.6930, 85.2815], [27.6915, 85.2700], [27.6880, 85.2600]],   // towards Thankot
  [[27.7405, 85.3360], [27.7560, 85.3400], [27.7700, 85.3500]],   // towards Budhanilkantha
  [[27.7085, 85.3445], [27.7155, 85.3560], [27.7215, 85.3620], [27.7300, 85.3800], [27.7380, 85.3900]], // Boudha, Gokarna
  [[27.6585, 85.3245], [27.6470, 85.3260]],                       // south from Satdobato
  [[27.6705, 85.3020], [27.6787, 85.2775]]                        // to Kirtipur
];
// Old cities as dense patches: centre, radius in metres, seed
const CITIES = [
  { lat: 27.7065, lon: 85.3100, r: [1300, 950], dense: 1 },   // Kathmandu core
  { lat: 27.6735, lon: 85.3245, r: [1000, 800], dense: 1 },   // Patan
  { lat: 27.6720, lon: 85.4275, r: [1150, 620], dense: 1 },   // Bhaktapur
  { lat: 27.6787, lon: 85.2775, r: [520, 300], dense: 0.7 },  // Kirtipur
  { lat: 27.6810, lon: 85.3880, r: [600, 380], dense: 0.7 }   // Thimi
];
const LANDMARKS = [
  { name: 'Swayambhu', lat: 27.7149, lon: 85.2903, k: 'stupa', dy: 26 },
  { name: 'Boudha', lat: 27.7215, lon: 85.3620, k: 'stupa', dy: 26 },
  { name: 'Pashupati', lat: 27.7105, lon: 85.3487, k: 'temple', dy: -18, end: 1 },
  { name: 'Kirtipur', lat: 27.6787, lon: 85.2775, k: 'town', dy: 30 },
  { name: 'Patan', lat: 27.6727, lon: 85.3253, k: 'town', dy: -44 },
  { name: 'Bhaktapur', lat: 27.6722, lon: 85.4280, k: 'town', dy: -30 },
  { name: 'Thimi', lat: 27.6810, lon: 85.3880, k: 'town', dy: -20 },
  { name: 'Kathmandu', lat: 27.7225, lon: 85.3215, k: 'city', dy: 0 }
];
const HILL_LABELS = [
  ['Nagarjun', 27.7530, 85.2780], ['Shivapuri', 27.7560, 85.3650], ['Chandragiri', 27.6640, 85.2740], ['Champadevi', 27.6545, 85.2760]
];

// ---------- build ----------
const out = [];
// Hill shading: filled bands under the lines, darker toward the summits
const levels = [];
for (let L = 60; L < 900; L += 30) levels.push(L);
const cl = contours(levels);
cl.forEach(({ L, pts }) => {
  const major = L % 150 === 0;
  out.push(`<path class="v-c${major ? ' mj' : ''}" d="${smooth(pts)}"/>`);
});
const contourSvg = out.join('');

// old-city fabric: a hatched patch and a scatter of tiny blocks
const blocks = [];
CITIES.forEach((c, ci) => {
  const [cx, cy] = project(c.lat, c.lon), [rx, ry] = [c.r[0] / 1000 * PX_PER_KM, c.r[1] / 1000 * PX_PER_KM];
  const pts = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 1 + Math.sin(a * 3 + ci) * 0.08 + (rnd() - 0.5) * 0.14; pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  blocks.push(`<path class="v-city" d="${smooth(pts, true)}"/>`);
  const n = Math.round(rx * ry * 0.028 * c.dense);
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.92;
    const x = cx + Math.cos(a) * rx * rr, y = cy + Math.sin(a) * ry * rr, w = 2 + rnd() * 3.5, h = 1.6 + rnd() * 2.6;
    d += `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
  }
  blocks.push(`<path class="v-blk" d="${d}"/>`);
});

// the newer city that now fills the Ring Road and spills past it: a light scatter of blocks
{
  const ringPx = geo(RING);
  const inside = (x, y) => { let c = false; for (let i = 0, j = ringPx.length - 1; i < ringPx.length; j = i++) { const [xi, yi] = ringPx[i], [xj, yj] = ringPx[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const [kx, ky] = project(27.7065, 85.3100), [px2, py2] = project(27.6735, 85.3245);
  let d = '';
  for (let i = 0, n = 0; i < 9000 && n < 1500; i++) {
    const x = rnd() * W, y = rnd() * H;
    const near = Math.min(Math.hypot(x - kx, y - ky), Math.hypot(x - px2, y - py2) * 1.2);
    const p = inside(x, y) ? 0.85 - near / 900 : 0.32 - near / 1500;
    if (rnd() > p) continue;
    const w = 1.6 + rnd() * 3, h = 1.4 + rnd() * 2.2;
    d += `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`; n++;
  }
  blocks.unshift(`<path class="v-blk sp" d="${d}"/>`);
}
const rivers = Object.entries(RIVERS).map(([k, p]) => `<path id="v-${k}" class="v-r v-draw${['bagmati'].includes(k) ? ' mj' : ['dhobi', 'tukucha', 'nakkhu'].includes(k) ? ' mn' : ''}" pathLength="1" d="${smooth(geo(p))}"/>`).join('');
const roads = ROADS.map((p) => `<path class="v-road" d="${smooth(geo(p))}"/>`).join('');
const ring = `<path id="v-ring" class="v-ring v-draw" pathLength="1" d="${smooth(geo(RING), true)}"/>`;
// airport runway, 02/20
const [ra, rb] = [project(27.6895, 85.3525), project(27.7045, 85.3628)];
const runway = `<path class="v-runway" d="M${f(ra[0])} ${f(ra[1])}L${f(rb[0])} ${f(rb[1])}"/><text class="v-l sm" x="${f(rb[0] + 14)}" y="${f(rb[1] + 26)}">Tribhuvan Airport</text>`;

const stupa = (x, y) => `<g class="v-mk" transform="translate(${f(x)} ${f(y)})"><path d="M-9 4Q0-11 9 4Z"/><path d="M0-7V-16M-3-12H3"/><path d="M-12 4H12"/></g>`;
const temple = (x, y) => `<g class="v-mk" transform="translate(${f(x)} ${f(y)})"><path d="M-10-2L0-11 10-2M-7-2L0-7 7-2"/><path d="M-6-2V5M6-2V5M-10 5H10"/></g>`;
const marks = LANDMARKS.map((l) => {
  const [x, y] = project(l.lat, l.lon);
  const sym = l.k === 'stupa' ? stupa(x, y) : l.k === 'temple' ? temple(x, y) : '';
  const cls = l.k === 'city' ? 'v-l city' : l.k === 'town' ? 'v-l town' : 'v-l';
  return sym + `<text class="${cls}${l.end ? ' end' : ''}" x="${f(l.end ? x - 16 : x)}" y="${f(y + l.dy)}">${l.name}</text>`;
}).join('');
const hills = HILL_LABELS.map(([n, la, lo]) => { const [x, y] = project(la, lo); return `<text class="v-l hill" x="${f(x)}" y="${f(y)}">${n}</text>`; }).join('');
const rlabel = (id, t, off) => `<text class="v-l rv"><textPath href="#v-${id}" startOffset="${off}">${t}</textPath></text>`;
const riverLabels = rlabel('bagmati', 'Bagmati', '30%') + rlabel('bishnumati', 'Bishnumati', '22%') + rlabel('manohara', 'Manohara', '40%') + rlabel('hanumante', 'Hanumante', '28%');
const [rlx, rly] = project(27.7395, 85.3170);
const ringLabel = `<text class="v-l ringl" x="${f(rlx)}" y="${f(rly - 10)}">Ring Road</text>`;

// compass and scale bar (1 km = distance between two projected points)
const [k0] = project(27.66, 85.43), [k1] = project(27.66, 85.43 + 1 / (111.32 * Math.cos(27.66 * Math.PI / 180)));
const km = k1 - k0;
const compass = `<g class="v-cmp" transform="translate(${W - 150} 120)"><circle r="20"/><path class="n" d="M0-30L6 0 0 6-6 0Z"/><path d="M0 30L6 0 0-6-6 0Z"/><text y="-38">N</text></g>`;
const scale = `<g class="v-scale" transform="translate(${W - 150 - 2 * km} ${H - 90})"><path d="M0 0H${f(2 * km)}M0-5V5M${f(km)}-4V4M${f(2 * km)}-5V5"/><text x="0" y="22">0</text><text x="${f(km)}" y="22">1</text><text x="${f(2 * km)}" y="22">2 km</text></g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="v-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Drawn map of the Kathmandu Valley: Kathmandu, Patan and Bhaktapur, the Bagmati and its tributaries, the Ring Road and the hills around the valley">
<defs><pattern id="v-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V6" class="v-hl"/></pattern>
</defs>
<g>
<g class="v-terrain">${contourSvg}</g>
<g class="v-fabric">${blocks.join('')}</g>
<g class="v-roads">${roads}</g>
${rivers}
${ring}
${runway}
</g>
<g class="v-labels">${hills}${riverLabels}${ringLabel}${marks}</g>
${compass}${scale}
</svg>`;
const target = resolve(dirname(fileURLToPath(import.meta.url)), '../public/assets/art/valley.svg');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, svg);
console.log('valley.svg', (svg.length / 1024).toFixed(1), 'KB,', cl.length, 'contour lines');
