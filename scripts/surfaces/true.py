#!/usr/bin/env python3
"""
The surfaces at true measure: stones as large as a man can lift, reed as fine as reed, boards with checks in them. Calm all the same:
nothing smaller than two or three pixels, so nothing flickers. Everything is made here, no photograph and nobody else's work in it.

    python3 scripts/surfaces/true.py            needs numpy, scipy, opencv-python;  SHEET=/tmp/a.jpg for a look at them

Writes surfaces/true/{colour,height,cards,cards-wild}.webp and surfaces/brushed/{colour,height}.webp: the same once more, laid on with a
brush, for the painted way (materials/way.ts). What is not made here is taken from painted/.
"""
import os
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import CARD, N, OUT, X, Y, bend, blur, branch, cells, grid_points, lerp, lift, noise, rgb, ridges, rng, spray, ss
from painted import ORDER, POWER, dabs, lit, old, pebbles, rim, tint
import painted

TRUE, BRUSHED = os.path.join(OUT, 'true'), os.path.join(OUT, 'brushed')
near = lambda i, dx, dy: np.rint(cv2.remap(i.astype(np.float32), ((X + dx) % 1 * N).astype(np.float32), ((Y + dy) % 1 * N).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_WRAP)).astype(int)


def stone():
    # Quarried or grown: planes that split along beds, fine cracks, lichen in small colonies.
    wx, wy = (noise(1, 1, 16) - 0.5) * 0.10, (noise(2, 1, 16) - 0.5) * 0.10
    pts = grid_points(3, 7, 9, 0.95); d1, d2, i = cells(pts); edge = bend(d2 - d1, wx, wy); tone = rng(4).random(len(pts)); plane = blur(tone[near(i, wx, wy)], 1.6)
    fine, bed = noise(5, 4, 70, 1.15), noise(6, 2, 40, 1.0, 5.0, 1.0); crack = ss(0.016, 0.002, edge) * ss(0.35, 0.6, noise(7, 1, 7)); hair = blur(ss(0.965, 0.998, ridges(8, 3, 26, 1.2)), 0.8)
    h = lift(0.62 * plane + 0.5 * fine + 0.3 * bed) - 0.35 * crack - 0.12 * hair
    c = tint((0.80 + 0.20 * plane + 0.34 * (fine - 0.5) + 0.20 * (bed - 0.5)) * (1 - 0.42 * crack) * (1 - 0.22 * hair) * (1 + 0.5 * np.clip(rim(blur(plane, 1.2), 2), -0.3, 0.3)), 0.4 + 0.5 * bed)
    lichen = ss(0.62, 0.70, noise(9, 5, 60, 0.7)) * ss(0.45, 0.7, noise(10, 1, 6)); return lerp(c, rgb(1.02 + 0.2 * fine, 0.98, 1.0, 0.86), (0.5 * lichen)[..., None]), blur(lift(h), 0.7)


def brick():
    # Field stones laid as they came, two or three hands wide, bedded in lime that has washed out. No two courses alike, small ones where a large one did not fit.
    wx, wy = (noise(21, 2, 22, 1.0) - 0.5) * 0.035, (noise(22, 2, 22, 1.0) - 0.5) * 0.030
    r = rng(23); rows = 13; pts = []
    for j in range(rows):
        m = int(r.integers(6, 11)); x = np.sort((np.arange(m) + r.uniform(-0.32, 0.32, m)) / m + r.random()); pts += [(q % 1, (j + 0.5 + r.uniform(-0.24, 0.24)) / rows) for q in x]
    pts = np.array(pts); q = pts * [1.0, 1.62]
    big = np.concatenate([q + [a, b * 1.62] for a in (-1, 0, 1) for b in (-1, 0, 1)]); d, k = cKDTree(big).query(np.stack([((X + wx) % 1).ravel(), (((Y + wy) % 1) * 1.62).ravel()], 1), k=2)
    i = (k[:, 0] % len(pts)).reshape(N, N); edge = (d[:, 1] - d[:, 0]).reshape(N, N); r = rng(24)
    tone, hue, up = r.uniform(0.80, 1.16, len(pts))[i], r.random(len(pts))[i], r.uniform(-1, 1, len(pts))[i]
    fine, broad = noise(25, 4, 80, 1.1), noise(26, 1, 6); on = ss(0.010, 0.026, edge + (fine - 0.5) * 0.012); dome = blur(ss(0.010, 0.060, edge), 1)
    face = tint(tone * (0.90 + 0.34 * (fine - 0.5) + 0.12 * (broad - 0.5)) * (1 + 0.30 * np.clip(rim(blur(dome, 1.2), 2), -0.5, 0.5)), hue)
    lime = tint(0.70 + 0.22 * (fine - 0.5) + 0.10 * (broad - 0.5), np.full((N, N), 0.62))
    return lerp(lime, face, on[..., None]), blur(on * (0.55 + 0.30 * dome + 0.12 * up * dome) + 0.18 * fine, 0.8)


