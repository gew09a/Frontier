#!/usr/bin/env python3
"""
What the continent is made of underfoot: turf, forest floor, sand, snow, gravel, burnt crust, cracked
soil, ice. Made with the tools of make.py, in a file of their own that only the continent downloads.

    python3 scripts/surfaces/grounds.py         needs numpy, scipy, opencv-python

Writes packages/client/src/render/env/continent/grounds/{colour,height}.webp, layers one below the other.
"""
import os
import cv2
import numpy as np
from scipy.spatial import cKDTree
from make import HERE, N, X, Y, bend, blur, cavity, cells, dye, grid_points, leaf, lerp, lift, noise, rgb, ridges, rng, ss, turf

OUT = os.path.join(HERE, '..', '..', 'packages', 'client', 'src', 'render', 'env', 'continent', 'grounds')
# The same list as LAYERS in grounds.ts.
ORDER = ['turf', 'litter', 'sand', 'snow', 'gravel', 'crust', 'cracked', 'ice']


def litter():
    # The floor of a wood: leaves of many years on black soil, twigs, a little moss.
    c, h = leaf()
    soil, mid = noise(201, 20, 240, 0.7), noise(202, 2, 20, 1.2)
    thin = ss(0.52, 0.70, mid)
    twig = np.zeros((N, N), np.float32)
    r = rng(203)
    for _ in range(120):
        x, y, a, l = r.random() * N, r.random() * N, r.uniform(0, np.pi), r.uniform(20, 80)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                p = np.array([[x + ox, y + oy], [x + ox + np.cos(a) * l * 0.5, y + oy + np.sin(a) * l * 0.5 + r.normal() * 3 * 0], [x + ox + np.cos(a + 0.2) * l, y + oy + np.sin(a + 0.2) * l]])
                cv2.polylines(twig, [(p * 8).astype(np.int32)], False, 1.0, 2, cv2.LINE_AA, 3)
    hh = lift(h * (1 - thin * 0.8) + 0.25 * soil + twig * 0.4 + 0.3 * mid)
    c = c * lerp(np.array([1.12, 0.98, 0.78]), np.array([0.92, 1.02, 0.80]), noise(204, 2, 14, 1.0)[..., None])
    c = lerp(c, rgb(0.42 + 0.3 * soil, 1.1, 0.95, 0.75), (thin * 0.8)[..., None])
    return lerp(c, rgb(0.4 + 0.2 * soil, 1.1, 1.0, 0.85), (twig * 0.7)[..., None]), hh


def sand():
    # The wind's own handwriting: ripples that fork and die, steep on one side.
    wob = (noise(211, 1, 5, 1.5) - 0.5) * 0.34 + (noise(212, 4, 16, 1.4) - 0.5) * 0.07
    t = (Y * 13 + wob * 13) % 1.0
    t2 = (Y * 14 + X * 1 + wob * 14 + 0.3) % 1.0
    saw = lambda t: np.where(t < 0.68, ss(0, 0.68, t), 1 - ss(0.68, 1.0, t))
    k = ss(0.38, 0.62, noise(213, 1, 6, 1.2))
    wave, fine = lerp(saw(t), saw(t2), k), noise(214, 60, 255, 0.2)
    faint = ss(0.2, 0.6, noise(215, 1, 4, 1.1))
    h = lift(blur(wave, 2.0) * (0.35 + 0.65 * faint) + 0.10 * fine + 0.35 * noise(216, 1, 6, 1.6))
    v = 0.80 + 0.16 * wave * faint + 0.12 * fine
    return rgb(v, 1, 1, 1) * lerp(np.array([1.03, 1.0, 0.95]), np.array([0.98, 1.0, 1.03]), blur(wave, 3)[..., None]), h


