#!/usr/bin/env python3
"""
The surfaces of the continent: snow, ice, sand, lava, moss, banded rock, salt, scree, cracked mud.
The foliage cards that go with them are in wild_cards.py.

    python3 scripts/surfaces/wild.py [cards]            needs numpy, scipy, opencv-python

Writes colour-wild.webp, height-wild.webp and cards-wild.webp beside those of make.py. They follow the
old ones as further layers, so nothing made before changes its number. Same rules: tints round
mid-grey, and all of it tiles.
"""
import os
import sys
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import N, OUT, X, Y, blur, cavity, cells, dye, grid_points, lerp, lift, noise, rgb, ridges, rng, ss
from wild_cards import cards

# The order goes on where make.py ends: the same as SURFACES in surfaces.ts.
ORDER = ['snow', 'ice', 'sand', 'lava', 'moss', 'redrock', 'salt', 'scree', 'mud']


def plates(points, wx, wy):
    """How far each pixel is from the border of its plate, and which plate it is; the borders bent by wx, wy."""
    d, i = cKDTree(points, boxsize=1.0).query(np.stack([((X + wx) % 1).ravel(), ((Y + wy) % 1).ravel()], 1), k=2)
    return (d[:, 1] - d[:, 0]).reshape(N, N), i[:, 0].reshape(N, N)


def snow():
    # Packed by the wind: long soft lips, and a crust that glitters.
    drift, lip, grain = noise(301, 2, 10, 1.6, 1.0, 2.6), noise(302, 3, 26, 1.5, 1.0, 3.2), noise(303, 60, 256, 0.2)
    h = lift(blur(0.8 * drift + 0.5 * np.abs(lip * 2 - 1), 1.2) + 0.05 * grain)
    v = 0.88 + 0.16 * h + 0.05 * grain
    # The hollows are blue, never grey.
    return v[..., None] * lerp(np.array([0.95, 0.985, 1.035]), np.array([1.01, 1.0, 0.99]), ss(0.2, 0.7, h)[..., None]), h


def ice():
    deep, veil = noise(311, 1, 8, 1.4), noise(312, 3, 40, 1.1)
    crack = ss(0.965, 0.998, ridges(313, 2, 26, 1.7)) + 0.6 * ss(0.955, 0.995, ridges(314, 5, 60, 1.4))
    d1, d2, _ = cells(grid_points(315, 5, 5, 1.0))
    edge = 1 - ss(0.0, 0.014, d2 - d1 + (noise(316, 4, 40) - 0.5) * 0.02)
    bubble = ss(0.70, 0.80, noise(317, 40, 170, 0.3)) * ss(0.5, 0.7, noise(318, 2, 9))
    white = np.clip(0.55 * crack + 0.7 * edge + 0.35 * bubble, 0, 1)
    h = lift(0.7 * veil + 0.5 * deep - 0.35 * edge - 0.2 * crack)
    c = (0.66 + 0.34 * deep + 0.14 * veil)[..., None] * lerp(np.array([0.80, 0.98, 1.12]), np.array([1.0, 1.02, 1.0]), deep[..., None])
    return lerp(c, rgb(np.full((N, N), 1.32), 0.98, 1.0, 1.02), (white * 0.75)[..., None]), h


def sand():
    # Ripples: a long windward face and a short lee one, and here and there one of them forks.
    wob = (noise(321, 1, 5, 1.2) - 0.5) * 0.16 + (noise(322, 3, 14, 1.2) - 0.5) * 0.035
    t = ((Y + wob) * 13) % 1.0
    ripple = np.where(t < 0.68, t / 0.68, 1 - (t - 0.68) / 0.32) * (0.45 + 0.55 * ss(0.3, 0.6, noise(323, 1, 6, 1.0)))
    grain, big = noise(324, 70, 256, 0.1), noise(325, 1, 5, 1.2)
    h = lift(blur(ripple, 1.5) + 0.10 * grain + 0.3 * big)
    v = 0.80 + 0.17 * blur(ripple, 1.0) + 0.13 * (grain - 0.5) + 0.12 * big
    return dye(v, h, (1.05, 1.0, 0.92), (0.95, 0.99, 1.05), 326, 0.5), h