def timber():
    # Oak that has stood outside for eighty years: silver in the light grain, dark in the checks, no knot worth mentioning.
    long, mid, thin = noise(32, 1, 12, 1.0, 1.0, 10.0), noise(33, 4, 40, 0.8, 1.0, 22.0), noise(36, 14, 90, 0.5, 1.0, 30.0)
    check = blur(ss(0.945, 0.996, ridges(34, 3, 24, 0.9, 1.0, 34.0)) * ss(0.42, 0.62, noise(35, 1, 9, 1.0, 1.0, 3.0)), 0.7)
    c = tint((0.93 + 0.22 * (long - 0.5) + 0.26 * (mid - 0.5) + 0.18 * (thin - 0.5)) * (1 - 0.46 * check), 0.30 + 0.55 * long)
    return c, blur(lift(0.45 * long + 0.45 * mid + 0.2 * thin - 0.6 * check), 0.7)


def bark():
    # Long plates that part and meet, narrower than a hand, broken across here and there.
    wave, two = noise(41, 1, 9, 1.0, 1.0, 4.0), noise(42, 1, 12, 1.0, 1.0, 4.0); a, b = np.abs(np.sin(np.pi * (X * 15 + (wave - 0.5) * 2.2))), np.abs(np.sin(np.pi * (X * 11 + (two - 0.5) * 2.8)))
    body = np.minimum(a, 0.30 + 0.70 * b) ** 0.7 * (1 - 0.45 * blur(ss(0.94, 0.995, ridges(44, 3, 20, 1.0, 5.0, 1.0)), 1)); fine = noise(43, 4, 70, 0.9, 1.0, 5.0)
    c = tint(0.60 + 0.44 * body + 0.26 * (fine - 0.5), 0.35 + 0.3 * body); moss = ss(0.60, 0.74, noise(45, 1, 14)) * body
    return lerp(c, c * np.array([0.92, 1.05, 0.80]), (0.6 * moss)[..., None]), blur(lift(body + 0.3 * fine), 0.8)


def plaster():
    # Lime wash over loam, put on by hand and washed by rain: clouds, runs, a crack now and then, thin places.
    broad, mid, fine, run = noise(51, 1, 7, 1.2), noise(52, 3, 26, 1.0), noise(53, 10, 80, 0.8), noise(54, 1, 20, 1.0, 1.0, 9.0)
    crack = blur(ss(0.980, 0.999, ridges(55, 2, 20, 1.25)) * ss(0.52, 0.70, noise(56, 1, 5)), 0.7); thin = ss(0.62, 0.72, noise(57, 2, 30, 1.0)) * ss(0.48, 0.62, noise(58, 1, 5))
    c = tint((0.96 + 0.16 * (broad - 0.5) + 0.12 * (mid - 0.5) + 0.07 * (fine - 0.5) + 0.14 * (run - 0.5)) * (1 - 0.30 * crack), 0.35 + 0.5 * broad)
    return lerp(c, c * np.array([0.86, 0.80, 0.70]), (0.7 * thin)[..., None]), blur(lift(0.6 * mid + 0.3 * fine + 0.5 * broad - 0.4 * thin) - 0.3 * crack, 0.9)


