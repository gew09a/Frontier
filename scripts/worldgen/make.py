"""Makes the Aldermark: python3 scripts/worldgen/make.py [step] redoes the work from that step on (docs/worldgen.md).

Steps: grow, water, people, pack, pictures. What a step made is kept in $WORLDGEN_CACHE (/tmp/worldgen-cache).
"""
import os
import pickle
import sys
import time

import cv2
import numpy as np

import countries as C
import places as P
import relief as R
import roads as W
import sites as T
import sketch as S
import water as H
from native import CACHE
from pack import write
from relief import HALF, blur, grid, resize, smooth

STEPS = ['grow', 'water', 'people', 'pack', 'pictures']
T0 = time.time()


def say(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def grow():
    h, s = R.grown([(513, 60), (1025, 16), (2049, 2)], dict(k=0.08))
    return dict(h=h, coast=s['coast'], hard=s['hard'])


def water(g):
    h, ids = H.dig_lakes(g['h'])
    ground, base, lakes, under = H.settle(h, g['coast'], ids)
    rain = R.rain_from(ground, 2049)
    net = H.network(ground, base, lakes, under, rain, 5.0)
    rivers = H.lines(net, ground, under, 5.0)
    ground, d, level, half = H.valleys(ground, rivers, 5.0)
    say(f"{len(rivers)} rivers, {sum(H.along(r['x'], r['z'])[-1] for r in rivers) / 1000:.0f} km")
    return dict(h=ground, lakes=lakes, under=under, rivers=rivers, d=d, level=level, half=half, rain=rain, area=net['area'])


def people(g, w):
    ten = lambda a: a[::2, ::2]
    h5, coast = w['h'], g['coast']
    d, half, level, under = ten(w['d']), ten(w['half']), ten(w['level']), ten(w['under'])
    region = C.regions(ten(h5), ten(coast), d, half, 10.0)
    land = T.Ground(ten(h5), region, d, half, level, under, ten(coast))
    sites, at = [], {}

    def settle(id, kind, reg, r, name, gap, score, wish=None):
        nonlocal h5
        p = land.find(reg, r, gap, score, wish)
        if not p:
            say('  no room for', id)
            return None
        q = (int((p[1] + HALF) / 10 + .5), int((p[0] + HALF) / 10 + .5))
        s = land.take(id=id, kind=kind, region=reg, x=p[0], z=p[1], yaw=0.0, r=r, name=name, least=float(level[q] + 1.0) if d[q] < r + 60 else -1e9)
        h5 = T.level(h5, s, 5.0)
        land.h = ten(h5)
        sites.append(s)
        at[id] = s
        return s

    near_water = 1.2 * np.exp(-np.maximum(d - half, 0) / 160) + 0.8 * (np.exp(-np.maximum(ten(coast), 0) / 200))
    for id, kind, reg, x, z, r, name in [*[s for s in P.SETTLEMENTS if s[1] == 'capital'], P.GATE, *[s for s in P.SETTLEMENTS if s[1] != 'capital']]:
        settle(id, kind, reg, r, name, 300, near_water, (x, z))
    say('settlements')
    wet = np.isin(region, [P.REGIONS.index('sallowfen') + 1]).astype(np.float32)
    extra = W.costs(land.h, d, half, under, ten(coast), wet)
    paths = W.lay(land.h, extra, at, P.LINKS)
    lines, bridges = W.draw(paths, h5, w['rivers'])
    h5, d_road = W.cut(h5, lines, w['d'], w['half'])
    say(f"{len(lines)} roads, {sum(H.along(r['x'], r['z'])[-1] for r in lines) / 1000:.0f} km, {len(bridges)} bridges")
    land.h, road10 = ten(h5), ten(d_road)
    beside = lambda a, b: smooth(a * 0.5, a, road10) * (1 - smooth(b, b * 2.5, road10))
    for id, reg, x, z, name in P.DUNGEONS:
        settle(id, 'dungeon', reg, 26, name, 160, 1.0 * beside(60, 260), (x, z))
    clear = smooth(8, 30, road10) - 1
    h_tpi = np.clip((land.h - blur(land.h, 200, 10)) / 20, -1, 1.5)
    for reg, (camps, ruins, marks) in P.NAMES.items():
        for i, name in enumerate(camps):
            settle(f'{reg}_camp_{i + 1}', 'camp', reg, 20, name, 230, 1.5 * beside(50, 220) + 3 * clear + 0.5 * near_water)
        for i, name in enumerate(ruins):
            settle(f'{reg}_ruin_{i + 1}', 'ruin', reg, 20, name, 230, 0.8 * beside(60, 420) + 3 * clear + 0.7 * h_tpi)
        for i, name in enumerate(marks):
            settle(f'{reg}_landmark_{i + 1}', 'landmark', reg, 14, name, 260, 1.8 * h_tpi + 3 * clear)
        for i in range(3 if reg in ('hollowdown', 'dawnreach', 'elderwood', 'highmarch', 'amberveldt', 'sunscar', 'jadewater', 'frostmere') else 2):
            settle(f'{reg}_founding' if i == 0 and reg == 'hollowdown' else f'{reg}_founding_{i + 1}', 'founding', reg, 72 - 8 * (i % 3), '', 560, 1.6 * near_water + 0.8 * beside(80, 300) + 4 * clear)
    for i, b in enumerate(bridges):
        q = (int((b['z'] + HALF) / 10 + .5), int((b['x'] + HALF) / 10 + .5))
        if region[q]:
            sites.append(dict(id=f'bridge_{i + 1}', kind='bridge', region=P.REGIONS[region[q] - 1], x=b['x'], z=b['z'], yaw=b['yaw'], r=round(b['half'] + 7, 1), name='', level=b['level']))
    k = 0
    for s in W.waystones(lines):
        q = (int((s['z'] + HALF) / 10 + .5), int((s['x'] + HALF) / 10 + .5))
        if region[q] and d[q] > half[q] + 6 and not under[q]:
            k += 1
            sites.append(dict(id=f'waystone_{k}', kind='waystone', region=P.REGIONS[region[q] - 1], x=s['x'], z=s['z'], yaw=s['yaw'], r=5, name=''))
    # Fronts look at the nearest road.
    dz, dx = np.gradient(blur(road10, 25, 10), 10.0)
    for s in sites:
        if s['kind'] in ('bridge', 'waystone'):
            continue
        q = (int((s['z'] + HALF) / 10 + .5), int((s['x'] + HALF) / 10 + .5))
        s['yaw'] = float(np.arctan2(-dx[q], -dz[q])) if road10[q] < 900 else 0.0
    say(len(sites), 'sites')
    built = np.zeros(land.h.shape, np.float32)
    for s in sites:
        built = np.maximum(built, 1 - smooth(s['r'] * 0.9, s['r'] * 1.4 + 10, np.hypot(land.xs - s['x'], land.zs - s['z'])))
    return dict(h=h5, region=region, sites=sites, roads=lines, d_road=road10, built=built)


def pack(g, w, p):
    ten = lambda a: a[::2, ::2]
    h, coast = ten(p['h']), ten(g['coast'])
    d, half, under = ten(w['d']), ten(w['half']), ten(w['under'])
    gz, gx = np.gradient(h, 10.0)
    slope = np.hypot(gx, gz)
    soft, wet, warm = C.climate(h, p['region'], ten(w['rain']), d, half, 10.0)
    lake_d = cv2.distanceTransform((under == 0).astype(np.uint8), cv2.DIST_L2, 5) * 10
    xs, zs = grid(1025)
    volcanic = np.zeros_like(h)
    for _n, x, z, _t, reach, *_ in S.VOLCANOES:
        volcanic = np.maximum(volcanic, 1 - np.hypot(xs - x, zs - z) / reach)
    stack = C.biomes(h, slope, coast, soft, wet, warm, np.minimum(np.maximum(d - half, 0), lake_d), volcanic, 10.0)
    a, b, wa = C.top_two(stack)
    # Which standing water could be here: lakes by number, 255 the sea. A little wider than the water itself.
    standing = np.zeros(h.shape, np.uint8)
    grown = cv2.dilate(under, np.ones((5, 5), np.uint8))
    for i, l in enumerate(w['lakes']):
        m = (grown == i + 1) & ((under == i + 1) | (h > l['level'] - 0.1))
        standing[m] = i + 1
    sea = (coast <= 0) & (h < 0.2)
    standing[(cv2.dilate(sea.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) & (standing == 0)] = 255
    calm = np.clip(np.maximum(p['built'], 1 - smooth(2, 22, p['d_road'])), 0, 1)
    crag = smooth(.34, .62, slope) * smooth(3, 14, h) * 0.95
    maps = dict(crag=np.round(crag * 255), biomeA=a, biomeB=b, biomeW=wa, region=p['region'], lake=standing, calm=np.round(calm * 255))
    say('packing')
    clean = [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in s.items() if k not in ('least', 'y')} for s in p['sites']]
    write(p['h'], maps, w['rivers'], p['roads'], clean, w['lakes'], dict(biomes=C.BIOMES, regions=P.REGIONS))
    return dict(maps=maps, warm=warm, wet=wet, volcanic=volcanic)


def main():
    first = sys.argv[1] if len(sys.argv) > 1 else 'grow'
    done = {}
    for i, step in enumerate(STEPS):
        path = os.path.join(CACHE, f'{step}.pkl')
        if i < STEPS.index(first) and os.path.exists(path):
            done[step] = pickle.load(open(path, 'rb'))
            continue
        say(step)
        if step == 'pictures':
            import atlas
            atlas.all(done['grow'], done['water'], done['people'], done['pack'])
            break
        done[step] = {'grow': lambda: grow(), 'water': lambda: water(done['grow']), 'people': lambda: people(done['grow'], done['water']), 'pack': lambda: pack(done['grow'], done['water'], done['people'])}[step]()
        pickle.dump(done[step], open(path, 'wb'), protocol=4)
    say('done')


if __name__ == '__main__':
    main()