def snow():
    # Blown snow: long soft drifts with a hard lip, glittering a little.
    wob = (noise(221, 1, 6, 1.5) - 0.5) * 0.5
    t = (Y * 4 + X * 1 + wob * 4) % 1.0
    drift = np.where(t < 0.8, ss(0, 0.8, t), 1 - ss(0.8, 1.0, t))
    soft, fine = noise(222, 1, 12, 1.5), noise(223, 40, 250, 0.3)
    h = lift(blur(drift, 5) * 0.55 * ss(0.3, 0.7, noise(224, 1, 5, 1.2)) + soft + 0.05 * fine)
    v = 0.90 + 0.07 * blur(drift, 6) + 0.05 * fine
    return lerp(rgb(v * 0.95, 0.95, 0.99, 1.06), rgb(v, 1.01, 1.0, 0.99), h[..., None]), h


def gravel():
    # What frost has broken off the mountain: slabs over stones over grit.
    h, c = np.zeros((N, N)), np.zeros((N, N, 3)) + 0.45
    grit = noise(231, 30, 250, 0.4)
    h += 0.16 * grit; c *= (0.7 + 0.6 * grit)[..., None]
    for q, (nx, rise, seed) in enumerate(((26, 0.42, 232), (13, 0.72, 236), (7, 1.0, 240))):
        pts = grid_points(seed, nx, nx, 1.0)
        d1, d2, i = cells(pts)
        wx, wy = (noise(seed + 1, 6, 60, 1.0) - 0.5) * 0.4 / nx, (noise(seed + 2, 6, 60, 1.0) - 0.5) * 0.4 / nx
        edge = bend(d2 - d1, wx, wy); ii = np.rint(bend(i.astype(float), wx * 0, wy * 0)).astype(int)
        keep = rng(seed + 3).random(len(pts)) < (0.8, 0.45, 0.28)[q]
        tilt = rng(seed + 4).normal(size=(len(pts), 2)) * 1.6
        dx, dy = (X - pts[ii, 0] + 0.5) % 1 - 0.5, (Y - pts[ii, 1] + 0.5) % 1 - 0.5
        body = ss(0.0, 0.18 / nx * 1.6, edge - 0.10 / nx) * keep[ii]
        top = rise * (0.62 + 0.3 * rng(seed + 5).random(len(pts))[ii]) + (dx * tilt[ii, 0] + dy * tilt[ii, 1]) * 0.6
        over = body * (top > h)
        tone = rng(seed + 6).uniform(0.62, 1.12, len(pts))[ii] * (0.82 + 0.3 * noise(seed + 7, 10, 200, 1.0))
        hue = rng(seed + 8).normal(size=(len(pts), 3))[ii] * [0.03, 0.006, 0.035]
        h = lerp(h, top * body, over); c = lerp(c, tone[..., None] * (1 + hue), over[..., None])
        c *= (0.6 + 0.4 * ss(0, 0.05 / nx * 6, np.abs(edge - 0.10 / nx)))[..., None] ** 0.6
    h = lift(h)
    return c * (1 + 0.4 * cavity(h)[..., None]), h


def crust():
    # Lava that has cooled: ropes and plates, split by cracks that go down to where it is still hot (height 0).
    wx, wy = (noise(251, 2, 12) - 0.5) * 0.12, (noise(252, 2, 12) - 0.5) * 0.12
    pts = grid_points(253, 6, 6, 0.95)
    d1, d2, i = cells(pts)
    edge = bend(d2 - d1, wx, wy)
    crack = ss(0.004, 0.030, edge)
    small = ss(0.0, 0.10, 1 - ridges(254, 4, 30, 1.2))
    rope = 0.5 + 0.5 * np.sin(2 * np.pi * (bend(d1, wx, wy) * 26 + 3 * noise(255, 2, 10, 1.3)))
    fine = noise(256, 20, 230, 0.7)
    pore = ss(0.68, 0.80, noise(257, 30, 110, 0.4))
    h = (0.42 + 0.22 * rope + 0.24 * noise(258, 3, 20, 1.2) + 0.12 * fine - 0.12 * pore) * (0.75 + 0.25 * small) * crack
    v = 0.40 + 0.36 * rope * crack + 0.34 * fine - 0.18 * pore
    c = dye(v * (0.4 + 0.6 * crack), lift(h), (1.06, 1.0, 0.96), (0.94, 0.99, 1.06), 259)
    return c, np.clip(h / np.percentile(h, 99.5), 0, 1)