def thatch():
    # Reed laid thick and beaten even: ends of straw by the thousand, no steps, faint bands where one layer lies on the next, weather in long runs.
    straw, thin, run = noise(61, 6, 60, 0.6, 1.0, 9.0), noise(62, 24, 110, 0.4, 1.0, 7.0), noise(63, 1, 14, 1.0, 1.0, 5.0)
    y = Y * 7 + (noise(64, 1, 20, 0.8) - 0.5) * 0.9; t = y - np.floor(y); band = ss(0.22, 0.0, t); dark = blur(ss(0.60, 0.80, noise(65, 8, 70, 0.6, 1.0, 5.0)), 0.6)
    c = tint((0.92 + 0.26 * (straw - 0.5) + 0.20 * (thin - 0.5) + 0.26 * (run - 0.5)) * (1 - 0.10 * band) * (1 - 0.22 * dark), 0.4 + 0.4 * run)
    return c, blur(lift(0.5 * straw + 0.35 * thin + 0.3 * t - 0.5 * dark), 0.8)


def slate():
    # Cleft shingles or stone tiles a hand wide, twelve courses to two metres, edges as they broke.
    rows, cols, r = 12, 14, rng(70)
    y = (Y * rows + (noise(71, 2, 18) - 0.5) * 0.16) % rows; k = np.floor(y).astype(int) % rows; t = y - np.floor(y)
    cuts = np.sort((np.arange(cols) + r.uniform(-0.34, 0.34, (rows, cols))) / cols, 1); xs = (X + (k % 2) * 0.5 / cols + (noise(72, 6, 40) - 0.5) * 0.006) % 1; i, side = np.zeros((N, N), int), np.zeros((N, N))
    for q in range(rows):
        on = k == q; c0 = cuts[q]; j = np.searchsorted(c0, xs[on], 'right') - 1; a = c0[j % cols] - (j < 0); b = np.where(j == cols - 1, c0[0] + 1, c0[(j + 1) % cols]); i[on] = j % cols; side[on] = np.minimum(xs[on] - a, b - xs[on]) * cols
    drop = r.uniform(0.0, 0.16, (rows, cols))[k, i]; fine = noise(73, 4, 60, 0.9, 1.0, 4.0); end = 1 - drop - 0.06 * (fine - 0.5); on = ss(0.012, 0.06, side) * ss(end + 0.03, end - 0.03, t)
    tone, hue = r.uniform(0.80, 1.18, (rows, cols))[k, i], r.random((rows, cols))[k, i]; edge, under, broad = ss(0.14, 0.02, end - t) * on, ss(0.34, 0.0, t), noise(74, 1, 6)
    face = tone * (0.93 + 0.08 * t + 0.14 * (broad - 0.5) + 0.26 * (fine - 0.5)) * (1 + 0.10 * edge) * (1 - 0.34 * under)
    return lerp(rgb(np.full((N, N), 0.50), 0.99, 1.0, 1.01), tint(face, hue), on[..., None]), blur(on * (0.30 + 0.55 * t + 0.12 * tone), 0.9)


def cloth():
    fold, weave = noise(81, 1, 5, 1.2, 1.0, 2.6), noise(83, 20, 90, 0.4, 1.0, 5.0) + noise(84, 20, 90, 0.4, 5.0, 1.0); stain = ss(0.55, 0.8, noise(85, 1, 9))
    return tint((0.95 + 0.18 * (fold - 0.5) + 0.12 * (weave - 1.0)) * (1 - 0.16 * stain), fold), blur(lift(fold + 0.25 * weave), 0.8)


