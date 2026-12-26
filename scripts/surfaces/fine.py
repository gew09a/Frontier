#!/usr/bin/env python3
"""
The surfaces one looks at from close by, made at twice the size and brought down, so that every straw and every blade is one: old oak, reed,
trodden earth with straw in it, meadow, fallen leaves, gravel, snow. Run after true.py: it lays them over that file's own.

    SURFACE_N=1024 python3 scripts/surfaces/fine.py           needs numpy, scipy, opencv-python;  SHEET=/tmp/a.jpg for a look at them

Changes surfaces/{true,brushed}/{colour,height}.webp and writes env/continent/grounds/true/{colour,height}.webp.
"""
import os
import sys
if os.environ.get('SURFACE_N') != '1024': sys.exit('SURFACE_N=1024 is missing')
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import N, OUT, X, Y, bend, blur, lerp, lift, noise, ridges, rng, ss
from painted import ORDER

GROUND = os.path.join(OUT, '..', '..', 'env', 'continent', 'grounds')
full = lambda v: np.full((N, N), v)


def hue(v, warm, green=0.0):
    """Grey v; warm -1..1 towards ochre or towards slate, green 0..1 towards what grows on it. A little of each: the paint says what colour a thing is."""
    w = np.clip(warm, -1, 1)[..., None]; c = v[..., None] * (1 + w * np.array([0.034, 0.005, -0.050]))
    return c * (1 + np.clip(green, 0, 1)[..., None] * np.array([-0.06, 0.03, -0.20])) if np.ndim(green) else c


def rocky(seed, slope=1.15): return noise(seed, 3, 420, slope)


def timber():
    # Growth rings cut lengthwise; the soft wood between them has worn away, and in dry summers the beam has split.
    seed, u, swirl = 200, X + (noise(200, 1, 8, 1.3, 1.0, 9.0) - 0.5) * 0.035, np.zeros((N, N))
    for kx, ky, s in ((0.23, 0.31, 0.012), (0.71, 0.78, 0.015)):
        dx, dy = (X - kx + 0.5) % 1 - 0.5, (Y - ky + 0.5) % 1 - 0.5; g = np.exp(-(dx ** 2 + (dy * 0.34) ** 2) / (2 * (s * 2.2) ** 2)); u = u + g * np.sign(dx) * s * 1.1 * (1 - np.exp(-np.abs(dx) / (s * 0.5))); swirl = np.maximum(swirl, np.exp(-(dx ** 2 + (dy * 0.7) ** 2) / (2 * s ** 2)))
    ring = lift(sum(a * np.abs(np.sin(np.pi * (f * u + (noise(seed + 2 + k, 1, 5, 1.0, 1.0, 5.0) - 0.5) * 3))) for k, (f, a) in enumerate(((14, 0.9), (31, 0.8), (67, 0.6))))); fibre, long = noise(seed + 7, 30, 440, 0.5, 1.0, 40.0), noise(seed + 8, 1, 14, 1.0, 1.0, 12.0)
    split = blur(ss(0.955, 0.998, ridges(seed + 9, 4, 40, 0.8, 1.0, 34.0)) * ss(0.44, 0.60, noise(seed + 10, 1, 12, 1.0, 1.0, 4.0)), 0.6); silver = noise(seed + 11, 1, 10, 1.0, 1.0, 3.0)
    c = hue((0.90 + 0.22 * (ring - 0.5) + 0.34 * (fibre - 0.5) + 0.22 * (long - 0.5)) * (1 - 0.62 * split) * (1 - 0.45 * swirl), 0.9 * (long - 0.4) + 0.8 * (0.5 - silver) + 0.5 * swirl)
    return c, blur(lift(0.45 * ring + 0.30 * fibre + 0.2 * long - 0.7 * split + 0.2 * swirl), 0.6)


