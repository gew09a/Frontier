"""The gentle countries: the land stays what nature has made of it. What is neither ground nor rock becomes one or the other where it lies,
lakes get bays, rivers get beds, and on the empty stretches stands what belongs to the country (forms.py)."""
import json
import os

import cv2
import numpy as np

import backs as U
import beds as B
import figures as G
import forms as M
import ice as I2
import resettle as R
import rift as K
import water as H
from native import flood
from relief import blur, smooth

CELL = 5.0
# Ground that has to stay as it is to the centimetre: a cave lies under it, and the gate everybody comes through.
KEPT = [(-3865, 2370, 170), (-3250, 1450, 120)]


# What stands and lies in the countries where people play already, as x and z.
HELD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'held.json')
# Halfway along a stretch that would be too long: a shelf where one can stand, camp and choose.
SHELVES = [(2010, -1130, 60), (1330, 1290, 50), (-2060, -2350, 56), (-2992, -2880, 58), (1570, 950, 58), (690, 2240, 58), (1330, 2640, 60), (1335, 4480, 54), (-3500, -1030, 58), (4380, 3700, 60), (4400, 3990, 58), (1228, 1830, 58), (1262, 2080, 58), (1100, 2540, 58), (1600, 1330, 125), (1262, 1860, 60), (1850, -190, 60), (3190, 0, 60), (828, -4366, 46), (1074, -4536, 58), (-2540, -4500, 60), (460, -4462, 60)]
# One country's own, which the others do not even keep clear of: whoever is finished stays as he is.
OWN = {'palewaste': [(596, -3806, 52)]}


def shelf(w, h, x, z, r):
    d = np.hypot(w.xs - x, w.zs - z)
    y = float(np.median(h[d < r]))
    out = np.maximum(d + 40 * np.clip(w.noise(153, 70, 3), -0.4, 0.4) * smooth(10, 50, d) - r, 0)
    room = 1.2 + 0.30 * out + 1.7 * np.maximum(out - 45, 0)
    return np.where(d < r + 110, np.clip(h, y - room, y + room), h).astype(np.float32)


def swallow(w, r, h, seed):
    """Where a river ends far from any other water it goes into the ground: a hollow with a lip of rock, and a pool at the bottom of it."""
    x, z, s = r['x'], r['z'], H.along(r['x'], r['z'])
    j = max(0, len(x) - 6)
    a = np.arctan2(x[-1] - x[j], z[-1] - z[j])
    dx, dz = w.xs - x[-1], w.zs - z[-1]
    ahead, across = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    near = np.hypot(dx, dz) < 130
    level = float(r['level'][-1]) - 5
    bowl = np.hypot((ahead + 22) * 0.55, across * 1.1) * (1 + 1.0 * np.maximum(w.noise(83 + seed % 5, 52, 3), -0.45)) - 13
    # Open to where the water comes from, rock at the far end.
    rise = np.where(ahead < -10, 0.33, 2.6) * np.maximum(bowl, 0)
    h = np.where(near, np.minimum(h, level - 0.8 + rise), h).astype(np.float32)
    k = smooth(0, 46, s[-1] - s)
    lv = np.minimum.accumulate(level + (r['level'] - level) * k)
    half = np.maximum(r['half'], 13 * (1 - smooth(8, 30, s[-1] - s)))
    more = {q: np.maximum(r[q], half + 1) for q in ('bedL', 'bedR') if q in r}
    return dict(r, level=lv, half=half, mouth='sink', **more), h


