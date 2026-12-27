"""What people have built in a country whose ground is new: places stand where they stood if the ground allows, roads are laid again up to the border."""
import json
import os

import cv2
import numpy as np

import places as P
import roads as W
import sites as T
import water as H
from native import fbm
from relief import HALF, SEED, blur, smooth

STEEP = 0.24  # what a road may rise; the land has room for less nearly everywhere


# Where the places of these countries have come to stand. Others build on it: a line stays until somebody deletes it.
NEW = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sites.new.json')


def cut_off(roads, w):
    """The old roads up to the border. Returns what is left, and the ends that now hang there."""
    out, gates = [], []
    for r in roads:
        i = np.clip(((r['x'] - w.x0) / 5).round().astype(int), -1, w.shape[1]), np.clip(((r['z'] - w.z0) / 5).round().astype(int), -1, w.shape[0])
        within = (i[0] >= 0) & (i[1] >= 0) & (i[0] < w.shape[1]) & (i[1] < w.shape[0])
        deep = np.full(len(r['x']), -1e3)
        deep[within] = w.inside[i[1][within], i[0][within]]
        stay = deep <= (0 if w.strict else -8.001)
        if stay.all():
            out.append(r)
            continue
        for run in np.split(np.arange(len(stay)), np.flatnonzero(np.diff(stay.astype(int))) + 1):
            if not stay[run[0]] or len(run) < (2 if w.strict else 4):
                continue
            out.append({k: (v[run] if isinstance(v, np.ndarray) else v) for k, v in r.items()})
            for e in (run[0], run[-1]):
                if 0 < e < len(stay) - 1:
                    gates.append(dict(x=float(r['x'][e]), z=float(r['z'][e]), y=float(r['level'][e]), paved=r['paved']))
    return out, gates


def anchors(roads, w):
    """Where the old roads come in over the border: there the new land has to have a way through."""
    out = []
    for r in roads:
        near = (np.abs(w.at(w.inside, r['x'], r['z'])) < 150) & (r['x'] > w.x0) & (r['x'] < w.xs[0, -1]) & (r['z'] > w.z0) & (r['z'] < w.zs[-1, 0])
        for run in np.split(np.arange(len(near)), np.flatnonzero(np.diff(near.astype(int))) + 1):
            if near[run[0]] and len(run) > 2:
                out.append((r['x'][run], r['z'][run], r['level'][run]))
    return out


def entries(roads, w):
    """A spot some way inside the border for every road that comes in: the net of places begins there."""
    out = []
    for x, z, _y in anchors(roads, w):
        deep = w.at(w.inside, x, z)
        i = int(np.argmin(np.abs(deep - 48)))
        if abs(deep[i] - 48) < 15 and all(np.hypot(x[i] - a, z[i] - b) > 90 for a, b in out):
            out.append((float(x[i]), float(z[i])))
    return out


