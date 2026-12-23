"""Settlements, roads between them, and everything that lies along those."""
import functools
import json
import os

import cv2
import numpy as np

import countries as C
import places as P
import roads as W
import sites as T
import water as H
from native import fbm, reach
from relief import HALF, SEED, blur, smooth


HERE = os.path.dirname(os.path.abspath(__file__))
# What others have built on, and what therefore stays: where places lie, how roads run, whose land is whose.
LOCK, ROADS, BORDERS = (os.path.join(HERE, f) for f in ('sites.lock.json', 'roads.lock.json', 'regions.lock.png'))
AGAIN = bool(os.environ.get('WORLDGEN_RELOCK'))


def ten(a):
    return a[::2, ::2]


def locked_places():
    return list(json.load(open(LOCK)).values()) if os.path.exists(LOCK) and not AGAIN else []


def at_ten(p):
    return int((p['z'] + HALF) / 10 + .5), int((p['x'] + HALF) / 10 + .5)


def settle_all(g, w, say):
    h5, coast = w['h'].copy(), ten(g['coast'])
    d, half, level = ten(w['d']), ten(w['half']), ten(w['level'])
    still = np.maximum(ten(w['under']), ten(w['pool']) * (ten(h5) < 0.3 + pool_level(w)).astype(np.uint8))
    d_still, l_still = still_water(w, h5)
    lie = C.Lie(ten(h5), coast, d, half)
    region, cost = C.regions(lie)
    if os.path.exists(BORDERS) and not AGAIN:
        region = np.where(region > 0, cv2.imread(BORDERS, cv2.IMREAD_GRAYSCALE), 0).astype(np.uint8)
    else:
        cv2.imwrite(BORDERS, region)
    land = T.Ground(ten(h5), region, d, half, level, still, coast)
    sites, at = [], {}

    lock = json.load(open(LOCK)) if os.path.exists(LOCK) and not AGAIN else {}

    def settle(id, kind, reg, r, name, gap, score, wish=None, within=420.0, flat=1.0):
        nonlocal h5
        p = None
        if id in lock:
            # Others have built on it: it stays where it is, unless the land there has gone.
            x, z, r0 = lock[id]
            q = at_ten(dict(x=x, z=z))
            if land.still_good(q, reg):
                p, r = (x, z), r0
            else:
                say('  moved:', id)
        p = p or land.find(reg, r, gap, score, wish, within, flat)
        if not p:
            say('  no room for', id)
            return None
        q = at_ten(dict(x=p[0], z=p[1]))
        least = -1e9
        if d[q] < r + 60:
            least = float(level[q] + 1.0)
        if ten(d_still)[q] < r + 30:
            least = max(least, float(ten(l_still)[q] + 0.8))
        s = land.take(id=id, kind=kind, region=reg, x=p[0], z=p[1], yaw=0.0, r=r, name=name, least=least)
        h5 = T.level(h5, s, 5.0)
        land.h = np.ascontiguousarray(ten(h5))
        sites.append(s)
        at[id] = s
        return s

    near_water = 1.2 * np.exp(-np.maximum(d - half, 0) / 160) * np.clip(half / 3, 0.4, 1) + 0.8 * (np.exp(-np.maximum(coast, 0) / 200))
    first = [s for s in P.SETTLEMENTS if s[1] == 'capital']
    for id, kind, reg, x, z, r, name in [*first, P.GATE, *[s for s in P.SETTLEMENTS if s[1] != 'capital']]:
        settle(id, kind, reg, r, name, 300, near_water, (x, z))
    say('settlements')
    chasm = ten(g['chasm'])
    hot = np.zeros(land.h.shape, np.float32)
    dl, _ = H.paint([r for r in w['rivers'] if r['kind'] == 'lava'], land.h.shape, 10.0)
    hot += 14 * (1 - smooth(10, 60, dl))
    extra = W.costs(land.h, d, half, still, ten(d_still), coast, 0.9 * (ten(w['pool']) > 0) + 5 * chasm + hot)
    paths = W.kept(ROADS) if os.path.exists(ROADS) and not AGAIN else W.lay(land.h, extra, at, P.LINKS)
    W.keep(ROADS, paths)
    lines, bridges = W.draw(paths, h5, w['rivers'], w['d'], w['half'], w['level'], d_still, l_still)
    h5, d_road, l_road = W.cut(h5, lines, w['d'], w['half'])
    say(f"{len(lines)} roads, {sum(H.along(r['x'], r['z'])[-1] for r in lines) / 1000:.0f} km, {len(bridges)} bridges")
    land.h, road10 = ten(h5), ten(d_road)
    land.foot = on_foot(h5, d_road, l_road, w, g['coast'], at['briarvale_gate'])
    beside = lambda a, b: smooth(a * 0.5, a, road10) * (1 - smooth(b, b * 2.5, road10))
    for id, reg, x, z, name in P.DUNGEONS:
        settle(id, 'dungeon', reg, 26, name, 160, 1.0 * beside(60, 260) + (0.9 * near_water if id == 'drowned_abbey' else 0), (x, z))
    clear = smooth(8, 30, road10) - 1
    marks = Marks(lie, land, w, g, road10)
    for_camps = 1.5 * beside(50, 220) + 3 * clear + 0.5 * near_water
    for_ruins = 0.8 * beside(60, 420) + 3 * clear + 0.7 * marks.top
    for_homes = 1.6 * near_water + 0.8 * beside(80, 300) + 4 * clear
    for reg, (camps, ruins, sights) in P.NAMES.items():
        for i, (name, hint) in enumerate(sights):
            settle(f'{reg}_landmark_{i + 1}', 'landmark', reg, 14, name, 200, marks.score(hint, name if hint == 'lake' else '') + 3 * clear, None, flat=0.25)
        for i, name in enumerate(camps):
            settle(f'{reg}_camp_{i + 1}', 'camp', reg, 20, name, 230, for_camps + 0.5 * marks.dice(i))
        for i, name in enumerate(ruins):
            settle(f'{reg}_ruin_{i + 1}', 'ruin', reg, 20, name, 230, for_ruins + 0.5 * marks.dice(i + 5))
        for i in range(3 if reg in ('hollowdown', 'dawnreach', 'elderwood', 'highmarch', 'amberveldt', 'sunscar', 'jadewater', 'frostmere') else 2):
            for size in (72 - 8 * i, 52, 44):
                if settle(f'{reg}_founding' if i == 0 and reg == 'hollowdown' else f'{reg}_founding_{i + 1}', 'founding', reg, size, '', 520 if size > 50 else 380, for_homes):
                    break
    for of, name in P.HARBOURS:
        if of in at:
            s = at[of]
            far = np.hypot(land.xs - s['x'], land.zs - s['z'])
            ok = (coast > 6) & (coast < 26) & (land.h > 0.4) & (land.h < 9) & (region == P.REGIONS.index(s['region']) + 1) & (land.under == 0) & (far > s['r'] * 0.7) & (far < 750) & (lie.slope < 0.25) & (d > half + 14)
            if ok.any():
                i = int(np.argmin(np.where(ok, far + 12 * land.h, 1e9)))
                h = dict(id=f'{of}_harbour', kind='harbour', region=s['region'], x=float(land.xs.flat[i]), z=float(land.zs.flat[i]), yaw=0.0, r=12, name=name, least=1.2)
                h5 = T.level(h5, h, 5.0)
                land.h = ten(h5)
                sites.append(h)
    for i, b in enumerate(bridges):
        q = at_ten(b)
        if region[q]:
            sites.append(dict(id=f'bridge_{i + 1}', kind='bridge', region=P.REGIONS[region[q] - 1], x=b['x'], z=b['z'], yaw=b['yaw'], r=round(b['half'] + 7, 1), name='', level=b['level']))
    k = 0
    for s in W.waystones(lines):
        q = at_ten(s)
        if region[q] and d[q] > half[q] + 6 and not land.under[q]:
            k += 1
            sites.append(dict(id=f'waystone_{k}', kind='waystone', region=P.REGIONS[region[q] - 1], x=s['x'], z=s['z'], yaw=s['yaw'], r=5, name=''))
    face(sites, road10, coast)
    if not lock:
        with open(LOCK, 'w') as f:
            json.dump({s['id']: [s['x'], s['z'], s['r']] for s in sites if s['kind'] not in ('bridge', 'waystone')}, f, indent=0)
    say(len(sites), 'sites')
    built = np.zeros(land.h.shape, np.float32)
    for s in sites:
        built = np.maximum(built, 1 - smooth(s['r'] * 0.9, s['r'] * 1.4 + 10, np.hypot(land.xs - s['x'], land.zs - s['z'])))
    return dict(h=h5, region=region, cost=cost, sites=sites, roads=lines, d_road=road10, built=built)


