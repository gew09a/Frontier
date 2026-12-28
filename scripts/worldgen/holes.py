"""Valleys and coves nobody gets into on foot but by one door: a piece of the country is as large outside as the dungeon in it is inside
(docs/DUNGEON_WORLDS.md). The numbers are their makers', in holes/<name>.json; here they are cut into the land that lies there now."""
import json
import os

import cv2
import numpy as np

import countries as C
import water as H
from relief import HALF, SEED, smooth
from native import fbm

CELL = 5.0
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'holes')
# Where a founding ground goes because something else lies there now: x, z, which way it looks, how large.
FOUND = {'skerrow_founding_2': (-4806, -1914, 2.297, 64)}


def numbers(name):
    with open(os.path.join(HERE, name + '.json')) as f:
        return json.load(f)


class Part:
    """A window of the map of heights and what one asks of it."""
    def __init__(self, h, pts, room=170):
        p = np.asarray(pts, float)
        self.c, self.r = [slice(max(0, int((p[:, i].min() - room + HALF) / CELL)), min(h.shape[0], int((p[:, i].max() + room + HALF) / CELL) + 1)) for i in (0, 1)]
        self.xs, self.zs = np.meshgrid(np.arange(self.c.start, self.c.stop) * CELL - HALF, np.arange(self.r.start, self.r.stop) * CELL - HALF)
        self.h = h[self.r, self.c].astype(np.float64)

    def inside(self, poly):
        """Metres to an outline, above nought inside."""
        p = np.asarray([q[:2] for q in poly], np.float32).reshape(-1, 1, 2)
        return np.array([cv2.pointPolygonTest(p, (float(x), float(z)), True) for x, z in zip(self.xs.ravel(), self.zs.ravel())]).reshape(self.xs.shape)

    def line(self, pts):
        """Metres to a line of (x, z, value...), the values at the nearest place of it, and how far along it that is."""
        p = np.asarray(pts, float)
        best, vals, far, s = np.full(self.xs.shape, 1e9), np.zeros((*self.xs.shape, p.shape[1] - 2)), np.zeros(self.xs.shape), 0.0
        for a, b in zip(p, p[1:]):
            dx, dz = b[:2] - a[:2]
            long = np.hypot(dx, dz)
            t = np.clip(((self.xs - a[0]) * dx + (self.zs - a[1]) * dz) / (long * long + 1e-9), 0, 1)
            d = np.hypot(self.xs - a[0] - t * dx, self.zs - a[1] - t * dz)
            m = d < best
            best[m], far[m] = d[m], (s + t * long)[m]
            vals[m] = (a[2:] + t[..., None] * (b[2:] - a[2:]))[m]
            s += long
        return best, vals, far

    def noise(self, k, size, octaves=2):
        return fbm(self.xs.astype(np.float32), self.zs.astype(np.float32), SEED + 1500 + k, size, octaves)

    def at(self, x, z, h=None):
        return H.sample((self.h if h is None else h).astype(np.float32), np.asarray(x, float) - self.xs[0, 0] - HALF, np.asarray(z, float) - self.zs[0, 0] - HALF, CELL)

    def back(self, h):
        h = h.copy()
        h[self.r, self.c] = self.h
        return h.astype(np.float32)


def dense(rim, step=2.0, closed=True):
    p = np.asarray(rim, float)
    p = np.r_[p, p[:1]] if closed else p
    out = [a + (b - a) * t for a, b in zip(p, p[1:]) for t in np.arange(0, 1, step / max(np.hypot(*(b - a)[:2]), step))]
    return np.array([*out, p[-1]])


