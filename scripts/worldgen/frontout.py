"""What the land of the second world becomes: what grows where, where the fixed things of a place stand, and the files the game reads (packages/shared/assets/frontline/land.*,
packages/shared/src/frontline/laid.ts); and a picture of it from above."""
import json
import os

import cv2
import numpy as np

import farshore as S
import frontplan as P
import pack
import water as H
from frontbase import CELL, N, SEED, X0, Z0, at, box, far_from, lobed, w, xs, zs
from frontplan import ALL_WILDS, COUNTRIES, HOME, LANDS, MARKS, NODES
from native import fbm
from relief import blur, smooth

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, CACHE = os.path.join(HERE, '..', '..', 'packages', 'shared'), os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache')
NAMES = json.load(open(os.path.join(HERE, 'frontline.names.json')))

BIOMES = ['meadow', 'oldgrowth', 'beach', 'seacliff', 'heath', 'alpine', 'scree', 'tundra', 'snowpeak', 'steppe', 'savanna', 'badlands', 'ashland', 'stormrock', 'conifer', 'marsh', 'blight', 'broadleaf']


def climate(m):
    """What grows where, out of height, water, wind and what the ground is made of, and not out of whose country it is: the first go of 29 December.

    The wind comes from the sea in the west, and what it carries falls where it has to climb: woods on the seaward side, grass in the lee, and the high east is dry.
    Every hundred metres are colder; over the tree line it is meadow, then moor, then stone. The fire mountain has buried what lies round it, and most of what lies
    behind it in the wind. By the rivers it is always green. A country has a say in it only as people have who live there: they burn the plains for their herds."""
    h, inland, who = m['h'], m['inland'], m['who']
    soft = blur(h, 45, CELL)
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep, lie = np.hypot(gx, gz), blur(h, 70, CELL) - h
    n1, n2, n3 = w.noise(410, 210, 4), w.noise(411, 60, 3), w.noise(412, 320, 3)
    # Rain, along the wind, column by column from the west.
    wide, rain, q = blur(np.maximum(h, 0), 90, CELL), np.zeros(h.shape, np.float32), np.full(h.shape[0], 1.0, np.float32)
    for i in range(1, h.shape[1]):
        up, sea = np.maximum(wide[:, i] - wide[:, i - 1], 0), h[:, i] <= 0
        falls = q * np.minimum(0.0011 * CELL / 5 + 0.021 * up, 0.2)
        rain[:, i] = falls
        q = np.where(sea, np.minimum(1, q + 0.004 * CELL), q - falls)
    rain = blur(rain, 120, CELL); rain = rain / np.percentile(rain[h > 1], 88)
    water = far_from(m['wet'])
    moist = np.clip(0.62 * np.clip(rain, 0, 1.3) + 0.42 * smooth(130, 14, water) + 0.3 * smooth(2, 9, lie) - 0.22 * smooth(2, 9, -lie) + 0.10 * n1 + 0.07 * n2, 0, 1.4)
    # The fire mountain, and its ash to leeward.
    dx, dz = xs + 800, zs + 1020
    ash = np.maximum(np.exp(-np.hypot(dx, dz) / 260), 0.95 * np.exp(-np.abs(dz - 0.42 * dx - 60) / 210) * smooth(-120, 60, dx) * smooth(1050, 260, dx)) + 0.05 * n1
    line = 158 + 11 * n1 + 6 * n2
    cold, high = smooth(-46, 4, soft - line), smooth(line.min(), 1, np.zeros_like(h)) * 0 + smooth(-6, 16, soft - line)
    is_ = {c: cv2.GaussianBlur((who == i + 1).astype(np.float32), (0, 0), 9) for i, c in enumerate(COUNTRIES)}
    burnt = np.clip(is_['f_longgrass'] + 0.6 * is_['f_drums'] + 0.5 * is_['f_seat'], 0, 1)
    wood = smooth(0.30, 0.50, moist - 0.16 * burnt + 0.10 * n3) * (1 - high) * (1 - smooth(0.3, 0.55, ash))
    warm = smooth(92, 48, soft)
    share = {b: np.zeros(h.shape, np.float32) for b in BIOMES}
    share['broadleaf'] = 1.15 * wood * warm * (1 - is_['f_strand'])
    share['conifer'] = 1.15 * wood * np.maximum(1 - warm, is_['f_strand']) * (1 - 0.45 * cold)
    share['oldgrowth'] = 1.5 * wood * smooth(0.72, 0.95, moist + 0.32 * is_['f_underbough']) * (1 - cold)
    open_ = 1 - wood
    share['meadow'] = open_ * (1 - high) * (0.95 * smooth(0.26, 0.46, moist) + 0.6 * smooth(80, 20, water)) * smooth(84, 44, soft)
    share['steppe'] = open_ * (1 - high) * 0.9 * smooth(0.46, 0.22, moist) * (1 - 0.45 * smooth(70, 130, soft))
    share['downs' if 'downs' in BIOMES else 'steppe'] += 0
    share['heath'] = open_ * (1 - 0.6 * high) * (0.62 * smooth(24, 60, soft) * smooth(0.2, 0.42, moist) + 0.55 * smooth(3, 12, -lie) + 0.8 * smooth(0.16, 0.3, ash) * smooth(0.62, 0.36, ash))
    share['alpine'] = (high * (0.35 + smooth(0.28, 0.5, moist)) + 0.85 * open_ * (1 - high) * smooth(72, 118, soft) * smooth(0.12, 0.34, moist)) * smooth(196, 176, soft)
    share['tundra'] = high * (0.45 + 0.6 * smooth(0.5, 0.25, moist)) * smooth(line.min() + 4, line.max() + 14, soft)
    share['marsh'] = 1.6 * smooth(11, 6, soft) * smooth(0.12, 0.03, blur(steep, 30, CELL)) * smooth(120, 260, inland + 260 * is_['f_fen']) * smooth(0.45, 0.7, moist) * (0.3 + is_['f_fen'])
    share['seacliff'] = 1.5 * smooth(85, 25, inland) * smooth(10, 22, h)
    share['ashland'] = 1.6 * smooth(0.42, 0.62, ash); share['badlands'] = 0.9 * smooth(0.3, 0.44, ash) * smooth(0.72, 0.5, ash) * (0.4 + smooth(-0.1, 0.25, n2))
    share['blight'] = 0.9 * is_['f_seat'] * smooth(0.14, 0.34, n3); share['stormrock'] = 0.7 * is_['f_seat'] * smooth(188, 206, soft)
    # Walls are rock, of one sort in one place: dark by the fire mountain, grey in the hills, pale along the southern sea.
    wall, fire, south = smooth(0.75, 1.15, steep), smooth(1100, 700, np.hypot(dx, dz)), smooth(700, 1100, zs)
    for v in share.values():
        v *= 1 - 0.85 * wall
    share['badlands'] += 1.6 * wall * fire; share['scree'] += 1.6 * wall * (1 - fire) * (1 - south); share['seacliff'] += 1.6 * wall * south * (1 - fire)
    top = smooth(250, 330, h + 40 * n1)
    for v in share.values():
        v *= 1 - top
    share['snowpeak'] += 1.5 * top; share['scree'] += 1.1 * smooth(196, 262, h + 10 * n2) * (1 - top) * (zs < -1100)
    sand = smooth(34, 12, inland) * smooth(6, 2.4, h)
    for v in share.values():
        v *= 1 - sand
    share['beach'] += 2 * sand
    stack = np.maximum(np.stack([share[b] for b in BIOMES]), 0) + 1e-6
    order = np.argsort(-stack, 0)[:2]
    a, b = order[0].astype(np.uint8), order[1].astype(np.uint8)
    wa, wb = np.take_along_axis(stack, order[:1], 0)[0], np.take_along_axis(stack, order[1:], 0)[0]
    share_a = np.clip(np.round(255 * wa / np.maximum(wa + wb, 1e-6)), 128, 255)
    crag = np.clip(255 * (0.75 * wall + 0.5 * smooth(150, 260, h) * smooth(0.3, 0.7, steep)), 0, 255)
    return a, b, share_a, crag, steep


