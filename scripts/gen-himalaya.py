#!/usr/bin/env python3
"""Generates the Himalaya artwork (layered ranges, snow, shaded faces, hatching)
as an SVG string module: lib/render/himalaya.js. Colours come from CSS variables,
so the art follows the light and dark themes.  Run:  python3 scripts/gen-himalaya.py"""
import math, random, pathlib

W, H = 1600, 440
rnd = random.Random(1953)

def fractal(anchors, rough, min_seg=5):
    pts = [anchors[0]]
    def sub(a, b, depth):
        (x1, y1), (x2, y2) = a, b
        if x2 - x1 < min_seg:
            pts.append(b); return
        mx = (x1 + x2) / 2 + rnd.uniform(-.12, .12) * (x2 - x1)
        my = (y1 + y2) / 2 + rnd.uniform(-1, 1) * (x2 - x1) * rough
        sub(a, (mx, my), depth + 1); sub((mx, my), b, depth + 1)
    for i in range(len(anchors) - 1):
        sub(anchors[i], anchors[i + 1], 0)
    return pts

def cap_slopes(pts, maxs):
    """Forward and backward passes keep every segment's slope within maxs,
    so no summit ends in a vertical cliff."""
    out = list(pts)
    for i in range(1, len(out)):
        (x0, y0), (x1, y1) = out[i - 1], out[i]
        lim = maxs * max(.5, x1 - x0)
        out[i] = (x1, min(max(y1, y0 - lim), y0 + lim))
    for i in range(len(out) - 2, -1, -1):
        (x0, y0), (x1, y1) = out[i], out[i + 1]
        lim = maxs * max(.5, x1 - x0)
        out[i] = (x0, min(max(y0, y1 - lim), y1 + lim))
    return out

def P(pts): return ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)

def poly_under(pts, base=H): return f'M{pts[0][0]:.1f},{base} L' + P(pts) + f' L{pts[-1][0]:.1f},{base} Z'

def y_at(pts, x):
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        if x1 <= x <= x2:
            return y1 + (y2 - y1) * (x - x1) / max(1e-6, x2 - x1)
    return pts[-1][1]

out = []
defs = []

# ---------- layer 1: the high range with snow ----------
A1 = [(-10, 250), (90, 200), (180, 150), (260, 176), (350, 118), (430, 150), (520, 92), (600, 128),
      (690, 38), (760, 96), (820, 74), (900, 132), (980, 86), (1060, 120), (1150, 70), (1230, 112),
      (1320, 150), (1400, 104), (1480, 160), (1610, 214)]
r1 = cap_slopes(fractal(A1, .2), 1.9)
out.append(f'<path class="m1" d="{poly_under(r1)}"/>')

# snow: from the ridge down to a jagged snowline, deeper near the summits
snow_runs, run = [], []
for x, y in r1:
    line = 152 + 20 * math.sin(x / 61) + 9 * math.sin(x / 23.7 + 1.3) + 4 * math.sin(x / 7.1)
    depth = max(0, line - y)
    if depth > 3:
        f = .82 + .12 * math.sin(x / 9.3) * math.sin(x / 31.0) + .05 * math.sin(x / 4.1)
        bottom = y + depth * max(.62, min(1.0, f)) + rnd.uniform(-1, 1)
        run.append((x, y, max(y + 1, bottom)))
    elif run:
        snow_runs.append(run); run = []
snow_d = []
for run in snow_runs:
    if len(run) < 3: continue
    top = [(x, y) for x, y, b in run]
    bot = [(x, b) for x, y, b in reversed(run)]
    snow_d.append('M' + P(top) + ' L' + P(bot) + ' Z')
out.append(f'<path class="snow" d="{" ".join(snow_d)}"/>')

