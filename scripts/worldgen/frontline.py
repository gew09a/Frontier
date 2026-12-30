"""The lands of the second world (packages/shared/src/frontline), in the same files as the Aldermark's: python3 frontline.py [--pictures] [--sketch]

This is how they are made; what is drawn stands in farshore.py and frontlands.py, one man's drawing and nothing else: where the coast runs, what stands between the
places, how high each of them lies, where the river goes. Metres on the map, x to the east, z to the south. The tools are those of the old land (drawn.py, forms.py,
roads.py); nothing here touches it. Three minutes. Writes packages/shared/assets/frontline/land.* and packages/shared/src/frontline/laid.ts.
--sketch: only the picture, from the drawing as it stands, and nothing is written."""
import sys
import time

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator

import drawn as Dr
import saltmouth as S
import forms as M
import frontplan as P
import water as H
from frontbase import CELL, N, SEED, X0, Z0, at, away, box, far_from, inside, lobed, lying, part, ridge_of, w, xs, zs
from frontplan import ALL_WILDS, HOME, LATER, NODES, PLACE
from native import f32, fbm
from relief import blur, smooth, warp

START = time.time()


def say(*a):
    print(f'{time.time() - START:5.0f} s ', *a, flush=True)


# ---------------------------------------------------------------- the lie of the land