def raised(w, rim, least, room, spare, down=False):
    """The land outside a rim comes to the height its maker wants there, and is what it was `room` metres further out. `least`: only where the wall
    would be lower than that over `least[1]`. `spare`: 0 where nothing may move (roads and brooks)."""
    p = dense(rim)
    now = w.at(p[:, 0], p[:, 1])
    more = p[:, 2] - now if down else np.where(now < least, np.maximum(p[:, 2] - now, 0), 0)
    more = H.ease(more.astype(float), 3)
    d = np.hypot(w.xs[..., None] - p[:, 0], w.zs[..., None] - p[:, 1])
    near = d.min(-1)
    # The mean of what is wanted near by, the nearest counting most: no ray of a single point runs out into the country.
    k = np.exp(-(d - near[..., None]) / 7)
    w.h += (k * more).sum(-1) / k.sum(-1) * (1 - smooth(4, room, near)) * spare
    return near


def wreckers_deep(h, water, roads, say):
    n = numbers('wreckers_deep')
    # Its maker's points are up to seventy metres apart; between them the edge bends in and out by some metres.
    p = dense(n['rim'], closed=False)
    s, line = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))], p[:, :2].copy()
    side = np.c_[-np.gradient(p[:, 1]), np.gradient(p[:, 0])] / np.hypot(np.gradient(p[:, 0]), np.gradient(p[:, 1]))[:, None]
    corner = np.array([q[:2] for q in n['crack']['line']])
    calm = np.minimum(1, np.minimum(s, s[-1] - s) / 40) * smooth(8, 34, np.min(np.hypot(p[:, :1] - corner[:, 0], p[:, 1:2] - corner[:, 1]), 1))
    p[:, :2] += side * (calm * (7.5 * fbm(s, s * 0 + 8.7, SEED + 1521, 62, 2) + 3 * fbm(s, s * 0 + 1.3, SEED + 1522, 19, 2)))[:, None]
    w = Part(h, p[:, :2].tolist() + [n['stack'][:2], n['gully']['line'][0][:2], FOUND['skerrow_founding_2'][:2]])
    was = w.h.copy()
    # The heights wanted along the cliff; at both ends it comes down to the water. Between his points the land keeps its own form: what is carried
    # on from one to the next is by how much it changes, or on the flank of the hill the edge would stand up in spikes.
    q = np.array(n['rim'])
    k = np.array([int(np.argmin(np.hypot(line[:, 0] - x, line[:, 1] - z))) for x, z, _y in q])
    p[:, 2] = w.at(p[:, 0], p[:, 1]) + np.interp(s, s[k], q[:, 2] - w.at(q[:, 0], q[:, 1])) + 1.2 * fbm(s, s * 0 + 3.1, SEED + 1520, 34, 2) * np.minimum(1, np.minimum(s, s[-1] - s) / 30)
    rim = p[::4].round(1).tolist()
    raised(w, p, None, 62, np.where(was > 0, 1.0, np.exp(-w.line(rim)[0] / 9)), True)
    # The bite: the floor of the harbour, the foot of the cliff four to nine metres further in, out in the west the bed of the sea.
    e = w.inside(rim)
    d, (top,), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(p))
    foot = 6.5 + 4.5 * w.noise(11, 26)
    seawall = [*n['seawall'], (-4870, -2260), (-4560, -2260), (-4560, -1960), (-4860, -1960)]
    dry = w.inside(seawall) > 0
    x, z, r, y = n['dock']
    dock = np.hypot(w.xs - x, w.zs - z)
    floor = np.where(dry, n['floor'] + 0.3 * w.noise(12, 14), -7.6 + 1.4 * w.noise(13, 40))
    floor = np.where(dry, np.minimum(floor, y + np.maximum(dock - r, 0) * 1.5), floor)
    wall = floor + (top - floor) * (1 - smooth(0, 1, np.clip(d / np.maximum(foot, 3), 0, 1)))
    w.h = np.where(e > 0, np.where(dry | (d < foot), wall, np.minimum(floor, w.h)), w.h)
    # Outside the ends nothing of the old cliff is left standing in the mouth.
    mouth = [rim[0][:2], rim[-1][:2]]
    m, _v, s = w.line(mouth)
    w.h = np.where((e <= 0) & (m < 26) & (s > 4) & (s < np.hypot(*np.subtract(*mouth)) - 4), np.minimum(w.h, -7.5 - 0.25 * m), w.h)
    # Terraces in the cliff, from the first ledge down to the ships.
    d, (lies,), _s = min(((lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(l)) for l in n['ways'][:1]), key=lambda q: q[0].min())
    for l in n['ways'][1:]:
        a = w.line(l)
        lies, d = np.where(a[0] < d, a[1][..., 0], lies), np.minimum(a[0], d)
    near, level = np.full(w.xs.shape, -1e9), np.zeros(w.xs.shape)
    for q in n['ledges']:
        k = w.inside(q['p'])
        level = np.where(k > near, np.clip(lies, min(q['a'], q['b']), max(q['a'], q['b'])), level)
        near = np.maximum(near, k)
    # Nothing gapes between a terrace and the cliff it is part of, nor between two of them.
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    whole = cv2.morphologyEx(((near > -0.5) | (e <= 0)).astype(np.uint8), cv2.MORPH_CLOSE, disc) > 0
    w.h = np.where((near > -0.5) | whole & (e > 0) & (near > -22), np.where(near > -0.5, level, np.maximum(w.h, level)), w.h)
    # The Bar, with rocks that show, and the stack before it.
    d, _v, s = w.line(n['bar']['line'])
    rocks = n['bar']['top'] + 3.4 * np.maximum(w.noise(14, 13, 2) + 0.05, 0)
    w.h = np.maximum(w.h, np.where(d < 24, rocks - 0.9 * np.maximum(d - n['bar']['width'] / 2, 0), -99))
    x, z, r, y = n['stack']
    d = np.hypot(w.xs - x, w.zs - z) + 2.2 * w.noise(15, 14)
    w.h = np.maximum(w.h, np.where(d < 24, y - 4.2 * np.maximum(d - r * 0.55, 0) + 2 * w.noise(16, 8), -99))

    # From the garden of the Widowhouse a gully goes down to the door, and from there a cleft to the first ledge.
    d, (lv,), s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(n['gully']['line'] + [[n['door']['x'] + 6, n['door']['z'] - 1, n['door']['y']]]))
    half = n['gully']['width'] / 2 + 1.2 * w.noise(17, 22)
    w.h = np.where(d < 40, np.minimum(w.h, lv + 0.12 * np.minimum(d, 3) + (1.7 + 0.7 * w.noise(18, 28)) * np.maximum(d - half, 0)), w.h)
    door = n['door']
    d = np.hypot(w.xs - door['x'], w.zs - door['z'])
    w.h = np.where(d < 60, np.minimum(w.h, door['y'] + (2.1 + 0.8 * w.noise(19, 24)) * np.maximum(d - door['r'] - 1.5, 0)), w.h)
    d, (lv,), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(n['crack']['line']))
    # Four metres wide on a map of five: every cell a corner of which the way needs, or the walls stand in it.
    w.h = np.where((d < 5.3) & (np.hypot(w.xs - door['x'], w.zs - door['z']) > door['r'] - 2), np.minimum(w.h, lv), w.h)

    # The founding ground goes south, off the edge.
    x, z, _yaw, r = FOUND['skerrow_founding_2']
    d = np.hypot(w.xs - x, w.zs - z)
    # Level as far as it can be: a tenth of the slope that lies there stays.
    m = d < r
    a = np.linalg.lstsq(np.c_[w.xs[m] - x, w.zs[m] - z, np.ones(m.sum())], w.h[m], rcond=None)[0]
    grade = min(1.0, 0.085 / (np.hypot(a[0], a[1]) + 1e-9))
    flat = a[2] + grade * (a[0] * (w.xs - x) + a[1] * (w.zs - z))
    say(f'  founding ground at {x}, {z}: {a[2]:.1f} m, slope {np.hypot(a[0], a[1]):.2f} made {np.hypot(a[0], a[1]) * grade:.2f}, at most {np.abs(w.h - flat)[m].max():.1f} m cut or filled')
    w.h += (flat - w.h) * (1 - smooth(r - 4, r + 26, d)) * (e <= 0) * smooth(3, 12, w.line(rim)[0])
    line = np.array([q[:2] for q in n['crack']['line']])
    side = np.gradient(line, axis=0)
    side = np.c_[-side[:, 1], side[:, 0]] / np.hypot(side[:, 0], side[:, 1])[:, None] * 3
    cleft = np.r_[line + side, (line - side)[::-1]].round(1).tolist()
    return w.back(h), water, dict(rim=[[q[:2] for q in rim], cleft], bare='seacliff', open=[(n['gully']['line'], 9), (n['crack']['line'], 11), ([[door['x'], door['z']]] * 2, door['r'] + 4)], view=None)


