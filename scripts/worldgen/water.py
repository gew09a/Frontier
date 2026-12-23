"""Rain into rivers: hollows fill and spill, streams join and grow, and every one of them ends in the sea, a lake or the salt."""
import cv2
import numpy as np

import sketch as S
from native import L, call, f32, fbm, flood, gather, u8
from relief import HALF, SEED, grid, smooth, warp

LEAST = 0.42  # km2 of ordinary rain that make a stream worth drawing


def oval(x, z, lx, lz, a, b, turn):
    dx, dz = x - lx, z - lz
    return np.hypot((dx * np.sin(turn) + dz * np.cos(turn)) / a, (dx * np.cos(turn) - dz * np.sin(turn)) / b)


def dig_lakes(h):
    """Bowls where the drawing has a lake. How high the water stands is not said here: it rises until it finds a way out."""
    xs, zs = grid(h.shape[0])
    x, z = warp(xs, zs, SEED + 80, 90, 380, 4)
    h, ids = h.copy(), np.zeros(h.shape, np.uint8)
    for i, (_name, lx, lz, _level, deep, a, b, turn) in enumerate(S.LAKES):
        r = oval(x, z, lx, lz, a, b, turn)
        level = float(np.percentile(h[r < 1], 30))
        bed = level - deep * (1 - smooth(0.2, 1.03, r)) ** 0.8
        bank = level + 1.0 + np.clip(r - 1, 0, None) * min(a, b) * 0.10
        dam = h + (np.maximum(h, bank) - h) * (1 - smooth(1.15, 1.7, r))
        lid = level + 1.5 + np.clip(r - 1, 0, None) * min(a, b) * 0.45
        near = np.minimum(dam, lid + (dam - lid) * smooth(1.0, 1.8, r))
        h = np.where(r < 1, np.minimum(h, bed), np.where(r < 1.8, near, h))
        ids[r < 1.5] = i + 1
    return h.astype(np.float32), ids


def settle(h, coast, ids):
    """Fill what is no lake; find how high the lakes stand. Returns ground, mouths, lakes, which lake a cell is under."""
    xs, zs = grid(h.shape[0])
    base = (coast <= 0) & (h < 0)
    for lx, lz, *_ in S.SINKS:
        d = np.hypot(xs - lx, zs - lz)
        base.flat[int(np.argmin(np.where(d < 200, h, 1e9)))] = True
    filled, _, _ = flood(h, base, 1e-3, 0)
    lakes, under = [], np.zeros(h.shape, np.uint8)
    for i, spec in enumerate(S.LAKES):
        m = ((filled - h > 0.3) & (ids == i + 1)).astype(np.uint8)
        _, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
        if len(stats) < 2 or stats[1:, cv2.CC_STAT_AREA].max() < 60:
            print('  dry:', spec[0])
            continue
        m = lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        lakes.append(dict(name=spec[0], kind='lake', level=round(float(filled[m].min()), 2)))
        under[m] = len(lakes)
    ground = np.where(under > 0, h, np.maximum(h, filled))
    return ground.astype(np.float32), base, lakes, under


def network(ground, base, lakes, under, rain, cell, dry=None, least=LEAST):
    """Who carries what. Stems run from their spring to where they end, which is a cell of the river they join."""
    surface = ground.copy()
    for i, l in enumerate(lakes):
        surface[under == i + 1] = l['level']
    filled, recv, order = flood(surface, base, 1e-3, 0)
    area = gather(recv, order, rain) * (cell * cell / 1e6)
    a, r = area.ravel(), recv.ravel()
    # Upstream, once: a river never stands lower than what it runs into, nor higher than its banks.
    level = np.where(base, np.maximum(surface, 0), 0).astype(np.float32).ravel()
    free = 0.35 + 0.55 * np.sqrt(np.clip(a, 0, 40) / 10)
    call('stand', level, L(len(order)), order, r, f32(filled.ravel()), f32(free), u8(under.ravel() > 0))
    strong = a > least
    if dry is not None:
        strong &= ~dry.ravel()
    idx = np.flatnonzero(strong)
    idx = idx[np.lexsort((-a[idx], r[idx]))]
    giver = np.full(a.size, -1, np.int64)
    for i in idx:
        if r[i] != i and giver[r[i]] < 0:
            giver[r[i]] = i
    heads = [int(i) for i in idx if r[i] == i and giver[i] >= 0] + [int(i) for i in idx if r[i] != i and giver[r[i]] != i]
    stems = []
    for c in heads:
        path = [c]
        while giver[path[-1]] >= 0:
            path.append(int(giver[path[-1]]))
        path.reverse()
        if r[c] != c:
            path.append(int(r[c]))
        if len(path) * cell > 140:
            stems.append(np.array(path))
    return dict(recv=recv, order=order, area=area, level=level.reshape(ground.shape), stems=stems, surface=surface)