# shaded faces: light from the left, so the right flank of every summit is in shadow
peaks = [i for i in range(1, len(A1) - 1) if A1[i][1] < A1[i - 1][1] and A1[i][1] < A1[i + 1][1]]
shade_d, hatch_d = [], []
for i in peaks:
    px, py = A1[i]
    nx, ny = A1[i + 1]
    ridge = [(x, y) for x, y in r1 if px <= x <= nx]
    if len(ridge) < 2: continue
    # the face ends at a point below the valley: a jagged spur closes it back to the summit
    fx, fy = nx - (nx - px) * .3, min(ny + (ny - py) * .35 + 10, 200)
    # control point bows the spur toward the face, like a real ridge line
    cx, cy = px + (fx - px) * .25, py + (fy - py) * .62
    spur, steps = [], 16
    for k in range(1, steps):
        t = k / steps
        bx = (1 - t) ** 2 * px + 2 * (1 - t) * t * cx + t * t * fx
        by = (1 - t) ** 2 * py + 2 * (1 - t) * t * cy + t * t * fy
        spur.append((bx + rnd.uniform(-1.2, 1.2), max(y_at(r1, bx) + 1, by + rnd.uniform(-1, 1))))
    close = []
    for k in range(1, 6):
        t = k / 6
        close.append((ridge[-1][0] + (fx - ridge[-1][0]) * t + rnd.uniform(-2, 2), ridge[-1][1] + (fy - ridge[-1][1]) * t))
    pts = [(px, py)] + ridge + close + [(fx, fy)] + list(reversed(spur))
    shade_d.append('M' + P(pts) + ' Z')
    # hatching follows the fall line of the face
    dx, dy = (fx - px), (fy - py)
    n = math.hypot(dx, dy); ux, uy = dx / n, dy / n
    for (hx, hy) in ridge[1::2]:
        L = rnd.uniform(10, 26)
        hatch_d.append(f'M{hx:.1f},{hy + 2:.1f} l{ux * L * .55 - 2:.1f},{uy * L:.1f}')
defs.append('<clipPath id="hm-shade"><path d="' + ' '.join(shade_d) + '"/></clipPath>')
out.append(f'<path class="shade" d="{" ".join(shade_d)}"/>')
out.append(f'<path class="hatch" clip-path="url(#hm-shade)" d="{" ".join(hatch_d)}"/>')
out.append(f'<polyline class="ink" points="{P(r1)}"/>')
# a few couloir strokes in the snow
cd = []
for run in snow_runs:
    for x, y, b in run[::9]:
        if b - y > 26:
            cd.append(f'M{x:.1f},{y + 4:.1f} q{rnd.uniform(-3, 3):.1f},{(b - y) * .4:.1f} {rnd.uniform(-6, 2):.1f},{(b - y) * .8:.1f}')
out.append(f'<path class="couloir" d="{" ".join(cd)}"/>')

# mist between layers
out.append('<rect class="mist" x="0" y="170" width="1600" height="270" fill="url(#hm-mist)"/>')

# ---------- layer 2: middle range, light snow on the tops ----------
A2 = [(-10, 300), (120, 250), (240, 214), (330, 246), (450, 190), (560, 236), (660, 206), (780, 252),
      (900, 200), (1010, 238), (1120, 196), (1240, 232), (1350, 210), (1470, 250), (1610, 236)]
r2 = cap_slopes(fractal(A2, .16), 1.6)
out.append(f'<path class="m2" d="{poly_under(r2)}"/>')
out.append(f'<polyline class="ink soft" points="{P(r2)}"/>')
out.append('<rect class="mist" x="0" y="250" width="1600" height="190" fill="url(#hm-mist)"/>')

# ---------- layer 3: forested hills with small hand-drawn pines ----------
A3 = [(-10, 336), (160, 300), (320, 318), (470, 286), (640, 312), (800, 290), (980, 322), (1150, 296), (1320, 314), (1480, 292), (1610, 318)]
r3 = fractal(A3, .06, 8)
out.append(f'<path class="m3" d="{poly_under(r3)}"/>')
def fir(x, y, h):
    """A fir: tiers of drooping, ragged branches around a thin trunk."""
    w = h * rnd.uniform(.26, .34)
    tiers = rnd.randint(4, 6)
    trunk = h * .1
    top = y - h
    left, right = [], []
    for k in range(1, tiers + 1):
        t = k / tiers
        ty = top + (h - trunk) * t
        tw = w * (t ** .85) * rnd.uniform(.9, 1.08)
        droop = h * .035
        # outer tip of the tier, then a notch back toward the stem
        left += [(x - tw, ty + droop), (x - tw * .42, ty - h * .03)]
        right += [(x + tw * rnd.uniform(.92, 1.05), ty + droop), (x + tw * .42, ty - h * .03)]
    left[-1] = (x - w * .08, y - trunk); right[-1] = (x + w * .08, y - trunk)
    body = [(x, top)] + left + [(x - w * .06, y), (x + w * .06, y)] + list(reversed(right))
    lit = [(x, top)] + left[:-1] + [(x - w * .05, y - trunk), (x - w * .02, top + h * .2)]
    return 'M' + P(body) + ' Z', 'M' + P(lit) + ' Z'