def hills(pins, most):
    pins = np.array(pins, float)
    f = RBFInterpolator(pins[:, :2] / 1000, pins[:, 2], kernel='thin_plate_spline', smoothing=1e-4)
    c = slice(None, None, 8)
    small = f(np.stack([xs[c, c].ravel(), zs[c, c].ravel()], 1) / 1000).reshape(xs[c, c].shape).astype(np.float32)
    return np.clip(cv2.remap(small, f32((xs - X0) / CELL / 8), f32((zs - Z0) / CELL / 8), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0.5, most)


def ground():
    g = hills(S.GROUND + [(n[1], n[2], n[3]) for n in S.NODES], 260)
    return g + 6.5 * w.noise(9, 520, 3) * smooth(6, 30, g) + 4.6 * w.noise(10, 270, 3) * smooth(2, 16, g) + 1.6 * w.noise(11, 95, 3)


def beyond(g):
    """The ground of the later lands, and how far one is inside of any of them: metres, below nought in the rock round it."""
    within = np.full((N, N), -1e4, np.float32)
    for q, L in enumerate(LATER):
        own = hills(L['ground'] + [(n[1], n[2], n[3]) for n in L['nodes']], 230)
        own = own + 3.4 * w.noise(12 + 900 * q, 240, 3) * smooth(2, 16, own) + 1.4 * w.noise(13 + 900 * q, 90, 3)
        far = inside([L['open']], ((34, 230, 80 + 900 * q), (14, 80, 83 + 900 * q)))
        for line in L['passes']:
            win, d, half, _ = ridge_of([(x, z, r, 0) for x, z, r in line], ((20, 150, 86 + 900 * q), (8, 50, 89 + 900 * q)), 400)
            far[win] = np.maximum(far[win], half - d)
        # Where the pass begins the ground of the land before goes over into it; this side of that nothing is touched.
        (ax, az), (bx, bz) = L['begin']
        t = ((xs - ax) * (bx - ax) + (zs - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)
        far = np.where(t > 0, far, np.minimum(far, -60)).astype(np.float32)
        g = g + (own - g) * smooth(-150, -20, far) * smooth(0, 1, t)
        within = np.maximum(within, far)
    return g, within


def rock(rise, masses=P.MASSES, core=None):
    """Rock between the places, each piece torn in its own way."""
    for k, (line, steep, rag) in enumerate(masses):
        win, d, half, high = ridge_of(line, ((rag, 170, 100 + 9 * k), (0.5 * rag, 60, 103 + 9 * k), (0.22 * rag, 23, 106 + 9 * k)))
        p = part(win)
        crest = 1 + 0.42 * p.noise(200 + k, 110, 3) + 0.16 * p.noise(230 + k, 38, 2)
        wide = 0.62 * high / steep
        # Six tenths of it are the wall, the rest leans back to a crest that goes up and down.
        r = 0.62 * high * (0.75 + 0.25 * crest) * smooth(half + 0.5 * wide, half - 0.5 * wide, d) + 0.46 * high * crest * np.clip(1 - d / np.maximum(half, 1), 0, 1) ** 0.8
        foot = 0.05 * high * smooth(half + 1.7 * wide + 30, half + 0.4 * wide, d) * smooth(250, 180, d - half)
        rise[win] = np.maximum(rise[win], np.maximum(r, 0) + foot)
        if core is not None and k in P.IS_BORDER:
            core[win] = np.maximum(core[win], np.clip(1 - d / np.maximum(half, 1), 0, 1))
    return rise


def mountains(within):
    """The wall in the north, and round the lands behind it."""
    line = np.interp(xs, *zip(*S.NORTH)) + 96 * w.noise(62, 420, 3)
    n = np.where(zs < line, 1, -1) * away([(-3400, S.NORTH[0][1]), *S.NORTH, (3400, S.NORTH[-1][1])], ((60, 420, 60), (24, 140, 61))) + 300
    ridge = fbm(*warp(xs, zs, SEED + 70, 60, 400, 3), SEED + 71, 620, 6, mode='ridged')
    wall = 120 * smooth(0, 60, n) + np.maximum(n - 40, 0) * (0.26 + 0.42 * ridge) + 60 * smooth(0, 200, n) * ridge
    # Horns and clefts, so that no summit is a dome.
    wall *= 1 + (0.62 * fbm(*warp(xs, zs, SEED + 74, 24, 160, 3), SEED + 75, 230, 5, mode='ridged') - 0.24) * smooth(60, 200, n)
    # Round a later land they come down in one great wall, and no higher right behind it than one can take in from below.
    wall = np.minimum(wall, 128 + 90 * fbm(xs, zs, SEED + 76, 190, 4, mode='ridged') + 0.75 * np.maximum(-within, 0) * (0.6 + 0.8 * ridge))
    return wall * smooth(6, -46, within), smooth(60, 150, n) * smooth(-60, -120, within)


def countries(rivers):
    """Whose ground is whose: every country spreads from its hearts until it stands before rock, a great water or a narrow, and only there it meets the next one."""
    from native import claim
    walls = rock(np.zeros(xs.shape, np.float32), P.BORDERS)
    cost = 1 + 40 * smooth(4, 14, walls)
    for x, z in [np.array(n[1:3], float).T for n in P.NARROWS]:
        win, d, _s, _c = Dr.lie(w, x, z, [x], 60)
        cost[win] += 60 * smooth(14, 6, d)
    win, d, _s, (hf,) = Dr.lie(w, rivers[0]['x'], rivers[0]['z'], [rivers[0]['half']], 60)
    cost[win] += 6 * (d < hf + 6)
    seeds = np.zeros(xs.shape, np.int32)
    for c, x, z in P.HEARTS:
        seeds[int(round((z - Z0) / CELL)), int(round((x - X0) / CELL))] = P.COUNTRIES.index(c) + 1
    who, _d = claim(seeds, cost.astype(np.float32))
    X, Z = warp(xs, zs, SEED + 400, 9, 90, 3)
    return cv2.remap(who.astype(np.uint8), f32((X - X0) / CELL), f32((Z - Z0) / CELL), cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)


# ---------------------------------------------------------------- water

def river(r, k):
    p = np.array(r['pts'], float)
    x, z = Dr.curve(p[:, 0], p[:, 1], 6)
    s = H.along(x, z)
    q = np.array(r['levels'], float)
    lv = np.interp(s / s[-1], q[:, 0] / q[-1, 0], q[:, 1])
    # Where a road goes through (`calm`: x, z) it does not fall in steps.
    over = dict(fast=np.max([smooth(75, 35, np.hypot(x - a, z - b)) for a, b in r['calm']], 0)) if 'calm' in r else {}
    return Dr.bed(dict(x=x, z=z, level=lv, half=np.interp(s / s[-1], [0, 1], r['half']), kind='river', name=r['name'], young=1, head='spring', mouth='sea' if lv[-1] < 0.05 else 'river', deepcut=r.get('gorge', []), **over), 40 + k, 0.8, r['falls'])


def rivers_():
    rivers = [river(r, k) for k, r in enumerate(P.RIVERS)]
    # What flows into another ends where it meets it, at its height.
    for k, r in enumerate(rivers):
        if r['mouth'] == 'river':
            o = min((o for o in rivers if o is not r and o['mouth'] == 'sea'), key=lambda o: np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1]).min())
            i = int(np.argmin(np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1])))
            r['x'][-1], r['z'][-1] = o['x'][i], o['z'][i]
            r['level'] = np.maximum(r['level'], o['level'][i])
    return rivers


