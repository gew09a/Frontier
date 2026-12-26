"""Lines of water and lava as parts of the land: how they step down, how wide they get, what bed they lie in, how they begin and end."""
import cv2
import numpy as np

import water as H
from native import fbm
from relief import HALF, SEED, blur, smooth


def way(pts, seed, wild=16.0, step=8.0):
    """Points of a drawing into a line that swings a little."""
    x, z = np.array([p[0] for p in pts], float), np.array([p[1] for p in pts], float)
    x, z = H.resample([x, z], step)
    ends = x[0], z[0], x[-1], z[-1]
    x, z = H.ease(x, 4), H.ease(z, 4)
    s = H.along(x, z)
    nx, nz = -np.gradient(z), np.gradient(x)
    l = np.hypot(nx, nz) + 1e-9
    fade = np.clip(np.minimum(s, s[-1] - s) / 60, 0, 1)
    off = wild * fade * (2 * fbm(s, np.full(len(s), seed * 31.7), SEED + 760, 210, 2) + 0.8 * fbm(s, np.full(len(s), seed * 17.1), SEED + 761, 75, 2))
    x, z = H.ease(x + nx / l * off, 1.2), H.ease(z + nz / l * off, 1.2)
    x[0], z[0], x[-1], z[-1] = ends
    return H.resample([x, z], step)


def falls(lv, s, seed, storey=14.0, gentle=0.20):
    """A steady slope into stretches that hardly fall and steps between them, none as high or as far apart as the next."""
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 4)
    k = lv / storey + 0.55 * fbm(s, np.full(len(s), seed * 9.3), SEED + 762, 260, 2)
    f = k - np.floor(k)
    bent = (np.floor(k) + gentle * f + (1 - gentle) * smooth(0.0, 0.07, f)) * storey - (k - lv / storey) * storey
    out = lv + (bent - lv) * smooth(0.015, 0.05, slope)
    return np.minimum.accumulate(out)


def headwall(lv, calm, out, side, wide=1.0):
    """How high a stream counts for the ground `out` metres from its bank. Over a fall the rock stands as wide as a row of houses on one
    side, so that the fall comes over a wall and not down a post; on the other side the ground goes round it as a slope, and so do people."""
    return lv + (calm - lv) * np.where(side > 0, smooth(42 * wide, 95 * wide, out), smooth(7 * wide, 30 * wide, out))


def pools(lv, s, half, least=4.0):
    """0..1: how much of a pool there is at every point because a fall of `least` metres or more comes down just above it."""
    drop = np.r_[0, -np.diff(lv)]
    out = np.zeros(len(s))
    for i in np.flatnonzero(drop > 0.35):
        high = drop[max(0, i - 1):i + 2].sum()
        after = s - s[i]
        out = np.maximum(out, smooth(least * 0.5, least * 2, high) * smooth(-6, 4, after) * np.exp(-np.maximum(after - 6, 0) / (10 + 1.2 * half[i])))
    return out


def turning(x, z, over=5):
    """How hard a line bends at every point, in radians over about eighty metres; to the right positive."""
    dx, dz = H.ease(np.gradient(x), over), H.ease(np.gradient(z), over)
    a = np.unwrap(np.arctan2(dz, dx))
    n = len(x)
    i = np.arange(n)
    return a[np.minimum(i + over, n - 1)] - a[np.maximum(i - over, 0)]


def widths(lv, s, middle, seed, room=None):
    """Half the width: slow where it is flat, narrow where it falls, 0.6 to 1.8 times the middle."""
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 1.5)
    k = 0.75 + 0.75 * (1 - smooth(0.01, 0.07, slope)) - 0.25 * smooth(0.12, 0.5, slope) + 0.9 * fbm(s, np.full(len(s), seed * 5.9), SEED + 763, 130, 3)
    half = middle * np.clip(H.ease(k, 1.5), 0.6, 1.8)
    return half if room is None else np.minimum(half, np.maximum(room, middle * 0.6))


def meet(floor, level, out, room, rise=0.14, wall=2.4):
    """Ground that belongs to a line: it rises gently from the banks for as long as there is room, and beyond that stands a wall, or nothing."""
    upper = level + rise * out + wall * np.maximum(out - room, 0)
    lower = level - 0.30 * out - 1.8 * np.maximum(out - 60, 0)
    # What lies in the sea is no ground that comes to meet anything.
    return np.where(floor < 0, floor, np.clip(floor, lower, upper))