def grown(m):
    """Two biomes and their shares for every spot, by country, height, water and chance."""
    h, inland, who = m['h'], m['inland'], m['who']
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep, lie = np.hypot(gx, gz), blur(h, 60, CELL) - h
    share = {b: np.zeros(h.shape, np.float32) for b in BIOMES}
    n1, n2, n3 = w.noise(410, 210, 4), w.noise(411, 90, 3), w.noise(412, 320, 3)
    is_ = {c: cv2.GaussianBlur((who == i + 1).astype(np.float32), (0, 0), 3.2) for i, c in enumerate(COUNTRIES)}
    for c, kinds in P.GROWS.items():
        for biome, much, by in kinds:
            f = much * is_[c] * (1 + by.get('sway', 0) * n1 + by.get('fine', 0) * n2)
            for word, of in (('patches', n3), ('spots', n1), ('low', h), ('shore', inland)):
                if word in by:
                    f = f * smooth(*by[word], of)
            share[biome] += f * (smooth(1, 5, lie) if by.get('wet') else 1)
    # Whatever the country: walls are rock, high tops snow, the sea's edge sand, and beside standing water it is green and wet.
    wall = smooth(0.75, 1.15, steep)
    damp = smooth(30, 4, far_from((m['lake'] > 0) & np.isin(m['lake'], [i + 1 for i, l in enumerate(m['lakes']) if l['kind'] != 'lava']))) * smooth(0.5, 0.2, steep)
    share['marsh'] += 0.9 * damp
    hot = smooth(70, 12, far_from(np.isin(m['lake'], [i + 1 for i, l in enumerate(m['lakes']) if l['kind'] == 'lava'])))
    share['ashland'] += 1.4 * hot
    for v in share.values():
        v *= 1 - 0.85 * wall
    for c, r in P.ROCKS.items():
        share[r] += 1.6 * wall * is_[c]
    high = smooth(250, 330, h + 40 * n1)
    for v in share.values():
        v *= 1 - high
    share['snowpeak'] += 1.5 * high
    share['scree'] += 1.1 * smooth(190, 270, h) * (1 - high) * (1 - smooth(-0.1, 0.3, n1)) * (zs < -1100)
    sand = smooth(34, 12, inland) * smooth(6, 2.4, h)
    for v in share.values():
        v *= 1 - sand
    share['beach'] += 2 * sand
    stack = np.maximum(np.stack([share[b] for b in BIOMES]), 0)
    order = np.argsort(-stack, 0)[:2]
    a, b = order[0].astype(np.uint8), order[1].astype(np.uint8)
    wa, wb = np.take_along_axis(stack, order[:1], 0)[0], np.take_along_axis(stack, order[1:], 0)[0]
    # A stroke of its own for the first of the two: no tie anywhere.
    share_a = np.clip(np.round(255 * wa / np.maximum(wa + wb, 1e-6)), 128, 255)
    crag = np.clip(255 * (0.75 * wall + 0.5 * smooth(150, 260, h) * smooth(0.3, 0.7, steep)), 0, 255)
    return a, b, share_a, crag, steep