# Which way a door looks: away from what lies behind it.
FACES = {'wreckers_deep': 1.73}


def cut(out, name, say):
    """The land with that hole in it: heights, waters and sites. The maps are made by the stage (sculpt.py)."""
    p = out['people']
    h, rivers, about = dict(wreckers_deep=wreckers_deep)[name](p['h'], out['water']['rivers'], p['roads'], say)
    door, sites = numbers(name)['door'], []
    for q in p['sites']:
        if q['id'] == name:
            # Where a dungeon under the sky begins: outlines nobody crosses on foot but at the door.
            q = dict(q, x=float(door['x']), z=float(door['z']), yaw=FACES[name], r=door['r'], rim=about['rim'])
        elif q['id'] in FOUND and name == 'wreckers_deep':
            x, z, yaw, r = FOUND[q['id']]
            q = dict(q, x=float(x), z=float(z), yaw=yaw, r=r)
        sites.append(q)
    moved = np.abs(h - p['h']).max(), int((np.abs(h - p['h']) > 0.01).sum())
    say(f'  {name}: {moved[1]} cells, at most {moved[0]:.0f} m')
    return dict(out, people=dict(p, h=h, sites=sites), water=dict(out['water'], rivers=rivers)), about


def maps(out, about, was, fresh, base):
    """What grows and what is rock, only where the ground has changed and a little beyond. In the opening nothing grows: what stands there is the
    dungeon's. And where the maker wants a view the wood steps back."""
    n = base['region'].shape[0]
    xs, zs = np.meshgrid(np.linspace(-HALF, HALF, n), np.linspace(-HALF, HALF, n))
    changed = cv2.dilate((np.abs(out['people']['h'] - was) > 0.3).astype(np.uint8), np.ones((5, 5), np.uint8))[::2, ::2][:n, :n] > 0
    beside = cv2.dilate(changed.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
    now = {q: m.copy() for q, m in base.items()}
    for q in ('crag', 'biomeA', 'biomeB', 'biomeW', 'calm'):
        now[q] = np.where(beside, fresh[q], base[q]).astype(np.uint8)
    within, quiet = np.zeros((n, n), bool), np.zeros((n, n), bool)
    for rim in about['rim']:
        px = np.round((np.array(rim) + HALF) / (2 * HALF / (n - 1)) * 16).astype(np.int32)
        a = np.zeros((n, n), np.uint8)
        cv2.fillPoly(a, [px], 1, shift=4)
        within |= a > 0
    now['biomeA'][within], now['biomeB'][within], now['biomeW'][within] = C.BIOMES.index(about['bare']), C.BIOMES.index(about['bare']), 255
    for line, half in about['open']:
        for (x0, z0, *_), (x1, z1, *_) in zip(line, line[1:]):
            t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2 + 1e-9), 0, 1)
            quiet |= np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0)) < half
    now['calm'][within | quiet] = 255
    if about['view']:
        (a, b, c), (h0, h1, _h2) = about['view']['line'], about['view']['half']
        middle = [a[i] + (b[i] - a[i]) * 0.4 for i in (0, 1)]
        now = C.opened(now, HALF, [([a, middle], h0 / 1.2), ([middle, b], h1 / 1.3), ([b, c], h1 / 1.3)])
    return now