def shape(r, seed, stay=None):
    """What a river gets that so far was a line of one width in a plain trough: steps, pools, broad and narrow, a steep bank outside every bend and a bar inside."""
    x, z = r['x'], r['z']
    s, n = H.along(x, z), len(x)
    middle = np.maximum(np.maximum.accumulate(r['half']) * 1.15, 2.1)
    lv = falls(r['level'], s, seed, 10.0, 0.18)
    ends = 1 - smooth(0, 40, np.minimum(s, s[-1] - s))
    lv = np.minimum.accumulate(lv + (r['level'] - lv) * ends)
    lv[-1] = r['level'][-1]
    if stay is not None and stay.any():
        # Where a road goes through it or over it that nobody lays anew, the water stands as high as it did.
        least = np.maximum.accumulate(np.where(stay > 0.98, r['level'], -1e9)[::-1])[::-1]
        lv = np.minimum.accumulate(np.maximum(lv + (r['level'] - lv) * stay, least))
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 1.2)
    half = widths(lv, s, middle, seed)
    # Under a fall it has dug itself a pool.
    pool = pools(lv, s, half, 3.0)
    half = np.minimum(half * (1 + 1.1 * pool), middle * 2.4)
    to_sea = r['level'][-1] < 0.05
    if to_sea:
        half = half * (1 + 1.1 * (1 - smooth(10, 110, s[-1] - s)))
    turn = np.clip(1.6 * turning(x, z), -1, 1)
    bar = 1.2 + 0.9 * half * (1 - smooth(0.06, 0.3, slope)) + 1.5
    # To the right positive: the left bank lies outside then, and is steep.
    left, right = 1.3 + bar * np.clip(0.55 - 0.75 * turn, 0, 1.3), 1.3 + bar * np.clip(0.55 + 0.75 * turn, 0, 1.3)
    bank = np.clip(0.55 + 0.06 * half + 0.5 * fbm(s, np.full(n, seed * 1.9), SEED + 764, 140, 2), 0.4, 1.4)
    if to_sea:
        bank = np.minimum(bank, 0.35 + 0.4 * lv)
    return dict(r, level=lv, half=half, bedL=half + left, bedR=half + right, deep=0.35 + 0.14 * half + 1.1 * pool, bank=bank, crust=np.zeros(n), shaped=1, seed=seed)


def worth(w, lines, sites):
    """All but the brooks that begin between houses and are gone after two hundred metres: those were never more than a stroke."""
    stroke = lambda r: r['kind'] == 'river' and len(r['x']) * 8 < 260 and any(np.hypot(r['x'][0] - q['x'], r['z'][0] - q['z']) < q['r'] + 40 for q in sites) and w.x0 < r['x'][0] < w.xs[0, -1] and w.z0 < r['z'][0] < w.zs[-1, 0]
    return [r for r in lines if not stroke(r)]


def joined(w, lines):
    """What flows into a larger river ends where it first touches it, and does not run on beside it in the same bed."""
    out = list(lines)
    for i, r in enumerate(out):
        there = (r['x'] > w.x0) & (r['x'] < w.xs[0, -1]) & (r['z'] > w.z0) & (r['z'] < w.zs[-1, 0])
        if r['kind'] != 'river' or not there.any():
            continue
        for o in out:
            if o is r or o['kind'] != 'river' or np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1]).min() > 14:
                continue
            d = np.hypot(r['x'][:, None] - o['x'][None], r['z'][:, None] - o['z'][None])
            j = d.argmin(1)
            touch = np.flatnonzero((d.min(1) < 0.8 * o['half'][j] + 0.5 * r['half']) & there & (w.at(w.inside, r['x'], r['z']) > 0))
            if not len(touch) or touch[0] < 6 or touch[0] >= len(r['x']) - 2 or o['half'][j[touch[0]]] < r['half'][touch[0]]:
                continue
            k = int(touch[0]) + 1
            cut = {f: (v[:k].copy() if isinstance(v, np.ndarray) and v.ndim and len(v) == len(r['x']) else v) for f, v in r.items()}
            cut['x'][-1], cut['z'][-1] = o['x'][j[k - 1]], o['z'][j[k - 1]]
            out[i] = r = cut
    return out


