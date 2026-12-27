"""Roads as people make them: along the valleys, at an angle up the hills, over rivers where they are narrow."""
import json

import numpy as np

from native import road
from relief import HALF, resize, smooth
from water import along, ease, paint, resample, sample

GRADE = 0.13  # what a cart takes gladly
STEEPEST = 0.30  # what it takes at all
FORD = 3.4  # half width up to which nobody builds a bridge


def costs(h10, d_river, half, under, d_still, coast, wet, cell=10.0):
    extra = np.zeros(h10.shape, np.float32)
    river = d_river < half + 5
    extra += np.where(river, 2.5 + 1.6 * np.minimum(half, 30), 0)
    # Beside a river the ground is soft and the bank steep: a little way off is better.
    extra += 1.6 * np.clip(1 - (d_river - half) / 26, 0, 1)
    extra += 2.2 * wet + 3.5 * np.clip(1 - d_still / 40, 0, 1)
    extra[(under > 0) | (coast < 14)] = 1e7
    return extra


def lay(h10, extra, places, links):
    """The net of roads as cell paths; what already has a road is used again."""
    used, paths = np.zeros(h10.shape, np.uint8), []
    at = lambda p: (int(round((p['x'] + HALF) / 10)), int(round((p['z'] + HALF) / 10)))
    for a, b, paved in sorted(links, key=lambda l: -l[2]):
        way = road(h10, extra, used, 10.0, at(places[a]), at(places[b]), GRADE)
        if way is None:
            print('  no way from', a, 'to', b)
            continue
        old = used[way[:, 1], way[:, 0]] > 0
        cuts = np.flatnonzero(np.diff(old.astype(int)) != 0) + 1
        for run in np.split(np.arange(len(way)), cuts):
            if old[run[0]]:
                continue
            lo, hi = max(0, run[0] - 1), min(len(way) - 1, run[-1] + 1)
            if hi - lo < 3:
                continue
            paths.append(dict(cells=way[lo:hi + 1], paved=bool(paved), ends=(a if lo == 0 else None, b if hi == len(way) - 1 else None)))
        # Steps may jump two cells: mark what lies between as well.
        for (x0, z0), (x1, z1) in zip(way[:-1], way[1:]):
            k = max(abs(x1 - x0), abs(z1 - z0))
            for q in range(k + 1):
                used[int(round(z0 + (z1 - z0) * q / k)), int(round(x0 + (x1 - x0) * q / k))] = 1
    return paths


def keep(path, paths):
    with open(path, 'w') as f:
        json.dump([dict(paved=p['paved'], ends=p['ends'], cells=p['cells'].ravel().tolist()) for p in paths], f, separators=(',', ':'))


def kept(path):
    with open(path) as f:
        return [dict(p, ends=tuple(p['ends']), cells=np.array(p['cells'], np.int64).reshape(-1, 2)) for p in json.load(f)]


def crossings(line, rivers):
    """Where a road goes over water: index along the road, the river, where on it."""
    out = []
    ax, az, bx, bz = line['x'][:-1], line['z'][:-1], line['x'][1:], line['z'][1:]
    for r in rivers:
        if r['x'].max() < ax.min() - 9 or r['x'].min() > ax.max() + 9 or r['z'].max() < az.min() - 9 or r['z'].min() > az.max() + 9:
            continue
        cx, cz, dx, dz = r['x'][:-1], r['z'][:-1], r['x'][1:], r['z'][1:]
        rx, rz, sx, sz = (bx - ax)[:, None], (bz - az)[:, None], (dx - cx)[None], (dz - cz)[None]
        den = rx * sz - rz * sx
        den = np.where(np.abs(den) < 1e-9, 1e-9, den)
        qx, qz = cx[None] - ax[:, None], cz[None] - az[:, None]
        t, u = (qx * sz - qz * sx) / den, (qx * rz - qz * rx) / den
        for i, j in zip(*np.nonzero((t >= 0) & (t < 1) & (u >= 0) & (u < 1))):
            f = u[i, j]
            out.append(dict(i=int(i), t=float(t[i, j]), x=float(ax[i] + t[i, j] * (bx - ax)[i]), z=float(az[i] + t[i, j] * (bz - az)[i]), level=float(r['level'][j] * (1 - f) + r['level'][j + 1] * f), half=float(r['half'][j] * (1 - f) + r['half'][j + 1] * f), kind=r['kind'], yaw=float(np.arctan2((bx - ax)[i], (bz - az)[i]))))
    return out


def limit(lv, s, grade, fixed, rounds=60):
    """The profile bent until no part of it is steeper than `grade`; fixed points stay where they are."""
    v = lv.copy()
    ds = np.diff(s)
    for _ in range(rounds):
        g = np.diff(v)
        over = np.sign(g) * np.maximum(0, np.abs(g) - grade * ds)
        if np.abs(over).max() < 0.02:
            break
        push = np.zeros_like(v)
        push[:-1] += over * 0.5
        push[1:] -= over * 0.5
        push[fixed] = 0
        v += push
    return v


