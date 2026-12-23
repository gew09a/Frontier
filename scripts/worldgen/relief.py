"""From the sketch to land: warp it so that nothing looks drawn, let rivers cut it, let slopes fall."""
import cv2
import numpy as np

import sketch as S
from native import carve, drops, fbm, flood, gather, line_field, pins, slump

SEED = 20261222
HALF = 5120.0


def grid(n):
    a = np.linspace(-HALF, HALF, n, dtype=np.float32)
    return np.meshgrid(a, a)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def smax(a, b, k):
    t = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)
    return b + (a - b) * t + k * t * (1 - t)


def warp(xs, zs, seed, amount, wave, octaves=4):
    return xs + amount * 1.6 * fbm(xs, zs, seed, wave, octaves), zs + amount * 1.6 * fbm(xs + 911, zs - 377, seed + 5, wave, octaves)


def blur(a, metres, cell):
    return cv2.GaussianBlur(a, (0, 0), metres / cell, borderType=cv2.BORDER_REPLICATE)


def resize(a, n, how=cv2.INTER_CUBIC):
    """Corner points stay corner points: the grids are n points over the same square."""
    m = a.shape[0]
    q = np.linspace(0, m - 1, n, dtype=np.float32)
    mx, mz = np.meshgrid(q, q)
    return cv2.remap(a, mx, mz, how, borderMode=cv2.BORDER_REPLICATE)


