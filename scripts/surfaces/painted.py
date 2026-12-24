#!/usr/bin/env python3
"""
The surfaces without grain: the same layers as make.py and wild.py make, in the same colours and as light as those,
but painted. Things in their real sizes, soft within, no speckle and no fine dark line that would flicker when one moves.

    python3 scripts/surfaces/painted.py            needs numpy, scipy, opencv-python
    SHEET=/tmp/sheet.png python3 scripts/surfaces/painted.py

Writes packages/client/src/render/materials/surfaces/painted/{colour,height}.webp.
"""
import os
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import N, OUT, X, Y, bend, blur, cells, grid_points, lerp, lift, noise, rgb, ridges, rng, ss

HERE = os.path.join(OUT, 'painted')
# The number of the layer: the same list as SURFACES in surfaces.ts.
ORDER = ['stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'cloth', 'metal', 'earth', 'turf', 'cobble', 'leaf', 'bone',
         'snow', 'ice', 'sand', 'lava', 'moss', 'redrock', 'salt', 'scree', 'mud']

WARM, COOL = np.array((1.03, 1.0, 0.95)), np.array((0.975, 0.997, 1.025))


def tint(v, t):
    """Grey level v, warm where t is 1 and cool where it is 0."""
    return v[..., None] * lerp(COOL, WARM, np.clip(t, 0, 1)[..., None])


def dabs(seed, count, length, wide, spread=np.pi, lean=0.0, soft=1.6):
    """Strokes of a flat brush, one over the other: how bright each is, and how high it lies. Tiles."""
    r, s = rng(seed), 2
    v, h = np.full((N * s, N * s), 0.5, np.float32), np.zeros((N * s, N * s), np.float32)
    for k in range(count):
        x, y, a = r.random() * N, r.random() * N, lean + (r.random() - 0.5) * 2 * spread
        l, w, tone = length * r.uniform(0.6, 1.4), wide * r.uniform(0.7, 1.35), r.random()
        t = np.linspace(-1, 1, 12); bow = r.normal() * 0.25 * l
        half = w * np.sqrt(np.clip(1 - np.abs(t) ** 2.6, 0, 1))
        mid = np.stack([x + np.cos(a) * l * t - np.sin(a) * bow * t * t, y + np.sin(a) * l * t + np.cos(a) * bow * t * t], 1)
        side = np.array([-np.sin(a), np.cos(a)])
        q = np.concatenate([mid + side * half[:, None], (mid - side * half[:, None])[::-1]])
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                p = q + [ox, oy]
                if p[:, 0].max() < 0 or p[:, 0].min() > N or p[:, 1].max() < 0 or p[:, 1].min() > N: continue
                i = [(p * s * 8).astype(np.int32)]
                cv2.fillPoly(v, i, float(tone), cv2.LINE_8, 3); cv2.fillPoly(h, i, float(0.2 + 0.8 * k / count), cv2.LINE_8, 3)
    down = lambda i: blur(cv2.resize(i, (N, N), interpolation=cv2.INTER_AREA).astype(float), soft)
    return down(v), down(h)


def rim(h, up=3):
    """Light on the edges that look up and to the left, shade under the others."""
    return np.clip(h - np.roll(np.roll(h, up, 0), up, 1), -1, 1)