def cracked():
    # A lake that has dried up: tiles of clay with curled rims.
    wx, wy = (noise(261, 3, 20) - 0.5) * 0.05, (noise(262, 3, 20) - 0.5) * 0.05
    big, small = grid_points(263, 6, 6, 0.9), grid_points(264, 15, 15, 0.95)
    d1, d2, i = cells(big); e1 = bend(d2 - d1, wx, wy)
    s1, s2, j = cells(small); e2 = bend(s2 - s1, wx, wy)
    fine, soft = noise(265, 20, 240, 0.6), noise(266, 2, 14, 1.3)
    open1, open2 = ss(0.003, 0.024, e1), 0.45 + 0.55 * ss(0.0, 0.014, e2)
    rim = np.exp(-((e1 - 0.035) / 0.018) ** 2)
    h = lift((0.62 + 0.18 * soft + 0.16 * rim + 0.10 * fine) * open1 * open2)
    tone = rng(267).uniform(0.86, 1.08, len(big))[i]
    v = tone * (0.72 + 0.22 * fine + 0.12 * soft + 0.10 * rim) * (0.35 + 0.65 * open1) * (0.7 + 0.3 * open2)
    return dye(v, h, (1.04, 1.0, 0.94), (0.97, 1.0, 1.02), 268), h


def ice():
    # Old ice: smooth, with white fractures hanging in it and snow in the dents.
    wx, wy = (noise(271, 1, 8) - 0.5) * 0.3, (noise(272, 1, 8) - 0.5) * 0.3
    d1, d2, i = cells(grid_points(273, 4, 4, 1.0))
    vein = 1 - ss(0.0, 0.02, bend(d2 - d1, wx, wy))
    hair = ss(0.90, 0.99, ridges(274, 2, 24, 1.3)) * 0.7 + ss(0.92, 0.99, ridges(275, 5, 60, 1.2)) * 0.35
    cloud, fine = noise(276, 1, 14, 1.3), noise(277, 30, 240, 0.5)
    dust = ss(0.56, 0.74, noise(278, 2, 40, 1.2))
    h = lift(0.7 * noise(279, 1, 8, 1.6) + 0.10 * fine * dust + 0.22 * dust - 0.12 * vein)
    v = 0.62 + 0.22 * cloud + 0.28 * np.clip(vein + hair, 0, 1)
    c = rgb(v, 0.86, 1.0, 1.10)
    return lerp(c, rgb(0.98 + 0.05 * fine, 1.0, 1.0, 1.0), (dust * 0.85)[..., None]), h


def main():
    colour, height = [], []
    for name in ORDER:
        c, h = globals()[name]()
        c = np.clip(np.clip(c, 0, None) / np.clip(c, 0, None).reshape(-1, 3).mean(0) * 0.5, 0, 1)
        colour.append((c * 255 + 0.5).astype(np.uint8)); height.append((np.clip(h, 0, 1) * 255 + 0.5).astype(np.uint8))
    os.makedirs(OUT, exist_ok=True)
    cv2.imwrite(os.path.join(OUT, 'colour.webp'), np.vstack(colour)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82])
    cv2.imwrite(os.path.join(OUT, 'height.webp'), np.vstack(height), [cv2.IMWRITE_WEBP_QUALITY, 88])
    if os.environ.get('SHEET'):
        tiles = [np.vstack([a[..., ::-1], np.repeat(b[..., None], 3, 2)]) for a, b in zip(colour, height)]
        cv2.imwrite(os.environ['SHEET'], cv2.resize(np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:])]), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