def valley(h, r):
    """The ground beside a river belongs to it: it rises gently for a while, and then stands the hill. In a gorge there is no while."""
    win, d, _side, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 170)
    p = part(win)
    out = np.maximum(d - hf - 2, 0)
    room = (9 + 3.2 * hf) * (1 + 0.9 * p.noise(30, 150, 3))
    high = lv + 0.9 + 0.045 * out + 0.75 * np.maximum(out - room, 0) + 0.012 * np.maximum(out - room, 0) ** 2
    if S.FINE is not None or r['deepcut']:
        # Where the land has been shaped its valleys are there, gorges among them: only the bed and its banks are cut.
        k = 1 if S.FINE is not None else np.max([smooth(q, 0.6 * q, np.hypot(p.xs - a, p.zs - b)) for a, b, q in r['deepcut']], 0)
        tight = lv + 0.9 + 2.6 * np.maximum(out - (3 + 0.3 * room), 0)
        high = high + (tight - high) * k
    was = h[win]
    least = lv + 0.55 + (was - lv - 0.55) * smooth(8, 60, out)
    got = np.where(d < 170, np.minimum(was, high), was)
    h = h.copy()
    h[win] = np.where((d < 60) & (lv > 0.6), np.maximum(got, least), got)
    return h


def lakes(h, rivers):
    """Standing water in a bed of its own, its shore a hand's breadth over it. Where a river runs through, it stands as high as the river."""
    of, wet, out = np.zeros(h.shape, np.uint8), np.zeros(h.shape, bool), []
    for q, (name, kind, level, x, z, a, b, turn) in enumerate(P.LAKES):
        win = box(x, z, a + 90)
        X, Z = warp(xs[win], zs[win], SEED + 900 + 7 * q, 0.24 * b, 1.7 * b, 3)
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        u, v = (X - x) * s + (Z - z) * c, (X - x) * c - (Z - z) * s
        u, v = u, v + 0.18 * b * np.sin(u / a * 2.2 + q)
        d = (np.hypot(u / a, v / b) - 1) * b * (0.6 + 0.4 * np.clip(np.abs(v) / np.maximum(np.hypot(u, v), 1), 0, 1))
        for r in rivers:
            e = np.hypot(r['x'] - x, r['z'] - z)
            if e.min() < 0.8 * b:
                level = float(r['level'][int(np.argmin(e))]) + 0.05
        deep = (1.2 if kind == 'swamp' else 5.0) + 0.03 * b
        under = level - 0.25 - deep * smooth(0, -0.6 * b, d)
        shore = level + 0.35 + 0.03 * np.maximum(d, 0) + (2.4 if kind == 'lava' else 0.42) * np.maximum(d - (4 if kind == 'lava' else 16), 0)
        was = h[win]
        high = np.minimum(np.maximum(was, level + 0.4), shore) if kind != 'swamp' else np.maximum(was, level + 0.35)
        new = np.where(d < 0, under, np.where(d < 14, high, np.minimum(was, shore) + (np.maximum(was, level + 0.35) - was) * smooth(40, 14, d)))
        h = h.copy()
        h[win] = np.where(d < 80, new, was)
        of[win] = np.where(d < 12, q + 1, of[win])
        wet[win] |= d < 6
        out.append(dict(name=name, kind=kind, level=round(level, 2)))
    return h, of, wet, out