def stand(sc, sites, h, coast, wet, say):
    """Every place on ground that carries it: where it was, or as near to that as may be."""
    w, moved = sc['w'], []
    gz, gx = np.gradient(blur(h[w.win], 8, 5), 5.0)
    steep = blur((np.hypot(gx, gz) > 0.5).astype(np.float32), 9, 5)
    # Only where one gets to on foot: not on a scrap of level ground in the rock. Large pieces hang together beyond the border, if not here.
    n, lab, stat, _c = cv2.connectedComponentsWithStats(((np.hypot(gx, gz) < 0.75) & ~wet).astype(np.uint8), connectivity=4)
    foot = np.isin(lab, 1 + np.flatnonzero(stat[1:, cv2.CC_STAT_AREA] > 1600))
    if sc.get('one'):
        # Only the piece that everything else hangs on, however large another may be.
        foot = lab == 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
    ok0 = (steep < 0.10) & (w.inside > 40) & ~wet & foot
    there = lambda x, z: foot[max(0, int((z - w.z0) / 5) - 2):int((z - w.z0) / 5) + 4, max(0, int((x - w.x0) / 5) - 2):int((x - w.x0) / 5) + 4].any()
    room = cv2.distanceTransform(ok0.astype(np.uint8), cv2.DIST_L2, 5) * 5
    taken, lock = [], json.load(open(NEW)) if os.path.exists(NEW) else {}
    order = {'town': 0, 'village': 1, 'founding': 5}
    for s in sorted(sites, key=lambda s: (s['id'] not in lock, order.get(s['kind'], 3), s['id'])):
        if s['id'] in lock and there(*lock[s['id']]):
            s['x'], s['z'] = lock[s['id']]
            taken.append(s)
            continue
        wish = sc['wishes'].get(s['id'], (s['x'], s['z']))
        i = int(np.clip(round((wish[1] - w.z0) / 5), 0, w.shape[0] - 1)), int(np.clip(round((wish[0] - w.x0) / 5), 0, w.shape[1] - 1))
        need = s['r'] * (0.95 if s['r'] > 30 else 1.25)
        mine = w.share[s['region']] > 0.5
        if s['id'] in sc['wishes'] or not (room[i] > need and sc['away'][i] > s['r'] + 14 and mine[i]):
            far = np.hypot(w.xs - wish[0], w.zs - wish[1])
            good = mine & (sc['away'] > s['r'] + 18) & (coast[w.win] > s['r'] * 0.9 + 12)
            for t in taken:
                good &= np.hypot(w.xs - t['x'], w.zs - t['z']) > t['r'] + s['r'] + 40
            if s['kind'] == 'harbour':
                good = mine & (coast[w.win] > 6) & (coast[w.win] < 30) & (h[w.win] > 0.4) & (h[w.win] < 8) & (sc['away'] > 60) & (steep < 0.3)
            for least in (need * 0.55,) if s['id'] in sc['wishes'] else (need, need * 0.8, need * 0.6, 0):
                c = good & (room > (least if s['kind'] != 'harbour' else -1)) & ((far > 1) | (least < need))
                if c.any():
                    break
            j = int(np.argmin(np.where(c, far, 1e9)))
            x, z = float(w.xs.flat[j]), float(w.zs.flat[j])
            if np.hypot(x - s['x'], z - s['z']) > 6:
                moved.append((s['id'], round(np.hypot(x - s['x'], z - s['z']))))
                s['x'], s['z'] = x, z
        taken.append(s)
    say('  moved:', ', '.join(f'{i} ({m} m)' for i, m in moved) or 'nothing')
    with open(NEW, 'w') as f:
        json.dump({**lock, **{s['id']: [s['x'], s['z']] for s in sites}}, f, indent=0)
    return [m[0] for m in moved]


# Tracks that lead to what one is meant to see, or to a door: from which settlement, and where to.
TRACKS = [('lantern_steps', 872, 2866), ('jadewater_town', -148, 3436), ('sunscar_town', 3925, 2690), ('sunscar_town', 4000, 2250), ('sunscar_town', 3085, 3180), ('lastlight', -2000, -2556), ('dimhollow', -2312, -2872), ('bonechapel', 1276, -4256)]