def straws(seed, count, length, wide, spread, dark=0.25):
    """Straws one over the other, each lit along one side: how bright, how high."""
    r = rng(seed); v, h = np.full((N, N), dark, np.float32), np.zeros((N, N), np.float32)
    x, y, a, l, w, t = r.random(count) * N, r.random(count) * N, np.pi / 2 + r.normal(0, spread, count), length * r.uniform(0.5, 1.5, count), wide * r.uniform(0.6, 1.5, count), r.uniform(0.45, 1.0, count)
    for k in range(count):
        dx, dy, sx, sy, z = np.cos(a[k]) * l[k] / 2, np.sin(a[k]) * l[k] / 2, -np.sin(a[k]) * w[k] / 2, np.cos(a[k]) * w[k] / 2, 0.25 + 0.75 * k / count
        for ox in (-N, 0, N) if x[k] < l[k] or x[k] > N - l[k] else (0,):
            for oy in (-N, 0, N) if y[k] < l[k] or y[k] > N - l[k] else (0,):
                cx, cy = x[k] + ox, y[k] + oy
                quad = lambda e, f: [(np.array([[cx - dx + sx * e, cy - dy + sy * e], [cx + dx + sx * e, cy + dy + sy * e], [cx + dx + sx * f, cy + dy + sy * f], [cx - dx + sx * f, cy - dy + sy * f]]) * 16).astype(np.int32)]
                p = quad(-1, 1); cv2.fillPoly(v, p, float(t[k] * z), cv2.LINE_8, 4); cv2.fillPoly(h, p, float(z), cv2.LINE_8, 4); cv2.fillPoly(v, quad(-1, -0.2), float(min(1.0, t[k] * z * 1.18)), cv2.LINE_8, 4)
    return blur(v, 0.6), blur(h, 0.7)


def thatch():
    v, h = straws(61, 26000, 64, 3.6, 0.09); run, old_, rot = noise(62, 1, 16, 1.0, 1.0, 5.0), noise(63, 1, 8), ss(0.60, 0.74, noise(64, 2, 50, 0.9, 1.0, 2.0))
    y = Y * 6 + (noise(65, 2, 60, 0.7) - 0.5) * 0.7; t = y - np.floor(y); c = hue((0.56 + 0.72 * v + 0.30 * (run - 0.5)) * (1 - 0.16 * ss(0.16, 0.0, t)), 0.8 * (v - 0.4) + 1.2 * (old_ - 0.5))
    return lerp(c, hue(0.56 + 0.4 * v, full(0.0), full(0.9)), (0.45 * rot)[..., None]), lift(0.8 * h + 0.25 * t)


def grit(seed, count, lo, hi):
    """Small stones of every size, a few large ones among many: where, how high, which."""
    p, size = rng(seed).random((count, 2)), np.minimum(rng(seed + 1).pareto(2.6, count) * lo + lo, hi); d, i = cKDTree(p, boxsize=1.0).query(np.stack([X.ravel(), Y.ravel()], 1)); d, i = d.reshape(N, N), i.reshape(N, N)
    s = d / size[i] + (noise(seed + 2, 20, 160, 0.8) - 0.5) * 0.7; return ss(1.05, 0.90, s), np.sqrt(np.clip(1 - s * s, 0, 1)), i


def earth():
    broad, fine, mid = noise(101, 1, 8, 1.05), rocky(102, 1.0), noise(103, 3, 40, 1.0); on, dome, i = grit(105, 3600, 0.0016, 0.014); r = rng(107); v, _ = straws(108, 420, 40, 2.4, 1.6, 0.0); st = ss(0.25, 0.45, v)
    c = hue(0.92 + 0.22 * (broad - 0.5) + 0.42 * (fine - 0.5) + 0.20 * (mid - 0.5), 1.1 * (broad - 0.45)); c = lerp(c, hue(r.uniform(0.84, 1.36, 3600)[i], r.normal(0, 0.6, 3600)[i]), (0.85 * on)[..., None]); c = lerp(c, hue(1.25 + 0.3 * v, full(0.8)), (0.55 * st)[..., None])
    return c, np.clip(0.62 * lift(broad) + 0.16 * mid + 0.12 * fine + 0.10 * on * dome + 0.03 * st, 0, 1)


