#!/usr/bin/env python3
"""
The surfaces of the painted way (materials/way.ts), as somebody would paint them who knows where the light comes from: few stones and large
ones, each lighter on top and darker below, deep warm shade in the joints, a chipped corner here and there, warm and cool beside each
other. The strokes are broad; nothing is smaller than three pixels.

    python3 scripts/surfaces/hand.py            needs numpy, scipy, opencv-python;  SHEET=/tmp/a.jpg for a look at them

Run after true.py and fine.py: changes surfaces/brushed/{colour,height}.webp.
"""
import os
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import N, OUT, X, Y, bend, blur, cells, grid_points, lerp, lift, noise, ridges, rng, ss
from painted import ORDER, dabs, pebbles
from painted import POWER, lit, old

BRUSHED = os.path.join(OUT, 'brushed')
full = lambda v: np.full((N, N), float(v))


def hue(v, t):
    """Grey v, warm where t is 1, cool where it is -1. More of it than in the sober pictures: a painter does not mix one grey."""
    return v[..., None] * (1 + np.clip(t, -1, 1)[..., None] * np.array([0.085, 0.004, -0.105]))


SHADE = np.array([0.50, 0.435, 0.395])


def level(name, c, h):
    """As light on average as the picture it takes the place of, all three colours by one number: warm joints must not make the stones blue."""
    want = lit(old(name, 'colour'), old(name, 'height')[..., 0], POWER[name], 70 / 255, 420 / 255).mean(); c = np.clip(c / c.mean() * 0.5, 0, 1)
    for _ in range(5): c = np.clip(c * (want / lit(c, h, POWER[name], 205 / 255, 130 / 255).mean()) ** (1 / (POWER[name] * 1.25)), 0, 1)
    return c


def stones(i, edge, down, count, seed, joint, soft, chips=0.4, vary=0.10):
    """Stones out of cells: which one, how far to the joint, how far below its middle (-1 above, 1 below). Returns colour and height."""
    r = rng(seed); tone, warm, bevel = r.uniform(1 - vary, 1 + vary, count)[i], r.normal(0.12, 0.42, count)[i], r.uniform(0.7, 1.3, count)[i]; broad, mid = noise(seed + 1, 1, 7), noise(seed + 2, 4, 26, 1.2)
    chip = ss(0.60, 0.72, noise(seed + 3, 5, 20, 0.8)) * ss(soft * 3.2, soft * 0.8, edge) * chips; e = edge - joint * (0.6 * (mid - 0.4) + 1.6 * chip); on = ss(joint * 0.55, joint * 1.25, e); inner = ss(joint, soft * 2.0 * bevel, e)
    st, _ = dabs(seed + 4, 520, 30, 11, 0.55, 0.15, 1.8); scar = blur(ss(0.965, 0.997, ridges(seed + 5, 2, 9, 1.3)) * ss(0.5, 0.62, noise(seed + 6, 2, 8)), 0.9)
    # Light falls on the upper edge and slides down the face; under the lower one it is dark.
    top = np.clip(-down, -1, 1); ledge = (1 - inner) * on; v = tone * (0.80 + 0.17 * inner + 0.09 * top + 0.13 * (st - 0.5) + 0.12 * (broad - 0.5)); v = v * (1 + ledge * np.where(top > 0, 0.40 * top, 0.30 * top)) * (1 - 0.16 * scar)
    c = lerp(SHADE * (0.92 + 0.3 * mid[..., None]), hue(v, warm + 0.5 * top * ledge + 0.5 * (st - 0.5)), on[..., None]); return c, blur(on * (0.42 + 0.44 * inner + 0.08 * tone) - 0.12 * chip - 0.08 * scar + 0.05 * st, 1.1)


def brick():
    # Field stones in courses, from the size of a loaf to that of a sack.
    r = rng(401); rows = 9; pts = []; wx, wy = (noise(402, 1, 12, 1.2) - 0.5) * 0.035, (noise(403, 1, 12, 1.2) - 0.5) * 0.030
    for j in range(rows):
        m = int(r.integers(4, 8)); x = np.sort((np.arange(m) + r.uniform(-0.30, 0.30, m)) / m + r.random()); pts += [(q % 1, (j + 0.5 + r.uniform(-0.18, 0.18)) / rows) for q in x]
    pts = np.array(pts); k = np.array([1.0, 1.75]); big = np.concatenate([(pts + [a, b]) * k for a in (-1, 0, 1) for b in (-1, 0, 1)]); xx, yy = (X + wx) % 1, (Y + wy) % 1
    d, n = cKDTree(big).query(np.stack([xx.ravel(), yy.ravel() * k[1]], 1), k=2); a, b = big[n[:, 0]], big[n[:, 1]]; edge = (((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(b - a, axis=1)))).reshape(N, N); i = (n[:, 0] % len(pts)).reshape(N, N)
    return stones(i, edge, ((yy * k[1]).ravel() - a[:, 1]).reshape(N, N) * rows / k[1] * 1.9, len(pts), 410, 0.0075, 0.026)