def lay(h, w, gates, sites, away, rock, lakeside, rivers, coast, say, seed=780, rounds=60, bank=14):
    """Roads between the ends at the border and the settlements; lava is crossed where it has gone under its crust."""
    ten = lambda a: a[::2, ::2]
    big = np.full(h.shape, 1e3, np.float32)
    big[w.win] = away
    inside = np.full(h.shape, -1e3, np.float32)
    inside[w.win] = w.inside
    h10, a10, in10 = ten(h), ten(cv2.erode(big, np.ones((3, 3), np.uint8))), ten(inside)
    d, (level, half) = H.paint(rivers, h.shape, 5.0)
    extra = W.costs(h10, ten(d), ten(half), np.zeros(h10.shape, np.uint8), np.full(h10.shape, 1e3, np.float32), ten(coast), np.zeros(h10.shape, np.float32))
    hot = [r for r in rivers if r['kind'] == 'lava']
    if hot:
        dl, _ = H.paint(hot, h.shape, 5.0)
        extra = np.where(ten(dl) < 40, 0, extra) + 5 * (1 - smooth(12, 45, a10))
    gz, gx = np.gradient(blur(h10, 9, 10), 10.0)
    extra = extra + 9 * smooth(0.28, 0.5, np.hypot(gx, gz))
    # Nobody drew it with a ruler: it goes round what is only a little in its way.
    xs, zs = np.meshgrid(np.linspace(-HALF, HALF, h10.shape[1], dtype=np.float32), np.linspace(-HALF, HALF, h10.shape[0], dtype=np.float32))
    extra = extra + 5.0 * np.clip(0.35 + 1.6 * fbm(xs, zs, SEED + seed, 140, 3), 0, 1)
    lake = np.full(h.shape, 1e3, np.float32)
    lake[w.win] = lakeside
    extra[(a10 < 0) | (ten(coast) < 14) | (ten(lake) < bank)] = 1e7
    extra[in10 < -14] = 1e7
    # Not along the border on the neighbour's ground, where nothing may be dug for it.
    abroad = in10 < (-1e4 if not w.strict else -12 if 'amberveldt' in w.on else -1)
    at = {s['id']: s for s in sites if s['kind'] in ('town', 'village')}
    # A country may lie in two pieces with a neighbour between them: nobody looks for a way where there is none.
    _n, piece = cv2.connectedComponents((extra < 1e6).astype(np.uint8), connectivity=4)
    of = lambda q: piece[int(round((q['z'] + HALF) / 10)), int(round((q['x'] + HALF) / 10))]
    links = [(a, b, c) for a, b, c in P.LINKS if a in at and b in at and (of(at[a]) == of(at[b]) or 0 in (of(at[a]), of(at[b])))]
    for i, g in enumerate(gates):
        id = f'gate{i}'
        at[id] = dict(x=g['x'], z=g['z'])
        q = int(round((g['z'] + HALF) / 10)), int(round((g['x'] + HALF) / 10))
        extra[max(0, q[0] - 3):q[0] + 4, max(0, q[1] - 3):q[1] + 4] = np.minimum(extra[max(0, q[0] - 3):q[0] + 4, max(0, q[1] - 3):q[1] + 4], 2)
        extra[abroad] = 1e7
        extra[q] = 2
        _n, piece = cv2.connectedComponents((extra < 1e6).astype(np.uint8), connectivity=4)
        homes = [k for k in at if not k.startswith('gate')]
        near = min([k for k in homes if of(at[k]) in (0, of(g))] or homes, key=lambda k: np.hypot(at[k]['x'] - g['x'], at[k]['z'] - g['z']))
        links.append((id, near, 0))
    if w.strict and not {'amberveldt', 'jadewater'} & set(w.on):
        # Past a door and not through it. (Those two were finished before.)
        for t in sites:
            if t['kind'] not in ('town', 'village', 'founding', 'harbour'):
                extra = extra + 14 * (np.hypot(xs - t['x'], zs - t['z']) < t['r'] + 9)
    for name, x, z in TRACKS:
        if name in at and inside[int(round((z + HALF) / 5)), int(round((x + HALF) / 5))] > 0:
            at[f'sight{len(at)}'] = dict(x=x, z=z)
            links.append((f'sight{len(at) - 1}', name, 0))
    paths = W.lay(h10, extra, at, links)
    still = np.full(h.shape, 1e3, np.float32)
    lines, bridges = W.draw(paths, h, rivers, d, half, level, still, still * 0, steepest=STEEP, wide=w.strict)
    for l, p in zip(lines, paths):
        for e, name in ((0, p['ends'][0]), (-1, p['ends'][1])):
            if name and name.startswith('gate'):
                g = gates[int(name[4:])]
                l['x'][e], l['z'][e], l['level'][e] = g['x'], g['z'], g['y']
                fixed = np.zeros(len(l['x']), bool)
                fixed[[0, -1]] = True
                l['level'] = W.limit(l['level'], H.along(l['x'], l['z']), STEEP, fixed, rounds)
    edge = np.full(h.shape, -1e3, np.float32)
    edge[w.win] = rock
    homes = [(q['x'], q['z'], q['r']) for q in sites if q['kind'] in ('town', 'village', 'camp', 'harbour')]
    for i, l in enumerate(lines):
        s = H.along(l['x'], l['z'])
        near = np.min([np.hypot(l['x'] - x, l['z'] - z) - r for x, z, r in homes], 0)
        tight = H.sample(edge, l['x'], l['z'], 5.0)
        k = 1 + 0.55 * fbm(s, np.full(len(s), i * 4.7), SEED + 781, 60, 2) + 0.30 * (1 - smooth(0, 70, near)) - 0.18 * smooth(-16, -8, tight)
        l['half'] = np.where(l['flag'] == 2, l['half'], l['half'] * np.clip(H.ease(k, 1.5), 0.75, 1.5))
        l['dug'] = 1
    return lines, bridges