def blocks(seed, rows, across, gap=5.0, round_=16.0, wild=0.35, shift=0.5):
    """Courses of rounded blocks: distance to the joint in pixels, number of the block, and where one is in it (0..1 across and down)."""
    r = rng(seed)
    wx, wy = (noise(seed + 1, 1, 7, 1.4) - 0.5) * 12, (noise(seed + 2, 1, 7, 1.4) - 0.5) * 12
    px, py = (X * N + wx) % N, (Y * N + wy) % N
    label, dist, u_, v_ = np.zeros((N, N), int), np.zeros((N, N)), np.zeros((N, N)), np.zeros((N, N))
    ys = np.linspace(0, N, rows + 1); ys[1:-1] += r.uniform(-1, 1, rows - 1) * N / rows * 0.13
    n = 0
    for j in range(rows):
        a, b, m = ys[j], ys[j + 1], across + int(r.integers(-1, 2) if across > 3 else 0)
        w = r.uniform(1 - wild, 1 + wild, m); w = w / w.sum() * N; x = (j % 2) * shift * N / m + r.uniform(0, 14)
        for k in range(m):
            u = (px - x) % N; inside = (py >= a) & (py < b) & (u < w[k])
            ex, ey = np.minimum(u, w[k] - u) - gap / 2, np.minimum(py - a, b - py) - gap / 2
            q = np.minimum(round_, 0.45 * min(w[k], b - a)); d = np.minimum(np.minimum(ex, ey), q - np.hypot(np.maximum(q - ex, 0), np.maximum(q - ey, 0)))
            label[inside], dist[inside] = n, d[inside]; u_[inside], v_[inside] = (u / w[k])[inside], ((py - a) / (b - a))[inside]
            x = (x + w[k]) % N; n += 1
    return dist, label, u_, v_, n


# Which grained pictures a painted one takes its colours and its lightness from: name -> file, number of the layer. The continent's own grounds have a set of their own.
GROUNDS = ['turf', 'litter', 'sand', 'snow', 'gravel', 'crust', 'cracked', 'ice']
GROUND_DIR = os.path.join(OUT, '..', '..', 'env', 'continent', 'grounds')
AS_GROUND = False


def old(name, kind):
    if AS_GROUND: f, k = os.path.join(GROUND_DIR, kind), GROUNDS.index(name)
    else: i = ORDER.index(name); f, k = (os.path.join(OUT, kind), i) if i < 14 else (os.path.join(OUT, kind + '-wild'), i - 14)
    return cv2.imread(f + '.webp')[k * N:(k + 1) * N, :, ::-1] / 255.0


def drift(name, soft=22, much=1.0):
    """What the grained picture of the same surface looks like from far away: moss here, soot there, one stone redder than the next. Its colours are the colours of this land."""
    c = old(name, 'colour')
    c = np.stack([blur(c[..., j], soft) for j in range(3)], 2)
    return 1 + (c / c.reshape(-1, 3).mean(0) - 1) * much


def masonry(seed, rows, across, joint, wild=0.35, round_=16.0, spread=0.10):
    d, i, u, v, n = blocks(seed, rows, across, 3.0, round_, wild)
    r = rng(seed + 9); tone = r.uniform(1 - spread, 1 + spread, n)[i]; hue = r.random(n)[i]
    face, broad, stroke = ss(-1.5, 3.0, d), noise(seed + 3, 1, 7, 1.2), dabs(seed + 4, 130, 30, 9, 0.5, 0.2, 3.0)[0]
    # Lighter towards the top of every block, a soft dark edge below.
    top, foot = ss(10, 1, d) * ss(0.45, 0.05, v), ss(11, 1, d) * ss(0.5, 0.95, v)
    c = tint(tone * (1.0 + 0.08 * (0.5 - v) + 0.14 * (broad - 0.5) + 0.08 * (stroke - 0.5)) * (1 + 0.09 * top - 0.10 * foot), hue)
    h = face * (0.72 + 0.2 * ss(0, 10, d) + 0.08 * tone)
    return lerp(rgb(np.full((N, N), joint), 1.0, 0.985, 0.96), c, face[..., None]) * drift('brick', 26, 0.8), blur(h, 1.6)