def swing(w, lines, ground, much, free):
    """No river runs straight for a kilometre. All of them are pushed aside by one and the same field, so that what met still meets; `free` is
    0 where nothing may move. Returns the lines, and the ground without the beds they have left."""
    px, pz = w.noise(120, 230, 2) * 84 * much * free, w.noise(121, 230, 2) * 84 * much * free
    near = np.full(w.shape, 1e3, np.float32)
    out = []
    for r in lines:
        there = (r['x'] > w.x0) & (r['x'] < w.xs[0, -1]) & (r['z'] > w.z0) & (r['z'] < w.zs[-1, 0])
        if r['kind'] != 'river' or not there.any():
            out.append(r)
            continue
        dx, dz = np.zeros(len(r['x'])), np.zeros(len(r['x']))
        dx[there], dz[there] = w.at(px, r['x'][there], r['z'][there]), w.at(pz, r['x'][there], r['z'][there])
        if np.hypot(dx, dz).max() < 2:
            out.append(r)
            continue
        k = np.flatnonzero(there)
        win, d, (hw, gone) = w.path(r['x'][k[0]:k[-1] + 1], r['z'][k[0]:k[-1] + 1], [v[k[0]:k[-1] + 1] for v in (r['half'], np.hypot(dx, dz))], 90)
        near[win] = np.minimum(near[win], np.where(gone > 2, d - 1.5 * hw - 6, 1e3))
        out.append(dict(r, x=r['x'] + dx, z=r['z'] + dz))
    out = joined(w, out)
    if near.min() < 500:
        shut = blur(cv2.morphologyEx(ground.astype(np.float32), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))), 14, 5.0)
        ground = ground + np.maximum(shut - ground, 0) * (1 - smooth(0, 22, near)) * (free > 0)
    return out, ground


def rivers(w, lines, floor, edge, sea, sites, fords=None):
    """Rivers of the chosen countries: those that run mostly here get beds, the others only ground that fits them. Every head that lies here gets a rock face to come out of."""
    out, faces, side_ = [], [], np.full(w.shape, 1e3, np.float32)
    n1 = w.noise(80, 120, 3)
    for i, r in enumerate(lines):
        there = (r['x'] > w.x0 + 20) & (r['x'] < w.xs[0, -1] - 20) & (r['z'] > w.z0 + 20) & (r['z'] < w.zs[-1, 0] - 20)
        mine = np.zeros(len(r['x']), bool)
        if there.any():
            mine[there] = w.at(w.inside, r['x'][there], r['z'][there]) > 0
        if r['kind'] != 'river' or not mine.any():
            out.append(r)
            continue
        others = [o for o in lines if o is not r]
        meets = lambda e: any(np.min(np.hypot(o['x'] - r['x'][e], o['z'] - r['z'][e])) < 14 for o in others)
        fresh = r
        if mine.mean() > 0.6 and not r.get('shaped'):
            stay = None
            if fords is not None:
                near = np.min([np.hypot(r['x'] - x, r['z'] - z) for x, z in fords], 0) if fords else np.full(len(r['x']), 1e3)
                border = np.zeros(len(r['x']))
                border[there] = 1 - smooth(-10, 40, w.at(w.inside, r['x'][there], r['z'][there]))
                border[~there] = 1
                stay = np.maximum(1 - smooth(26, 70, near), border)
            fresh = shape(r, 200 + i, stay)
            fresh['head'], fresh['mouth'] = 'spring', 'sea' if r['level'][-1] < 0.05 else 'river' if meets(-1) else 'sink'
        out.append(fresh)
        bl, br = (fresh['bedL'], fresh['bedR']) if 'bedL' in fresh else (r['half'] * 1.24 + 2.2,) * 2
        bank = fresh['bank'] if 'bank' in fresh else np.full(len(r['x']), 0.6)
        k = np.flatnonzero(there)
        a, b = k[0], k[-1] + 1
        calm = H.ease(fresh['level'], 8)
        win, d, (lv, bL, bR, bk, cl), side = w.path(r['x'][a:b], r['z'][a:b], [v[a:b] for v in (fresh['level'], bl, br, bank, calm)], 200, True)
        away = np.maximum(d - np.where(side > 0, bL, bR), 0)
        lv = headwall(lv, cl, away, side * (1 if i % 2 else -1), 1.0 if fords is None else 0.35)
        side_[win] = np.minimum(side_[win], away)
        room = 5 + 46 * np.clip(0.42 + 1.5 * n1[win], 0, 1)
        k = smooth(0.1, 0.7, w.w[win])
        fits = meet(floor[win], lv + bk, away, room)
        fits = np.where(sea[win], floor[win], fits)
        floor[win] += (fits - floor[win]) * np.maximum(k, 1 - smooth(20, 60, away))
        edge[win] = np.where(k > 0.3, np.minimum(edge[win], away - room), edge[win])
        if mine[0] and not meets(0):
            faces.append((fresh, i))
    for r, i in faces:
        floor, edge = spring(w, r, floor, edge, i, sites)
    return out, floor, edge, side_