# ---------------------------------------------------------------- what stands where at a node

# What is built at a node: metres along the front and deep. Rounds are free ground: the banner's, and the captain's camp.
SIZES = dict(yard=(24, 16), palisade=(16, 6), barracks=(14, 10), workshop=(12, 10), shrine=(9, 9), board=(6, 5))
ROUNDS = dict(banner=12.0, captain=11.0)
KINDS = ('barracks', 'workshop', 'palisade', 'shrine', 'board')


def outline(x, z, yaw, wide, deep, more=0.0):
    """Corners of a thing that looks along `yaw`: its front lies that way."""
    f, r = np.array([np.sin(yaw), np.cos(yaw)]), np.array([np.cos(yaw), -np.sin(yaw)])
    a, b = wide / 2 + more, deep / 2 + more
    return np.array([np.array([x, z]) + u * a * r + v * b * f for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], np.float32)


def round_(x, z, r):
    t = np.arange(12) * np.pi / 6
    return np.stack([x + r * np.sin(t), z + r * np.cos(t)], 1).astype(np.float32)


def places(m):
    """Banner, captain, yard and plots: on level dry ground, off the road, and never in each other's way. The yard lies with its long side to the road."""
    laid = {}
    rx, rz, rh = [np.concatenate([r[k] for r in m['roads']]) for k in ('x', 'z', 'half')]
    # A point every metre and a half is near enough.
    fine = [H.resample([r['x'], r['z'], r['half']], 1.5) for r in m['roads']]
    rx, rz, rh = [np.concatenate([f[k] for f in fine]) for k in range(3)]
    wetness = far_from(m['wet'] | (m['inland'] < 8))
    for q, (id_, x, z, y, yaw, lobes) in enumerate(NODES):
        near = np.hypot(rx - x, rz - z) < 150
        X, Z, R = rx[near], rz[near], rh[near]
        road = lambda px, pz: (np.hypot(X[None] - np.atleast_1d(px)[:, None], Z[None] - np.atleast_1d(pz)[:, None]) - R[None]).min(1)
        nearest = lambda px, pz: int(np.argmin(np.hypot(X - px, Z - pz)))
        win, d_ = lobed(x, z, lobes, 300 + q)
        within = np.full(xs.shape, -1e3, np.float32)
        within[win] = -d_
        cx, cz = np.mean([l[0] for l in lobes]) + x, np.mean([l[1] for l in lobes]) + z
        g = np.arange(-78, 79, 3.0)
        gx, gz = [v.ravel() for v in np.meshgrid(g + cx, g + cz)]
        good = (at(within, gx, gz) > 3) & (at(wetness, gx, gz) > 14)
        gx, gz = gx[good], gz[good]
        away_, front = road(gx, gz), np.array([np.sin(np.radians(yaw)), np.cos(np.radians(yaw))])
        ahead = (gx - cx) * front[0] + (gz - cz) * front[1]
        middle = np.hypot(gx - cx, gz - cz)
        dice = fbm(gx, gz, SEED + 500 + q, 30, 2)
        built, out = [round_(x - 62, z - 18, 16) if id_ == HOME[0] else round_(*m['marks'][id_][:2], MARKS[id_][0])], {}

        def put(what, cost, clear, face):
            for i in np.argsort(cost):
                if clear and away_[i] < clear:
                    continue
                px, pz = float(gx[i]), float(gz[i])
                if what in ROUNDS:
                    poly_, big, a = round_(px, pz, ROUNDS[what]), round_(px, pz, ROUNDS[what] + 1.5), np.arctan2(face[0] - px, face[1] - pz)
                else:
                    if what == 'yard':
                        k = nearest(px, pz)
                        a = np.arctan2(X[k] - px, Z[k] - pz)
                    elif what == 'palisade':
                        a = np.radians(yaw)
                    else:
                        a = np.arctan2(face[0] - px, face[1] - pz)
                    poly_, big = outline(px, pz, a, *SIZES[what]), outline(px, pz, a, *SIZES[what], 1.5)
                e = np.concatenate([np.linspace(big[k], big[(k + 1) % len(big)], 8, endpoint=False) for k in range(len(big))])
                y_ = at(m['h'], np.r_[e[:, 0], 0.5 * (e[:, 0] + px)], np.r_[e[:, 1], 0.5 * (e[:, 1] + pz)])
                if road(e[:, 0], e[:, 1]).min() < 0.4 or at(within, e[:, 0], e[:, 1]).min() < -1 or np.ptp(y_) > 1.1:
                    continue
                if any(cv2.intersectConvexConvex(big, o)[0] > 0 for o in built):
                    continue
                built.append(big)
                out[what] = (round(px, 1), round(pz, 1), round(float(a), 2))
                return
            raise AssertionError((id_, what))

        if id_ == HOME[0]:
            out = {k: (round(x + v[0], 1), round(z + v[1], 1), v[2]) for k, v in S.CAMP.items()}
        else:
            put('yard', np.abs(away_ - 9.5) * 2 + 0.25 * np.hypot(gx - x, gz - z) + 3 * dice, 8.5, None)
            put('banner', middle + 4 * dice, 12.5, (x, z))
            put('captain', 0.6 * ahead + 0.25 * middle + 4 * dice, 12, (x, z))
            b = out['banner'][:2]
            put('palisade', -0.8 * ahead + np.abs(away_ - 9) + 2 * dice, 6, None)
            for k, what in enumerate(('barracks', 'workshop', 'shrine', 'board')):
                put(what, 0.4 * np.abs(np.hypot(gx - b[0], gz - b[1]) - 27) + 0.35 * np.hypot(gx - x, gz - z) + 7 * fbm(gx, gz, SEED + 520 + 9 * q + k, 34, 2), 4, b)
        camps = []
        for k, (px, pz) in enumerate(m['outside'].get(id_, [])):
            camps.append((round(px, 1), round(pz, 1), round(float(np.arctan2(X[nearest(px, pz)] - px, Z[nearest(px, pz)] - pz)), 2), 14))
        reach = max([np.hypot(px - x, pz - z) + 14 for px, pz, *_ in camps] + [np.hypot(dx, dz) + r for dx, dz, r in lobes])
        mark = m['marks'].get(id_, (x - 62, z - 18, 1.4))
        reach = max(reach, np.hypot(mark[0] - x, mark[1] - z) + MARKS.get(id_, (16,))[0])
        laid[id_] = dict(x=x, z=z, y=y, ground=lobes, mark=mark, r=round(float(reach)), yaw=round(float(np.radians(yaw)), 2), banner=out['banner'], captain=out['captain'], yard=out['yard'], plots=[(k, *out[k], *SIZES[k]) for k in KINDS], camps=camps)
    return laid


