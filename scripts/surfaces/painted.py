#!/usr/bin/env python3
"""
The surfaces of the painted look: the same layers as make.py and wild.py make, laid on with a broad brush.
Large soft shapes, light along their upper edges, a few strokes, and hardly any grain.

    python3 scripts/surfaces/painted.py            needs numpy, scipy, opencv-python
    SHEET=/tmp/sheet.png python3 scripts/surfaces/painted.py

Writes packages/client/src/render/materials/surfaces/painted/{colour,height,cards}.webp.
"""
import os
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import N, OUT, X, Y, bend, blur, cells, grid_points, lerp, lift, noise, rgb, ridges, rng, spray, ss

HERE = os.path.join(OUT, 'painted')
# The number of the layer: the same list as SURFACES in surfaces.ts.
ORDER = ['stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'cloth', 'metal', 'earth', 'turf', 'cobble', 'leaf', 'bone',
         'snow', 'ice', 'sand', 'lava', 'moss', 'redrock', 'salt', 'scree', 'mud']

WARM, COOL = np.array((1.04, 1.0, 0.93)), np.array((0.96, 0.995, 1.04))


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


def masonry(seed, rows, across, joint, wild=0.35, round_=16.0, spread=0.10):
    d, i, u, v, n = blocks(seed, rows, across, 5.0, round_, wild)
    r = rng(seed + 9); tone = r.uniform(1 - spread, 1 + spread, n)[i]; hue = r.random(n)[i]
    face, broad, stroke = ss(-1.0, 3.5, d), noise(seed + 3, 1, 5, 1.2), dabs(seed + 4, 70, 60, 13, 0.5, 0.2, 3.0)[0]
    # Lighter towards the top of every block, a light edge along it, a soft dark one below.
    top, foot = ss(16, 2, d) * ss(0.42, 0.05, v), ss(18, 2, d) * ss(0.55, 0.95, v)
    c = tint(tone * (1.0 + 0.10 * (0.5 - v) + 0.10 * (broad - 0.5) + 0.07 * (stroke - 0.5)) * (1 + 0.20 * top - 0.14 * foot), hue)
    h = face * (0.72 + 0.2 * ss(0, 16, d) + 0.08 * tone)
    return lerp(rgb(np.full((N, N), joint), 1.0, 0.97, 0.95), c, face[..., None]), blur(h, 1.4)


