"""Rain into rivers: hollows fill and spill, streams join and grow, and every one of them ends in the sea, a lake or the salt."""
import cv2
import numpy as np

import sketch as S
from native import L, call, f32, fbm, flood, gather, u8
from relief import HALF, SEED, grid, resize, smooth, warp

LEAST = 0.07  # km2 of ordinary rain that make a stream worth drawing


def oval(x, z, lx, lz, a, b, turn):
    dx, dz = x - lx, z - lz
    return np.hypot((dx * np.sin(turn) + dz * np.cos(turn)) / a, (dx * np.cos(turn) - dz * np.sin(turn)) / b)


def tarns(h, glacial, many=10):
    """Where a glacier began it scooped out a bowl: high valley heads, well apart."""
    n = 1025
    small, ice_ = resize(h, n), resize(glacial, n)
    xs, zs = grid(n)
    _, recv, order = flood(small, small <= 0, 1e-3, 0)
    area = gather(recv, order, np.ones_like(small)) * 1e-4
    gz, gx = np.gradient(small, 10.0)
    good = (area > 0.035) & (area < 0.13) & (small > 230) & (ice_ > 0.45) & (np.hypot(gx, gz) < 0.5)
    out = []
    for i in np.flatnonzero(good)[np.argsort(-small.ravel()[np.flatnonzero(good)])]:
        x, z = float(xs.flat[i]), float(zs.flat[i])
        if all(np.hypot(x - o[1], z - o[2]) > 520 for o in out) and all(np.hypot(x - o[1], z - o[2]) > 400 for o in S.LAKES):
            k = len(out)
            out.append((S.TARNS[k], x, z, 0, 9, 62 + 9 * (k % 4), 40 + 7 * (k % 3), float(np.arctan2(gx.flat[i], gz.flat[i]))))
            if len(out) == many:
                break
    return out


def dig_lakes(h, spec):
    """Bowls where the drawing has a lake. How high the water stands is not said here: it rises until it finds a way out."""
    xs, zs = grid(h.shape[0])
    x, z = warp(xs, zs, SEED + 80, 90, 380, 4)
    h, ids = h.copy(), np.zeros(h.shape, np.uint8)
    for i, (_name, lx, lz, _level, deep, a, b, turn, *_k) in enumerate(spec):
        lava = _k == ['lava']
        r = oval(xs + (x - xs) * 0.15, zs + (z - zs) * 0.15, lx, lz, a, b, turn) if lava else oval(x, z, lx, lz, a, b, turn)
        level = max(0.4, float(np.percentile(h[r < 1], 30)))
        if lava:
            h = np.where(r < 1, np.minimum(h, level - deep * (1 - smooth(0.5, 1.0, r))), h)
            ids[r < 1.6] = i + 1
            continue
        bed = level - deep * (1 - smooth(0.2, 1.03, r)) ** 0.8
        bank = level + 1.0 + np.clip(r - 1, 0, None) * min(a, b) * 0.10
        dam = h + (np.maximum(h, bank) - h) * (1 - smooth(1.15, 1.7, r))
        lid = level + 1.5 + np.clip(r - 1, 0, None) * min(a, b) * 0.45
        near = np.minimum(dam, lid + (dam - lid) * smooth(1.0, 1.8, r))
        h = np.where(r < 1, np.minimum(h, bed), np.where(r < 1.8, near, h))
        ids[r < 1.5] = i + 1
    return h.astype(np.float32), ids


def settle(h, coast, ids, spec, dry):
    """Fill what is no lake; find how high the lakes stand. Where it is `dry` a hollow stays a hollow: chasms, sand, pools.
    Returns ground, mouths, lakes, which lake a cell is under."""
    xs, zs = grid(h.shape[0])
    base = (coast <= 0) & (h < 0)
    for lx, lz, *_ in S.SINKS:
        d = np.hypot(xs - lx, zs - lz)
        base.flat[int(np.argmin(np.where(d < 200, h, 1e9)))] = True
    filled, _, _ = flood(h, base, 1e-3, 0)
    lakes, under = [], np.zeros(h.shape, np.uint8)
    for i, one in enumerate(spec):
        m = ((filled - h > 0.3) & (ids == i + 1)).astype(np.uint8)
        _, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
        if len(stats) < 2 or stats[1:, cv2.CC_STAT_AREA].max() < 60:
            print('  dry:', one[0])
            continue
        m = lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        lakes.append(dict(name=one[0], kind=one[8] if len(one) > 8 else 'lake', level=round(float(filled[m].min()), 2)))
        under[m] = len(lakes)
    ground = np.where((under > 0) | dry, h, np.maximum(h, filled))
    return ground.astype(np.float32), base, lakes, under