def cobble():
    wx, wy = (noise(421, 2, 14) - 0.5) * 0.022, (noise(422, 2, 14) - 0.5) * 0.022; pts = grid_points(423, 12, 13, 0.62); tree = cKDTree(pts, boxsize=1.0); q = np.stack([((X + wx) % 1).ravel(), ((Y + wy) % 1).ravel()], 1); d, n = tree.query(q, k=2)
    a = pts[n[:, 0]]; g = (pts[n[:, 1]] - a + 0.5) % 1 - 0.5; edge = ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(g, axis=1))).reshape(N, N); down = ((q[:, 1] - a[:, 1] + 0.5) % 1 - 0.5).reshape(N, N) * 13 * 1.5
    return stones(n[:, 0].reshape(N, N), edge, down, len(pts), 430, 0.0038, 0.015, 0.25, 0.11)


def stone():
    # One stone, split along its beds: a few large planes that meet in clear edges.
    wx, wy = (noise(441, 1, 9) - 0.5) * 0.09, (noise(442, 1, 9) - 0.5) * 0.06; pts = grid_points(443, 4, 6, 0.9); d1, d2, i = cells(pts); near = lambda im: np.rint(cv2.remap(im.astype(np.float32), ((X + wx) % 1 * N).astype(np.float32), ((Y + wy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)
    i, edge = near(i), bend(d2 - d1, wx, wy); r = rng(444); plane, warm = blur(r.random(len(pts))[i], 1.4), blur(r.normal(0.05, 0.20, len(pts))[i], 3); st, _ = dabs(445, 480, 34, 12, 0.5, 0.35, 1.8); broad = noise(446, 1, 6); s = blur(plane, 2.0); light = np.clip((s - np.roll(s, 3, 0)) * 3.0, -1, 1)
    crack = ss(0.024, 0.004, edge) * ss(0.56, 0.68, noise(447, 1, 6)); lip = ss(0.055, 0.010, edge) * (1 - crack); v = (0.86 + 0.09 * plane + 0.18 * (st - 0.5) + 0.16 * (broad - 0.5) + 0.20 * light) * (1 + 0.03 * lip); moss = ss(0.60, 0.74, noise(448, 1, 9)) * (1 - crack)
    c = lerp(hue(v, warm + 0.35 * (st - 0.5)), SHADE * 1.05, (0.45 * crack)[..., None]); return lerp(c, c * np.array([0.94, 1.03, 0.80]), (0.22 * moss)[..., None]), blur(lift(plane + 0.35 * broad + 0.12 * st) - 0.32 * crack, 1.2)


def slate():
    # Shingles two hands wide, thick enough to throw a shadow on the row below.
    rows, cols, r = 8, 9, rng(460); wave = (noise(461, 1, 9) - 0.5) * 0.12; y = (Y * rows + wave) % rows; k = np.floor(y).astype(int) % rows; t = y - np.floor(y)
    cuts = np.sort((np.arange(cols) + r.uniform(-0.28, 0.28, (rows, cols))) / cols, 1); xs = (X + (k % 2) * 0.5 / cols) % 1; i, side = np.zeros((N, N), int), np.zeros((N, N))
    for q in range(rows):
        on = k == q; c0 = cuts[q]; j = np.searchsorted(c0, xs[on], 'right') - 1; a = c0[j % cols] - (j < 0); b = np.where(j == cols - 1, c0[0] + 1, c0[(j + 1) % cols]); i[on] = j % cols; side[on] = np.minimum(xs[on] - a, b - xs[on]) * cols
    drop = r.uniform(0.0, 0.12, (rows, cols))[k, i]; mid = noise(462, 3, 22, 1.1); end = 1 - drop - 0.07 * (mid - 0.5); on = ss(0.012, 0.055, side) * ss(end + 0.03, end - 0.03, t); st, _ = dabs(463, 620, 26, 8, 0.35, np.pi / 2, 1.6)
    tone, warm = r.uniform(0.86, 1.13, (rows, cols))[k, i], r.normal(0.1, 0.40, (rows, cols))[k, i]; lip = ss(0.17, 0.05, end - t) * on; under = ss(0.42, 0.0, t)
    v = tone * (0.86 + 0.16 * t + 0.20 * (st - 0.5)) * (1 + 0.22 * lip) * (1 - 0.40 * under) * (1 - 0.16 * ss(0.22, 0.06, side)); return lerp(SHADE * (0.80 + 0.2 * mid[..., None]), hue(v, warm + 0.4 * lip), on[..., None]), blur(on * (0.26 + 0.60 * t + 0.10 * tone), 1.1)


def timber():
    # Broad grain in long strokes, a few splits with a light lip, a knot now and then.
    seed = 470; u = X + (noise(seed, 1, 6, 1.4, 1.0, 9.0) - 0.5) * 0.05; swirl = np.zeros((N, N))
    for kx, ky, s in ((0.27, 0.30, 0.016), (0.74, 0.80, 0.020)):
        dx, dy = (X - kx + 0.5) % 1 - 0.5, (Y - ky + 0.5) % 1 - 0.5; g = np.exp(-(dx ** 2 + (dy * 0.36) ** 2) / (2 * (s * 2.4) ** 2)); u = u + g * np.sign(dx) * s * 1.2 * (1 - np.exp(-np.abs(dx) / (s * 0.5))); swirl = np.maximum(swirl, np.exp(-(dx ** 2 + (dy * 0.7) ** 2) / (2 * s ** 2)))
    ring = lift(np.abs(np.sin(np.pi * (9 * u + (noise(seed + 1, 1, 4, 1.0, 1.0, 5.0) - 0.5) * 3))) + 0.6 * np.abs(np.sin(np.pi * (21 * u + (noise(seed + 2, 1, 5, 1.0, 1.0, 5.0) - 0.5) * 3)))); st, _ = dabs(seed + 3, 900, 60, 5, 0.05, np.pi / 2, 1.2); long = noise(seed + 4, 1, 7, 1.1, 1.0, 9.0)
    split = blur(ss(0.955, 0.995, ridges(seed + 5, 3, 14, 1.0, 1.0, 26.0)) * ss(0.48, 0.60, noise(seed + 6, 1, 8, 1.0, 1.0, 4.0)), 0.9); lip = np.clip(np.roll(split, 3, 1) - split, 0, 1)
    v = (0.80 + 0.30 * ring + 0.24 * (st - 0.5) + 0.22 * (long - 0.5)) * (1 - 0.55 * swirl) * (1 + 0.30 * lip); return lerp(hue(v, 1.0 * (long - 0.4) + 0.5 * (st - 0.5)), SHADE * 0.9, (0.75 * split)[..., None]), blur(lift(0.6 * ring + 0.3 * st + 0.3 * long) - 0.5 * split, 1.0)


def bark():
    wave, two = noise(481, 1, 7, 1.1, 1.0, 4.0), noise(482, 1, 9, 1.1, 1.0, 4.0); a, b = np.abs(np.sin(np.pi * (X * 11 + (wave - 0.5) * 1.8))), np.abs(np.sin(np.pi * (X * 8 + (two - 0.5) * 2.0))); body = np.minimum(a, 0.28 + 0.72 * b); body = body * (1 - 0.5 * blur(ss(0.93, 0.99, ridges(483, 2, 11, 1.0, 5.0, 1.0)), 1.4))
    st, _ = dabs(484, 760, 34, 8, 0.16, np.pi / 2, 1.5); plate = ss(0.14, 0.52, body); side = np.clip((blur(plate, 2) - np.roll(blur(plate, 2), 4, 1)) * 1.8, -1, 1); v = 0.74 + 0.20 * plate + 0.18 * (st - 0.5) + 0.12 * side; moss = ss(0.58, 0.72, noise(485, 1, 9)) * plate
    c = lerp(SHADE * 1.25, hue(v, 0.8 * (st - 0.5) + 0.5 * side), ss(-0.10, 0.26, body)[..., None]); return lerp(c, c * np.array([0.90, 1.05, 0.72]), (0.32 * moss)[..., None]), blur(lift(plate + 0.2 * st), 1.2)


def plaster():
    # Lime put on by hand in broad sweeps: warm where the loam shines through, cool where it is thick, a crack that forks.
    st, _ = dabs(491, 300, 62, 22, 1.2, 0.3, 3.0); broad, run, mid = noise(492, 1, 5, 1.3), noise(493, 1, 12, 1.1, 1.0, 7.0), noise(494, 3, 16, 1.1); crack = blur(ss(0.982, 0.999, ridges(495, 1, 9, 1.3)) * ss(0.54, 0.66, noise(496, 1, 4)), 0.8); bare = ss(0.63, 0.70, noise(497, 2, 14, 1.1)) * ss(0.50, 0.62, noise(498, 1, 4))
    v = (0.94 + 0.15 * (st - 0.5) + 0.16 * (broad - 0.5) + 0.12 * (run - 0.5)) * (1 - 0.10 * crack) * (1 - 0.07 * bare); return hue(v, 0.15 + 0.6 * (broad - 0.5) + 0.35 * (st - 0.5) + 0.5 * bare), blur(lift(0.5 * st + 0.4 * mid + 0.4 * broad) - 0.35 * crack - 0.25 * bare, 1.3)


def thatch():
    # Bundles laid in rows, but by hand and long ago: no row runs through, every one of them ends in straws of its own length, and half of them the weather has combed out.
    st, h = dabs(501, 3200, 46, 3.8, 0.10, np.pi / 2, 1.0); straw = noise(506, 10, 90, 0.4, 1.0, 12.0); y = Y * 4 + (noise(502, 1, 8, 0.9) - 0.5) * 1.5 + (straw - 0.5) * 0.85 + (st - 0.5) * 0.25; t = y - np.floor(y); told = ss(0.38, 0.62, noise(507, 1, 7, 0.9)); run, old = noise(503, 1, 12, 1.0, 1.0, 5.0), noise(504, 1, 6); rot = ss(0.60, 0.72, noise(505, 1, 16, 0.9, 1.0, 2.0))
    v = (0.80 + 0.46 * (st - 0.5) + 0.16 * (straw - 0.5) + 0.10 * t * told + 0.22 * (run - 0.5)) * (1 - 0.15 * ss(0.34, 0.0, t) * told); c = hue(v, 0.8 * (st - 0.4) + 1.0 * (old - 0.5)); return lerp(c, c * np.array([0.88, 1.0, 0.76]), (0.3 * rot)[..., None]), lift(blur(h, 1) * 0.7 + 0.16 * t * told)


def earth():
    broad = noise(511, 1, 6, 1.2); st, _ = dabs(512, 520, 34, 13, 1.4, 0.0, 2.6); on, up, i = pebbles(513, 90, 0.006, 0.017); r = rng(514); under = blur(np.roll(on, 3, 0), 2.0)
    c = hue((0.90 + 0.22 * (broad - 0.5) + 0.18 * (st - 0.5)) * (1 - 0.30 * under * (1 - on)), 0.9 * (broad - 0.4) + 0.6 * (st - 0.5)); return lerp(c, hue(r.uniform(0.92, 1.14, 90)[i] * (1.0 - 0.20 * np.clip(up, -1, 1)), r.normal(0.1, 0.5, 90)[i]), (0.6 * on)[..., None]), np.clip(lift(broad) * 0.72 + 0.10 * st + 0.14 * blur(on, 1.0), 0, 1)


MADE = ['stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'earth', 'cobble']


def main():
    g = {k: cv2.imread(os.path.join(BRUSHED, f'{k}.webp')) for k in ('colour', 'height')}
    for name in MADE:
        n = ORDER.index(name); c, h = globals()[name](); h = np.clip(h, 0, 1); c = level(name, np.clip(c, 0, None), h); print(name, 'spread %.3f' % (c.mean(2).std() * 2), flush=True)
        g['colour'][n * N:(n + 1) * N] = (c[..., ::-1] * 255 + 0.5).astype(np.uint8); g['height'][n * N:(n + 1) * N] = (h * 255 + 0.5).astype(np.uint8)[..., None]
    cv2.imwrite(os.path.join(BRUSHED, 'colour.webp'), g['colour'], [cv2.IMWRITE_WEBP_QUALITY, 86]); cv2.imwrite(os.path.join(BRUSHED, 'height.webp'), g['height'][..., 0], [cv2.IMWRITE_WEBP_QUALITY, 86])
    if os.environ.get('SHEET'): t = [g['colour'][ORDER.index(m) * N:(ORDER.index(m) + 1) * N] for m in MADE] + [np.zeros((N, N, 3), np.uint8)]; cv2.imwrite(os.environ['SHEET'], np.clip(np.vstack([np.hstack(t[:5]), np.hstack(t[5:])]).astype(float) * 1.35, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    main()