def turf():
    # Grass seen from above: short blades pointing every way, pale tips over dark roots.
    r, count, length, wide = rng(111), 26000, 26, 2.0; v, h = np.full((N, N), 0.16, np.float32), np.zeros((N, N), np.float32); lean = noise(110, 1, 6) * np.pi * 4; t = np.linspace(0, 1, 6)
    for k in range(count):
        x, y = r.random() * N, r.random() * N; a = lean[int(y), int(x)] + r.normal(0, 0.8); l, w, z = length * r.uniform(0.6, 1.4), wide * r.uniform(0.6, 1.3), 0.2 + 0.8 * k / count; bow, tone = r.normal() * 0.25 * l, 0.62 + 0.38 * r.random()
        mid = np.stack([x + np.cos(a) * l * t - np.sin(a) * bow * t * t, y + np.sin(a) * l * t + np.cos(a) * bow * t * t], 1); half = np.sqrt(1 - t ** 2)[:, None] * np.array([-np.sin(a), np.cos(a)]) * w
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if not (-l < x + ox < N + l and -l < y + oy < N + l): continue
                q = mid + [ox, oy]
                for f, g, m in ((-1, 0, 1.0), (0, 1, 0.80)): p = [(np.concatenate([q + half * f, (q + half * g)[::-1]]) * 16).astype(np.int32)]; cv2.fillPoly(v, p, float(z * m * tone), cv2.LINE_8, 4); cv2.fillPoly(h, p, float(z), cv2.LINE_8, 4)
    v, h = blur(v, 0.7), blur(h, 1.0); broad, dry = noise(112, 1, 8, 1.1), noise(113, 2, 40); return hue(0.52 + 0.92 * v + 0.16 * (broad - 0.5), 1.4 * (dry - 0.5) + 0.4 * (v - 0.5)), lift(0.75 * h + 0.5 * broad)


def fallen(seed, count, l, w):
    """Leaves lying as they fell, each with its rib and a fold along it: how bright, how high, how brown."""
    r = rng(seed); v, h, b = np.full((N, N), 0.22, np.float32), np.zeros((N, N), np.float32), np.zeros((N, N), np.float32); t = np.linspace(0, 1, 10)
    for k in range(count):
        x, y, a = r.random() * N, r.random() * N, r.uniform(0, 6.28); q, p, z = l * r.uniform(0.6, 1.3), w * r.uniform(0.7, 1.3), 0.15 + 0.85 * k / count; half = p * np.sin(np.pi * t ** 0.8) ** 0.9 * (1 + 0.12 * np.sin(t * 25 + k)); tone, brown, bow = r.uniform(0.35, 1.0), r.random(), r.normal() * 0.15
        line = np.stack([np.cos(a + bow * t) * q * (t - 0.5) * 2, np.sin(a + bow * t) * q * (t - 0.5) * 2], 1); side = np.array([-np.sin(a), np.cos(a)]); deep = 0.4 + 0.6 * z
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if not (-l * 2 < x + ox < N + l * 2 and -l * 2 < y + oy < N + l * 2): continue
                mid = line + [x + ox, y + oy]
                for sg, m in ((1, 1.0), (-1, 0.72)): i = [(np.concatenate([mid, (mid + sg * side * half[:, None])[::-1]]) * 16).astype(np.int32)]; cv2.fillPoly(v, i, float(tone * m * deep), cv2.LINE_8, 4); cv2.fillPoly(h, i, float(z * (1 if sg > 0 else 0.93)), cv2.LINE_8, 4); cv2.fillPoly(b, i, float(brown), cv2.LINE_8, 4)
                cv2.polylines(v, [(mid * 16).astype(np.int32)], False, float(min(1.0, tone * 1.3) * deep), 1, cv2.LINE_8, 4)
    return blur(v, 0.6), blur(h, 0.8), blur(b, 0.8)


def litter():
    v, h, b = fallen(301, 3400, 26, 12); fine = rocky(302, 1.0); bare = ss(0.56, 0.70, noise(303, 1, 14)); c = hue(0.40 + 1.0 * v, 2.2 * (b - 0.35))
    return lerp(c, hue(0.62 + 0.5 * (fine - 0.5), full(0.4)), (0.8 * bare)[..., None]), lift(h * (1 - 0.7 * bare) + 0.2 * fine)