def on_foot(h5, d_road, l_road, w, coast, gate):
    """What one can walk to from the gate, on the 10 m grid. Nothing is placed anywhere else."""
    path = d_road < 2.5
    deep = ((w['d'] < w['half']) & (w['half'] > 6.2)) | ((w['under'] > 0) & (h5 < pool_table(w)[w['under']] - 1.2)) | ((coast <= 0) & (h5 < -1.2))
    hot = np.isin(w['under'], [i + 1 for i, l in enumerate(w['lakes']) if l['kind'] == 'lava']) | ((w['fire'] > 0) & (w['d'] < w['half'] + 6))
    seen = reach(np.where(path, l_road, h5), (deep | hot) & ~path, 5.0, ((gate['x'] + HALF) / 5, (gate['z'] + HALF) / 5), 0.95)
    return cv2.erode(ten(seen), np.ones((3, 3), np.uint8)) > 0


def still_water(w, h5):
    """Metres to the nearest lake or pool, and how high it stands."""
    table = pool_table(w)
    id_ = np.where(w['under'] > 0, w['under'], np.where(h5 < table[w['pool']], w['pool'], 0))
    d, (level,) = H.paint_cells(id_ > 0, [table[id_]], 5.0)
    return d, level


def pool_table(w):
    return np.array([-99.0] + [l['level'] for l in w['lakes']], np.float32)