# ---------------------------------------------------------------- places, camps, the wild

def level(h, x, z, r, y=None, soft=24, seed=0, free=None, most=0.0):
    """Even ground of a ragged round, `r` metres; `most`: how far it may lean with the hill."""
    win, d = lobed(x, z, [(0, 0, r), (0.6 * r * np.sin(seed), 0.6 * r * np.cos(seed), 0.7 * r)], 700 + int(11 * seed), soft + 12)
    if y is None:
        y = lying(h, win, d, most)
    h[win] += (y - h[win]) * smooth(soft, 1, d) * (1 if free is None else free[win])
    return win, d


class Spots:
    """Finds room: dry, level, reached on foot, and in nobody's way."""
    def __init__(self, h, inland, wet, seat):
        gz, gx = np.gradient(blur(h, 6, CELL), CELL)
        self.fall = np.arctan2(-gx, -gz)
        self.steep = blur(np.hypot(gx, gz).astype(np.float32), 14, CELL)
        self.sharp = np.hypot(gx, gz)
        self.dry = far_from(wet | (inland < 14))
        self.h = h
        # All one can walk to: rock stands in it as islands.
        _n, lab = cv2.connectedComponents(((self.steep < 0.5) & (inland > 4)).astype(np.uint8), connectivity=4)
        self.here = lab == lab[int((HOME[2] - Z0) / CELL), int((HOME[1] - X0) / CELL)]
        self.taken = [(n[1] + dx, n[2] + dz, r + 24) for n in NODES for dx, dz, r in n[5]]
        self.no = np.full(h.shape, 1e3, np.float32)

    def pick(self, want, room, lo=0, hi=1e9, of=None, far=70, wall=False, name='', off=0.0):
        win = box(want[0], want[1], far)
        X, Z = xs[win], zs[win]
        ok = self.here[win] & (self.dry[win] > room + 8) & (np.hypot(X - want[0], Z - want[1]) < far) & (self.no[win] > room + off)
        if of is not None:
            d = np.hypot(X - of[0], Z - of[1])
            ok &= (d > lo) & (d < hi)
        for bx, bz, br in self.taken:
            if abs(bx - want[0]) < far + br + room and abs(bz - want[1]) < far + br + room:
                ok &= np.hypot(X - bx, Z - bz) > br + room
        cost = self.steep[win] * 260 + np.hypot(X - want[0], Z - want[1])
        if wall:
            # At the foot of rock: within three steps of the edge of its floor something stands up that nobody climbs.
            k = np.ones((2 * int((room + 12) / CELL) + 1,) * 2, np.uint8)
            up = (cv2.dilate(self.h[box(want[0], want[1], far + 60)], k) - self.h[box(want[0], want[1], far + 60)])
            a, b = win[0].start - box(want[0], want[1], far + 60)[0].start, win[1].start - box(want[0], want[1], far + 60)[1].start
            up = up[a:a + X.shape[0], b:b + X.shape[1]]
            ok &= (up > 9)
            cost = np.hypot(X - want[0], Z - want[1]) + 120 * self.steep[win] - 2.0 * np.minimum(up, 30)
        r, c = np.nonzero(ok)
        if not len(r):
            assert far < 420, (name, want, room)
            return self.pick(want, room, lo - 8, hi + 25, of, far * 1.5, wall, name, off)
        i = int(np.argmin(cost[r, c]))
        got = float(X[r[i], c[i]]), float(Z[r[i], c[i]])
        self.taken.append((*got, room + 14))
        return got