def circle(cx, cy, r):
    return f'M{cx - r:.1f},{cy:.1f} a{r:.1f},{r:.1f} 0 1,0 {2 * r:.1f},0 a{r:.1f},{r:.1f} 0 1,0 {-2 * r:.1f},0 Z'

def broadleaf(x, y, h):
    """A broadleaf tree (rhododendron, oak): a crown of round clumps on a forked trunk."""
    r = h * rnd.uniform(.2, .24)
    cy = y - h + r * 1.6
    clumps = [(x, cy - r * .55, r * 1.05), (x - r * 1.05, cy + r * .2, r * .85), (x + r * 1.0, cy + r * .15, r * .9),
              (x - r * .45, cy + r * .45, r * .9), (x + r * .5, cy + r * .5, r * .85)]
    crown = ' '.join(circle(cx + rnd.uniform(-.8, .8), cy2, rr) for cx, cy2, rr in clumps)
    tw = max(.9, r * .16)
    base = cy + r * .9
    trunk = (f'M{x - tw:.1f},{y:.1f} L{x - tw * .7:.1f},{base:.1f} L{x - r * .7:.1f},{cy + r * .2:.1f} L{x - r * .55:.1f},{cy + r * .05:.1f} '
             f'L{x:.1f},{base - r * .35:.1f} L{x + r * .55:.1f},{cy + r * .05:.1f} L{x + r * .7:.1f},{cy + r * .2:.1f} L{x + tw * .7:.1f},{base:.1f} L{x + tw:.1f},{y:.1f} Z')
    lit = circle(x - r * .35, cy - r * .75, r * .55) + ' ' + circle(x - r * 1.25, cy, r * .42)
    return crown + ' ' + trunk, lit

trees, lit = [], []
groves = sorted(rnd.uniform(20, W - 20) for _ in range(16))
for gx in groves:
    for _ in range(rnd.randint(5, 11)):
        x = gx + rnd.gauss(0, 34)
        if not 0 < x < W: continue
        depth = rnd.uniform(0, 1)            # 0 = on the ridge line, 1 = lower and nearer
        y = y_at(r3, x) + 2 + depth * 22
        h = 12 + depth * 14 + rnd.uniform(-2, 3)
        body, light = (broadleaf if rnd.random() < .22 else fir)(x, y, h)
        trees.append((y, body, light))
trees.sort()                                   # far trees first, near trees over them
out.append('<g class="trees">' + ''.join(f'<path class="pines" d="{t[1]}"/><path class="pines-lit" d="{t[2]}"/>' for t in trees) + '</g>')

# ---------- layer 4: the near ridge (same colour as the footer) ----------
A4 = [(-10, 382), (200, 360), (420, 372), (640, 350), (860, 368), (1080, 346), (1300, 366), (1610, 352)]
r4 = fractal(A4, .035, 10)
out.append(f'<path class="m4" d="{poly_under(r4)}"/>')

svg = ('<svg class="himalaya" viewBox="0 0 1600 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">'
       '<defs><linearGradient id="hm-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--mist);stop-opacity:0"/>'
       '<stop offset=".55" style="stop-color:var(--mist);stop-opacity:.55"/><stop offset="1" style="stop-color:var(--mist);stop-opacity:0"/></linearGradient>'
       + ''.join(defs) + '</defs>' + ''.join(out) + '</svg>')

target = pathlib.Path(__file__).resolve().parent.parent / 'lib' / 'render' / 'himalaya.js'
target.write_text('// Generated by scripts/gen-himalaya.py. Do not edit by hand.\nexport const HIMALAYA = ' + repr(svg).replace("\\'", "'") + ';\n')
print(target, len(svg), 'bytes')