def metal():
    # Wrought, not cast: hammer marks, black scale, rust in the hollows.
    pts = grid_points(91, 16, 16, 0.9); d1, _, _ = cells(pts); dent = blur(np.clip(d1 * 16, 0, 1), 1.5); broad, rust = noise(92, 1, 7), ss(0.56, 0.76, noise(93, 3, 46, 0.9))
    c = tint(0.90 + 0.18 * (dent - 0.5) + 0.16 * (broad - 0.5), 0.4 * broad); return lerp(c, rgb(0.92 + 0.2 * (broad - 0.5), 1.22, 0.92, 0.68), (0.5 * rust)[..., None]), blur(lift(dent + 0.4 * broad), 1)


def earth():
    # Trodden ground: broad stains, grit, straw and small stones pressed into it.
    broad, mid, fine = noise(101, 1, 8, 1.05), noise(102, 3, 30, 1.0), noise(103, 10, 90, 0.8); on, up, i = pebbles(105, 900, 0.003, 0.010); tone = rng(107).uniform(0.86, 1.14, 900)[i]; bed = blur(on, 3)
    c = tint((0.94 + 0.18 * (broad - 0.5) + 0.20 * (mid - 0.5) + 0.14 * (fine - 0.5)) * (1 - 0.14 * bed), 0.35 + 0.5 * broad); c = lerp(c, tint(tone * (1.02 - 0.14 * up), np.full((N, N), 0.4)), (on * 0.55)[..., None])
    return c, np.clip(lift(broad) * 0.8 + 0.14 * mid + blur(on, 0.9) * 0.10, 0, 1)


def turf():
    broad = noise(111, 1, 8, 1.1); v, h = dabs(112, 5200, 7, 1.7, 0.7, np.pi / 2, 1.0); fine = noise(113, 8, 90, 0.8)
    return tint(0.93 + 0.16 * (broad - 0.5) + 0.26 * (v - 0.5) + 0.10 * (fine - 0.5), 0.3 + 0.5 * v), lift(0.7 * blur(h, 1) + 0.6 * broad)


def cobble():
    # River stones and broken ones set on edge, a fist to two fists wide, worn by carts, mud and moss standing between them.
    wx, wy = (noise(121, 2, 16) - 0.5) * 0.018, (noise(122, 2, 16) - 0.5) * 0.018; pts = grid_points(123, 25, 25, 0.78); d1, d2, i = cells(pts); edge = bend(d2 - d1, wx, wy); ii = near(i, wx, wy); r = rng(124)
    tone, hue, low = r.uniform(0.80, 1.16, len(pts))[ii], r.random(len(pts))[ii], r.random(len(pts))[ii]; mud = ss(0.50, 0.68, noise(127, 1, 9, 1.0)); fine, broad = noise(128, 5, 90, 0.9), noise(125, 1, 7)
    on = ss(0.003, 0.013, edge - 0.006 * mud * low); dome = blur(ss(0.002, 0.026, edge), 0.8); sunk = np.clip(mud * (0.35 + 0.9 * low), 0, 1)
    face = tint(tone * (0.90 + 0.14 * dome + 0.24 * (fine - 0.5) + 0.10 * (broad - 0.5)) * (1 + 0.34 * np.clip(rim(blur(dome, 0.8), 2), -0.6, 0.6)), hue); joint = lerp(tint(0.62 + 0.18 * (fine - 0.5), np.full((N, N), 0.8)), rgb(0.62 + 0.18 * (fine - 0.5), 0.94, 1.02, 0.74), (0.8 * ss(0.52, 0.70, noise(129, 1, 8)))[..., None])
    c = lerp(joint, face, on[..., None]); return lerp(c, tint(0.76 + 0.18 * (fine - 0.5) + 0.1 * (broad - 0.5), np.full((N, N), 0.85)), (0.62 * sunk)[..., None]), blur((0.10 + 0.75 * on * (0.55 + 0.45 * dome)) * (1 - 0.45 * sunk) + 0.06 * fine, 0.9)


def leaf():
    v, h = painted.petals(131, 5200, 5.5, 2.3, 0.8); broad = noise(132, 1, 9); return tint(0.72 + 0.42 * v + 0.16 * (broad - 0.5), 0.25 + 0.6 * v), lift(blur(h, 1))