def outer(h, inland, calm, wet):
    """Outer camps on the ways a place's neighbours come by, and the places of the wild. Chosen on the land as it lies, then made level. Land after land, so that a new one moves nothing in those before it."""
    find, spots, yaws, k = Spots(h, inland, wet, HOME), {}, {}, 0
    for l in P.LAKES:
        find.taken.append((l[3], l[4], l[5] + 6))
    for land, ids in P.LANDS.items():
        for id_ in ids:
            _i, x, z = PLACE[id_][:3]
            near = [(b if a == id_ else a) for a, b in P.LINKS if id_ in (a, b) and ((a, b) not in P.GATES or id_ == b)]
            q, room, out = NODES.index(PLACE[id_]) - 1, P.ROOM[id_], []
            lo, hi = (112, 190) if room < 80 else (room + 34, room + 112)
            for j in range(P.CAMPS[id_]):
                n = PLACE[near[j % len(near)]]
                a = np.arctan2(n[1] - x, n[2] - z) + (0.3 if (q + j) % 2 else -0.3)
                out.append(find.pick((x + 0.5 * (lo + hi) * np.sin(a), z + 0.5 * (lo + hi) * np.cos(a)), 14, lo, hi, (x, z), name=id_))
            if out:
                spots[id_] = out
        for id_, (x, z, room) in P.WILDS_OF[land].items():
            spots[id_] = [find.pick((x, z), room, far=90, wall=id_.startswith('cave'), name=id_)]
    for q, (id_, l) in enumerate(spots.items()):
        for k, (x, z) in enumerate(l):
            if id_.startswith('cave'):
                # The rock stands behind it: it looks away from where the ground rises.
                win = box(x, z, 34)
                X, Z, d = xs[win], zs[win], np.hypot(xs[win] - x, zs[win] - z)
                up = np.maximum(h[win] - at(h, x, z) - 4, 0) * (d < 34)
                yaws[id_] = float(np.arctan2(-(up * (X - x)).sum(), -(up * (Z - z)).sum()))
            win, d = level(h, x, z, ALL_WILDS[id_][2] if id_ in ALL_WILDS else 14, seed=q + 2.1 * k, soft=9 if id_.startswith('cave') else 24, most=0.04 if id_.startswith('cave') else 0.13)
            calm[win] = np.maximum(calm[win], 0.9 * smooth(3, -5, d))
    return h, calm, spots, yaws


# ---------------------------------------------------------------- what is made good again

def closed(h, was):
    """A wall gets gaps where one can walk up, so that the land is no maze. In the rock between two countries there is none: there it keeps the face it was drawn with."""
    slope = lambda a: np.hypot(*np.gradient(blur(a, 5, CELL), CELL))
    core = np.zeros(h.shape, np.float32)
    for line, _steep, _rag in P.BORDERS:
        win, d, half, high = ridge_of(line, ())
        core[win] = np.maximum(core[win], smooth(half + 26, half + 10, d) * smooth(14, 24, high))
    k = blur(core * smooth(0.95, 0.7, slope(h)) * smooth(0.95, 1.2, slope(was)), 9, CELL)
    return h + (was - h) * np.clip(2.2 * k, 0, 1)


def filled(h, rise, wet, inland, keep):
    """No ditch at the foot of a wall: whoever fell into one would never get out."""
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    full = cv2.erode(cv2.dilate(h, disc), disc)
    far = far_from(wet)
    k = smooth(1.2, 3.2, full - h) * smooth(24, 44, far) * smooth(45, 20, rise) * smooth(12, 30, inland) * (1 - keep)
    return (h + (blur(full, 5, CELL) - h) * k).astype(np.float32)


def no_traps(h):  # also after the crests have been closed (frontroads.py)
    """Hollows behind a crest and clefts into which one falls and never gets out again: raised to the lower of their rims."""
    for x, z, r in P.HOLLOWS:
        k = int(np.ceil(r / CELL)) * 2 + 1
        c, q = box(x, z, 3 * r), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
        full = blur(cv2.erode(cv2.dilate(h[c], q), q), 5, CELL)
        h[c] += np.maximum(full - h[c], 0) * smooth(1.6 * r, r, np.hypot(xs[c] - x, zs[c] - z))
    return h