def stone():
    # Rock: a few big planes leaning against each other, each with one tone and a light upper edge.
    wx, wy = (noise(1, 1, 5) - 0.5) * 0.16, (noise(2, 1, 5) - 0.5) * 0.16
    pts = grid_points(3, 4, 4, 0.9); d1, d2, i = cells(pts)
    ii = np.rint(cv2.remap(i.astype(np.float32), ((X + wx) % 1 * N).astype(np.float32), ((Y + wy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)
    edge = bend(d2 - d1, wx, wy); r = rng(4); tone = r.random(len(pts))
    plane = blur(tone[ii], 5); broad = noise(5, 1, 6, 1.3); st = dabs(6, 90, 62, 15, 0.6, 0.6, 3.5)[0]
    h = lift(0.55 * plane + 0.65 * broad)
    seam = ss(0.030, 0.004, edge) * ss(0.42, 0.62, noise(7, 1, 4))
    light = np.clip(rim(blur(tone[ii], 2.2), 5) * 1.5, -0.5, 0.8)
    c = tint((0.92 + 0.20 * plane + 0.10 * (broad - 0.5) + 0.09 * (st - 0.5)) * (1 + 0.16 * light) * (1 - 0.20 * seam), plane * 0.6 + broad * 0.4)
    return c, h


def brick(): return masonry(20, 5, 4, 0.76)


def timber():
    # One broad board after another: a tone each, long soft strokes, a few dark lines that taper out.
    w = 3; k = np.floor(X * w).astype(int) % w; u = X * w - np.floor(X * w)
    r = rng(31); tone = np.array([0.98, 1.05, 0.94])[k]
    long = noise(32, 1, 9, 1.0, 1.0, 7.0); wave = noise(33, 1, 4, 1.0, 1.0, 5.0)
    grain = np.abs(np.sin(np.pi * (2.0 * u + wave * 2.6 + k * 0.37)))
    line = ss(0.90, 0.99, ridges(34, 2, 11, 1.0, 1.0, 11.0)) * ss(0.45, 0.7, noise(35, 1, 4))
    c = tint(tone * (0.90 + 0.13 * grain + 0.14 * (long - 0.5) * 2) * (1 - 0.20 * line), 0.35 + 0.5 * long)
    h = lift(0.5 * blur(grain, 2) + 0.7 * long - 0.35 * line)
    return c, h


def bark():
    # Broad ribs up the trunk, lit from one side.
    wave = noise(41, 1, 5, 1.2, 1.0, 2.2); rib = X * 4 + (wave - 0.5) * 1.5
    f = rib - np.floor(rib); body = np.sin(np.pi * f) ** 0.6
    cut = ss(0.52, 0.66, noise(42, 1, 9, 1.0, 1.0, 2.0)) * ss(0.35, 0.1, np.abs(f - 0.5)) * 0.35
    long = noise(43, 1, 8, 1.0, 1.0, 5.0)
    c = tint((0.84 + 0.20 * body + 0.10 * (0.5 - f) + 0.12 * (long - 0.5)) * (1 - 0.2 * cut), 0.35 + 0.5 * body)
    return c, blur(lift(body - cut), 5)


def plaster():
    broad = noise(51, 1, 5, 1.4); st = dabs(52, 120, 58, 17, 0.45, 0.35, 5.0)[0]
    c = tint(0.97 + 0.10 * (broad - 0.5) + 0.075 * (st - 0.5), 0.35 + 0.5 * broad)
    return c, lift(blur(st, 4) * 0.5 + broad)


def thatch():
    # Fat bundles in three courses, cut off straight at the lower end.
    rows = 3; y = Y * rows + (noise(61, 1, 6, 1.0) - 0.5) * 0.20; k = np.floor(y); t = y - k
    m = 9; x = X * m + (k % 2) * 0.5 + (noise(62, 1, 4) - 0.5) * 0.5; i = np.floor(x); f = x - i
    tone = rng(63).random((rows, m)); tone = tone[(k % rows).astype(int), (i % m).astype(int)]
    body = np.sin(np.pi * np.clip(f, 0, 1)) ** 0.5; straw = noise(64, 3, 46, 0.5, 1.0, 12.0)
    lip, under = ss(0.80, 0.93, t) * ss(1.0, 0.95, t), 1 - ss(0.0, 0.22, t)
    c = tint((0.86 + 0.14 * body + 0.10 * tone + 0.12 * (straw - 0.5) + 0.10 * t) * (1 + 0.16 * lip) * (1 - 0.30 * under), 0.45 + 0.5 * t)
    return c, blur(lift(0.7 * t + 0.35 * body + 0.1 * straw), 1.6)


def slate():
    # Big shingles, no two of one width, round at the lower edge.
    rows, cols, r = 4, 5, rng(70)
    y = (Y * rows + (noise(71, 1, 6) - 0.5) * 0.10) % rows; k = np.floor(y).astype(int) % rows; t = y - np.floor(y)
    x = (X * cols + (k % 2) * 0.5 + r.uniform(-0.12, 0.12, rows)[k]) % cols; i = np.floor(x).astype(int) % cols; f = x - np.floor(x)
    drop = r.uniform(0.0, 0.09, (rows, cols))[k, i]; side = np.minimum(f, 1 - f)
    # The lower end is at t = 1; its corners are cut round.
    end = 1 - drop - 0.16 * ss(0.30, 0.0, side) ** 1.6
    on = ss(0.012, 0.035, side) * ss(end + 0.012, end - 0.012, t); tone = r.uniform(0.90, 1.12, (rows, cols))[k, i]; hue = r.random((rows, cols))[k, i]
    edge = ss(0.13, 0.02, end - t) * on; under = ss(0.26, 0.02, t)
    broad = noise(72, 1, 5)
    face = (tone * (0.93 + 0.14 * t + 0.08 * (broad - 0.5))) * (1 + 0.20 * edge) * (1 - 0.26 * under)
    c = lerp(rgb(np.full((N, N), 0.60), 0.97, 0.98, 1.05), tint(face, hue), on[..., None])
    return c, blur(on * (0.35 + 0.6 * t), 1.5)


def cloth():
    fold = noise(81, 1, 4, 1.3, 1.0, 2.6); st = dabs(82, 60, 80, 14, 0.2, np.pi / 2, 5.0)[0]
    return tint(0.94 + 0.17 * (fold - 0.5) * 2 + 0.05 * (st - 0.5), fold), fold


def metal():
    broad = noise(91, 1, 4, 1.3); st = dabs(92, 60, 70, 7, 0.3, 0.9, 2.2)[0]
    return tint(0.95 + 0.14 * (broad - 0.5) + 0.13 * (st - 0.5), 0.5 * broad + 0.2), lift(broad)


def earth():
    # Trodden ground: overlapping dabs, here and there a flat stone. Its height is what other shaders wander along: broad and smooth.
    broad = noise(101, 1, 7, 1.15); v, _ = dabs(102, 170, 34, 17, 0.7, 0.0, 3.2)
    p = rng(105).random((26, 2)); size = rng(106).uniform(0.012, 0.026, 26)
    d, i = cKDTree(p, boxsize=1.0).query(np.stack([((X + (broad - 0.5) * 0.03) % 1).ravel(), Y.ravel()], 1)); d, i = d.reshape(N, N), i.reshape(N, N)
    s = d / size[i]; on = ss(1.05, 0.88, s); up = ((Y - p[i, 1] + 0.5) % 1 - 0.5) / size[i]
    c = tint(0.95 + 0.13 * (broad - 0.5) + 0.14 * (v - 0.5), 0.35 + 0.5 * broad)
    c = lerp(c * (1 - 0.16 * ss(1.5, 1.0, s))[..., None], tint(1.10 - 0.13 * up, np.full((N, N), 0.4)), (on * 0.75)[..., None])
    return c, np.clip(lift(broad) + on * 0.10, 0, 1)


def turf():
    # A meadow is one colour with other colours in it: soft tufts, no blades.
    broad = noise(111, 1, 6, 1.2); v, h = dabs(112, 620, 17, 7.5, 0.75, np.pi / 2, 2.0)
    c = tint(0.95 + 0.12 * (broad - 0.5) + 0.17 * (v - 0.5) * (0.55 + 0.9 * broad), 0.3 + 0.55 * v)
    return c, lift(0.8 * blur(h, 2) + 0.6 * broad)


def cobble():
    # Big worn setts in earth: one tone each, light from above, wide soft joints.
    wx, wy = (noise(121, 1, 6) - 0.5) * 0.045, (noise(122, 1, 6) - 0.5) * 0.045
    pts = grid_points(123, 6, 6, 0.50); d1, d2, i = cells(pts); edge = bend(d2 - d1, wx, wy)
    ii = np.rint(cv2.remap(i.astype(np.float32), ((X + wx) % 1 * N).astype(np.float32), ((Y + wy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)
    r = rng(124); tone, hue = r.uniform(0.92, 1.09, len(pts))[ii], r.random(len(pts))[ii]
    on = ss(0.006, 0.030, edge); dome = ss(0.008, 0.080, edge)
    up = rim(blur(dome, 2), 6); broad = noise(125, 1, 6); st = dabs(126, 100, 26, 10, 0.5, 0.3, 3.0)[0]
    face = tint(tone * (0.95 + 0.09 * dome + 0.08 * (broad - 0.5) + 0.06 * (st - 0.5)) * (1 + 0.24 * np.clip(up, -0.6, 0.8)), hue)
    return lerp(rgb(0.845 + 0.10 * (broad - 0.5), 1.03, 0.99, 0.92), face, on[..., None]), blur(0.12 + 0.8 * on * (0.6 + 0.4 * dome), 1.6)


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
                for sg, b in ((1, 1.0), (-1, 0.86)):
                    i = [(np.concatenate([mid, (mid + sg * side * half[:, None])[::-1]]) * s * 8).astype(np.int32)]
                    cv2.fillPoly(v, i, float(tone * b), cv2.LINE_8, 3); cv2.fillPoly(h, i, float(z), cv2.LINE_8, 3)
    down = lambda i: blur(cv2.resize(i, (N, N), interpolation=cv2.INTER_AREA).astype(float), soft)
    return down(v), down(h)


def leaf():
    v, h = petals(131, 360, 24, 15, 1.6)
    return tint(0.84 + 0.27 * v, 0.25 + 0.75 * v), lift(blur(h, 2))


def bone():
    long, broad = noise(141, 1, 9, 1.0, 1.0, 5.0), noise(142, 1, 4)
    return tint(0.94 + 0.14 * (long - 0.5) + 0.12 * (broad - 0.5), broad), long


def snow():
    broad, drift = noise(151, 1, 4, 1.4), noise(152, 1, 8, 1.2, 1.0, 2.6)
    return tint(0.97 + 0.08 * (drift - 0.5) + 0.05 * (broad - 0.5), 0.2 + 0.5 * drift), lift(0.6 * drift + broad)


def ice():
    pts = grid_points(161, 4, 4, 0.9); d1, d2, i = cells(pts); tone = rng(162).random(len(pts))[i]; edge = d2 - d1; broad = noise(163, 1, 4)
    return tint((0.92 + 0.12 * tone + 0.10 * (broad - 0.5)) * (1 + 0.20 * ss(0.020, 0.003, edge)), 0.2 * broad), blur(0.5 + 0.35 * tone - 0.25 * ss(0.03, 0.0, edge), 2)


def sand():
    broad = noise(171, 1, 4, 1.3); w = np.sin(2 * np.pi * (Y * 7 + (noise(172, 1, 4) - 0.5) * 2.4)) * 0.5 + 0.5
    return tint(0.96 + 0.09 * (broad - 0.5) + 0.06 * (w - 0.5), broad), lift(0.4 * blur(w, 3) + broad)


def lava():
    pts = grid_points(181, 5, 5, 0.9); d1, d2, i = cells(pts); wx, wy = (noise(182, 1, 6) - 0.5) * 0.08, (noise(183, 1, 6) - 0.5) * 0.08
    edge = bend(d2 - d1, wx, wy); dome = ss(0.012, 0.075, edge); broad = noise(184, 1, 5)
    return tint(0.70 + 0.34 * dome + 0.14 * (broad - 0.5) + 0.12 * np.clip(rim(blur(dome, 2), 6), -0.5, 0.8), broad), blur(dome * (0.8 + 0.2 * broad), 1.5)


def moss():
    broad = noise(191, 1, 6, 1.1); v, h = dabs(192, 420, 13, 10, np.pi, 0, 2.6)
    return tint(0.92 + 0.14 * (broad - 0.5) + 0.20 * (v - 0.5), 0.3 + 0.5 * v), lift(blur(h, 3) + 0.5 * broad)


def redrock():
    # Layers, each a tone, with a light lip.
    y = Y * 5 + (noise(201, 1, 5) - 0.5) * 0.7; k = np.floor(y); t = y - k; tone = np.array([0.95, 1.08, 0.90, 1.04, 0.98])[(k % 5).astype(int)]; broad = noise(202, 1, 5)
    return tint(tone * (0.97 + 0.12 * (broad - 0.5)) * (1 + 0.14 * ss(0.22, 0.04, t) * ss(0.0, 0.03, t) - 0.18 * ss(0.80, 0.98, t)), broad), blur(lift(0.6 * (1 - t) + 0.5 * broad + 0.2 * tone), 2.5)


def salt():
    pts = grid_points(211, 4, 4, 0.7); d1, d2, i = cells(pts); edge = d2 - d1; broad = noise(212, 1, 5)
    return tint(0.95 + 0.08 * (broad - 0.5) + 0.12 * ss(0.035, 0.008, edge), 0.4 + 0.3 * broad), blur(0.4 + 0.5 * ss(0.045, 0.0, edge) + 0.2 * broad, 2)


def scree():
    pts = grid_points(221, 8, 8, 0.8); d1, d2, i = cells(pts); edge = d2 - d1; r = rng(222); dome = ss(0.006, 0.05, edge); tone = r.uniform(0.88, 1.12, len(pts))[i]
    return tint((0.70 + 0.30 * dome) * tone * (1 + 0.24 * np.clip(rim(blur(dome, 1.6), 5), -0.6, 0.8)), r.random(len(pts))[i]), blur(dome * tone * 0.85, 1.4)


def mud():
    c, h = earth(); broad = noise(231, 1, 4)
    return c * (0.96 + 0.10 * (broad - 0.5))[..., None], lift(blur(h, 4) + 0.4 * broad)


# ── Foliage ──
def crown(r, line, blade, cx, cy, rx, ry, n, size, up=0.32):
    """A round mass of broad leaves: dark and cool below, bright above, its edge made of whole leaves."""
    spots = []
    for k in range(n):
        q, a = np.sqrt((k + 0.5) / n), k * 2.39996 + r.random() * 0.6
        spots.append((np.cos(a) * q, np.sin(a) * q, q))
    # From below upwards, so that the lit ones lie on top.
    for x, y, q in sorted(spots, key=lambda s: -s[1] + 0.35 * s[2]):
        light = np.clip(0.50 - 0.42 * y - 0.10 * (1 - q) + r.normal() * 0.07, 0.10, 0.98)
        a = np.arctan2(y, x + 1e-6) if q > 0.45 else r.uniform(0, 2 * np.pi)
        a = a + r.normal() * 0.45; l = size * r.uniform(0.85, 1.2)
        px, py = cx + x * rx - np.cos(a) * l * 0.4, cy + y * ry - np.sin(a) * l * 0.4
        blade(px, py, a, l, l * up, light, False)


def broadleaf(r, line, blade): crown(r, line, blade, 0.5, 0.52, 0.33, 0.31, 74, 0.165)


def canopy(r, line, blade):
    # Three masses that belong together.
    for x, y, q, n in ((0.33, 0.62, 0.21, 40), (0.68, 0.60, 0.20, 38), (0.50, 0.40, 0.25, 54)): crown(r, line, blade, x, y, q, q * 0.92, n, 0.125)


def conifer(r, line, blade):
    # A bough of fat fingers, bright at the tips.
    for i in range(8):
        y = 0.94 - i * 0.105; l = 0.43 * (1 - (i / 9.5) ** 1.5)
        for s in (-1, 1):
            a = -1.57 + s * r.uniform(1.02, 1.18)
            for j in range(4):
                t = (j + 0.6) / 4; blade(0.5 + np.cos(a) * l * t * 0.78, y + np.sin(a) * l * t * 0.78, a + s * r.uniform(-0.35, 0.22), l * 0.42 + 0.05, 0.040, 0.30 + 0.50 * t + r.normal() * 0.05, False)
    for j in range(4): blade(0.5, 0.9 - j * 0.2, -1.57 + r.normal() * 0.06, 0.26, 0.045, 0.45 + 0.13 * j, False)


def twigs(r, line, blade):
    for a, l in ((-1.57, 0.62), (-2.15, 0.52), (-1.0, 0.52), (-2.65, 0.40), (-0.5, 0.40)):
        p = [(0.5 + np.cos(a) * l * t, 0.95 + np.sin(a + 0.25 * (t - 0.5)) * l * t) for t in np.linspace(0, 1, 7)]; line(p, 0.014, 0.28)
        for t in (0.45, 0.65, 0.82, 1.0):
            for s in (-1, 1): blade(p[int(t * 6)][0], p[int(t * 6)][1], a + s * r.uniform(0.35, 0.9), r.uniform(0.10, 0.14), 0.036, 0.40 + 0.45 * t + r.normal() * 0.06, False)


def tussock(r, line, blade):
    # A tuft: a dozen broad blades that bend outwards, dark at the root and bright where the light gets.
    n = 17; order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2) + r.random() * 5)
    for i in order:
        x = (i - (n - 1) / 2) / ((n - 1) / 2); a = -1.57 + x * 0.78 + r.normal() * 0.10; l = r.uniform(0.62, 0.92) * (1 - 0.34 * abs(x)); w = r.uniform(0.026, 0.038)
        t = np.linspace(0, 1, 9); bow = x * 0.55 + r.normal() * 0.18; root = np.array([0.5 + x * 0.17, 0.985])
        mid = np.stack([root[0] + np.cos(a + bow * t * 0.7) * l * t, root[1] + np.sin(a + bow * t * 0.7) * l * t], 1); v = r.uniform(0.62, 0.95)
        for a0, b0, k in zip(mid, mid[1:], np.linspace(0, 1, 8)): line([a0, b0], w * (1 - k ** 1.7 * 0.93), v * (0.52 + 0.55 * k))


SPRAYS = [broadleaf, conifer, twigs, tussock, canopy]


def main():
    colour, height = [], []
    for name in ORDER:
        c, h = globals()[name](); c = np.clip(c, 0, None)
        c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
        colour.append((c * 255 + 0.5).astype(np.uint8)); height.append((np.clip(h, 0, 1) * 255 + 0.5).astype(np.uint8))
        print(name, 'spread %.3f' % (c.mean(2).std() * 2), 'height %.2f +- %.2f' % (h.mean(), h.std()))
    os.makedirs(HERE, exist_ok=True)
    cv2.imwrite(os.path.join(HERE, 'colour.webp'), np.vstack(colour)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(os.path.join(HERE, 'height.webp'), np.vstack(height), [cv2.IMWRITE_WEBP_QUALITY, 92])
    sprays = [spray(f, 300 + i) for i, f in enumerate(SPRAYS)]
    cv2.imwrite(os.path.join(HERE, 'cards.webp'), np.vstack([np.hstack(s) for s in sprays]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    if os.environ.get('SHEET'):
        tiles = [np.vstack([a[..., ::-1], np.repeat(b[..., None], 3, 2)]) for a, b in zip(colour, height)]
        while len(tiles) % 8: tiles.append(np.zeros_like(tiles[0]))
        cv2.imwrite(os.environ['SHEET'], cv2.resize(np.vstack([np.hstack(tiles[i:i + 8]) for i in range(0, len(tiles), 8)]), None, fx=0.45, fy=0.45, interpolation=cv2.INTER_AREA))
        cv2.imwrite(os.environ['SHEET'].replace('.png', '-cards.png'), cv2.resize(np.hstack([np.vstack(s) for s in sprays]), None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