def stone():
    # Rock: planes leaning against each other, one tone running into the next, soft clefts here and there.
    wx, wy = (noise(1, 1, 7) - 0.5) * 0.14, (noise(2, 1, 7) - 0.5) * 0.14
    pts = grid_points(3, 5, 6, 0.95); d1, d2, i = cells(pts)
    ii = np.rint(cv2.remap(i.astype(np.float32), ((X + wx) % 1 * N).astype(np.float32), ((Y + wy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)
    edge = bend(d2 - d1, wx, wy); r = rng(4); tone = r.random(len(pts))
    plane = blur(tone[ii], 9); broad = noise(5, 1, 7, 1.2); st = dabs(6, 150, 40, 11, 0.6, 0.6, 3.5)[0]
    h = lift(0.55 * plane + 0.65 * broad)
    seam = ss(0.040, 0.0, edge) * ss(0.40, 0.62, noise(7, 1, 5))
    light = np.clip(rim(blur(tone[ii], 3.5), 6) * 1.3, -0.5, 0.6)
    c = tint((0.93 + 0.17 * plane + 0.14 * (broad - 0.5) + 0.08 * (st - 0.5)) * (1 + 0.10 * light) * (1 - 0.24 * blur(seam, 1.5)), plane * 0.6 + broad * 0.4)
    return c * drift('stone', 16, 1.0), blur(h - 0.12 * seam, 1.5)


def brick(): return masonry(20, 9, 6, 0.74, 0.32, 9.0, 0.13)


def timber():
    # Weathered wood: long soft strokes along the grain, now and then a check that tapers out.
    long, mid = noise(32, 1, 12, 1.0, 1.0, 8.0), noise(33, 4, 34, 0.9, 1.0, 16.0)
    line = blur(ss(0.93, 0.995, ridges(34, 2, 12, 1.0, 1.0, 12.0)) * ss(0.50, 0.72, noise(35, 1, 5)), 1.4)
    c = tint((0.96 + 0.24 * (long - 0.5) + 0.15 * (mid - 0.5)) * (1 - 0.22 * line), 0.30 + 0.6 * long)
    return c * drift('timber', 20, 0.8), blur(lift(0.7 * long + 0.35 * mid - 0.3 * line), 1.5)


def bark():
    # Ribs up the trunk that part and meet again, a hand wide, soft in the furrows; moss where the weather comes from.
    wave = noise(41, 1, 7, 1.0, 1.0, 4.5); two = noise(42, 1, 7, 1.0, 1.0, 5.0)
    a, b = np.abs(np.sin(np.pi * (X * 9 + (wave - 0.5) * 2.6))), np.abs(np.sin(np.pi * (X * 6 + (two - 0.5) * 3.2)))
    body = blur(np.minimum(a, 0.35 + 0.65 * b) ** 0.75, 1.8); long = noise(43, 1, 14, 1.0, 1.0, 5.0)
    c = tint(0.76 + 0.30 * body + 0.22 * (long - 0.5), 0.35 + 0.4 * body)
    return c * drift('bark', 18, 1.1), blur(lift(body + 0.3 * long), 1.6)


def plaster():
    broad = noise(51, 1, 6, 1.3); st = dabs(52, 200, 40, 14, 0.45, 0.35, 5.0)[0]; run = noise(53, 1, 12, 1.1, 1.0, 6.0)
    c = tint(0.97 + 0.11 * (broad - 0.5) + 0.06 * (st - 0.5) + 0.10 * (run - 0.5), 0.35 + 0.5 * broad)
    return c * drift('plaster', 34, 0.55), lift(blur(st, 4) * 0.4 + broad)


def thatch():
    # Courses of straw, combed downwards, the lower end of each a little ragged and lit; soft shade under it.
    rows = 4; y = Y * rows + (noise(61, 1, 14, 0.8) - 0.5) * 0.24; k = np.floor(y); t = y - k
    straw, wisps = noise(64, 6, 60, 0.7, 1.0, 14.0), noise(65, 2, 16, 0.9, 1.0, 5.0)
    lip, under = ss(0.76, 0.92, t) * ss(1.0, 0.95, t), 1 - ss(0.0, 0.26, t)
    c = tint((0.92 + 0.17 * (straw - 0.5) + 0.20 * (wisps - 0.5) + 0.08 * t) * (1 + 0.07 * lip) * (1 - 0.26 * under), 0.45 + 0.4 * t)
    return c * drift('thatch', 20, 1.1), blur(lift(0.75 * t + 0.25 * straw + 0.2 * wisps), 1.5)


def slate():
    # Shingles a hand and a half wide, no two of one width or one tone.
    rows, cols, r = 8, 9, rng(70)
    y = (Y * rows + (noise(71, 1, 9) - 0.5) * 0.12) % rows; k = np.floor(y).astype(int) % rows; t = y - np.floor(y)
    cuts = np.sort((np.arange(cols) + r.uniform(-0.28, 0.28, (rows, cols))) / cols, 1); xs = (X + (k % 2) * 0.5 / cols) % 1
    i = np.zeros((N, N), int); f = np.zeros((N, N)); side = np.zeros((N, N))
    for q in range(rows):
        on = k == q; c0 = cuts[q]; j = np.searchsorted(c0, xs[on], 'right') - 1; a = c0[j % cols] - (j < 0); b = np.where(j == cols - 1, c0[0] + 1, c0[(j + 1) % cols])
        i[on] = j % cols; side[on] = np.minimum(xs[on] - a, b - xs[on]) * cols
    drop = r.uniform(0.0, 0.10, (rows, cols))[k, i]; end = 1 - drop - 0.05 * ss(0.16, 0.0, side)
    on = ss(0.010, 0.055, side) * ss(end + 0.02, end - 0.03, t); tone = r.uniform(0.86, 1.13, (rows, cols))[k, i]; hue = r.random((rows, cols))[k, i]
    edge = ss(0.18, 0.02, end - t) * on; under = ss(0.30, 0.0, t); broad, run = noise(72, 1, 7), noise(73, 3, 18, 1.0, 1.0, 5.0)
    face = tone * (0.95 + 0.10 * t + 0.10 * (broad - 0.5) + 0.10 * (run - 0.5)) * (1 + 0.07 * edge) * (1 - 0.22 * under)
    return lerp(rgb(np.full((N, N), 0.64), 0.98, 0.99, 1.03), tint(face, hue), on[..., None]) * drift('slate', 14, 0.9), blur(on * (0.35 + 0.6 * t), 1.5)


def cloth():
    fold = noise(81, 1, 5, 1.2, 1.0, 2.6); st = dabs(82, 60, 80, 14, 0.2, np.pi / 2, 5.0)[0]
    return tint(0.95 + 0.16 * (fold - 0.5) + 0.05 * (st - 0.5), fold) * drift('cloth', 26, 0.6), fold


def metal():
    broad = noise(91, 1, 5, 1.2); st = dabs(92, 90, 50, 7, 0.3, 0.9, 2.6)[0]
    return tint(0.95 + 0.12 * (broad - 0.5) + 0.12 * (st - 0.5), 0.5 * broad + 0.2) * drift('metal', 13, 0.55), lift(broad)


def pebbles(seed, n, lo, hi):
    """Stones trodden into something: how much of a stone there is at a point, how it is lit from above, and its number."""
    p, size = rng(seed).random((n, 2)), rng(seed + 1).uniform(lo, hi, n); w = (noise(seed + 2, 2, 12) - 0.5) * 0.012
    d, i = cKDTree(p, boxsize=1.0).query(np.stack([((X + w) % 1).ravel(), ((Y - w) % 1).ravel()], 1)); d, i = d.reshape(N, N), i.reshape(N, N)
    s = d / size[i]; return ss(1.05, 0.80, s), ((Y - p[i, 1] + 0.5) % 1 - 0.5) / size[i], i


def earth():
    # Trodden ground: broad stains, small stones half sunk in it that hardly stand out. Its height is what other shaders wander along: broad and smooth.
    broad = noise(101, 1, 8, 1.05); v, _ = dabs(102, 420, 19, 10, 0.9, 0.0, 3.0)
    on, up, i = pebbles(105, 300, 0.006, 0.017); tone = rng(107).uniform(0.93, 1.12, 300)[i]; bed = blur(on, 4)
    c = tint((0.95 + 0.17 * (broad - 0.5) + 0.11 * (v - 0.5)) * (1 - 0.10 * bed), 0.35 + 0.5 * broad)
    c = lerp(c, tint(tone * (1.0 - 0.07 * up), np.full((N, N), 0.35)), (on * 0.5)[..., None])
    return c * drift('earth', 24, 1.0), np.clip(lift(broad) * 0.9 + blur(on, 1.2) * 0.10, 0, 1)


def turf():
    # A meadow is one colour with other colours in it: soft tufts, no blades.
    broad = noise(111, 1, 8, 1.1); v, h = dabs(112, 1500, 12, 4.2, 0.8, np.pi / 2, 2.0)
    c = tint(0.95 + 0.14 * (broad - 0.5) + 0.20 * (v - 0.5) * (0.6 + 0.8 * broad), 0.3 + 0.5 * v)
    return c * drift('turf', 12, 0.8), lift(0.7 * blur(h, 2) + 0.7 * broad)


def cobble():
    # Worn setts a span across, in earth: one tone each, a soft light from above, soft joints with a little green in them.
    wx, wy = (noise(121, 1, 9) - 0.5) * 0.03, (noise(122, 1, 9) - 0.5) * 0.03
    pts = grid_points(123, 14, 14, 0.62); d1, d2, i = cells(pts); edge = bend(d2 - d1, wx, wy)
    ii = np.rint(cv2.remap(i.astype(np.float32), ((X + wx) % 1 * N).astype(np.float32), ((Y + wy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)
    r = rng(124); tone, hue = r.uniform(0.87, 1.12, len(pts))[ii], r.random(len(pts))[ii]
    on = ss(0.003, 0.016, edge); dome = blur(ss(0.004, 0.040, edge), 1)
    up = rim(dome, 3); broad = noise(125, 1, 7); st = dabs(126, 260, 13, 6, 0.6, 0.3, 2.6)[0]
    face = tint(tone * (0.93 + 0.12 * dome + 0.12 * (broad - 0.5) + 0.07 * (st - 0.5)) * (1 + 0.12 * np.clip(up, -0.6, 0.8)), hue)
    joint = lerp(rgb(0.80 + 0.12 * (broad - 0.5), 1.03, 0.99, 0.92), rgb(0.80 + 0.1 * (st - 0.5), 0.94, 1.05, 0.80), (ss(0.5, 0.75, noise(127, 1, 6)) * 0.7)[..., None])
    return lerp(joint, face, on[..., None]) * drift('cobble', 20, 0.9), blur(0.12 + 0.8 * on * (0.6 + 0.4 * dome), 1.4)


def petals(seed, count, l, w, soft=1.0):
    """Broad leaves lying one over the other, light along one edge."""
    r, s = rng(seed), 2
    v, h = np.full((N * s, N * s), 0.3, np.float32), np.zeros((N * s, N * s), np.float32)
    for k in range(count):
        x, y, a, z = r.random() * N, r.random() * N, r.uniform(0, 2 * np.pi), 0.15 + 0.85 * k / count
        q, p = l * r.uniform(0.75, 1.25), w * r.uniform(0.8, 1.2); tone = 0.25 + 0.6 * z + r.normal() * 0.05
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                cx, cy = x + ox, y + oy
                if not (-l * 2 < cx < N + l * 2 and -l * 2 < cy < N + l * 2): continue
                t = np.linspace(0, 1, 9); half = p * np.sin(np.pi * t ** 0.75) ** 0.8
                mid = np.stack([cx + np.cos(a) * q * (t - 0.5) * 2, cy + np.sin(a) * q * (t - 0.5) * 2], 1); side = np.array([-np.sin(a), np.cos(a)])
                for sg, b in ((1, 1.0), (-1, 0.90)):
                    i = [(np.concatenate([mid, (mid + sg * side * half[:, None])[::-1]]) * s * 8).astype(np.int32)]
                    cv2.fillPoly(v, i, float(tone * b), cv2.LINE_8, 3); cv2.fillPoly(h, i, float(z), cv2.LINE_8, 3)
    down = lambda i: blur(cv2.resize(i, (N, N), interpolation=cv2.INTER_AREA).astype(float), soft)
    return down(v), down(h)


def leaf():
    v, h = petals(131, 900, 14, 7, 1.7)
    return tint(0.80 + 0.32 * v, 0.25 + 0.75 * v) * drift('leaf', 16, 0.6), lift(blur(h, 2))


def bone():
    long, broad = noise(141, 1, 12, 1.0, 1.0, 5.0), noise(142, 1, 5)
    return tint(0.94 + 0.14 * (long - 0.5) + 0.12 * (broad - 0.5), broad) * drift('bone', 22, 0.6), long


def snow():
    broad, waves = noise(151, 1, 4, 1.4), noise(152, 1, 9, 1.2, 1.0, 2.6)
    return tint(0.97 + 0.08 * (waves - 0.5) + 0.05 * (broad - 0.5), 0.2 + 0.5 * waves) * drift('snow', 22), lift(0.6 * waves + broad)


def ice():
    pts = grid_points(161, 5, 5, 0.9); d1, d2, i = cells(pts); tone = rng(162).random(len(pts))[i]; edge = d2 - d1; broad = noise(163, 1, 5)
    return tint((0.92 + 0.12 * blur(tone, 3) + 0.10 * (broad - 0.5)) * (1 + 0.12 * ss(0.020, 0.003, edge)), 0.2 * broad) * drift('ice', 20), blur(0.5 + 0.35 * tone - 0.25 * ss(0.03, 0.0, edge), 2)


def sand():
    broad = noise(171, 1, 5, 1.3); w = np.sin(2 * np.pi * (Y * 9 + (noise(172, 1, 4) - 0.5) * 2.4)) * 0.5 + 0.5
    return tint(0.96 + 0.09 * (broad - 0.5) + 0.05 * (w - 0.5), broad) * drift('sand', 22), lift(0.4 * blur(w, 3) + broad)


def lava():
    pts = grid_points(181, 6, 6, 0.9); d1, d2, i = cells(pts); wx, wy = (noise(182, 1, 6) - 0.5) * 0.08, (noise(183, 1, 6) - 0.5) * 0.08
    edge = bend(d2 - d1, wx, wy); dome = ss(0.006, 0.060, edge); broad = noise(184, 1, 5)
    return tint(0.74 + 0.30 * dome + 0.14 * (broad - 0.5) + 0.08 * np.clip(rim(blur(dome, 2), 5), -0.5, 0.8), broad) * drift('lava', 24), blur(dome * (0.8 + 0.2 * broad), 1.5)


def moss():
    broad = noise(191, 1, 7, 1.1); v, h = dabs(192, 700, 9, 7, np.pi, 0, 2.6)
    return tint(0.92 + 0.14 * (broad - 0.5) + 0.16 * (v - 0.5), 0.3 + 0.5 * v) * drift('moss', 14), lift(blur(h, 3) + 0.5 * broad)


def redrock():
    # Layers, each a tone, one running into the next.
    y = Y * 6 + (noise(201, 1, 6) - 0.5) * 0.9; k = np.floor(y); t = y - k; tone = np.array([0.95, 1.06, 0.92, 1.03, 0.98, 1.05])[(k % 6).astype(int)]; broad = noise(202, 1, 6)
    return tint(blur(tone, 2) * (0.97 + 0.14 * (broad - 0.5)) * (1 + 0.06 * ss(0.22, 0.04, t) * ss(0.0, 0.03, t) - 0.14 * ss(0.75, 0.98, t)), broad) * drift('redrock', 18), blur(lift(0.6 * (1 - t) + 0.5 * broad + 0.2 * tone), 2.5)


def salt():
    pts = grid_points(211, 5, 5, 0.7); d1, d2, i = cells(pts); edge = d2 - d1; broad = noise(212, 1, 5)
    return tint(0.95 + 0.08 * (broad - 0.5) + 0.09 * ss(0.035, 0.008, edge), 0.4 + 0.3 * broad) * drift('salt', 20), blur(0.4 + 0.5 * ss(0.045, 0.0, edge) + 0.2 * broad, 2)


def scree():
    pts = grid_points(221, 13, 13, 0.8); d1, d2, i = cells(pts); edge = d2 - d1; r = rng(222); dome = ss(0.003, 0.032, edge); tone = r.uniform(0.90, 1.10, len(pts))[i]
    return tint((0.78 + 0.22 * dome) * tone * (1 + 0.12 * np.clip(rim(blur(dome, 1.6), 3), -0.6, 0.8)), r.random(len(pts))[i]) * drift('scree', 20), blur(dome * tone * 0.85, 1.4)


def mud():
    c, h = earth(); broad = noise(231, 1, 5)
    return c / drift('earth', 24) * drift('mud', 20) * (0.96 + 0.10 * (broad - 0.5))[..., None], lift(blur(h, 4) + 0.4 * broad)


# ── How light it comes out ──
def lit(c, h, power, floor, deep):
    """Mean of what a shader makes of a picture: tint and openness, as surfaces.ts works them out."""
    at = lambda x, y: np.roll(np.roll(h, -y, 0), -x, 1)
    around = (at(5, 0) + at(-5, 0) + at(0, 5) + at(0, -5) + at(11, 11) + at(-11, -11)) / 6
    return (np.maximum(c * 2, 0.02) ** (power * 1.25) * np.clip(1 - np.maximum(0, around - h) * deep, floor, 1)[..., None]).reshape(-1, 3).mean(0)


# How strongly the grained picture of a layer colours: the third number of CLASSIC in surfaces.ts. The painted one uses the same.
POWER = dict(stone=1.1, brick=1.15, timber=1.15, bark=1.1, plaster=1.0, thatch=1.1, slate=1.15, cloth=1.0, metal=1.0, earth=1.0, turf=0.95, cobble=1.1, leaf=0.9, bone=1.0,
             snow=0.8, ice=1.1, sand=0.5, lava=1.15, moss=1.0, redrock=1.0, salt=1.0, scree=1.05, mud=1.05)


# The same of the continent's grounds (groundPictures.ts).
GROUND_POWER = dict(turf=0.95, litter=0.95, sand=1.0, snow=0.9, gravel=0.8, crust=0.95, cracked=0.85, ice=1.0)


def litter():
    # Leaves of many years, one over the other and half gone to earth, moss where nobody walks.
    v, h = petals(301, 620, 17, 8, 1.8); broad = noise(302, 1, 7, 1.1); bare = ss(0.50, 0.72, noise(303, 1, 9, 1.0))
    c = lerp(tint(0.82 + 0.28 * v + 0.12 * (broad - 0.5), 0.3 + 0.7 * v), tint(0.90 + 0.14 * (broad - 0.5), broad), (bare * 0.8)[..., None])
    return c * drift('litter', 20, 0.6), lift(blur(h, 2) * (1 - 0.7 * bare) + 0.4 * broad)


def gravel():
    on, up, i = pebbles(311, 900, 0.008, 0.026); r = rng(312); tone, hue = r.uniform(0.88, 1.12, 900)[i], r.random(900)[i]; broad = noise(313, 1, 7)
    bed = tint(0.90 + 0.14 * (broad - 0.5), broad) * (1 - 0.12 * blur(on, 4))[..., None]
    return lerp(bed, tint(tone * (1 - 0.10 * up), hue), (on * 0.8)[..., None]) * drift('gravel', 26, 0.45), blur(lift(broad) * 0.5 + on * (0.5 - 0.3 * np.abs(up)), 1.4)


def crust():
    pts = grid_points(321, 7, 7, 0.9); d1, d2, i = cells(pts); wx, wy = (noise(322, 1, 6) - 0.5) * 0.07, (noise(323, 1, 6) - 0.5) * 0.07
    edge = bend(d2 - d1, wx, wy); dome = ss(0.004, 0.050, edge); broad = noise(324, 1, 6)
    return tint(0.78 + 0.26 * dome + 0.16 * (broad - 0.5) + 0.06 * np.clip(rim(blur(dome, 2), 4), -0.5, 0.8), broad) * drift('crust', 26, 0.4), blur(dome * (0.8 + 0.2 * broad), 1.5)


def cracked():
    pts = grid_points(331, 7, 7, 0.75); d1, d2, i = cells(pts); wx, wy = (noise(332, 1, 7) - 0.5) * 0.03, (noise(333, 1, 7) - 0.5) * 0.03
    edge = bend(d2 - d1, wx, wy); on = ss(0.002, 0.020, edge); broad = noise(334, 1, 6); tone = blur(rng(335).uniform(0.94, 1.06, len(pts))[i], 2)
    return tint((0.80 + 0.20 * on) * tone * (1 + 0.12 * (broad - 0.5)), broad) * drift('cracked', 26, 0.4), blur(on * (0.75 + 0.25 * broad), 1.6)


def level(name, c, h):
    """As light and of the same colour as the grained picture is on average, so that no wall and no field changes its value."""
    power = (GROUND_POWER if AS_GROUND else POWER)[name]; want = lit(old(name, 'colour'), old(name, 'height')[..., 0], power, 70 / 255, 420 / 255)
    c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
    for _ in range(4): c = np.clip(c * (want / lit(c, h, power, 205 / 255, 130 / 255)) ** (1 / (power * 1.25)), 0, 1)
    return c


def main():
    colour, height = [], []
    for name in ORDER:
        c, h = globals()[name](); h = np.clip(h, 0, 1); c = level(name, np.clip(c, 0, None), h)
        colour.append((c * 255 + 0.5).astype(np.uint8)); height.append((np.clip(h, 0, 1) * 255 + 0.5).astype(np.uint8))
        print(name, 'spread %.3f' % (c.mean(2).std() * 2), 'height %.2f +- %.2f' % (h.mean(), h.std()))
    os.makedirs(HERE, exist_ok=True)
    cv2.imwrite(os.path.join(HERE, 'colour.webp'), np.vstack(colour)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(os.path.join(HERE, 'height.webp'), np.vstack(height), [cv2.IMWRITE_WEBP_QUALITY, 92])
    global AS_GROUND
    AS_GROUND, far = True, []
    for name in GROUNDS:
        c, h = globals()[name](); h = np.clip(h, 0, 1); far.append((level(name, np.clip(c, 0, None), h), h)); print('ground', name, 'spread %.3f' % (far[-1][0].mean(2).std() * 2))
    os.makedirs(os.path.join(GROUND_DIR, 'painted'), exist_ok=True)
    cv2.imwrite(os.path.join(GROUND_DIR, 'painted', 'colour.webp'), np.vstack([(c * 255 + 0.5).astype(np.uint8) for c, _ in far])[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(os.path.join(GROUND_DIR, 'painted', 'height.webp'), np.vstack([(h * 255 + 0.5).astype(np.uint8) for _, h in far]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    if os.environ.get('GROUNDS'): cv2.imwrite(os.environ['GROUNDS'], cv2.resize(np.vstack([np.hstack([np.vstack([old(n, 'colour')[..., ::-1], c[..., ::-1]]) for n, (c, _) in list(zip(GROUNDS, far))[i:i + 4]]) for i in (0, 4)]) * 255, None, fx=0.45, fy=0.45, interpolation=cv2.INTER_AREA))
    if os.environ.get('SHEET'):
        tiles = [np.vstack([a[..., ::-1], np.repeat(b[..., None], 3, 2)]) for a, b in zip(colour, height)]
        while len(tiles) % 8: tiles.append(np.zeros_like(tiles[0]))
        cv2.imwrite(os.environ['SHEET'], cv2.resize(np.vstack([np.hstack(tiles[i:i + 8]) for i in range(0, len(tiles), 8)]), None, fx=0.45, fy=0.45, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