def strewn(h, who, inland, wet, clear):
    """What stands about on open ground, each country in its own way: backs of rock, heaps of blocks, tables, hollows."""
    from forms import shape, spots
    keep, d_wet = np.zeros_like(h), far_from(wet)
    clear = np.minimum.reduce([clear, inland - 40, d_wet - 14])
    gz, gx = np.gradient(blur(h, 14, CELL), CELL)
    clear = np.minimum(clear, 1.2 * far_from(np.hypot(gx, gz) > 0.40)).astype(np.float32)
    for c, kinds in P.STANDS.items():
        # The first land's countries run up into the mountains, and up there nobody goes.
        mine = who == P.COUNTRIES.index(c) + 1
        there = mine & (inland > 30)
        r, q = np.nonzero(there)
        if len(r) < 400:
            continue
        win = np.s_[max(r.min() - 40, 0):r.max() + 40, max(q.min() - 40, 0):q.max() + 40]
        p, free = part(win), np.minimum(clear[win], far_from(~mine[win]) - 6)
        area, own, n = float(there.sum()) * 25 / 1e6, h[win].copy(), []
        for k, s in enumerate(kinds):
            some = spots(p, free, s, area, 11 * P.COUNTRIES.index(c) + k)
            for o in some:
                b, up, _in = shape(p, o)
                own[b] += up * smooth(2, 16, free[b] + 0.7 * o['long'])
                if s['kind'] == 'dell':
                    keep[win][b] = np.maximum(keep[win][b], up < -0.5)
                free = np.minimum(free, np.hypot(p.xs - o['x'], p.zs - o['z']) - 0.62 * o['long'])
            n.append(f"{len(some)} {s['kind']}")
        h[win] = own
        say(c, f'{area:.2f} km2:', ', '.join(n))
    return h, blur(keep, 8, CELL)


def ramps(h):
    for pts, half in P.RAMPS:
        x, z = np.array(pts, float).T
        x, z = Dr.curve(x, z, 4)
        s, y = H.along(x, z), at(h, x[[0, -1]], z[[0, -1]])
        win, d, _side, (lv,) = Dr.lie(w, x, z, [np.interp(s, [0, 14, s[-1] - 14, s[-1]], [y[0], y[0], y[1], y[1]])], 40)
        h[win] += (lv - h[win]) * smooth(half + 15, half, d)
        say(f'way up at {pts[1]}: {y[0]:.0f} to {y[1]:.0f} in {s[-1]:.0f} m')
    return h


# ---------------------------------------------------------------- all of it

