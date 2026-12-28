"""Silkfall: a ravine in the hills of the Elderwood that a river has eaten out of the limestone (numbers in holes/silkfall.json)."""
import cv2
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator

import water as H
from holes import CELL, Part, dense, numbers, raised, weathered
from relief import smooth


def cut(h, water, roads, say, _still=None):
    n = numbers('silkfall')
    every = [q for o in n['rims'] for q in o['rim']]
    w = Part(h, [q[:2] for q in every] + [q[:2] for q in n['fall']['river']])
    # Brooks and the road keep the ground they lie on.
    spare = np.ones(w.xs.shape)
    for l in roads:
        if np.hypot(l['x'] + 2950, l['z'] + 850).min() < 600:
            spare *= smooth(9, 24, w.line(np.c_[l['x'], l['z']])[0])

    # What the hill lacks: by the door and to the south of it the new Elderwood lies lower than the hill the plan was laid into.
    for o in n['rims'][:1]:
        raised(w, o['rim'], 72.8 + 26, 60, spare)
    # The crag, the piece broken out of the rim, the drop under the balcony: heights by their maker's points.
    for what, o in n['shapes'].items():
        p = np.array(o['points'])
        e = w.inside(o['outline'])
        near, line = NearestNDInterpolator(p[:, :2], p[:, 2]), LinearNDInterpolator(p[:, :2], p[:, 2])
        t = line(w.xs, w.zs)
        t = np.where(np.isnan(t), near(w.xs, w.zs), t)
        if what == 'crag':
            # A wall towards the terraces; behind it the hill comes up to it gently.
            back = np.maximum(-e, 0)
            t = cv2.GaussianBlur(t, (0, 0), 1.3)
            w.h = np.maximum(w.h, np.where(back < 90, t - (0.55 + 0.2 * w.noise(1, 60)) * back, -99))
        else:
            w.h = np.where(e > -1, np.minimum(w.h, t), w.h)
        if what == 'drop':
            # Under the balcony the valley is open: away from the crag one walks up out of it.
            away = w.inside(n['shapes']['crag']['outline']) < 0
            w.h = np.where(away & (e < 0) & (e > -60), np.minimum(w.h, p[:, 2].min() + 0.8 + (0.4 + 0.1 * w.noise(9, 25)) * -e), w.h)

    # Roofs of the caves: as much rock as they need over them.
    for o in n['roofs']:
        e = w.inside(o['p'])
        w.h = np.maximum(w.h, o['over'] + 0.4 * w.noise(2, 18) - 0.35 * np.maximum(-e, 0) - 99 * (e < -70))

    # The river comes out from under the ridge, by a cut in the rock, and goes over the edge.
    f = n['fall']
    lip, bend, back, ridge = [np.array(q) for q in f['river']]
    head = back + (ridge - back) * 0.45
    run = [(*head, f['lip'] + 1.6, 4.5), (*back, f['lip'] + 1.0, 6.5), (*bend, f['lip'] + 0.3, 8.5), (*lip, f['lip'], f['width'] / 2)]
    d, (lv, half), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(run))
    shore = d - half
    wall = lv + 0.5 + 0.10 * np.maximum(shore, 0) + (2.0 + 0.8 * w.noise(3, 24)) * np.maximum(shore - 3 - 3 * np.clip(w.noise(4, 30), 0, 1), 0)
    w.h = np.where(shore < 40, np.minimum(w.h, wall), w.h)
    w.h = np.where((shore < 9) & (w.h < lv + 0.4), lv + 0.4, w.h)

    # The openings, down to the floors of the plan. The wall stands outside their outline, so that no metre of floor is lost.
    e = np.max([np.minimum(w.inside(o['rim']), -np.max([w.inside(q) for q in o['stays']], 0) if o['stays'] else 1e9) for o in n['rims']], 0)
    way = np.array([(np.r_[a, b]) for l in n['ways'] for a, b in zip(l, l[1:])])
    t = np.clip(((w.xs[..., None] - way[:, 0]) * (way[:, 3] - way[:, 0]) + (w.zs[..., None] - way[:, 1]) * (way[:, 4] - way[:, 1])) / (np.hypot(way[:, 3] - way[:, 0], way[:, 4] - way[:, 1]) ** 2 + 1e-9), 0, 1)
    off = np.hypot(w.xs[..., None] - way[:, 0] - t * (way[:, 3] - way[:, 0]), w.zs[..., None] - way[:, 1] - t * (way[:, 4] - way[:, 1]))
    j = off.argmin(-1)[..., None]
    along = np.take_along_axis(way[:, 2] + t * (way[:, 5] - way[:, 2]), j, -1)[..., 0]
    floor, best = np.full(w.xs.shape, float(n['bottom'])), np.full(w.xs.shape, -4.0)
    for q in n['floors']:
        d = w.inside(q['p'])
        lies = np.clip(along, min(q['a'], q['b']), max(q['a'], q['b']))
        if 'steps' in q:
            s = q['steps']
            up = np.clip(s['base'] + s['x'] * (w.xs - s['at'][0]) + s['z'] * (w.zs - s['at'][1]), 0, s['most'])
            # From one terrace to the next in a third of its width: a sharp edge would be a saw on a map of five metres.
            lies = q['a'] + s['rise'] * (np.floor(up) + smooth(0.66, 1, up % 1))
        # Inside two of them the higher one, beside all of them the nearest.
        m = (d > best) & (best < 0) | (d >= 0) & (lies > floor)
        floor, best = np.where(m, lies, floor), np.maximum(best, d)
    for q in n['spurs']:
        floor = np.where((best < 0) & (w.inside(q['p']) > -1), q['top'] - 1.5 + 1.8 * w.noise(5, 12), floor)
    # What belongs to no floor and is no abyss stays rock: pillars between two ways.
    free = np.maximum(best, w.inside(n['void']))
    for q in n['spurs']:
        free = np.maximum(free, w.inside(q['p']))
    open_ = (e > -2.4) & (free > -2.6)
    # A single cell of rock would stand there as a needle.
    kept = np.any([w.inside(q) > -2 for o in n['rims'] for q in o['stays']], 0)
    m, lab, stat, _c = cv2.connectedComponentsWithStats((~open_).astype(np.uint8), connectivity=4)
    open_ |= (stat[lab, cv2.CC_STAT_AREA] < 5) & ~kept
    for q in (q for o in n['rims'] for q in o['stays']):
        w.h = np.where(w.inside(q) > -3, np.minimum(w.h, np.mean([y for _x, _z, y in q]) + 1.5 * w.noise(8, 10)), w.h)
    w.h = np.where(open_, floor, w.h)
    # Along the edge no cell stands up alone or in a blade: the hill beside it, outside, says how high it may be.
    near = cv2.dilate(open_.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    land, hold = (~open_).astype(np.float64), near & ~open_ & ~kept
    ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)).astype(np.float64)
    ring[2, 2] = 0
    for _i in range(12):
        beside = cv2.filter2D(w.h * land, -1, ring) / np.maximum(cv2.filter2D(land, -1, ring), 1)
        w.h = np.where(hold, np.minimum(w.h, beside + 1.6), w.h)
    # Two shafts to the sky over the caves.
    for o in n['roofs']:
        if o['shaft']:
            x, z, r, foot = o['shaft']
            w.h = np.where(np.hypot(w.xs - x, w.zs - z) < r + 1.5 * w.noise(6, 9), np.minimum(w.h, foot), w.h)

    # Before the door one stands level, and nobody strolls in beside it: along the ravine the rock is nowhere lower than nine metres over its floor.
    door = n['door']
    dx, dz, sn, cs = w.xs - door['x'], w.zs - door['z'], np.sin(door['yaw']), np.cos(door['yaw'])
    d, ahead, aside = np.hypot(dx, dz), dx * sn + dz * cs, np.abs(dx * cs - dz * sn)
    w.h = np.where(~open_ & (ahead > -4), w.h + (door['y'] - w.h) * (1 - smooth(door['r'] + 2, door['r'] + 34, d)) * spare, w.h)
    p = dense(n['rims'][0]['rim'])
    q = np.hypot(w.xs[..., None] - p[:, 0], w.zs[..., None] - p[:, 1])
    foot = np.where(open_, floor, -99)
    foot = np.max([foot[np.clip(((p[:, 1] + b - w.zs[0, 0]) / CELL).round().astype(int), 0, foot.shape[0] - 1), np.clip(((p[:, 0] + a - w.xs[0, 0]) / CELL).round().astype(int), 0, foot.shape[1] - 1)]
                   for a in (-5, 0, 5) for b in (-5, 0, 5)], 0)
    bank = foot[q.argmin(-1)] + 9.5 + 2.5 * w.noise(7, 20) - 0.5 * np.maximum(q.min(-1) - 6, 0) - 2.2 * np.maximum(ahead - 1, 0)
    w.h = np.where(~open_ & ~((aside < 7.6) & (d < 30) & (ahead > -8)) & (q.min(-1) < 40), np.maximum(w.h, np.minimum(bank, w.h + 12)), w.h)

    w.h = weathered(w, open_ | (shore < 3))
    # The brook that crossed the terraces springs further down now, where the hill ends; above there its old bed lies dry.
    rivers = []
    for r in water:
        i = np.flatnonzero(np.hypot(r['x'] + 2830, r['z'] + 1080) < 320)
        if len(i) and np.max([cv2.pointPolygonTest(np.float32([q[:2] for q in o['rim']]).reshape(-1, 1, 2), (float(x), float(z)), True) for o in n['rims'] for x, z in zip(r['x'][i], r['z'][i])]) > 0:
            rims = np.array([q[:2] for q in every])
            far = np.min(np.hypot(r['x'][:, None] - rims[:, 0], r['z'][:, None] - rims[:, 1]), 1)
            k = max(int(np.flatnonzero(far < 26).max()) + 1, 0)
            say(f"  a brook begins {H.along(r['x'], r['z'])[k]:.0f} m further down, at {r['x'][k]:.0f}, {r['z'][k]:.0f}")
            r = {q: (v[k:].copy() if isinstance(v, np.ndarray) and v.ndim and len(v) == len(r['x']) else v) for q, v in r.items()}
        rivers.append(r)
    # Below the fall it runs through the ravine and into the rock.
    deep = [(*q, y) for q, y in zip(*foot_way(n))]
    x, z, lv = [np.array(v, float) for v in zip(*deep)]
    # Its last point above stands on the rock, a few steps from the edge.
    run[-1] = (*(lip + (bend - lip) / np.hypot(*(bend - lip)) * 10), *run[-1][2:])
    top = [np.interp(np.arange(0, 1.001, 1 / 24), np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(run)[:, :2], axis=0).T))] / np.hypot(*np.diff(np.array(run)[:, :2], axis=0).T).sum(), np.array(run)[:, i]) for i in range(4)]
    x, z, lv, half = np.r_[top[0], x], np.r_[top[1], z], np.r_[top[2], lv], np.r_[top[3], np.linspace(6, 2.6, len(x))]
    rivers.append(dict(x=x, z=z, level=np.minimum.accumulate(lv), half=half, kind='river', name='', head='spring', mouth='sink'))
    ring = lambda x, z, r: [[round(x + r * np.sin(a), 1), round(z + r * np.cos(a), 1)] for a in np.arange(10) * np.pi / 5]
    rim = [[[a, b] for a, b, _y in o['rim']] for o in n['rims']] + [ring(*o['shaft'][:3]) for o in n['roofs'] if o['shaft']]
    return w.back(h), rivers, dict(rim=rim, bare='scree', open=[], view=dict(n['view'], kind='downs'))


def foot_way(n):
    """The way of the water on the floor of the ravine: from the foot of the fall to where the rock takes it, round both spurs."""
    f, w = n['fall'], n['ways']
    (ax, az), (bx, bz) = f['line']
    out = np.array([-(bz - az), bx - ax]) / np.hypot(bx - ax, bz - az)
    lip = np.array(f['river'][0])
    side = out if np.hypot(*(lip + out * 40 - np.array(f['sinks'][:2]))) < np.hypot(*(lip - out * 40 - np.array(f['sinks'][:2]))) else -out
    pts = np.array([lip + side * 7, lip + side * 26, *[q[:2] for q in reversed(w[4][:2])], *[q[:2] for q in reversed(w[3][:-1])][:3], f['sinks'][:2]], float)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    t = np.arange(0, s[-1], 6.0)
    xy = np.c_[H.ease(np.interp(t, s, pts[:, 0]), 2), H.ease(np.interp(t, s, pts[:, 1]), 2)]
    return [tuple(q) for q in xy], np.linspace(f['foot'] - 0.6, f['sinks'][2] - 0.2, len(t)).tolist()