def lava():
    # A crust in plates, folded like cloth while it was still soft, over cracks that go all the way down.
    pts = grid_points(333, 6, 6, 0.95)
    edge, i = plates(pts, (noise(331, 2, 12) - 0.5) * 0.13, (noise(332, 2, 12) - 0.5) * 0.13)
    crack = np.minimum(ss(0.004, 0.05, edge), 1 - 0.8 * ss(0.955, 0.995, ridges(334, 3, 24, 1.5)))
    turn, fold = rng(335).uniform(0, np.pi, len(pts))[i], noise(336, 2, 10, 1.3)
    # Ropes only where it was pushed, and never evenly: evenly they look like fingerprints.
    rope = (0.5 + 0.5 * np.sin(2 * np.pi * (4 * (X * np.round(2 * np.cos(turn)) + Y * np.round(2 * np.sin(turn))) + 5 * fold + 1.6 * noise(330, 5, 40, 1.0)))) * ss(0.42, 0.66, noise(329, 1, 7, 1.1))
    pit, fine = ss(0.62, 0.78, noise(337, 26, 120, 0.4)), noise(338, 10, 200, 0.9)
    # The lowest fifth of the height is the crack itself: that is what glows.
    h = 0.04 + crack * (0.30 + 0.60 * lift(0.30 * rope + 0.75 * fold + 0.50 * fine - 0.35 * pit))
    return dye(0.44 + 0.42 * h + 0.18 * fine - 0.12 * pit, h, (1.06, 1.0, 0.98), (0.94, 0.98, 1.06), 339, 0.6), h


def moss():
    # Cushion on cushion, each a crowd of tiny stars.
    pts = grid_points(341, 9, 9, 0.95)
    d1, _, i = cells(pts)
    dome = np.sqrt(np.clip(1 - (d1 / 0.085) ** 2, 0, 1))
    star, fine, big = noise(342, 40, 200, 0.35), noise(343, 12, 90, 0.7), noise(344, 1, 6, 1.0)
    # No cushion may show as a scale: they run into each other, and the stars are what one sees.
    h = lift(0.30 * blur(dome, 5) + 0.42 * star + 0.55 * fine + 0.45 * big)
    tone = rng(345).random(len(pts))[i]
    return (0.40 + 0.48 * h + 0.24 * star)[..., None] * lerp(np.array([1.06, 1.01, 0.80]), np.array([0.92, 1.01, 0.88]), blur(tone, 16)[..., None]), h


def redrock():
    # Laid down in beds, some hard, some washed out. v is up.
    r = rng(351)
    wob = (noise(352, 1, 7, 1.4) - 0.5) * 0.09 + (noise(353, 4, 40, 1.2) - 0.5) * 0.014
    cuts = np.concatenate([[0.0], np.cumsum(r.uniform(0.022, 0.10, 40))])
    cuts = cuts[cuts < 0.985]; n = len(cuts)
    y = (Y + wob) % 1.0
    k = np.clip(np.searchsorted(cuts, y, side='right') - 1, 0, n - 1)
    t = (y - cuts[k]) / (np.append(cuts[1:], 1.0)[k] - cuts[k])
    hard, shade, warm = r.uniform(0.25, 1.0, n)[k], r.uniform(0.70, 1.20, n)[k], r.normal(size=n)[k]
    lam, fine, chunk = noise(354, 8, 120, 0.8, 12.0, 1.0), noise(355, 8, 200, 1.0), noise(356, 2, 20, 1.2)
    # Each bed bulges, and is broken by joints down its face.
    joint = ss(0.93, 0.99, ridges(357, 4, 40, 0.8, 1.0, 14.0)) * ss(0.4, 0.8, hard)
    bed = hard * np.sqrt(np.clip(1 - (2 * t - 1) ** 6, 0, 1))
    h = lift(blur(bed, 1.4) * 0.9 + 0.30 * chunk + 0.20 * lam + 0.14 * fine - 0.45 * joint)
    c = (shade * (0.66 + 0.24 * lam + 0.20 * fine))[..., None] * np.stack([1 + 0.05 * warm, np.ones((N, N)), 1 - 0.09 * warm], -1)
    # Black varnish where water runs over the edge.
    streak = ss(0.62, 0.85, noise(358, 2, 60, 0.9, 1.0, 8.0))
    return c * (1 + 0.5 * cavity(h)[..., None]) * (1 - 0.4 * joint)[..., None] * (1 - 0.30 * streak)[..., None], h