def plain(w, h, lines, wet, coast, keep, taken):
    """Two marks of the first drawing go: the steps that ran off sideways from every fall of a river, and in the steppe and by the Hest the round heaps."""
    if {'amberveldt', 'jadewater', 'sunscar'} & set(w.on) or keep:
        steppe = 'amberveldt' in w.on
        under = blur(cv2.morphologyEx(h.astype(np.float32), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37) if 'jadewater' in w.on else (23, 23))), 16, CELL)
        over = np.where(wet, 0, h - under)
        n, lab, stat, _c = cv2.connectedComponentsWithStats((over > 2.5).astype(np.uint8), connectivity=4)
        high = np.zeros(n, np.float32)
        np.maximum.at(high, lab.ravel(), over.ravel().astype(np.float32))
        # A heap goes whole or not at all. In the desert the dunes stay: only what is taller than they are goes.
        gone = (high > (19 if 'sunscar' in w.on else 12 if keep else 4)) & (high < (24 if steppe else 110)) & (stat[:, cv2.CC_STAT_AREA] < (1300 if 'jadewater' in w.on else 900))
        gone[0] = False
        gone[np.unique(lab[taken])] = False
        k = blur(cv2.dilate(gone[lab].astype(np.float32), np.ones((5, 5), np.uint8)), 7, CELL)
        k = k * smooth(20, 70, w.inside) * smooth(40, 110, coast) * (1 - smooth(*((0.12, 0.26) if steppe else (0.3, 0.5)), U.slope(blur(under, 45, CELL))))
        h = np.where(wet, h, h - np.maximum(h - under, 0) * np.clip(1.3 * k, 0, 1))
    even = np.zeros(w.shape, np.float32)
    for r in lines:
        near = (r['x'] > w.x0) & (r['x'] < w.xs[0, -1]) & (r['z'] > w.z0) & (r['z'] < w.zs[-1, 0])
        if r['kind'] != 'river' or near.sum() < 6:
            continue
        k = np.flatnonzero(near)
        a, b = k[0], k[-1] + 1
        s = H.along(r['x'], r['z'])
        steep = smooth(0.012, 0.035, H.ease(np.maximum(-np.gradient(r['level'], s), 0), 6))
        win, d, (f, hw) = w.path(r['x'][a:b], r['z'][a:b], [steep[a:b], r['half'][a:b]], 260)
        even[win] = np.maximum(even[win], f * smooth(3, 16, d - hw) * (1 - smooth(150, 250, d)))
    even = blur(even, 10, CELL) * smooth(0, 60, w.inside) * (0.5 if keep else 1)
    return np.where(wet, h, h + (blur(h, 24, CELL) - h) * even).astype(np.float32)