def shore(xs, zs):
    """Metres inland, negative out at sea. Ragged where the rock is hard, smooth where the river brings mud."""
    mud = np.exp(-(((xs + 2850) / 1500) ** 2 + ((zs - 3900) / 1000) ** 2))
    hard = np.exp(-(((xs + 4300) / 1000) ** 2 + ((zs + 2700) / 1400) ** 2)) + np.exp(-(((xs - 4400) / 1000) ** 2 + ((zs + 200) / 1300) ** 2))
    k = np.clip(0.6 + 0.7 * hard - 0.3 * mud, 0.2, 1.3)
    big = 4096
    img = np.zeros((big, big), np.uint8)
    cv2.fillPoly(img, [np.round((np.array(S.COAST, np.float32) + HALF) / (2 * HALF) * big * 16).astype(np.int32)], 1, shift=4)
    d = (cv2.distanceTransform(img, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - img, cv2.DIST_L2, 5)) * (2 * HALF / big)
    d = blur(d, 60, 2 * HALF / big)
    x, z = xs + k * 330 * fbm(xs, zs, SEED + 1, 1500, 3), zs + k * 330 * fbm(xs + 500, zs, SEED + 2, 1500, 3)
    q = lambda v: ((v + HALF) / (2 * HALF) * big - 0.5).astype(np.float32)
    out = cv2.remap(d, q(x), q(z), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # Bays and points at every size: noise moves the shore itself, not only the corners of the drawing.
    out = out + k * (620 * fbm(xs, zs, SEED + 3, 900, 6, 0.55) + 160 * (0.42 - fbm(xs, zs, SEED + 4, 420, 5, 0.55, mode='ridged')) * np.clip(hard * 1.6, 0.25, 1.6))
    for ix, iz, a, b, turn, _h in S.ISLANDS:
        dx, dz = x - ix, z - iz
        r = np.hypot((dx * np.sin(turn) + dz * np.cos(turn)) / a, (dx * np.cos(turn) - dz * np.sin(turn)) / b)
        out = np.maximum(out, (1 - r) * min(a, b) * 0.9 + 90 * fbm(xs, zs, SEED + 5, 160, 4))
    edge = HALF - np.maximum(np.abs(xs), np.abs(zs))
    return np.minimum(out, edge - 120 + 60 * fbm(xs, zs, SEED + 6, 300, 3)).astype(np.float32)


def islands_height(xs, zs):
    h = np.zeros_like(xs)
    for ix, iz, a, b, _t, top in S.ISLANDS:
        h = np.maximum(h, top * np.exp(-(((xs - ix) / (a * 1.6)) ** 2 + ((zs - iz) / (a * 1.6)) ** 2) ** 2))
    return h


def sketch_land(n):
    """The drawing as fields: mean height, hardness, restlessness, metres to the shore, and how close a drawn river runs."""
    xs, zs = grid(n)
    coast = shore(xs, zs)
    x, z = warp(xs, zs, SEED + 10, 260, 1300, 5)
    base, rough, hard = pins(x, z, S.PINS, 300)
    h = base + rough * 1.2 * fbm(x, z, SEED + 20, 900, 4, 0.5)
    cx, cz = warp(x, z, SEED + 30, 110, 480, 3)
    for width, sharp, pts in S.CRESTS:
        d, top = line_field(cx, cz, [pts])
        jag = 1 + 0.35 * fbm(x, z, SEED + 31, 700, 3)
        h = smax(h, (top * jag + 60) * np.exp(-((d / width) ** sharp) * 1.1) - 60, 50)
    # High country is ranges behind ranges, not one crest.
    h = h + smooth(170, 430, h) * (165 * (fbm(x, z, SEED + 34, 620, 3, 0.45, mode='ridged') - 0.5))
    bed = np.zeros_like(h)
    x2, z2 = warp(xs, zs, SEED + 50, 70, 700, 4)
    for floor, _side, pts in S.VALLEYS:
        d, level = line_field(x2, z2, [pts])
        near = np.exp(-(d / (floor * 3.2 + 130)) ** 2)
        h = h + (np.minimum(h, level + 6) - h) * near * 0.85
        bed = np.maximum(bed, np.exp(-(d / (floor + 25)) ** 2))
        firth = level < 0
        h = np.where(firth & (d < floor * 1.6), np.minimum(h, level), h)
        coast = np.where(firth, np.minimum(coast, d - floor * (1 + 0.8 * fbm(xs, zs, SEED + 52, 300, 3))), coast)
    for lx, lz, level, a, b, turn in S.SINKS:
        dx, dz = x - lx, z - lz
        r = np.hypot((dx * np.sin(turn) + dz * np.cos(turn)) / a, (dx * np.cos(turn) - dz * np.sin(turn)) / b)
        h = np.where(r < 2, level + (np.maximum(h, level) - level) * smooth(0.85, 2, r), h)
    h = np.where(coast > -300, np.maximum(h, islands_height(xs, zs)), h)
    reach = 90 + 260 * (1 - hard)
    h = np.where(coast > 0, 0.6 + (h - 0.6) * smooth(0, 1, np.clip(coast, 0, None) / reach) ** np.clip(1.05 - 0.9 * hard, 0.12, 1), h)
    return dict(h=h.astype(np.float32), hard=hard, rough=rough, coast=coast.astype(np.float32), bed=bed)


def sea_floor(coast, hard, xs, zs):
    out = np.clip(-coast, 0, None)
    return -0.6 - 9 * smooth(0, 70, out) - 34 * smooth(60, 800, out) - 6 * hard * smooth(0, 30, out) - 7 * np.abs(fbm(xs, zs, SEED + 70, 500, 5)) * smooth(30, 200, out)


def rain_from(h, n):
    """West wind off the sea, wrung out by the mountains: metres of rain a year, more or less."""
    small = resize(h, 257)
    cell = 2 * HALF / 256
    ground = np.maximum(blur(small, 160, cell), 0)
    rows, cols = ground.shape
    wet = np.ones(rows, np.float32)
    out = np.zeros_like(ground)
    for c in range(cols):
        rise = ground[:, c] - ground[:, max(0, c - 1)]
        over_sea = small[:, c] < 0
        fall = wet * (0.0055 + 0.0046 * np.clip(rise, 0, 14) + 0.00004 * ground[:, c])
        out[:, c] = fall * 100
        wet = np.clip(wet - fall + np.where(over_sea, 0.035 * (1 - wet), 0.0022), 0.06, 1)
        # Wind mixes sideways, and leans a little to the south-east.
        wet = 0.86 * wet + 0.07 * np.roll(wet, 1) + 0.07 * np.roll(wet, -1)
    out = blur(out, 220, cell)
    # The sea in the south is warm, and its air reaches inland as far as the first hills.
    xs, zs = grid(257)
    x, z = warp(xs, zs, SEED + 215, 260, 1100, 4)
    out += 1.3 * smooth(2000, 3700, z) * np.exp(-((x - 150) / 1350) ** 4)
    # Snow: what falls on the high peaks comes down on both sides of them.
    out += 1.1 * smooth(240, 460, blur(small, 90, cell))
    return np.clip(resize(out, n, cv2.INTER_LINEAR), 0.05, 3).astype(np.float32)


def grown(rounds, p=None):
    """The land grows like land does: something lifts it, rivers cut it, slopes fall. What is held to the drawing is
    only the mean over a few hundred metres; ridges and valleys come out of the water. Coarse to fine."""
    p = dict(dict(k=0.05, keep=0.05, m=0.42, over=330, creep=7.0), **(p or {}))
    h = None
    top = min(rounds[-1][0], 1025)
    drawn = sketch_land(top)
    for n, steps in rounds:
        cell = 2 * HALF / (n - 1)
        s = {q: resize(v, n, cv2.INTER_LINEAR) for q, v in drawn.items()}
        xs, zs = grid(n)
        base = (s['coast'] <= 0) | (np.hypot(xs - S.SINKS[0][0], zs - S.SINKS[0][1]) < 60)
        fine = fbm(xs, zs, SEED + 61, cell * 14, 3)
        if h is None:
            # Begin low: a plain that already leans the right way, with the drawn rivers scratched into it.
            h = np.where(base, np.minimum(s['h'], 0), 0.45 * s['h'] + 5 * fine - 10 * s['bed'] * smooth(0, 60, s['h']))
        else:
            h = resize(h, n) + 1.2 * fine * smooth(4, 60, s['h'])
        h = np.where(s['coast'] <= 0, 0, np.maximum(h, 0.3)).astype(np.float32)
        rain = np.maximum(rain_from(s['h'], n), 0.4)
        k = p['k'] * (0.6 + 0.9 * (1 - s['hard'])) * np.clip(s['rough'] / 18, 0.05, 2.2) * (1 + 0.6 * fbm(xs, zs, SEED + 60, 260, 3))
        for i in range(steps):
            miss = blur(s['h'] - h, p['over'], cell) if i % 2 == 0 else miss
            lift = np.where(base, 0, np.maximum(miss * p['keep'], -0.4 * (h > 1)))
            h = carve(h, cell, lift, k, rain, base, np.full_like(h, p['creep']), p['m'], 1.0, 1, 0.3, SEED + n + i)
        h = slump(h, cell, 0.7 + 0.6 * s['hard'], base, 20)
    h = np.where(s['coast'] <= 0, sea_floor(s['coast'], s['hard'], xs, zs), h)
    return h.astype(np.float32), s