def draw(paths, h5, rivers, d_river, half_river, level_river, d_still, l_still, cell=5.0, steepest=STEEPEST, wide=False):
    """Cell paths into roads with bends one can ride, a profile, bridges and fords. `wide`: in open land the bends are as wide as it lets them be."""
    out, bridges = [], []
    joints = {}
    for p in paths:
        c = p['cells'].astype(float)
        x, z = c[:, 0] * 10 - HALF, c[:, 1] * 10 - HALF
        x, z = resample([x, z], 10)
        if wide:
            def bad(a, b):
                # What the hill and the water have against this line: metres it climbs too steeply, and metres along a bed.
                y = sample(h5, a, b, cell)
                far = np.hypot(np.diff(a), np.diff(b)) + 1e-6
                return float(np.maximum(np.abs(np.diff(y)) - 0.24 * far, 0).sum() + 0.15 * far[sample(d_river, a, b, cell)[1:] < sample(half_river, a, b, cell)[1:] + 12].sum())
            tight = ease(x, 2.6), ease(z, 2.6)
            for e in (9.0, 6.5, 4.5, 3.4):
                broad = ease(x, e), ease(z, e)
                if len(x) > 4 * e and bad(*broad) < bad(*tight) + 1.5:
                    tight = broad
                    break
            x, z = tight
        else:
            x, z = ease(x, 2.6), ease(z, 2.6)
        x, z = resample([x, z], 6)
        # An end that lies on another road lies on it exactly.
        lv = sample(h5, x, z, cell).astype(float)
        for e, which in ((0, p['ends'][0]), (-1, p['ends'][1])):
            if which is None and out:
                best = min(out, key=lambda r: np.min((r['x'] - x[e]) ** 2 + (r['z'] - z[e]) ** 2))
                q = int(np.argmin((best['x'] - x[e]) ** 2 + (best['z'] - z[e]) ** 2))
                x[e], z[e], lv[e] = best['x'][q], best['z'][q], best['level'][q]
        s = along(x, z)
        ends = lv[0], lv[-1]
        lv = ease(lv, 5)
        lv[0], lv[-1] = ends
        line = dict(x=x, z=z, level=lv, half=np.full(len(x), 3.2 if p['paved'] else 2.3), paved=p['paved'])
        fixed = np.zeros(len(x), bool)
        fixed[[0, -1]] = True
        flag = np.zeros(len(x), np.uint8)
        # The widest last: where a brook joins under a bridge, the bridge counts.
        for c in sorted(crossings(line, rivers), key=lambda c: c['half']):
            if c['half'] > FORD or c['kind'] == 'lava':
                reach, deck = c['half'] + 7, c['level'] + 1.7 + 0.05 * c['half']
                bridges.append(dict(x=c['x'], z=c['z'], yaw=c['yaw'], level=deck, half=c['half'], water=c['level'], road=len(out)))
            else:
                reach, deck = c['half'] + 2, c['level'] - 0.3
            at = s[c['i']] + c['t'] * (s[c['i'] + 1] - s[c['i']])
            near = np.abs(s - at) < reach
            near[[c['i'], c['i'] + 1]] = True
            lv = np.where(near, deck, lv)
            flag[near] = 2 if deck > c['level'] else 1
            fixed |= near
        # Beside a lake it stays above the lake.
        shore = (sample(d_still, x, z, cell) < 24) & (flag == 0)
        lv = np.where(shore, np.maximum(lv, sample(l_still, x, z, cell) + 0.8), lv)
        fixed |= shore & (lv < sample(l_still, x, z, cell) + 0.9)
        # Where a road has to share a narrow place with a brook it goes through the brook.
        by, hr, lr = (sample(a, x, z, cell) for a in (d_river, half_river, level_river))
        wade = (by < hr + 2.6) & (hr <= FORD) & (flag == 0) & ~fixed
        lv = np.where(wade, lr - 0.2, lv)
        flag[wade] = 1
        # Another road may end on a bridge, or run on over it.
        span = (by < hr + 1.5) & (hr > FORD) & (flag == 0)
        lv = np.where(span, lr + 1.7 + 0.05 * hr, lv)
        flag[span] = 2
        fixed |= span
        line['level'], line['flag'] = limit(lv, s, steepest, fixed), flag
        out.append(line)
    return out, bridges


def cut(h5, lines, d_river, half_river, cell=5.0):
    """The ground made to fit: cut into the slope, banked up over hollows."""
    d, (level, half) = paint(lines, h5.shape, cell)
    w = 1 - smooth(half + 1, half + 16, d)
    dry = smooth(0, 5, d_river - half_river)
    return (h5 + (level - h5) * w * dry).astype(np.float32), d - half, level


def waystones(lines, gap=1000.0):
    """One about every kilometre along the roads, beside them, never two close together."""
    out = []
    for line in sorted(lines, key=lambda l: (-l['paved'], -len(l['x']))):
        s = along(line['x'], line['z'])
        for at in np.arange(gap * 0.45, s[-1], 90.0):
            i = int(np.searchsorted(s, at))
            if i < 2 or i >= len(s) - 2:
                continue
            dx, dz = line['x'][i + 1] - line['x'][i - 1], line['z'][i + 1] - line['z'][i - 1]
            m = np.hypot(dx, dz)
            x, z = line['x'][i] - dz / m * (line['half'][i] + 3.2), line['z'][i] + dx / m * (line['half'][i] + 3.2)
            if all(np.hypot(o['x'] - x, o['z'] - z) > gap * 0.72 for o in out):
                out.append(dict(x=float(x), z=float(z), yaw=float(np.arctan2(dz / m, -dx / m)), level=float(line['level'][i])))
    return out