def runoff(ground, base, lakes, under, rain, cell):
    """Which way every drop goes, how much passes, and how high it stands. Upstream, once: a river never stands lower than
    what it runs into, nor higher than its banks."""
    surface = ground.copy()
    for i, l in enumerate(lakes):
        surface[under == i + 1] = l['level']
    filled, recv, order = flood(surface, base, 1e-3, 0)
    area = gather(recv, order, rain) * (cell * cell / 1e6)
    level = np.where(base, np.maximum(surface, 0), 0).astype(np.float32)
    free = 0.35 + 0.55 * np.sqrt(np.clip(area, 0, 40) / 10)
    call('stand', level, L(len(order)), order, recv, f32(filled), f32(free), u8(under > 0))
    return dict(recv=recv, order=order, area=area, level=level, filled=filled)


def stems(net, strong, area=None, cell=5.0, shortest=140):
    """Each runs from its spring to where it ends, which is a cell of the river it joins. The stronger one keeps the name."""
    a, r = (net['area'] if area is None else area).ravel(), net['recv'].ravel()
    idx = np.flatnonzero(strong)
    idx = idx[np.lexsort((-a[idx], r[idx]))]
    giver = np.full(a.size, -1, np.int64)
    for i in idx:
        if r[i] != i and giver[r[i]] < 0:
            giver[r[i]] = i
    ok = strong.ravel()
    heads = [int(i) for i in idx if r[i] == i and giver[i] >= 0] + [int(i) for i in idx if r[i] != i and (giver[r[i]] != i or not ok[r[i]])]
    out = []
    for c in heads:
        path = [c]
        while giver[path[-1]] >= 0:
            path.append(int(giver[path[-1]]))
        path.reverse()
        if r[c] != c:
            path.append(int(r[c]))
        if len(path) * cell > shortest:
            out.append(np.array(path))
    return out