def salt():
    # Dried out into plates, and the edges have grown up white between them.
    fine, crumb, big = noise(364, 20, 240, 0.5), noise(365, 8, 90, 0.8), noise(366, 1, 8, 1.1)
    edge, _ = plates(grid_points(363, 4, 4, 0.8), (noise(361, 3, 24) - 0.5) * 0.05, (noise(362, 3, 24) - 0.5) * 0.05)
    rim = 1 - ss(0.0, 0.05, edge + (crumb - 0.5) * 0.035)
    h = lift(0.85 * rim + 0.24 * crumb + 0.14 * fine + 0.14 * big)
    v = 0.80 + 0.20 * rim + 0.13 * fine + 0.10 * big - 0.12 * ss(0.05, 0.12, edge) * (1 - ss(0.12, 0.2, edge))
    # Between the ridges a breath of pink: something lives in it.
    return v[..., None] * lerp(np.array([1.0, 1.0, 1.0]), np.array([1.05, 0.96, 0.95]), ((1 - rim) * ss(0.4, 0.7, big))[..., None]), h


def scree():
    # Broken slabs, thrown one on the other, corners and all.
    r, h, t, e, count = rng(371), np.zeros((N, N), np.float32), np.zeros((N, N), np.float32), np.zeros((N, N), np.float32), 420
    for k in range(count):
        x, y, a, w, v = r.random() * N, r.random() * N, r.uniform(0, 2 * np.pi), r.uniform(0.45, 0.95), r.random()
        l, m = r.uniform(16, 62) * (1.15 - 0.5 * k / count), int(r.integers(4, 7))
        ang = np.sort(r.uniform(0, 0.5 * np.pi, m) + np.arange(m) / m * 6.16)
        p = np.stack([np.cos(ang) * l, np.sin(ang) * l * w], 1) @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
        gx, gy = r.normal(size=2) * 0.0026
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                q = p + [x + ox, y + oy]
                if q[:, 0].max() < 0 or q[:, 0].min() > N or q[:, 1].max() < 0 or q[:, 1].min() > N: continue
                mask = np.zeros((N, N), np.uint8); cv2.fillPoly(mask, [np.round(q).astype(np.int32)], 1)
                yy, xx = np.nonzero(mask)
                h[yy, xx] = 0.15 + 0.85 * k / count + (xx - x - ox) * gx + (yy - y - oy) * gy; t[yy, xx] = v
                e[yy, xx] = cv2.erode(mask, np.ones((3, 3), np.uint8))[yy, xx]
    fine = noise(372, 8, 220, 1.0)
    hh = lift(blur(h.astype(float), 0.7) + 0.16 * fine)
    v = (0.62 + 0.42 * t) * (0.72 + 0.28 * blur(e.astype(float), 0.8)) * (0.80 + 0.34 * fine) * (0.72 + 0.4 * h)
    return v[..., None] * lerp(np.array([1.05, 1.0, 0.94]), np.array([0.95, 1.0, 1.05]), t[..., None].astype(float)) * (1 + 0.4 * cavity(hh)[..., None]), hh


def mud():
    # Was wet, is not any more: plates that curl at the edge.
    pts = grid_points(383, 8, 8, 0.9)
    edge, i = plates(pts, (noise(381, 3, 20) - 0.5) * 0.05, (noise(382, 3, 20) - 0.5) * 0.05)
    fine, big = noise(384, 10, 200, 0.9), noise(385, 1, 7, 1.1)
    gap, curl = ss(0.004, 0.022, edge), np.exp(-((edge - 0.03) / 0.02) ** 2)
    h = lift(gap * (0.55 * rng(386).uniform(0.75, 1.0, len(pts))[i] + 0.28 * curl + 0.16 * fine + 0.2 * big))
    v = (0.72 + 0.22 * fine + 0.14 * big + 0.12 * curl) * (0.42 + 0.58 * gap) * rng(387).uniform(0.9, 1.08, len(pts))[i]
    return dye(v, h, (1.06, 1.0, 0.92), (0.95, 1.0, 1.04), 388, 0.6), h


def main():
    cards()
    if sys.argv[1:] == ['cards']: return
    colour, height = [], []
    for name in ORDER:
        c, h = globals()[name]()
        c = np.clip(c, 0, None); c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
        colour.append((c * 255 + 0.5).astype(np.uint8)); height.append((np.clip(h, 0, 1) * 255 + 0.5).astype(np.uint8))
    cv2.imwrite(os.path.join(OUT, 'colour-wild.webp'), np.vstack(colour)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 80])
    cv2.imwrite(os.path.join(OUT, 'height-wild.webp'), np.vstack(height), [cv2.IMWRITE_WEBP_QUALITY, 86])
    if os.environ.get('SHEET'):
        tiles = [np.vstack([a[..., ::-1], np.repeat(b[..., None], 3, 2)]) for a, b in zip(colour, height)] + [np.zeros((2 * N, N, 3), np.uint8)]
        cv2.imwrite(os.environ['SHEET'], cv2.resize(np.vstack([np.hstack(tiles[:5]), np.hstack(tiles[5:])]), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