# ---------------------------------------------------------------- the files

def write(m, say):
    h, who = m['h'], m['who']
    a, b, wa, crag, steep = (climate if os.environ.get('CLIMATE') else grown)(m)
    m.update(a=a, steep=steep)
    laid = m['laid'] = places(m)
    say('places')
    H5, oc, or_ = np.full((2049, 2049), -34.0, np.float32), int((X0 + 5120) / CELL), int((Z0 + 5120) / CELL)
    # Far off the sea floor is everywhere the same; round the window it runs out to it.
    out = np.minimum.reduce([xs - X0, xs[0, -1] - xs, zs - Z0, zs[-1, 0] - zs])
    H5[or_:or_ + N, oc:oc + N] = h + (-34 - h) * smooth(120, 0, out)

    def big(q, fill):
        A = np.full((1025, 1025), fill, np.uint8)
        A[or_ // 2:or_ // 2 + N // 2 + 1, oc // 2:oc // 2 + N // 2 + 1] = q[::2, ::2]
        return A

    sea = cv2.dilate(((m['inland'] < 110) & (h < np.where(m['inland'] < 45, 1.6, -0.2))).astype(np.uint8), np.ones((5, 5), np.uint8)) * (m['lake'] == 0) > 0
    sand = BIOMES.index('beach')
    maps = dict(crag=big(crag, 0), biomeA=big(a, sand), biomeB=big(b, sand), biomeW=big(wa, 255), region=big(np.where(m['inland'] > -30, who, 0), 0), lake=big(np.where(sea, 255, m['lake']), 255), calm=big(np.clip(235 * m['calm'], 0, 255), 0))
    sites = []
    region = lambda x, z: COUNTRIES[int(who[int(round((z - Z0) / CELL)), int(round((x - X0) / CELL))]) - 1]
    for id_, x, z, y, yaw, lobes in NODES:
        # Nothing grows on the level ground of a node.
        cx, cz = np.mean([l[0] for l in lobes]) + x, np.mean([l[1] for l in lobes]) + z
        sites.append(dict(id=id_, kind='camp', region=region(x, z), x=round(float(cx), 1), z=round(float(cz), 1), yaw=round(float(np.radians(yaw)), 3), r=round(float(max(np.hypot(l[0] + x - cx, l[1] + z - cz) + l[2] for l in lobes))), name=NAMES[id_]))
    for c in m['cross']:
        if c['bridge']:
            sites.append(dict(id=f'f_bridge_{len(sites)}', kind='bridge', region=region(c['x'], c['z']), x=round(c['x'], 1), z=round(c['z'], 1), yaw=round(c['yaw'], 3), r=round(c['reach'], 1), level=round(c['deck'], 2)))
    pack.OUT = os.path.join(OUT, 'assets', 'frontline')
    pack.write(H5, maps, m['rivers'], m['roads'], sites, m['lakes'], dict(biomes=BIOMES, regions=COUNTRIES))
    write_ts(laid, m)
    feet = m['feet']
    np.savez_compressed(os.path.join(CACHE, 'frontline.npz'), h=h, who=who, a=a, steep=steep, inland=m['inland'], feet=feet, lake=m['lake'], core=m['core'])
    for r in m['ways']:
        lv = at(h, r['x'], r['z'])
        s = np.abs(np.diff(lv)) / np.maximum(np.diff(H.along(r['x'], r['z'])), 0.1)
        over = np.min([np.hypot(r['x'][1:] - c['x'], r['z'][1:] - c['z']) - c['reach'] for c in m['cross'] if c['bridge']], 0)
        ok = at(feet.astype(np.float32), r['x'], r['z'])[1:][over > 4].min() > 0.2
        print(f"  {r['ends'][0]:>12} - {r['ends'][1]:<12} {r['long']:5.0f} m, steepest {s[over > 0].max():.2f}{'' if ok else ', NOT ALL REACHED'}{'' if 640 < r['long'] < 1260 else '  <-- how long'}")
    for id_, l in m['outside'].items():
        for x, z in l:
            if at(feet.astype(np.float32), x, z) < 0.9:
                print('  NOT REACHED:', id_, x, z)
            if id_ in ALL_WILDS and np.hypot(x - ALL_WILDS[id_][0], z - ALL_WILDS[id_][1]) > 120:
                print(f'  {id_} lies {np.hypot(x - ALL_WILDS[id_][0], z - ALL_WILDS[id_][1]):.0f} m from where it was drawn')
    for c in m['cross']:
        print(f"  {'bridge' if c['bridge'] else 'ford'} at ({c['x']:.0f}, {c['z']:.0f}), {c['deck'] - c['level']:.1f} m over the water, {2 * c['reach']:.0f} m long")
    land = m['inland'] > 8
    walk_, there = land & feet, zs > -1300
    print(f"  land south of the mountains {(land & there).sum() * 25 / 1e6:.2f} km2, reached on foot {(walk_ & there).sum() * 25 / 1e6:.2f} km2; all lands {walk_.sum() * 25 / 1e6:.2f}; between walkable and wall (0.6 to 1.2): {100 * ((steep > 0.6) & (steep < 1.2) & land & there).sum() / (land & there).sum():.1f} %")


def narrows(m):
    out = []
    for n in m['narrows']:
        id_, a, b, way = n['id'], np.round(n['a'], 1).tolist(), np.round(n['b'], 1).tolist(), n['way']
        l = np.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = (b[1] - a[1]) / l * 45, -(b[0] - a[0]) / l * 45
        side = [COUNTRIES[int(np.bincount([int(m['who'][int(round((a[1] + (b[1] - a[1]) * t + k * nz - Z0) / CELL)), int(round((a[0] + (b[0] - a[0]) * t + k * nx - X0) / CELL))]) for t in (0.3, 0.5, 0.7)]).argmax()) - 1] for k in (1, -1)]
        out.append(f"  {{ id: '{id_}', a: [{a[0]}, {a[1]}], b: [{b[0]}, {b[1]}], between: ['{side[0]}', '{side[1]}']" + (f", way: ['{way[0]}', '{way[1]}']" if way else '') + ' },')
    return out


def write_ts(laid, m):
    """packages/shared/src/frontline/laid.ts: what plan.ts gives names to."""
    j = lambda v: json.dumps(v, separators=(', ', ': ')).replace('"', "'")
    head = "/** Made by scripts/worldgen/frontline.py together with the land: do not edit. Metres on the map; the third number of a spot is which way it looks. */\n"
    rows = [f"  {k}: {{ x: {v['x']}, z: {v['z']}, y: {v['y']}, r: {v['r']}, yaw: {v['yaw']}, mark: {j(v['mark'])}, banner: {j(v['banner'])}, captain: {j(v['captain'])}, yard: {j(v['yard'])},\n    ground: {j(v['ground'])},\n    plots: {j(v['plots'])}, camps: {j(v['camps'])} }}," for k, v in laid.items()]
    pts = lambda q: [(round(float(x), 1), round(float(z), 1)) for x, z in zip(q['x'], q['z'])]
    rows2 = [f"  {{ a: '{q['ends'][0]}', b: '{q['ends'][1]}', long: {round(q['long'])}, paved: {'true' if q['paved'] else 'false'}, points: {json.dumps(pts(q), separators=(',', ':'))} }}," for q in m['ways']]
    spots = {k: (*[round(v, 1) for v in m['outside'][k][0]], v[2], *([round(m['yaws'][k], 2)] if k in m['yaws'] else [])) for k, v in ALL_WILDS.items()}
    posts = [f"  {{ x: {q['x']}, z: {q['z']}, yaw: {q['yaw']}, r: 26, near: '{q['near']}'" + (f", way: ['{q['way'][0]}', '{q['way'][1]}']" if q['way'] else '') + " }," for q in m['pickets']]
    text = (head + "import type { PlotKind } from './types.ts';\n\ntype Spot = readonly [x: number, z: number, yaw: number];\nexport interface Laid {\n  x: number; z: number; y: number; r: number; yaw: number; mark: Spot; banner: Spot; captain: Spot; yard: Spot;\n  /** Level ground: lobes that run into each other, from the middle of the place. */ ground: readonly (readonly [dx: number, dz: number, r: number])[];\n  plots: readonly (readonly [kind: PlotKind, x: number, z: number, yaw: number, w: number, d: number])[]; camps: readonly (readonly [x: number, z: number, yaw: number, r: number])[];\n}\n"
            + "export const LAID = {\n" + "\n".join(rows) + "\n} as const satisfies Record<string, Laid>;\n\n"
            + "export interface LaidWay { a: keyof typeof LAID; b: keyof typeof LAID; long: number; paved: boolean; points: readonly (readonly [x: number, z: number])[] }\nexport const LAID_WAYS: readonly LaidWay[] = [\n" + "\n".join(rows2) + "\n];\n\n"
            + "/** Which places each land has, in the order of the numbers of its nodes. A way whose ends lie in two of them is a gate. */\nexport const LAID_LANDS = { " + ", ".join(f"{l}: {j(ids)}" for l, ids in LANDS.items()) + " } as const satisfies Record<string, readonly (keyof typeof LAID)[]>;\n\n"
            + "/** Guards between the places: whose they are, and beside which road, or on a hill. */\nexport interface LaidPicket { x: number; z: number; yaw: number; r: number; near: keyof typeof LAID; way?: readonly [keyof typeof LAID, keyof typeof LAID] }\nexport const LAID_PICKETS: readonly LaidPicket[] = [\n" + "\n".join(posts) + "\n];\n\n"
            + "/** Where the border between two countries is open: a line across the gap from rock to rock, and the road that goes through it. Beside it nobody gets into the next country on foot. */\nexport interface LaidNarrow { id: string; a: readonly [x: number, z: number]; b: readonly [x: number, z: number]; way?: readonly [keyof typeof LAID, keyof typeof LAID]; between: readonly [country: string, country: string] }\nexport const LAID_NARROWS: readonly LaidNarrow[] = [\n" + "\n".join(narrows(m)) + "\n];\n\n"
            + "/** Level ground before the doors of the halls, by the hall. */\nexport const LAID_DOORS = { " + ", ".join(f"{k}: {{ x: {v[0]}, z: {v[1]}, yaw: {v[2]} }}" for k, v in m['doors'].items()) + " } as const;\n\n"
            + "/** Where a road goes over water on trunks or stone: its middle, and how far it reaches to either side. */\nexport const LAID_BRIDGES: readonly (readonly [x: number, z: number, reach: number])[] = " + json.dumps([[round(c['x'], 1), round(c['z'], 1), round(c['reach'], 1)] for c in m['cross'] if c['bridge']]) + ";\n\n"
            + "/** Middle, metres of level ground round it, and for the mouth of a cave which way it looks. */\nexport const LAID_SPOTS = {\n" + "\n".join(f"  {k}: {j(p)}," for k, p in spots.items()) + "\n} as const satisfies Record<string, readonly [x: number, z: number, r: number, yaw?: number]>;\n")
    with open(os.path.join(OUT, 'src', 'frontline', 'laid.ts'), 'w') as f:
        f.write(text)


# ---------------------------------------------------------------- a look at it

def picture(m, say):
    from atlas import COLOUR
    h, scale = m['h'], 1.7
    a = m['a'] if 'a' in m else grown(m)[0]
    rgb = np.array([COLOUR[b] for b in BIOMES], np.float32)[:, ::-1][a]
    gz, gx = np.gradient(h, CELL)
    light = np.clip(0.75 + 0.55 * (-gx * 0.6 - gz * 0.6) / np.sqrt(1 + gx * gx + gz * gz), 0.25, 1.35)
    wall = smooth(0.8, 1.2, np.hypot(gx, gz))[..., None]
    rgb = (rgb * (1 - 0.6 * wall) + np.array((92, 96, 104)) * 0.6 * wall) * light[..., None]
    sea = (h < 0) & (m['lake'] == 0)
    rgb[sea] = np.array((120, 88, 52)) * np.clip(1 + h[sea] / 60, 0.5, 1)[..., None]
    for i, l in enumerate(m['lakes']):
        rgb[(m['lake'] == i + 1) & (h < l['level'])] = dict(lava=(30, 90, 240), swamp=(96, 112, 78)).get(l['kind'], (150, 110, 60))
    whole = '--all' in os.sys.argv
    c = np.s_[(0 if whole else 380):1200, 60:1240]
    im = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8)[c], None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    q = lambda x, z: (int(((x - X0) / CELL - c[1].start) * scale), int(((z - Z0) / CELL - c[0].start) * scale))
    def word(text, x, z, size, col=(255, 255, 255)):
        for k, t in (((0, 0, 0), 4), (col, 1)):
            cv2.putText(im, text, (q(x, z)[0] - int(len(text) * 9 * size), q(x, z)[1]), cv2.FONT_HERSHEY_SIMPLEX, size, k, t, cv2.LINE_AA)
    # Borders of the countries.
    edge = (cv2.dilate(m['who'], np.ones((3, 3))) != cv2.erode(m['who'], np.ones((3, 3)))) & (m['inland'] > 8) & (h < 300)
    e = cv2.resize(edge.astype(np.uint8)[c], None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST) > 0
    im[e] = im[e] // 2 + 60
    for r in m['rivers']:
        for i in range(len(r['x']) - 1):
            cv2.line(im, q(r['x'][i], r['z'][i]), q(r['x'][i + 1], r['z'][i + 1]), (190, 140, 70), max(1, int(r['half'][i] * 0.6)), cv2.LINE_AA)
    for id_, x, z, _y, _yaw, lobes in NODES:
        for dx, dz, r in lobes:
            cv2.circle(im, q(x + dx, z + dz), int(r / CELL * scale), (200, 200, 200), 1, cv2.LINE_AA)
    for r in m.get('roads', []):
        cv2.polylines(im, [np.array([q(x, z) for x, z in zip(r['x'], r['z'])], np.int32)], False, (60, 80, 110) if not r['paved'] else (170, 185, 200), 3, cv2.LINE_AA)
    if 'roads' not in m:
        for l in P.LINKS:
            cv2.polylines(im, [np.array([q(*p) for p in [P.PLACE[l[0]][1:3], *P.VIA.get(l, []), P.PLACE[l[1]][1:3]]], np.int32)], False, (60, 80, 200), 1, cv2.LINE_AA)
    for k in P.PLACE:
        for x, z in m['outside'].get(k, []):
            cv2.circle(im, q(x, z), 4, (30, 30, 200), -1, cv2.LINE_AA)
    for n in P.NARROWS:
        cv2.line(im, q(*n[1]), q(*n[2]), (0, 0, 0), 5, cv2.LINE_AA)
        cv2.line(im, q(*n[1]), q(*n[2]), (255, 60, 255), 2, cv2.LINE_AA)
    for p in m.get('pickets', []):
        cv2.circle(im, q(p['x'], p['z']), 6, (0, 140, 255), -1, cv2.LINE_AA)
        cv2.circle(im, q(p['x'], p['z']), 6, (0, 0, 0), 1, cv2.LINE_AA)
    for k in ALL_WILDS:
        x, z = m['outside'][k][0]
        col = dict(den=(80, 220, 255), cave=(255, 160, 255), ruin=(255, 255, 160), rift=(90, 90, 255)).get(k.split('_')[0], (0, 255, 0))
        cv2.drawMarker(im, q(x, z), (0, 0, 0), cv2.MARKER_DIAMOND, 11, 3, cv2.LINE_AA)
        cv2.drawMarker(im, q(x, z), col, cv2.MARKER_DIAMOND, 10, 2, cv2.LINE_AA)
        word(k, x, z - 28, 0.36, col)
    for c_ in COUNTRIES:
        hs = [(x, z) for n, x, z in P.HEARTS if n == c_]
        if c_ != 'f_larder' or whole:
            word(S.CALLED.get(c_, c_).upper(), np.mean([p[0] for p in hs]), np.mean([p[1] for p in hs]) + 90, 0.5, (190, 235, 255))
    for i, (k, x, z, *_r) in enumerate(NODES):
        if whole or z > -1700:
            word(f'{i} {NAMES[k]}' + (f' ({S.SIZE_OF[k]})' if k in S.SIZE_OF else ''), x, z - 14, 0.52)
    y = im.shape[0]
    cv2.putText(im, '1 km', (24, y - 26), cv2.FONT_HERSHEY_SIMPLEX, .6, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.line(im, (24, y - 16), (24 + int(1000 / CELL * scale), y - 16), (255, 255, 255), 2)
    to = os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/portal')
    cv2.imwrite(os.path.join(to, 'land-map.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 88])
    say('picture')