def pool_level(w):
    return pool_table(w)[ten(w['pool'])]


def face(sites, road10, coast):
    """Fronts look at the nearest road, harbours at the sea."""
    dz, dx = np.gradient(blur(np.minimum(road10, 900), 25, 10), 10.0)
    cz, cx = np.gradient(blur(coast, 25, 10), 10.0)
    for s in sites:
        if s['kind'] in ('bridge', 'waystone'):
            continue
        q = at_ten(s)
        ax, az = (cx, cz) if s['kind'] == 'harbour' else (dx, dz)
        s['yaw'] = float(np.arctan2(-ax[q], -az[q]))


class Marks:
    """What makes a place worth a name, as scores over the map."""

    def __init__(self, lie, land, w, g, road10):
        self.lie, self.land, self.w, self.g, self.road = lie, land, w, g, road10
        h = land.h
        self.top = np.clip((h - blur(np.maximum(h, 0), 200, 10)) / 20, -1, 1.5)
        self.seen = 0.6 * (1 - smooth(150, 700, road10))

    @functools.cache
    def dice(self, k):
        return 2 * fbm(self.land.xs, self.land.zs, SEED + 500 + k * 7, 700, 3)

    def near(self, pts, wide):
        out = np.zeros(self.land.h.shape, np.float32)
        k, n = int(wide * 2.6 / 10), out.shape[0]
        for x, z, v in pts:
            r, c = at_ten(dict(x=x, z=z))
            win = np.s_[max(0, r - k):min(n, r + k + 1), max(0, c - k):min(n, c + k + 1)]
            out[win] = np.maximum(out[win], v * np.exp(-((self.land.xs[win] - x) ** 2 + (self.land.zs[win] - z) ** 2) / wide ** 2))
        return out

    @functools.cache
    def score(self, hint, name=''):
        lie, h, w = self.lie, self.land.h, self.w
        tall = np.clip((h - blur(np.maximum(h, 0), 260, 10)) / 45, -1, 2.5)
        if hint == 'peak':
            return 6 * h / 700
        if hint in ('top', 'rim'):
            return 2.2 * tall + self.seen + (0 if hint == 'top' else 3 * h / 430)
        if hint == 'ridge':
            return 1.5 * self.top + 0.8 * self.dice(3) + self.seen
        if hint == 'falls':
            pts = []
            for r in w['rivers']:
                if r['kind'] == 'river' and len(r['x']) > 6:
                    drop = r['level'][:-2] - r['level'][2:]
                    i = int(np.argmax(drop * np.sqrt(r['half'][:-2])))
                    pts.append((r['x'][i], r['z'][i], float(drop[i] * np.sqrt(r['half'][i])) / 5))
            return 2.5 * self.near(sorted(pts, key=lambda q: -q[2])[:40], 60)
        if hint == 'meet':
            return 4 * self.near([(-1420, 60, 1)], 160)
        if hint == 'bend':
            big = [r for r in w['rivers'] if r['area'] > 8 and r['kind'] == 'river']
            return 1.5 * np.exp(-np.maximum(lie.d - lie.half, 0) / 60) * (lie.half > 9) + self.near([(r['x'][i], r['z'][i], 0.6) for r in big for i in range(10, len(r['x']) - 10, 25)], 90)
        if hint in ('lake', 'pool'):
            kinds = [i + 1 for i, l in enumerate(w['lakes']) if l['name'] == name] or [i + 1 for i, l in enumerate(w['lakes']) if l['kind'] == ('lake' if hint == 'lake' else 'swamp')]
            m = np.isin(ten(w['under']) if hint == 'lake' else ten(w['pool']) * (h < pool_level(w)), kinds)
            return 2.5 * np.exp(-cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5) * 10 / 60) + self.seen
        if hint in ('shore', 'stack'):
            return 2 * np.exp(-np.maximum(lie.coast - 25, 0) / 40) + (0.5 * tall if hint == 'stack' else 0) + 0.6 * self.dice(9)
        if hint == 'cape':
            return 2 * np.exp(-np.maximum(lie.coast - 25, 0) / 60) + 1.5 * np.abs(self.land.xs) / 5000 + 0.4 * tall
        if hint == 'chasm':
            return 3 * blur(ten(self.g['chasm']), 60, 10) + 0.5 * tall + self.seen
        if hint == 'lava':
            d, _ = H.paint([r for r in w['rivers'] if r['kind'] == 'lava'], h.shape, 10.0)
            return 3 * np.exp(-((d - 45) / 40) ** 2) + self.seen
        if hint == 'pan':
            return 3 * self.near([(3560, 3340, 1)], 260)
        if hint == 'deep':
            return 1.2 * lie.damp + 0.8 * smooth(100, 500, self.road) + 0.6 * self.dice(1)
        return 0.8 * smooth(80, 400, self.road) - 2 * lie.slope + 0.7 * self.dice(2)