def ends(w, lines, standing, lakes):
    """Says of every line whether it begins or ends in a lake."""
    kind = np.isin(standing, [i + 1 for i, l in enumerate(lakes) if l['kind'] in ('lake', 'swamp')])
    near = cv2.dilate(kind.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
    inside = lambda x, z: w.x0 < x < w.xs[0, -1] and w.z0 < z < w.zs[-1, 0]
    for r in lines:
        if r['kind'] == 'river' and r.get('shaped'):
            for e, key in ((0, 'head'), (-1, 'mouth')):
                if inside(r['x'][e], r['z'][e]) and w.at(near, [r['x'][e]], [r['z'][e]])[0] > 0.5:
                    r[key] = 'lake'


def hold_on(w, sites, h, wet):
    """Whoever stands on ground that still carries him stays where he is."""
    lock = json.load(open(R.NEW)) if os.path.exists(R.NEW) else {}
    s = U.slope(blur(h[w.win], 6, CELL))
    _n, lab, stat, _c = cv2.connectedComponentsWithStats((U.slope(h[w.win]) < 0.74).astype(np.uint8), connectivity=4)
    foot = lab == 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
    for t in sites:
        d = np.hypot(w.xs - t['x'], w.zs - t['z'])
        under = d < t['r'] + 5
        if t['id'] not in lock and not wet[under].any() and (s[under] > 0.55).mean() < 0.1 and foot[under].mean() > 0.6:
            lock[t['id']] = [t['x'], t['z']]
    with open(R.NEW, 'w') as f:
        json.dump(lock, f, indent=0)


def things(w):
    """Metres to the nearest thing somebody has put down here (held.json): camps, people, finds, what a quest asks for."""
    all_ = json.load(open(HELD))
    free = np.ones(w.shape, np.uint8)
    for on in w.on:
        for x, z in all_.get(on, []):
            i = int(round((z - w.z0) / CELL)), int(round((x - w.x0) / CELL))
            if 0 <= i[0] < w.shape[0] and 0 <= i[1] < w.shape[1]:
                free[i] = 0
    return cv2.distanceTransform(free, cv2.DIST_L2, 5) * CELL if not free.all() else np.full(w.shape, 1e3, np.float32)


def fords(p, w, keep):
    """Where a road that stays goes through a river or over it."""
    out = []
    for l in p['roads']:
        there = (l['x'] > w.x0) & (l['x'] < w.xs[0, -1]) & (l['z'] > w.z0) & (l['z'] < w.zs[-1, 0]) & (np.asarray(l.get('flag', np.zeros(len(l['x'])))) > 0)
        if there.any():
            x, z = l['x'][there], l['z'][there]
            some = np.ones(len(x), bool) if keep else w.at(w.inside, x, z) < 60
            out += [(a, b, 0) for a, b in zip(x[some], z[some])]
    if keep:
        # What lies on a bank goes on lying there, dry.
        held = json.load(open(HELD))
        out += [(x, z, 0) for on in w.on for x, z in held.get(on, [])]
    return out + [(t['x'], t['z'], t['r']) for t in p['sites'] if keep and t['kind'] in ('town', 'village', 'capital', 'harbour', 'dungeon', 'bridge')]


def land(done, w, say, style, pairs, wishes):
    """The same as `sculpt` gives back, for countries of this kind."""
    import sculpt as X
    p, q, g = done['people'], done['water'], done['shape']
    W, keep = w.win, bool(style['keep'])
    for x, z, r in KEPT:
        if 'hollowdown' in w.on:
            w.w = np.minimum(w.w, smooth(r, r + 60, np.hypot(w.xs - x, w.zs - z)))
    old, coast = p['h'][W].astype(np.float32), g['coast'][W]
    sites = [dict(s) for s in p['sites'] if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    solid = [s for s in sites if s['kind'] != 'landmark' or keep]
    sea = (coast <= 0) & (old <= 0.3)
    standing, bluff = q['under'][W], np.zeros(w.shape, np.float32)
    # Roads and houses are laid anew: begin with the ground as it was before them.
    h = old if keep else q['h'][W] + (old - q['h'][W]) * (1 - smooth(-10, 110, w.inside))
    if not keep:
        h, standing, bluff = I2.tarns(w, h, standing, q['lakes'], q['rivers'], solid, X.roll, say)
        h, standing, more = I2.shores(w, h, standing, q['lakes'], q['rivers'], solid, say)
        bluff = np.maximum(bluff, more)
    water = np.isin(standing, [i + 1 for i, l in enumerate(q['lakes']) if l['kind'] == 'lake'])
    lakeside = cv2.distanceTransform((~water).astype(np.uint8), cv2.DIST_L2, 5) * CELL if water.any() else np.full(w.shape, 1e3, np.float32)
    lines = q['rivers']
    if style['swing'] > 0:
        free = smooth(40, 130, w.inside) * smooth(24, 95, lakeside) * smooth(20, 90, coast)
        for t in sites:
            free = free * smooth(t['r'] + 22, t['r'] + 95, np.hypot(w.xs - t['x'], w.zs - t['z']))
        lines, h = B.swing(w, lines, h, np.full(w.shape, style['swing'], np.float32), free)
    table = np.full(w.shape, -1e3, np.float32)
    if water.any():
        # A lake's shore: a few steps or a wide strand, and only behind that may the hill begin.
        _d, (table,) = H.paint_cells(water, [np.array([0.0] + [l['level'] for l in q['lakes']], np.float32)[standing]], CELL)
        wide = 7 + 52 * np.clip(0.35 + 1.6 * w.noise(64, 120, 3), 0, 1) * (1 - 0.9 * bluff)
        upper = table + 0.7 + 0.10 * lakeside + 2.6 * np.maximum(lakeside - wide, 0)
        lower = table + 0.7 - 0.25 * np.maximum(lakeside - 16, 0) - 1.6 * np.maximum(lakeside - 50, 0)
        k = (w.w > 0.4) & ~water & ~sea & (lakeside < 160)
        h = np.where(k, np.clip(h, lower, upper), h).astype(np.float32)
    there = things(w) if keep else np.full(w.shape, 1e3, np.float32)
    near = np.minimum(there - 9, np.min([np.hypot(w.xs - t['x'], w.zs - t['z']) - t['r'] - 40 for t in sites], 0)) if keep else there
    h = plain(w, h, lines, water | sea, coast, keep, near < 0)
    if 'palewaste' in w.on:
        h = np.where(water | sea, h, G.gum(w, h))
    if 'sunscar' in w.on:
        h = np.where(water | sea, h, G.table(w, h))
    none = np.full(w.shape, -1e3, np.float32)
    brooks = lines if keep else B.worth(w, lines, sites)
    before = h.copy()
    streams, h, faces, streamside = B.rivers(w, brooks, h, none, sea, sites, fords(p, w, keep), keep, blur(cv2.dilate(water.astype(np.float32), np.ones((9, 9), np.uint8)), 6, CELL))
    h = np.where(water, before, h)
    ends(w, streams, standing, q['lakes'])
    for i, r in enumerate(streams):
        if r['kind'] == 'river' and r.get('shaped') and r['mouth'] == 'sink' and w.at(w.w, [r['x'][-1]], [r['z'][-1]])[0] > 0.6 and r is not lines[i if i < len(lines) else -1]:
            streams[i], h = swallow(w, r, h, i)
            say(f"  {r.get('name') or 'a brook'} goes into the ground at {r['x'][-1]:.0f}, {r['z'][-1]:.0f}")
    streams = B.joined(w, streams)
    still = sea | (w.w <= 0) | water
    hold = still | (streamside < 5) | (lakeside < 9)
    if keep:
        # The pools of the fen are what they are, and so is every step of a road.
        hold = hold | (w.ten(p['d_road']) < 1.5) | (q['pool'][W] > 0) | ((there < 7) & (U.slope(h) < 0.6))
        for t in sites:
            hold = hold | (np.hypot(w.xs - t['x'], w.zs - t['z']) * (1 + 0.45 * np.maximum(w.noise(154, 60, 3), -0.35)) < t['r'] + 6)
    shelves = [*SHELVES, *(o for on in w.on for o in OWN.get(on, []))]
    calm, fray = np.zeros(w.shape, np.float32), np.maximum(w.noise(154, 60, 3), -0.35)
    for x, z, r in shelves:
        if w.x0 < x < w.xs[0, -1] and w.z0 < z < w.zs[-1, 0] and w.at(w.w, [x], [z])[0] > 0.9:
            h = np.where(hold, h, shelf(w, h, x, z, r))
            say(f'  a shelf at {x}, {z}')
            calm = np.maximum(calm, 1 - smooth(r, r + 16, np.hypot(w.xs - x, w.zs - z) * (1 + 0.8 * fray)))
    for t in solid:
        calm = np.maximum(calm, 1 - smooth(t['r'] + 4, t['r'] + 26, np.hypot(w.xs - t['x'], w.zs - t['z']) * (1 + 0.8 * fray)))
    h, low, wall = M.crisp(w, h, hold, calm)
    h = M.crumbs(h, hold)
    # Springs come out of the foot of a low face.
    rock = faces > 0
    inland = cv2.distanceTransform(rock.astype(np.uint8), cv2.DIST_L2, 5) * CELL
    h = np.where(rock & ~hold, h + np.minimum(2.5 * inland, style['spring'] * np.clip(0.8 + 1.4 * w.noise(67, 40, 3), 0.3, 1.6)), h).astype(np.float32)
    links = []
    if not keep or style['stands']:
        clear = M.empty(w, h, still, sites, links, streamside, lakeside, coast)
        if keep:
            clear = np.minimum(clear, np.minimum(there - 12, w.ten(p['d_road']) - 9))
        for x, z, _y in R.anchors(p['roads'], w):
            _w, d, _v = w.path(x, z, [], 200)
            clear[_w] = np.minimum(clear[_w], d - 14)
        for x, z, r in shelves:
            clear = np.minimum(clear, np.hypot(w.xs - x, w.zs - z) - r)
        if 'amberveldt' in w.on:
            clear = np.minimum(clear, np.hypot(w.xs - G.LION[1], w.zs - G.LION[2]) - 165)
        if 'palewaste' in w.on:
            clear = np.minimum(clear, np.hypot(w.xs - G.TEETH[0], w.zs - G.TEETH[1]) - 330)
        for on in w.on:
            area = float(((w.share[on] > 0.5) & (w.inside > 0) & ~still).sum()) * 25e-6
            h, faces, _made = M.stand(w, h, faces, np.where((w.share[on] > 0.5) & (w.foot < 0.45), clear, -1e3), still, on, area, say)
        if (w.foot > 0.45).any():
            clear = M.empty(w, h, still, sites, links, streamside, lakeside, coast)
            for x, z, r in shelves:
                clear = np.minimum(clear, np.hypot(w.xs - x, w.zs - z) - r)
            h, faces, _made = M.stand(w, h, faces, np.where(w.foot > 0.45, clear, -1e3), still, 'foot', float(((w.foot > 0.45) & (w.inside > 0)).sum()) * 25e-6, say)
    h = figures(w, h, say)
    for r in streams:
        if 'leap' in r and w.at(w.w, r['x'][r['leap']:][:1], r['z'][r['leap']:][:1])[0] > 0.9:
            h = np.where(still, h, G.leap(w, h, r, streamside))
    slope = U.slope(h)
    steep = slope > 0.85
    tall = blur(cv2.dilate(np.where(steep, h - cv2.erode(h, np.ones((9, 9), np.uint8)), 0).astype(np.float32), np.ones((7, 7), np.uint8)), 9, CELL)
    away = cv2.distanceTransform((~steep).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    foot = h < blur(h, 22, CELL) - 0.3
    apart = smooth(2, 14, streamside) * smooth(6, 22, lakeside)
    for t in sites:
        apart = apart * smooth(t['r'] + 6, t['r'] + 30, np.hypot(w.xs - t['x'], w.zs - t['z']))
    if keep:
        apart = apart * smooth(3, 16, w.ten(p['d_road'])) * smooth(5, 14, there)
    h = np.where(still | steep | ~foot, h, h + X.rubble(w, -away, tall, apart) * smooth(4, 9, tall)).astype(np.float32)
    h = K.fill(w, h, (~(water | sea | hold)).astype(np.float32))
    n, lab, stat, _c = cv2.connectedComponentsWithStats((still | (U.slope(h) < 0.7)).astype(np.uint8), connectivity=8)
    ground = np.isin(lab, 1 + np.flatnonzero(stat[1:, cv2.CC_STAT_AREA] > 160)) | hold
    full, _r, _o = flood(h, ground, 0.05, 0)
    h = np.where(ground, h, np.maximum(h, full)).astype(np.float32)
    bow = style.get('bow', 0.0)
    h = U.between(w, U.ways_up(w, h, hold if keep else still, w.inside > 0, say, bow), hold if keep else still, pairs, say, bow)
    # No pit one falls into and never leaves: what has no way out is filled up to its lowest edge.
    _n, lab, stat, _c = cv2.connectedComponentsWithStats(((U.slope(h) < 0.76) & ~still).astype(np.uint8), connectivity=4)
    base = still | (streamside < 6) | (lab == 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA])))
    full, _r, _o = flood(h, base, 0.12, 0)
    pit = (full > h + 0.3) & ~hold & (w.w > 0)
    say(f'  {int(pit.sum()) * 25} m2 of pits filled')
    h = np.where(pit, full, h).astype(np.float32)
    new = old + (h - old) * np.where(sea, 0, w.w)
    s = U.slope(new)
    wall = (s > 0.8) & (w.w > 0)
    edge = np.where(wall, 3.0, -cv2.distanceTransform((~wall).astype(np.uint8), cv2.DIST_L2, 5) * CELL).astype(np.float32)
    zero = np.zeros(w.shape, np.float32)
    say(f'the ground: {float((s[(w.inside > 0) & ~still] < 0.6).mean()) * 100:.0f} % to walk on, {float((s[(w.inside > 0) & ~still] > 1.2).mean()) * 100:.0f} % rock')
    return dict(w=w, wishes=wishes, h=new.astype(np.float32), edge=edge, floor=h, lines=[], streams=streams, beds=[], sites=sites, coast=coast, standing=standing, puddles=[], plate=None, lakeside=lakeside, table=table,
                away=np.full(w.shape, 1e3, np.float32), shell=zero, cold=zero, info={}, places=[], links=links, one=True)


