"""Makes the Aldermark: python3 scripts/worldgen/make.py [step] redoes the work from that step on (docs/worldgen.md).

Steps: grow, shape, water, people, pack, pictures. What a step made is kept in $WORLDGEN_CACHE (/tmp/worldgen-cache).
"""
import os
import pickle
import sys
import time

import cv2
import numpy as np

import countries as C
import people as F
import places as P
import relief as R
import sculpt as X
import shape as Q
import sketch as S
import water as H
from native import CACHE, fbm, gather
from pack import read, write
from relief import HALF, SEED, blur, grid, resize, smooth

STEPS = ['grow', 'shape', 'water', 'people', 'sculpt', 'pack', 'pictures']
N = 2049
T0 = time.time()


def say(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def ten(a):
    return a[::2, ::2]


def grow(_):
    h, s = R.grown([(513, 70), (1025, 16), (N, 1)], dict(k=0.085))
    return dict(h=h, s=s)


def shaped(done):
    return Q.shape(done['grow']['h'], done['grow']['s'], N)


def water(done):
    g, bed = done['shape'], done['grow']['s']['bed']
    who = {k: v.astype(np.float32) / 255 for k, v in g['who'].items()}
    whole = lambda part, v: (lambda a: (a.__setitem__(part['win'], v), a)[1])(np.zeros((N, N), np.float32))
    share, sand = whole(g['pools'], g['pools']['share']), whole(g['desert'], 1 - g['desert']['pan']) * who['sunscar']
    ice = np.clip(who['stormcrown'] + 0.7 * who['highmarch'] + 0.8 * who['frostmere'] + 0.8 * who['skerrow'], 0, 1)
    spec = [*S.LAKES, *S.LAGOONS, *H.tarns(g['h'], ice)]
    for v, name, part, deep in S.LAVA:
        _n, x, z, _t, _r, crater, _d, _g = S.VOLCANOES[v]
        spec.append((name, x, z, 0, deep, crater * part, crater * part * 0.86, v * 1.1, 'lava'))
    h, ids = H.dig_lakes(g['h'], spec)
    hollow = (g['chasm'] > 0.3) | (sand > 0.4) | (share > 0.3)
    ground, base, lakes, under = H.settle(h, g['coast'], ids, spec, hollow)
    rain = R.rain_from(ground, N) * (1 - 0.9 * who['cinderlands']) * (1 - 0.93 * np.clip(who['sunscar'] * 1.3, 0, 1)) * (1 - 0.95 * np.clip(who['riven'] * 1.3, 0, 1))
    net = H.runoff(ground, base, lakes, under, rain, 5.0)
    # Lava first: it does not care about rain, and no brook crosses it.
    hot = np.isin(under, [i + 1 for i, l in enumerate(lakes) if l['kind'] == 'lava'])
    fire = gather(net['recv'], net['order'], hot.astype(np.float32)) * 25 / 1e6
    lava = H.lines(net, H.stems(net, (fire > 0) & ~hot & ~base, fire), ground, under, g['coast'], 5.0, 'lava', fire, lambda a: np.clip(3 + 11 * np.sqrt(a / 0.1), 4, 13))
    strong = (net['area'] > H.LEAST) & (fire <= 0) & ~((who['palewaste'] > 0.55) & (bed < 0.1)) & ~((share > 0.4) & (net['area'] < 4)) & ~((sand > 0.3) & (bed < 0.12)) & ~((who['riven'] > 0.45) & (net['area'] < 1.5))
    rivers = H.lines(net, H.spare(H.stems(net, strong), net['area'], F.locked_places(), N, 5.0), ground, under, g['coast'], 5.0)
    rivers += H.arms(rivers, share, g['coast'], ground, 5.0)
    H.christen(rivers)
    rivers += lava
    tight = smooth(0.2, 0.7, 0.8 * who['sunscar'] * smooth(0.1, 0.4, bed) * (1 - whole(g['desert'], g['desert']['pan'])) + whole(g['desert'], g['desert']['rocky']) + 0.8 * who['wyrmspine'])
    ground, d, level, half = H.valleys(ground, rivers, 5.0, 1.0, tight)
    ground = H.shores(ground, lakes, under, 5.0)
    for ramp in S.RAMPS:
        x, z, y = (np.array(c, float) for c in zip(*ramp))
        far, (lv,) = H.paint([dict(x=x, z=z, level=y)], ground.shape, 5.0, ('level',))
        ground = ground + (lv - ground) * (1 - smooth(4, 15, far))
    # The pools of the fen are lakes too, each with a level of its own.
    p, pool = g['pools'], np.zeros((N, N), np.uint8)
    names, count = np.unique(p['who'][p['share'] > 0.5], return_counts=True)
    for w, c in zip(names, count):
        if c > 300:
            m = (p['who'] == w) & (p['share'] > 0.25)
            lakes.append(dict(name='', kind='swamp', level=round(float(np.median(p['level'][m])), 2)))
            pool[p['win']][m] = len(lakes)
    # What has gathered at the bottom of the Riven's cracks.
    xs, zs = grid(N)
    for name, x, z, r, lv, kind in S.DEEPS:
        lakes.append(dict(name=name, kind=kind, level=lv))
        pool[(g['chasm'] > 0.15) & (np.hypot(xs - x, zs - z) < r) & (ground < lv + 6)] = len(lakes)
    wet = [r for r in rivers if r['kind'] == 'river']
    say(f"{len(wet)} rivers, {sum(H.along(r['x'], r['z'])[-1] for r in wet) / 1000:.0f} km; {len(lava)} of lava, {sum(H.along(r['x'], r['z'])[-1] for r in lava) / 1000:.1f} km; {len(lakes)} still waters")
    bad = [(r.get('name', ''), round(float(np.max(r['level'] - H.sample(np.maximum(ground, 0), r['x'], r['z'], 5.0))), 1)) for r in rivers]
    say('  highest above their ground:', sorted(bad, key=lambda b: -b[1])[:5])
    return dict(h=ground, lakes=lakes, under=under, pool=pool, rivers=rivers, d=d, level=level, half=half, rain=rain, area=net['area'], fire=fire)


def people(done):
    return F.settle_all(done['shape'], done['water'], say)


def sculpt(done):
    return X.anew(done, say, grows, read()[1])


def grows(done):
    """Climate and what grows in it. Returns everything `pack` writes besides heights and lines."""
    g, w, p = done['shape'], done['water'], done['people']
    h, coast, under, pool = ten(p['h']), ten(g['coast']), ten(w['under']), ten(w['pool'])
    who = {k: ten(v).astype(np.float32) / 255 for k, v in g['who'].items()}
    lie = C.Lie(h, coast, ten(w['d']), ten(w['half']))
    soft = C.reach_of(p['region'], p['cost'], lie)
    lie.region = p['region']
    wet, warm = C.climate(lie, soft, ten(w['rain']))
    whole = lambda part, v, fill=0.0: ten((lambda a: (a.__setitem__(part['win'], v), a)[1])(np.full((N, N), fill, np.float32)))
    rocky, pan = whole(g['desert'], g['desert']['rocky']), whole(g['desert'], g['desert']['pan'])
    element = dict(dice=whole(g['plates'], g['plates']['dice']), edge=whole(g['plates'], g['plates']['edge']))
    lava = lava_marks(w, lie, ten(w['under']))
    new = done['sculpt']['new']
    lava['field'] = np.maximum(lava['field'] * (1 - new['w']), np.maximum(new['young'], np.maximum(new['cold'], lava['field'] * (new['away'] < 40))) * (new['w'] > 0)) if new['w'].any() else lava['field']
    lake_d = cv2.distanceTransform(((under == 0) | np.isin(under, [i + 1 for i, l in enumerate(w['lakes']) if l['kind'] == 'lava'])).astype(np.uint8), cv2.DIST_L2, 5) * 10
    stack = C.biomes(lie, soft, wet, warm, np.minimum(np.maximum(lie.d - lie.half, 0), lake_d), lava, rocky, pan, element)
    a, b, wa = C.top_two(stack)
    # Which standing water could be here: lakes by number, 255 the sea. A little wider than the water itself.
    standing = np.zeros(h.shape, np.uint8)
    grown, new_land = cv2.dilate(under, np.ones((5, 5), np.uint8)), done['sculpt']['new']['w']
    # Where the shore has been made anew it is known to ten metres: water that reaches further would hang over what lies below the shelf.
    close = cv2.dilate(under, np.ones((3, 3), np.uint8))
    for i, l in enumerate(w['lakes']):
        standing[np.where((new_land > 0) & (l['kind'] == 'lake'), close, grown) == i + 1] = i + 1
    sea = (coast <= 0) & (h < 0.2)
    standing[(cv2.dilate(sea.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) & (standing == 0) & ((pool == 0) | (coast < 25))] = 255
    standing = np.where((standing == 0) & (pool > 0), pool, standing)
    calm = np.clip(np.maximum(p['built'], 1 - smooth(2, 22, p['d_road'])), 0, 1)
    rock = 0.95 * who['skerrow'] + who['stormcrown'] + 0.75 * who['highmarch'] + who['wyrmspine'] + who['riven'] + 0.9 * who['jadewater'] + 0.45 * who['elderwood'] + 0.6 * who['frostmere'] + 0.5 * who['gloamwood'] + 0.6 * who['cinderlands'] + 0.6 * who['palewaste'] + 0.3 * who['dawnreach'] + 0.2 * who['hollowdown'] + 0.6 * who['amberveldt'] + rocky
    crag = smooth(.36, .66, lie.slope) * (1 - smooth(0.85, 1.3, lie.slope)) * smooth(3, 14, h) * np.clip(rock, 0, 1) * 0.95
    # In a country made for walking the ground one walks on has no ledges, what is neither ground nor wall breaks into them, and a wall shows its beds.
    made = smooth(.55, .8, lie.slope) * np.where(lie.slope < 1.25, 0.95, 0.95 - 0.55 * smooth(1.25, 1.7, lie.slope)) * (1 - smooth(2.6, 3.4, lie.slope)) * smooth(2, 8, h)
    crag = crag + (made - crag) * new['w']
    maps = dict(crag=np.round(crag * 255), biomeA=a, biomeB=b, biomeW=wa, region=p['region'], lake=standing, calm=np.round(calm * 255))
    return dict(maps=maps, warm=warm, wet=wet, soft={k: (v * 255).astype(np.uint8) for k, v in soft.items()})


def pack(done):
    done = dict(done, **{k: done['sculpt'][k] for k in ('people', 'water', 'shape')})
    p, w, k = done['people'], done['water'], dict(maps=done['sculpt'].get('maps'))
    if not k['maps']:
        # Outside the countries that were made anew every map stays what it was, to the last cell.
        k, old, mine = grows(done), read()[1], done['sculpt']['new']['w'] > 0
        k['maps'] = {name: np.where(mine, m, old[name]).astype(np.uint8) for name, m in k['maps'].items()}
    for r, line in shares(k['maps']['biomeA'], p['region'], ten(p['h'])):
        say(f'  {r:12s}', line)
    say('packing')
    clean = [{q: (round(v, 3) if isinstance(v, float) else v) for q, v in s.items() if q not in ('least', 'y')} for s in p['sites']]
    write(p['h'], k['maps'], w['rivers'], p['roads'], clean, w['lakes'], dict(biomes=C.BIOMES, regions=P.REGIONS))
    return k


def shares(a, region, h):
    for i, r in enumerate(P.REGIONS):
        m = (region == i + 1) & (h > 0.5)
        n = np.bincount(a[m], minlength=len(C.BIOMES)) / m.sum()
        yield r, ' '.join(f'{C.BIOMES[j]} {n[j] * 100:.0f}' for j in np.argsort(-n) if n[j] > .015)


def lava_marks(w, lie, under):
    """Where lava has run lately, and where the wind lays the ash: to the east, thinner the further."""
    flows = [r for r in w['rivers'] if r['kind'] == 'lava']
    n1, n2 = lie.noise(240, 150), lie.noise(241, 420)
    d, _ = H.paint([dict(r, x=r['x'], z=r['z']) for r in flows], lie.h.shape, 10.0)
    hot = np.isin(under, [i + 1 for i, l in enumerate(w['lakes']) if l['kind'] == 'lava'])
    lake = cv2.distanceTransform((~hot).astype(np.uint8), cv2.DIST_L2, 5) * 10
    reach = np.clip(34 + 46 * n1 + 60 * lie.damp + 26 * n2, 9, 150)
    field = np.maximum(1 - smooth(reach, reach + 34, d), 1 - smooth(18, 60, lake + 14 * n1))
    plume = np.zeros_like(lie.h)
    for _n, x, z, top, reach, *_ in S.VOLCANOES:
        u, v = lie.xs - x, lie.zs - z - 0.16 * (lie.xs - x) + 90 * n2
        plume = np.maximum(plume, (0.35 + top / 430) * np.exp(-(v / (reach * 0.75 + 0.22 * np.maximum(u, 0))) ** 2) * np.where(u > 0, np.exp(-u / 1500), np.exp(-((u / (reach * 0.8)) ** 2))))
    return dict(field=field.astype(np.float32), plume=np.clip(plume + 0.12 * n1, 0, 1).astype(np.float32))


def main():
    first = sys.argv[1] if len(sys.argv) > 1 else 'grow'
    work = dict(grow=grow, shape=shaped, water=water, people=people, sculpt=sculpt, pack=pack)
    done = {}
    for i, step in enumerate(STEPS):
        path = os.path.join(CACHE, f'{step}.pkl')
        if i < STEPS.index(first) and os.path.exists(path):
            with open(path, 'rb') as f:
                done[step] = pickle.load(f)
            continue
        say(step)
        if step == 'pictures':
            import atlas
            atlas.all(done['shape'], done['water'], done['people'], done['pack'])
            break
        done[step] = work[step](done)
        with open(path, 'wb') as f:
            pickle.dump(done[step], f, protocol=4)
    say('done')


if __name__ == '__main__':
    main()
