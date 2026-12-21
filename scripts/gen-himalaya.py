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
r1 = fractal(A1, .22)
out.append(f'<path class="m1" d="{poly_under(r1)}"/>')

# snow: from the ridge down to a jagged snowline, deeper near the summits
snow_runs, run = [], []
for x, y in r1:
    line = 152 + 20 * math.sin(x / 61) + 9 * math.sin(x / 23.7 + 1.3) + 4 * math.sin(x / 7.1)
    depth = max(0, line - y)
    if depth > 3:
        f = .62 + .25 * math.sin(x / 9.3) * math.sin(x / 31.0) + .1 * math.sin(x / 4.1)
        bottom = y + depth * max(.35, min(1.0, f)) + rnd.uniform(-1.5, 1.5)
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
    fx, fy = nx - (nx - px) * .3, min(ny + (ny - py) * .45 + 12, 205)
    spur, steps = [], 14
    for k in range(1, steps):
        t = k / steps
        spur.append((px + (fx - px) * t + rnd.uniform(-3, 3), py + (fy - py) * t + rnd.uniform(-2, 2)))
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
r2 = fractal(A2, .16)
out.append(f'<path class="m2" d="{poly_under(r2)}"/>')
out.append(f'<polyline class="ink soft" points="{P(r2)}"/>')
out.append('<rect class="mist" x="0" y="250" width="1600" height="190" fill="url(#hm-mist)"/>')

# ---------- layer 3: forested hills with small hand-drawn pines ----------
A3 = [(-10, 336), (160, 300), (320, 318), (470, 286), (640, 312), (800, 290), (980, 322), (1150, 296), (1320, 314), (1480, 292), (1610, 318)]
r3 = fractal(A3, .06, 8)
out.append(f'<path class="m3" d="{poly_under(r3)}"/>')
trees = []
for k in range(260):
    x = rnd.uniform(0, W); y = y_at(r3, x) + rnd.uniform(-1, 18)
    h = rnd.uniform(6, 15); w = h * rnd.uniform(.28, .4)
    trees.append(f'M{x:.1f},{y - h:.1f} L{x + w:.1f},{y:.1f} L{x - w:.1f},{y:.1f} Z')
out.append(f'<path class="pines" d="{" ".join(trees)}"/>')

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