def terrain():
    """The land as it was worn out of the continent (continent/salt.py), laid into the window: heights, metres from the sea, the rock of its border, and whose ground is whose."""
    q = lambda a: cv2.remap(f32(a), f32((xs - S.O) / S.C), f32((zs - S.O) / S.C), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    h, land, wall, in_ = q(S.RAW), q(S.T['land'].astype(np.float32)), q(S.WALL), q(S.IN)
    dry = (blur(land, 14, CELL) + 5 * w.noise(2, 90, 3) > 0).astype(np.uint8)
    # What is no more than a crumb in the sea is none.
    _n, lab, st, _c = cv2.connectedComponentsWithStats(dry, connectivity=4)
    dry[st[lab, cv2.CC_STAT_AREA] < 60] = 0
    inland = ((cv2.distanceTransform(dry, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - dry, cv2.DIST_L2, 5)) * CELL).astype(np.float32)
    # The continent was drawn in cells of thirty metres, and its water ran along them: that is smoothed away on every slope, and the land gets the crests and gullies no map of a continent has. Outside the border nobody walks, there it is all mountain.
    lean = blur(np.hypot(*np.gradient(blur(h, 40, CELL), CELL)).astype(np.float32), 50, CELL)
    beyond, high = smooth(20, 220, -in_), smooth(0.28, 0.7, lean) * smooth(40, 130, h)
    wild_ = np.maximum(high, 0.75 * beyond * smooth(20, 90, h))
    h += (blur(h, 26, CELL) - h) * smooth(0.06, 0.18, lean)
    h += (blur(h, 60, CELL) - h) * smooth(0.0, 0.6, wild_)
    bent = lambda k, m, o: w.noise(k, m, o, mode='ridged') - 0.42
    # What is finer than eighty metres stands only where one comes near it: from three kilometres off the picture of it is a weave.
    close = smooth(320, 60, -in_)
    h += wild_ * (92 * bent(601, 520, 3) + 34 * bent(606, 210, 2) + close * (18 * bent(602, 110, 3) + 7 * w.noise(603, 44, 3))) + (1 - wild_) * smooth(0.10, 0.24, lean) * (9 * bent(604, 260, 4) + 2.2 * w.noise(605, 70, 3))
    calm = smooth(0.5, 0.2, np.hypot(*np.gradient(blur(h, 30, CELL), CELL)))
    h = np.maximum(h, 1.5) + (2.2 * w.noise(9, 150, 3) + 0.8 * w.noise(11, 45, 3)) * smooth(2, 16, h) * calm + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.6, 1.1, np.hypot(*np.gradient(blur(h, 12, CELL), CELL)))
    # Inside the border it is as saltshape.py draws it, with the unrest of a meadow and of rock.
    drawn = S.FINE + (1.5 * w.noise(9, 120, 3) + 0.7 * w.noise(11, 45, 3)) * smooth(2, 12, S.FINE) + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.65, 1.2, np.hypot(*np.gradient(blur(S.FINE, 9, CELL), CELL)))
    h = h + (np.maximum(drawn, 1.5) - h) * S.INNER
    wall = np.where(in_ < 0, -wall, wall)
    core = np.clip(1 - np.abs(wall) / 85, 0, 1) * (inland > -20)
    # Five kinds of ground in one country. Wet hollows by the great water; wood where it is damp and on the slopes; the foothills under the border; the shore; and between them the fields.
    soft, water = blur(h, 60, CELL), far_from(q(S.ACC) > 9000)
    slope = blur(np.hypot(*np.gradient(blur(h, 12, CELL), CELL)).astype(np.float32), 70, CELL)
    n1, n2 = w.noise(410, 620, 4), w.noise(411, 190, 3)
    wood = 0.55 * n1 + 0.22 * n2 + 0.9 * smooth(0.10, 0.26, slope) - 0.5 * smooth(260, 90, inland)
    for id_, x, z, _y, _a, l in NODES:
        # Where people live the wood has gone, but for those who live off it.
        far = {'village': 520, 'town': 420, 'camp': 260}.get(S.SIZE_OF[id_], 0)
        if far:
            wood -= 0.9 * np.exp(-(np.hypot(xs - x, zs - z) / far) ** 2)
    of = lambda c: P.COUNTRIES.index(c) + 1
    who = np.full(h.shape, of('f_longgrass'), np.uint8)
    who[wood > 0.30] = of('f_underbough')
    who[(inland < 190 + 60 * n2) & (soft < 45)] = of('f_strand')
    who[(water < 170 + 90 * n2) & (soft < 34) & (slope < 0.09) & (inland > 160)] = of('f_fen')
    who[(soft > 105 + 22 * n1) | (np.abs(wall) < 430 + 120 * n2)] = of('f_shoulder')
    for _k in range(3):
        votes = [blur((who == i + 1).astype(np.float32), 34, CELL) for i in range(len(P.COUNTRIES))]
        who = (np.argmax(votes, 0) + 1).astype(np.uint8)
    return h.astype(np.float32), inland, core.astype(np.float32), wall, who