def snow(): broad, waves, fine = noise(151, 1, 5, 1.4), noise(152, 1, 30, 1.2, 1.0, 2.6), noise(153, 60, 480, 0.3); return hue(0.98 + 0.05 * (waves - 0.5) + 0.07 * (fine - 0.5), 0.2 * (broad - 0.6)), lift(0.8 * waves + broad + 0.10 * fine)


def gravel():
    on, dome, i = grit(311, 5200, 0.0045, 0.020); r = rng(312); fine = rocky(313, 0.9)
    return lerp(hue(0.52 + 0.4 * (fine - 0.5), full(0.5)), hue(r.uniform(0.66, 1.34, 5200)[i] * (0.94 + 0.3 * (fine - 0.5)), r.normal(0, 0.7, 5200)[i]), on[..., None]), lift(on * (0.35 + 0.65 * dome) + 0.16 * fine)


def brushed(c, h, size):
    """As in true.py: every point takes the tone of the calmest of four corners round it."""
    p = np.pad(c, ((32, 32), (32, 32), (0, 0)), 'wrap').astype(np.float32); k = 2 * size + 1; mean = cv2.blur(p, (k, k)); var = (cv2.blur(p * p, (k, k)) - mean * mean).sum(2); out, best = None, None
    for dx in (-size, size):
        for dy in (-size, size):
            m, v = np.roll(mean, (dy, dx), (0, 1)), np.roll(var, (dy, dx), (0, 1))
            if out is None: out, best = m, v
            else: t = v < best; out, best = np.where(t[..., None], m, out), np.where(t, v, best)
    return out[32:-32, 32:-32], blur(h, 2.4)


def laid(into, n, c, h, much=1.0):
    """At 512 pixels, as light on average as the picture whose place it takes, `much` of its own contrast."""
    s = 512; small = lambda i: cv2.resize(i.astype(np.float32), (s, s), interpolation=cv2.INTER_AREA); was = into['colour'][n * s:(n + 1) * s].astype(float) / 255
    c = small(np.clip(c, 0, None)); c = c / c.mean(); c = (1 + (c - 1) * much) * was.mean(); into['colour'][n * s:(n + 1) * s] = (np.clip(c, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8); into['height'][n * s:(n + 1) * s] = (np.clip(small(h), 0, 1) * 255 + 0.5).astype(np.uint8)[..., None]


def main():
    read = lambda d: {k: cv2.imread(os.path.join(d, f'{k}.webp')) for k in ('colour', 'height')}
    def write(d, g, q): os.makedirs(d, exist_ok=True); cv2.imwrite(os.path.join(d, 'colour.webp'), g['colour'], [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(os.path.join(d, 'height.webp'), g['height'][..., 0], [cv2.IMWRITE_WEBP_QUALITY, q])
    true, brush = read(os.path.join(OUT, 'true')), read(os.path.join(OUT, 'brushed')); made = {}
    for name, much in (('timber', 0.85), ('thatch', 0.75), ('earth', 0.62), ('turf', 0.62)):
        c, h = made[name] = globals()[name](); laid(true, ORDER.index(name), c, h, much); laid(brush, ORDER.index(name), *brushed(c, h, 5 if name != 'turf' else 3), much); print(name, flush=True)
    write(os.path.join(OUT, 'true'), true, 88); write(os.path.join(OUT, 'brushed'), brush, 86); g = read(os.path.join(GROUND, 'painted'))
    for n, name in enumerate(['turf', 'litter', 'sand', 'snow', 'gravel', 'crust', 'cracked', 'ice']):
        if name in ('turf', 'litter', 'snow', 'gravel'): c, h = made.get(name) or globals()[name](); laid(g, n, c, h, 0.62)
    write(os.path.join(GROUND, 'true'), g, 88)
    if os.environ.get('SHEET'): t = lambda g, n: g['colour'][n * 512:(n + 1) * 512]; cv2.imwrite(os.environ['SHEET'], np.vstack([np.hstack([t(true, ORDER.index(m)) for m in ('timber', 'thatch', 'earth', 'turf')]), np.hstack([t(brush, ORDER.index(m)) for m in ('timber', 'thatch', 'earth', 'turf')]), np.hstack([t(g, n) for n in (0, 1, 3, 4)])]))


if __name__ == '__main__':
    main()