def width(area):
    """Half the width of a river, metres."""
    return np.clip(1.1 + 3.7 * np.sqrt(np.maximum(area, 0)), 1.2, 26)


def ease(v, sigma):
    """Smoothed along the line, ends held."""
    if len(v) < 6 or sigma <= 0:
        return v
    pad = min(int(3 * sigma) + 1, len(v) - 1)
    k = np.arange(-pad, pad + 1)
    w = np.exp(-0.5 * (k / sigma) ** 2)
    ext = np.r_[2 * v[0] - v[1:pad + 1][::-1], v, 2 * v[-1] - v[-pad - 1:-1][::-1]]
    return np.convolve(ext, w / w.sum(), 'valid')


def along(x, z):
    return np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]


def resample(cols, step):
    """cols: arrays whose first two are x and z. A point every `step` metres."""
    s = along(cols[0], cols[1])
    t = np.linspace(0, s[-1], max(2, int(round(s[-1] / step)) + 1))
    return [np.interp(t, s, c) for c in cols]


def lines(net, ground, under, cell, kind='river'):
    """Stems as rivers one can draw: cut at lakes, bends rounded, meanders where the land is flat, falls where it breaks off."""
    n = ground.shape[0]
    lake, areas, levels = under.ravel(), net['area'].ravel(), net['level'].ravel()
    out, placed = [], {}
    for sid, stem in enumerate(sorted(net['stems'], key=lambda p: -areas[p[-2]])):
        wet = lake[stem] > 0
        for run in np.split(np.arange(len(stem)), np.flatnonzero(np.diff(wet.astype(int)) != 0) + 1):
            if wet[run[0]] or len(run) < 8:
                continue
            # A few cells of the lake at either end, so that river and lake meet.
            c = stem[max(0, run[0] - 2):min(len(stem) - 1, run[-1] + 2) + 1]
            x, z, lv, ar = (c % n) * cell - HALF, (c // n) * cell - HALF, levels[c].astype(float), areas[c].astype(float)
            ar[-1] = ar[-2]
            hw = width(np.maximum.accumulate(ar))
            # The end of a tributary lies on the river it joins, wherever that has moved to.
            if int(c[-1]) in placed:
                x[-1], z[-1], lv[-1] = placed[int(c[-1])]
            x, z = ease(x, 5), ease(z, 5)
            x, z, lv, hw, own = resample([x, z, lv, hw, np.arange(len(c), dtype=float)], 8)
            x, z = meander(x, z, lv, hw, ground, cell, sid)
            lv = steps(x, z, np.minimum.accumulate(np.maximum(lv, lv[-1])))
            for q, ci in enumerate(c):
                j = min(len(own) - 1, int(np.searchsorted(own, q)))
                placed.setdefault(int(ci), (x[j], z[j], lv[j]))
            out.append(dict(kind=kind, x=x, z=z, level=lv, half=hw, area=float(ar[-2])))
    return out


def sample(a, x, z, cell):
    q = lambda v: ((v + HALF) / cell).astype(np.float32).reshape(1, -1)
    return cv2.remap(a, q(x), q(z), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]


def meander(x, z, lv, hw, ground, cell, seed):
    """On flat ground a river swings: a dozen widths from bend to bend, more or less, never regular."""
    if len(x) < 24:
        return x, z
    s, last = along(x, z), len(x) - 1
    a, b = np.maximum(np.arange(len(x)) - 16, 0), np.minimum(np.arange(len(x)) + 16, last)
    lazy = 1 - smooth(0.004, 0.028, (lv[a] - lv[b]) / (s[b] - s[a]))
    nx, nz = -np.gradient(z, s), np.gradient(x, s)
    # How far it can swing before it meets a slope.
    room = np.full(len(x), 1e3)
    for side in (-1, 1):
        got, free = np.zeros(len(x)), np.ones(len(x), bool)
        for d in range(1, 12):
            free &= sample(ground, x + nx * side * d * hw * 1.2, z + nz * side * d * hw * 1.2, cell) < lv + 3.5 + hw * 0.12
            got = np.where(free, d * hw * 1.2, got)
        room = np.minimum(room, got)
    phase = np.cumsum(np.r_[0, np.diff(s)] / (21 * hw + 26)) * 2 * np.pi + seed * 1.7
    wob = fbm(s, np.full(len(s), seed * 53.1), SEED + 90, 420, 3) * 5
    most = 7 * hw + 6
    amp = np.minimum(ease(np.minimum(room, most), 8), most) * lazy
    fade = np.minimum(1, np.minimum(s, s[-1] - s) / (6 * hw + 30))
    off = amp * fade * (0.8 * np.sin(phase + wob) + 0.28 * np.sin(phase * 0.43 + 1.9 - wob))
    x2, z2 = ease(x + nx * off, 1.5), ease(z + nz * off, 1.5)
    x2[0], z2[0], x2[-1], z2[-1] = x[0], z[0], x[-1], z[-1]
    return x2, z2


def steps(x, z, lv):
    """Steep water does not run down a ramp: it stands in pools and falls between them."""
    s = along(x, z)
    out, i, n = lv.copy(), 0, len(lv)
    while i < n - 3:
        j = i + 1
        while j < n - 1 and lv[i] - lv[j] < 5.5 and s[j] - s[i] < 90:
            j += 1
        drop, run = lv[i] - lv[j], s[j] - s[i]
        if drop > 3.2 and drop / run > 0.10:
            out[i + 1:j + 1] = np.linspace(lv[j] + min(0.8, drop * 0.1), lv[j], j - i)
        i = j
    return np.minimum.accumulate(out)


def paint(rivers, shape, cell, keys=('level', 'half')):
    """For every cell: how far the nearest river is, and that river's numbers."""
    mask = np.ones(shape, np.uint8)
    vals = [np.zeros(shape, np.float32) for _ in keys]
    for r in rivers:
        cols = resample([r['x'], r['z'], *[r[k] for k in keys]], cell * 0.5)
        c, w = np.round((cols[0] + HALF) / cell).astype(int), np.round((cols[1] + HALF) / cell).astype(int)
        ok = (c >= 0) & (w >= 0) & (c < shape[1]) & (w < shape[0])
        mask[w[ok], c[ok]] = 0
        for v, col in zip(vals, cols[2:]):
            v[w[ok], c[ok]] = col[ok]
    d, lab = cv2.distanceTransformWithLabels(mask, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    zz, xx = np.nonzero(mask == 0)
    out = []
    for v in vals:
        table = np.zeros(lab.max() + 1, np.float32)
        table[lab[zz, xx]] = v[zz, xx]
        out.append(table[lab])
    return d * cell, out


def valleys(ground, rivers, cell, floor=1.0):
    """The ground next to a river belongs to it: a flat floor as wide as the river is strong, banks, and then the hill."""
    d, (level, half) = paint(rivers, ground.shape, cell)
    xs, zs = grid(ground.shape[0])
    ragged = 1 + 0.9 * fbm(xs, zs, SEED + 95, 180, 3)
    flat = (6 + 3.4 * half) * ragged * floor
    out = np.maximum(d - half - 2, 0)
    bank = level + 0.7 + 0.02 * half + 0.012 * out
    past = np.maximum(out - flat, 0)
    low = np.minimum(ground, bank + 0.16 * past + 0.0022 * past ** 2)
    # Never lower than the water that runs past.
    near = np.exp(-(out / (flat + 12)) ** 2)
    up = np.maximum(low, np.minimum(bank, low + 6))
    return np.where(d < 420, low + (up - low) * near, ground).astype(np.float32), d, level, half