def make():
    rivers = rivers_()
    g, inland, core, within, who = terrain()
    top, rise = g, np.maximum(120 * core, 0)
    say('the land as it is')
    # The sea: a strand where the land is low, a cliff where it is high.
    under = np.where(inland > 0, 0.5 + 0.02 * inland, np.maximum(0.16 * inland, -9 + 0.045 * inland)) + 0.8 * w.noise(20, 60, 3) * smooth(4, -20, inland)
    under = np.maximum(under, -34)
    reach = np.where(top < 12, 90, 12 + top / 1.6)
    lip = 3 + 9 * smooth(-0.3, 0.3, w.noise(21, 130, 2))
    # Where the mountains reach the sea they go straight down into it: no strand runs round their foot.
    sheer = smooth(300, 170, np.abs(within)) * (inland > -200)
    lip, reach, under = lip * (1 - sheer), reach * (1 - sheer) + 5 * sheer, np.where(inland < 0, under - 12 * sheer, under)
    h = under + (top - under) * smooth(lip, lip + reach, inland)
    say('coast')
    clear = np.full(h.shape, 170, np.float32)
    for q, n in enumerate(NODES):
        win, d = lobed(n[1], n[2], n[5], 300 + q, 180)
        clear[win] = np.minimum(clear[win], d - 20)
    for l in P.LINKS:
        # A road will want to go somewhere here.
        x, z = np.array([PLACE[l[0]][1:3], *P.VIA.get(l, []), PLACE[l[1]][1:3]], float).T
        win, d, _s, _c = Dr.lie(w, x, z, [x], 60)
        clear[win] = np.minimum(clear[win], d - 16)
    for x, z, r in [v for v in ALL_WILDS.values()] + [(l[3], l[4], l[5]) for l in P.LAKES]:
        win = box(x, z, r + 180)
        clear[win] = np.minimum(clear[win], np.hypot(xs[win] - x, zs[win] - z) - r - 16)
    narrow = np.full(h.shape, 1e3, np.float32)
    for x, z in [np.array(n[1:3], float).T for n in P.NARROWS]:
        # A line of works will stand here: the ground is even, a stone's throw before and behind it.
        win, d, _s, _c = Dr.lie(w, x, z, [x], 90)
        narrow[win] = np.minimum(narrow[win], d)
    clear = np.minimum(clear, narrow - 50)
    near = np.zeros(h.shape, bool)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        near[win] |= d < hf + 14
    h, keep = strewn(h, who, inland, near, clear)
    say('strewn')
    h += (blur(h, 26, CELL) - h) * smooth(60, 30, narrow) * smooth(9, 2, rise)
    # Places: level, and nobody sees where it stops.
    calm = np.zeros_like(h)
    for q, (_id, x, z, y, _yaw, lobes) in enumerate(NODES):
        soft = 80 if q else 60
        win, d = lobed(x, z, lobes, 300 + q)
        h[win] += (y + 0.4 * part(win).noise(320 + q, 60, 2) - h[win]) * smooth(soft, 2, d)
        calm[win] = np.maximum(calm[win], smooth(4, -8, d))
    for r in rivers:
        h = valley(h, r)
    wet = np.zeros(h.shape, bool)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        wet[win] |= d < hf + 7
    h, lake, pool, lake_list = lakes(h, rivers)
    wet |= pool
    h, calm, outside, yaws = outer(h, inland, calm, wet)
    say('camps and the wild')
    hold = wet | (calm > 0.5) | (inland < 4)
    was = h.astype(np.float32)
    h, _low, stands = M.crisp(w, was, hold, calm)
    # At the rim of a very high cliff it would throw up a crest that was never there.
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    h = np.clip(h, cv2.erode(was, round_) - 0.5, cv2.dilate(was, round_) + 0.5)
    h = closed(h, was)
    h = M.crumbs(h, hold)
    h = filled(h, rise, wet, inland, keep)
    h = ramps(no_traps(h))
    say('walls and slopes')
    return dict(h=h.astype(np.float32), inland=inland, calm=calm, rivers=rivers, outside=outside, yaws=yaws, wet=wet, stands=stands, rise=rise, core=core, who=who, border=within, lake=lake, lakes=lake_list)


def main():
    from frontout import picture, write
    from frontroads import roads
    m = make()
    if '--sketch' not in sys.argv:
        m = roads(m, say)
        write(m, say)
    if '--pictures' in sys.argv or '--sketch' in sys.argv:
        picture(m, say)


if __name__ == '__main__':
    main()