def spare(paths, area, places, n, cell, old=0.11):
    """Brooks that came later give way to what people have built on: they begin below it, or not at all."""
    a, out, kept, every = area.ravel(), [], set(), {int(c) for p in paths for c in p[:-1]}
    for p in sorted(paths, key=lambda p: -a[p[-2]]):
        small = a[p] < old
        if small.any() and places:
            x, z = (p % n) * cell - HALF, (p // n) * cell - HALF
            near = np.zeros(len(p), bool)
            for px, pz, r in places:
                near |= (np.abs(x - px) < r + 9) & (np.abs(z - pz) < r + 9)
            hit = np.flatnonzero(near & small)
            if len(hit):
                p = p[hit[-1] + 1:]
        # It must still end somewhere: in a river that is there, in the sea or in a lake.
        if len(p) * cell <= 140 or (a[p[-2]] < old and int(p[-1]) not in kept and int(p[-1]) in every):
            continue
        out.append(p)
        kept.update(int(c) for c in p)
    return out


def width(area):
    """Half the width of a river, metres."""
    return np.clip(0.55 + 4.0 * np.sqrt(np.maximum(area, 0)), 1.1, 26)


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


def seaward(x, z, lv, hw, coast, cell):
    """A mouth lies out in the water, not on the beach."""
    n = len(x) - 1
    k = max(0, n - 5)
    dx, dz = x[n] - x[k], z[n] - z[k]
    m = np.hypot(dx, dz) + 1e-6
    for _ in range(12):
        if sample(coast, x[-1:], z[-1:], cell)[0] < -22:
            break
        x, z, lv, hw = np.r_[x, x[-1] + 8 * dx / m], np.r_[z, z[-1] + 8 * dz / m], np.r_[lv, 0.0], np.r_[hw, hw[-1] * 1.05]
    return x, z, lv, hw


def lines(net, paths, ground, under, coast, cell, kind='river', area=None, wide=None):
    """Stems as rivers one can draw: cut at lakes, bends rounded, meanders where the land is flat, falls where it breaks off."""
    n = ground.shape[0]
    lake, areas, levels, wide = under.ravel(), (net['area'] if area is None else area).ravel(), net['level'].ravel(), wide or width
    out, placed = [], {}
    for sid, stem in enumerate(sorted(paths, key=lambda p: -areas[p[-2]])):
        wet = lake[stem] > 0
        for run in np.split(np.arange(len(stem)), np.flatnonzero(np.diff(wet.astype(int)) != 0) + 1):
            if wet[run[0]] or len(run) < 8:
                continue
            # A few cells of the lake at either end, so that river and lake meet.
            c = stem[max(0, run[0] - 2):min(len(stem) - 1, run[-1] + 2) + 1]
            x, z, lv, ar = (c % n) * cell - HALF, (c // n) * cell - HALF, levels[c].astype(float), areas[c].astype(float)
            ar[-1] = ar[-2]
            hw = wide(np.maximum.accumulate(ar))
            # The end of a tributary lies on the river it joins, wherever that has moved to.
            if int(c[-1]) in placed:
                x[-1], z[-1], lv[-1] = placed[int(c[-1])]
            x, z = ease(x, 5), ease(z, 5)
            x, z, lv, hw, own = resample([x, z, lv, hw, np.arange(len(c), dtype=float)], 8)
            x, z = meander(x, z, lv, hw, ground, cell, sid)
            lv = steps(x, z, np.minimum.accumulate(np.maximum(lv, lv[-1])))
            if lv[-1] < 0.05 and int(c[-1]) not in placed:
                x, z, lv, hw = seaward(x, z, lv, hw, coast, cell)
            for q, ci in enumerate(c):
                j = min(len(own) - 1, int(np.searchsorted(own, q)))
                placed.setdefault(int(ci), (x[j], z[j], lv[j]))
            out.append(dict(kind=kind, x=x, z=z, level=lv, half=hw, area=float(ar[-2])))
    return out


def arms(rivers, share, coast, ground, cell):
    """The delta: the river leaves its bed for good at a few places, and every arm finds the sea by itself."""
    main = max((r for r in rivers if r['kind'] == 'river'), key=lambda r: r['area'])
    inside = np.flatnonzero(sample(share, main['x'], main['z'], cell) > 0.5)
    if len(inside) < 20:
        print('  the great river misses its delta')
        return []
    first, last, out = inside[0], inside[-1], []
    for k, (at, mx, mz, part) in enumerate(S.ARMS):
        i = int(first + (last - first) * at)
        x0, z0 = main['x'][i], main['z'][i]
        n = int(np.hypot(mx - x0, mz - z0) * 1.25 / 8)
        t = np.linspace(0, 1.25, n)
        x, z = x0 + (mx - x0) * t, z0 + (mz - z0) * t
        nx, nz = -(mz - z0), mx - x0
        m = np.hypot(nx, nz)
        s = t * m
        w = np.clip(main['half'][i] * part, 3.5, 14)
        off = (170 * fbm(s, np.full(n, k * 91.0), SEED + 97, 900, 3) * 1.6 + (5.5 * w) * fbm(s, np.full(n, k * 37.0), SEED + 98, 15 * w, 2) * 2) * np.minimum(1, s / 160)
        x, z = x + nx / m * off, z + nz / m * off
        sea = np.flatnonzero(sample(coast, x, z, cell) < -25)
        if not len(sea):
            continue
        q = sea[0] + 1
        x, z, s = x[:q], z[:q], s[:q]
        lv = main['level'][i] * np.clip(1 - s / s[-1], 0, 1) ** 1.2
        out.append(dict(kind='river', x=x, z=z, level=lv, half=w * (1 + 0.35 * s / s[-1]), area=main['area'] * part * 0.3, arm=True))
    main['half'] = main['half'] * np.where(np.arange(len(main['x'])) > first, np.linspace(1, 0.72, len(main['x'])), 1)
    return out


def christen(rivers):
    """Names from the map; the nameless stay nameless."""
    for name, x, z in S.RIVERS:
        best, far = None, 260.0
        for r in rivers:
            d = float(np.min(np.hypot(r['x'] - x, r['z'] - z))) - 30 * np.sqrt(r['area'])
            if d < far and not r.get('name') and r['kind'] == 'river' and not r.get('arm'):
                best, far = r, d
        if best:
            best['name'] = name
        else:
            print('  no river for', name)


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
    uneven = np.clip(0.75 + 1.6 * fbm(s, np.full(len(s), seed * 11.7), SEED + 91, 520, 2), 0.15, 1.3)
    off = amp * fade * uneven * (0.8 * np.sin(phase + 1.3 * wob) + 0.28 * np.sin(phase * 0.43 + 1.9 - wob))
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


def shores(ground, lakes, under, cell):
    """A lake needs a rim: thirty metres of land a little higher than itself, and then gently down. Rivers cut through it by themselves."""
    d, (level,) = paint_cells(under > 0, [np.array([0.0] + [l['level'] for l in lakes], np.float32)[under]], cell)
    rim = level + 0.4 - 0.09 * np.maximum(d - 32, 0)
    return np.where((under == 0) & (d < 90), np.maximum(ground, rim), ground).astype(np.float32)


def paint_cells(mask, vals, cell):
    """The same from cells instead of lines."""
    d, lab = cv2.distanceTransformWithLabels((~mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    zz, xx = np.nonzero(mask)
    out = []
    for v in vals:
        table = np.zeros(lab.max() + 1, np.float32)
        table[lab[zz, xx]] = v[zz, xx]
        out.append(table[lab])
    return d * cell, out


def valleys(ground, rivers, cell, floor=1.0, tight=0.0):
    """The ground next to a river belongs to it: a flat floor as wide as the river is strong, banks, and then the hill.
    tight: 1 where the river stays in a canyon of its own."""
    d, (level, half) = paint(rivers, ground.shape, cell)
    xs, zs = grid(ground.shape[0])
    ragged = 1 + 0.9 * fbm(xs, zs, SEED + 95, 180, 3)
    flat = (4 + 3.4 * half) * ragged * floor * (1 - 0.75 * tight)
    out = np.maximum(d - half - 2, 0)
    bank = level + 0.7 + 0.02 * half + 0.012 * out
    past = np.maximum(out - flat, 0)
    low = np.minimum(ground, bank + (0.16 + 1.7 * tight) * past + 0.0022 * past ** 2)
    # Never lower than the water that runs past.
    near = np.exp(-(out / (flat + 12)) ** 2)
    up = np.maximum(low, np.minimum(bank, low + 11))
    return np.where(d < 420, low + (up - low) * near, ground).astype(np.float32), d, level, half