def spring(w, r, floor, edge, seed, sites):
    """A rock face, bent like a hand, out of whose foot the water comes."""
    x0, z0 = r['x'][0], r['z'][0]
    j = min(5, len(r['x']) - 1)
    a = np.arctan2(r['x'][0] - r['x'][j], r['z'][0] - r['z'][j])
    dx, dz = w.xs - x0, w.zs - z0
    ahead, across = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    # Behind the spring and on both sides of it: rock, thirty metres thick and more; in front it is open.
    bowl = np.hypot(ahead + 6, across * 0.72) * (1 + 0.5 * w.noise(81 + seed % 7, 40, 3)) - 9
    behind = np.minimum(bowl, 34 - np.hypot(ahead - 22, across * 0.7) + 14 * w.noise(82, 45, 3))
    rock = np.where((ahead > -10) & (np.hypot(dx, dz) < 90), behind, -1e3)
    for q in sites:
        rock = np.minimum(rock, np.hypot(w.xs - q['x'], w.zs - q['z']) - q['r'] - 26)
    return floor, np.maximum(edge, rock)


def level_out(lines, h, mine, say):
    """In countries made anew no river runs over ground that has been laid lower since, and where two meet they lie at one height: the lower one's."""
    out = [dict(r) for r in lines]
    here = lambda x, z: mine[np.clip(((z + HALF) / 10).round().astype(int), 0, mine.shape[0] - 1), np.clip(((x + HALF) / 10).round().astype(int), 0, mine.shape[1] - 1)]
    for _round in range(3):
        X, Z, Y, K = (np.concatenate([np.asarray(f(k, r), float) for k, r in enumerate(out) if r['kind'] == 'river']) for f in (lambda k, r: r['x'], lambda k, r: r['z'], lambda k, r: r['level'], lambda k, r: np.full(len(r['x']), k)))
        changed = 0
        for k, r in enumerate(out):
            if r['kind'] != 'river' or not here(r['x'], r['z']).any():
                continue
            inside = here(r['x'], r['z'])
            deep = r['deep'] if 'deep' in r else 0.4 + 0.13 * np.minimum(r['half'], 28)
            cap = np.maximum(H.sample(h, r['x'], r['z'], 5.0), -0.4) + deep + 0.7
            near = np.flatnonzero((X > r['x'].min() - 9) & (X < r['x'].max() + 9) & (Z > r['z'].min() - 9) & (Z < r['z'].max() + 9) & (K != k))
            if len(near):
                d = np.hypot(r['x'][:, None] - X[near][None], r['z'][:, None] - Z[near][None])
                cap = np.minimum(cap, np.where(d < 7, Y[near][None] + 0.3, 1e9).min(1))
            low = np.maximum(np.minimum.accumulate(np.minimum(r['level'], np.where(inside, cap, 1e9))), 0)
            by = float((r['level'] - low).max())
            if by > 0.05:
                changed += 1
                r['level'] = low
                if by > 1:
                    say(f"  {r.get('name') or 'a brook'} comes down by {by:.1f} m near {r['x'][int(np.argmax(r['level'] - low))]:.0f}, {r['z'][int(np.argmax(r['level'] - low))]:.0f}")
        if not changed:
            break
    return out


def below_roads(lines, roads):
    """A brook that would rise on a road or a few steps above it begins on the lower side of it."""
    X, Z = (np.concatenate([np.asarray(r[k], float) for r in roads]) for k in 'xz')
    out = []
    for r in lines:
        if r['kind'] == 'river' and r.get('head') == 'spring' and len(r['x']) > 12:
            near = np.hypot(r['x'][:8, None] - X[None], r['z'][:8, None] - Z[None]).min(1) < 9
            if near.any():
                k = int(np.flatnonzero(near).max()) + 1
                n = len(r['x'])
                r = {f: (v[k:] if isinstance(v, np.ndarray) and v.ndim and len(v) == n else v) for f, v in r.items()}
        out.append(r)
    return out