def crowded(lines, old):
    """Points of new roads that have another leg, of their own or of any other road, beside them and much higher or lower."""
    cols = lambda ls: [np.concatenate([l[k] for l in ls]) if ls else np.zeros(0) for k in ('x', 'z', 'level')]
    x, z, y = cols(lines)
    X, Z, Y = cols([*lines, *[l for l in old if l['x'].min() < x.max() + 50 and l['x'].max() > x.min() - 50 and l['z'].min() < z.max() + 50 and l['z'].max() > z.min() - 50]])
    bad = 0
    for i in range(0, len(x), 256):
        near = np.hypot(x[i:i + 256, None] - X[None], z[i:i + 256, None] - Z[None]) < 17
        bad += int((near & (np.abs(y[i:i + 256, None] - Y[None]) > 5.5)).any(1).sum())
    return bad


def dig(h, lines, d_river, half_river):
    """A road takes from the hill on one side and gives to the other, no more than it needs."""
    d, (level, half) = H.paint(lines, h.shape, 5.0)
    high = np.abs(h - level)
    k = 1 - smooth(half + 1.2, half + 2.5 + np.minimum(2.6 * high, 13.5), d)
    return (h + (level - h) * k * smooth(0, 5, d_river - half_river)).astype(np.float32)


def waystones(sites, lines, w):
    """They keep their names and go to the nearest road there is now."""
    for s in sites:
        i = int(round((s['z'] - w.z0) / 5)), int(round((s['x'] - w.x0) / 5))
        if s['kind'] != 'waystone' or not (0 <= i[0] < w.shape[0] and 0 <= i[1] < w.shape[1]) or w.inside[i] < (0 if w.strict else -8):
            continue
        best = min(((float(np.min(np.hypot(l['x'][2:-2] - s['x'], l['z'][2:-2] - s['z']))), k) for k, l in enumerate(lines) if len(l['x']) > 6), default=None)
        if best is None:
            continue
        l = lines[best[1]]
        q = 2 + int(np.argmin(np.hypot(l['x'][2:-2] - s['x'], l['z'][2:-2] - s['z'])))
        dx, dz = l['x'][q + 1] - l['x'][q - 1], l['z'][q + 1] - l['z'][q - 1]
        m = np.hypot(dx, dz)
        s.update(x=float(l['x'][q] - dz / m * (l['half'][q] + 3.2)), z=float(l['z'][q] + dx / m * (l['half'][q] + 3.2)), yaw=float(np.arctan2(dz / m, -dx / m)))