def figures(w, h, say):
    """Hills that a name says something of."""
    if 'palewaste' in w.on:
        h = G.teeth(w, h)
    return G.lion(w, h).astype(np.float32) if 'amberveldt' in w.on else h


def widened(lines, w, homes):
    """The old roads, no longer drawn with one stroke: wider where people meet, narrower between, frayed."""
    from native import fbm
    from relief import SEED
    out, mine = [], []
    for i, l in enumerate(lines):
        within = (l['x'] > w.x0) & (l['x'] < w.xs[0, -1]) & (l['z'] > w.z0) & (l['z'] < w.zs[-1, 0])
        if not within.any() or w.at(w.inside, l['x'][within], l['z'][within]).max() < 20 or l.get('dug'):
            out.append(l)
            continue
        here = np.zeros(len(l['x']))
        here[within] = smooth(0, 60, w.at(w.inside, l['x'][within], l['z'][within]))
        s = H.along(l['x'], l['z'])
        near = np.min([np.hypot(l['x'] - x, l['z'] - z) - r for x, z, r in homes], 0) if homes else np.full(len(s), 1e3)
        k = np.clip(H.ease(1 + 0.55 * fbm(s, np.full(len(s), i * 4.7), SEED + 781, 60, 2), 1.5), 0.8, 1.45)
        # At a gate it fits through the gate.
        k = 1 + (k - 1) * smooth(5, 60, near)
        flag = np.asarray(l.get('flag', np.zeros(len(s))))
        l = dict(l, half=np.where(flag == 2, l['half'], l['half'] * (1 + (k - 1) * here)))
        out.append(l)
        mine.append(l)
    return out, mine