MADE = ['stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'cloth', 'metal', 'earth', 'turf', 'cobble', 'leaf']


def level(name, c, h):
    """As light on average as the picture it takes the place of, so that no wall changes its value; the hue is the paint's own business."""
    want = lit(old(name, 'colour'), old(name, 'height')[..., 0], POWER[name], 70 / 255, 420 / 255); want = np.full(3, want.mean()); c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
    for _ in range(4): c = np.clip(c * (want / lit(c, h, POWER[name], 205 / 255, 130 / 255)) ** (1 / (POWER[name] * 1.25)), 0, 1)
    return c


def brushed(c, h, size=4):
    """The same, laid on with a flat brush: every point takes the tone of the calmest of four corners round it, then broad strokes of light over it."""
    p = np.pad(c, ((16, 16), (16, 16), (0, 0)), 'wrap').astype(np.float32); k = 2 * size + 1; mean = cv2.blur(p, (k, k)); var = (cv2.blur(p * p, (k, k)) - mean * mean).sum(2); out, best = None, None
    for dx in (-size, size):
        for dy in (-size, size):
            m, v = np.roll(mean, (dy, dx), (0, 1)), np.roll(var, (dy, dx), (0, 1))
            if out is None: out, best = m, v
            else: t = v < best; out, best = np.where(t[..., None], m, out), np.where(t, v, best)
    out = out[16:-16, 16:-16]; st = dabs(900, 420, 26, 9, 0.7, 0.5, 1.6)[0]; return np.clip(out * (1 + 0.10 * (st - 0.5))[..., None], 0, 1), blur(h, 1.6)


# ── Leaves: as small as leaves are ─────────────────────────────────────────────
def clumps(r, n, rad, squash=0.86):
    """Middles of tufts inside a crown with a torn edge."""
    out = []
    while len(out) < n:
        a, d = r.uniform(0, 2 * np.pi), np.sqrt(r.random()) * rad; k = 0.82 + 0.18 * np.sin(a * 3 + 1) + 0.10 * np.sin(a * 7); out.append((0.5 + np.cos(a) * d * k, 0.5 + np.sin(a) * d * k * squash))
    return out


def boughs(sprays, leaves, size, wide, reach=0.40, long=0.115, thick=0.050, gap=0.112):
    """A bough with its leaves in separate sprays and air between them. The air has to be wide enough to be there from thirty metres as
    well, and the outline must be nobody's circle, or a crown of such cards is a heap of plates."""
    def draw(r, line, blade):
        root, spots = (0.5, 0.94), []
        for _ in range(4000):
            if len(spots) >= sprays: break
            a = r.uniform(0, 2 * np.pi); rim = reach * (0.80 + 0.24 * np.sin(a * 3 + 0.7) + 0.16 * np.sin(a * 5 + 2.1)); d = rim * np.sqrt(r.uniform(0.0, 1.0)); x, y = 0.5 + np.cos(a) * d, 0.49 + np.sin(a) * d * 0.94
            if all(np.hypot(x - u, (y - v) * 1.35) > gap for u, v in spots): spots.append((x, y))
        spots.sort(key=lambda q: q[1] + abs(q[0] - 0.5) * 0.4)
        for x, y in spots:
            hub = (0.5 + (x - 0.5) * 0.42 + r.normal() * 0.02, 0.5 + (y - 0.5) * 0.35 + 0.17); line([root, (0.5 + (hub[0] - 0.5) * 0.30, 0.80)], 0.0050, 0.16); line([(0.5 + (hub[0] - 0.5) * 0.30, 0.80), hub, (x, y + 0.012)], 0.0030, 0.18)
        for x, y in spots:
            # Outwards from the bough and a little down at its end; light from above on its back, dark underneath.
            a = np.arctan2(y - 0.70, x - 0.5) + r.normal() * 0.35; ax, ay = np.cos(a), np.sin(a); L, T, k = long * r.uniform(0.75, 1.3), thick * r.uniform(0.8, 1.3), r.uniform(-0.07, 0.07); n = int(leaves * r.uniform(0.75, 1.2)); made = []
            for _ in range(n):
                u = np.clip(r.normal() * 0.46, -1.15, 1.15); w = np.clip(r.normal() * 0.50, -1.3, 1.3) * (1 - 0.45 * min(1, abs(u)))
                lx, ly = x + ax * u * L - ay * w * T, y + ay * u * L * 0.8 + abs(ax) * w * T + 0.030 * u * u; up = np.clip(0.52 - 0.52 * (ly - y) / (T * 1.05), 0, 1); made.append((ly, lx, up))
            for ly, lx, up in sorted(made, key=lambda q: -q[0]):
                if np.hypot(lx - 0.5, ly - 0.5) < 0.475: blade(lx, ly, a + r.normal() * 0.95, size * r.uniform(0.7, 1.25), wide * r.uniform(0.8, 1.2), np.clip(0.07 + 0.66 * up ** 1.15 + k + 0.13 * r.normal(), 0.03, 1), False)
    return draw


def needles_(r, line, blade):
    # A bough from above: side twigs in two rows, needles as thin as a card can show, the tips a little lighter.
    line([(0.5, 0.98), (0.5, 0.05)], 0.008, 0.22)
    for i in range(22):
        y = 0.95 - i * 0.041; l = 0.42 * (1 - (i / 23.5) ** 1.25) * r.uniform(0.82, 1.08)
        for s in (-1, 1):
            a = -1.57 + s * r.uniform(0.92, 1.22); x1, y1 = 0.5 + np.cos(a) * l, y + np.sin(a) * l * 0.8 + 0.05 * l; line([(0.5, y), (x1, y1)], 0.0036, 0.24)
            for k in range(int(13 + 86 * l)):
                t = r.random() ** 0.8; px, py = 0.5 + (x1 - 0.5) * t, y + (y1 - y) * t
                for d in (-1, 1): blade(px, py, a + d * r.uniform(0.35, 0.95), r.uniform(0.020, 0.038), 0.0030, np.clip(0.22 + 0.42 * t + 0.2 * r.random(), 0, 1), False)


def tussock_(r, line, blade):
    for i in range(210):
        x = 0.5 + r.normal() * 0.13; a = -1.57 + (x - 0.5) * 1.9 + r.normal() * 0.18; l = r.uniform(0.3, 0.92) * (1 - abs(x - 0.5) * 1.1); t = np.linspace(0, 1, 9); bow = r.normal() * 0.5 + (x - 0.5) * 1.6
        mid = np.stack([x + np.cos(a + bow * t * 0.6) * l * t, 0.985 + np.sin(a + bow * t * 0.6) * l * t], 1); v, w = 0.28 + 0.55 * i / 210 * r.uniform(0.6, 1.0), r.uniform(0.0030, 0.0055)
        for a0, b0, k in zip(mid, mid[1:], np.linspace(1, 0.2, 8)): line([a0, b0], w * k, v * (1.1 - 0.3 * k))


def twigs_(r, line, blade):
    def leaf(x, y, a, t):
        for _ in range(3):
            if r.random() < 0.42 and np.hypot(x - 0.5, y - 0.52) < 0.43: blade(x + r.normal() * 0.012, y + r.normal() * 0.012, a + r.normal() * 1.1, r.uniform(0.022, 0.036), 0.0075, r.uniform(0.3, 0.85), False)
    for a in (-1.57, -2.2, -0.95, -2.75, -1.9, -1.2): branch(r, line, blade, 0.5, 0.95, a, r.uniform(0.34, 0.47), 0.008, 3, leaf)


def blossom_(r, line, blade):
    # Mostly twig and small green leaf, and flowers no larger than a thumbnail on it.
    boughs(15, 64, 0.028, 0.0088)(r, line, blade)
    for x, y in clumps(r, 330, 0.39):
        x, y = x + r.normal() * 0.01, y + r.normal() * 0.01
        for k in range(5): blade(x, y, k * 1.257 + r.random(), 0.0105, 0.0052, r.uniform(0.86, 1.0), False)


# Which of the cards are drawn anew. The numbers are those of CARDS in surfaces.ts.
CARDS = {'broadleaf': boughs(26, 84, 0.030, 0.0100, 0.42, 0.112, 0.050, 0.092), 'conifer': needles_, 'twigs': twigs_, 'tussock': tussock_, 'canopy': boughs(44, 78, 0.021, 0.0072, 0.43, 0.084, 0.040, 0.070)}
WILD = {'blossom': blossom_, 'bough': boughs(28, 88, 0.027, 0.0090, 0.43, 0.108, 0.047, 0.088), 'needles': needles_}
WILD_ORDER = ['palm', 'umbrella', 'thorn', 'snowfir', 'blossom', 'frond', 'bamboo', 'hanging', 'kelp', 'fan', 'plume', 'wildflower', 'bigleaf', 'heather', 'bells', 'spire', 'clover', 'litter', 'bough', 'berries', 'needles']


def main():
    for d in (TRUE, BRUSHED): os.makedirs(d, exist_ok=True)
    take = {k: cv2.imread(os.path.join(OUT, 'painted', f'{k}.webp')) for k in ('colour', 'height')}; sets = {TRUE: ([], []), BRUSHED: ([], [])}
    for n, name in enumerate(ORDER):
        if name not in MADE:
            for c, h in sets.values(): c.append(take['colour'][n * N:(n + 1) * N]); h.append(take['height'][n * N:(n + 1) * N, :, 0])
            continue
        c, h = globals()[name](); h = np.clip(h, 0, 1); c = level(name, np.clip(c, 0, None), h); print(name, 'spread %.3f' % (c.mean(2).std() * 2), flush=True)
        cb, hb = brushed(c, h, {'cobble': 1, 'turf': 2, 'slate': 3, 'leaf': 2, 'earth': 3}.get(name, 4))
        for d, (a, b) in ((TRUE, (c, h)), (BRUSHED, (cb, hb))): sets[d][0].append((a[..., ::-1] * 255 + 0.5).astype(np.uint8)); sets[d][1].append((np.clip(b, 0, 1) * 255 + 0.5).astype(np.uint8))
    for d, (c, h) in sets.items(): cv2.imwrite(os.path.join(d, 'colour.webp'), np.vstack(c), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(os.path.join(d, 'height.webp'), np.vstack(h), [cv2.IMWRITE_WEBP_QUALITY, 84])
    first = [np.hstack(spray(f, 500 + i)) for i, f in enumerate(CARDS.values())]; cv2.imwrite(os.path.join(TRUE, 'cards.webp'), np.vstack(first), [cv2.IMWRITE_WEBP_QUALITY, 86])
    was = cv2.imread(os.path.join(OUT, 'cards-wild.webp'), 0)
    for k, f in WILD.items(): i = WILD_ORDER.index(k); was[i * CARD:(i + 1) * CARD] = np.hstack(spray(f, 600 + i))
    cv2.imwrite(os.path.join(TRUE, 'cards-wild.webp'), was, [cv2.IMWRITE_WEBP_QUALITY, 86])
    if os.environ.get('SHEET'):
        row = lambda d: np.hstack([cv2.resize(sets[d][0][ORDER.index(m)], (300, 300), interpolation=cv2.INTER_AREA) for m in MADE[:12]]); a = np.vstack([row(TRUE)[:, :1800], row(TRUE)[:, 1800:], row(BRUSHED)[:, :1800], row(BRUSHED)[:, 1800:]])
        cs = first + [was[WILD_ORDER.index('blossom') * CARD:(WILD_ORDER.index('blossom') + 1) * CARD]]; b = np.hstack([cv2.resize(np.where(q[:, :CARD] > 107, q[:, CARD:], 0), (300, 300), interpolation=cv2.INTER_AREA) for q in cs]); cv2.imwrite(os.environ['SHEET'], np.vstack([a, np.repeat(b[..., None], 3, 2)]))


if __name__ == '__main__':
    main()
