"""Valleys and coves nobody gets into on foot but by one door: a piece of the country is as large outside as the dungeon in it is inside
(docs/DUNGEON_WORLDS.md). Every one brings two files of its own and nothing else: its maker's numbers in holes/<name>.json, and the module named
there, whose `cut` lays them into the land that lies there now. They go in when the dungeon does, in any order; the land is computed anew then."""
import importlib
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

def numbers(name):
    with open(os.path.join(HERE, name + '.json')) as f:
        return json.load(f)


def stages():
    """Name of the stage: whose hole it cuts. In the order in which they were made."""
    every = sorted(f[:-5] for f in os.listdir(HERE) if f.endswith('.json')) if os.path.isdir(HERE) else []
    return {numbers(k)['stage']: k for k in sorted(every, key=lambda k: numbers(k)['order'])}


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


def weathered(w, opening, room=4):
    """The game rounds the ground between two points of the map by a curve that swings past a jump: a wall of eighty metres in one step gets a bulge of
    seven along its edge and a trench as deep at its foot. So the edge is worn down a little, and some of it lies at the foot. Only beside the opening."""
    near = cv2.dilate(opening.astype(np.uint8), np.ones((2 * room + 1, 2 * room + 1), np.uint8)) > 0
    for _i in range(3):
        low, high = np.zeros(w.h.shape), np.zeros(w.h.shape)
        for i, j in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            on, back = np.roll(w.h, (-i, -j), (0, 1)), np.roll(w.h, (i, j), (0, 1))
            fall, before = w.h - on, back - w.h
            low = np.maximum(low, np.where((fall > 9) & (before > -4), 0.15 * fall - before, 0))
            high = np.maximum(high, np.where((fall < -9) & (before < 4), -0.15 * fall + before, 0))
        # In the middle of a wall there is neither edge nor foot.
        w.h = w.h + near * (np.where(low > 0, 0, high) - np.where(high > 0, 0, low))
    return w.h


def cut(out, name, say):
    """The land with that hole in it: heights, waters and sites. The maps are made by the stage (sculpt.py)."""
    p, n = out['people'], numbers(name)
    h, rivers, about = importlib.import_module(n['module']).cut(p['h'], out['water']['rivers'], p['roads'], say, (out['water']['lakes'], out['maps']['lake']))
    door, sites = n['door'], []
    for q in p['sites']:
        if q['id'] == name:
            # Where a dungeon under the sky begins: outlines nobody crosses on foot but at the door.
            q = dict(q, x=float(door['x']), z=float(door['z']), yaw=door['yaw'], r=door['r'], rim=about['rim'])
        elif q['id'] in n.get('moves', {}):
            # What lay where the opening is now.
            x, z = n['moves'][q['id']]
            q = dict(q, x=float(x), z=float(z))
        sites.append(q)
    moved = np.abs(h - p['h']).max(), int((np.abs(h - p['h']) > 0.01).sum())
    say(f'  {name}: {moved[1]} cells, at most {moved[0]:.0f} m')
    return dict(out, people=dict(p, h=h, sites=sites), water=dict(out['water'], rivers=rivers, lakes=[*out['water']['lakes'], *about.get('lakes', [])])), about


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
    # The floor of a harbour below the sea is sand; and the sea, which is a map of its own, goes as far as it does now.
    low = out['people']['h'][::2, ::2][:n, :n]
    if 'floor' in about:
        sand, most = C.BIOMES.index(about['floor'][0]), about['floor'][1]
        now['biomeA'][within & (low < most)] = now['biomeB'][within & (low < most)] = sand
    if 'sea' in about:
        a = np.zeros((n, n), np.uint8)
        cv2.fillPoly(a, [np.round((np.array(about['sea']) + HALF) / (2 * HALF / (n - 1)) * 16).astype(np.int32)], 1, shift=4)
        now['lake'][(a > 0) & (low < 0.3)] = 255
    if 'still' in about:
        # Which standing water a cell has: -1 what it had, 0 none, 255 the sea.
        r, c, ids = about['still']
        whole = np.full((2 * n - 1, 2 * n - 1), -1, np.int16)
        whole[r, c] = ids
        now['lake'] = np.where(whole[::2, ::2] >= 0, whole[::2, ::2], now['lake']).astype(np.uint8)
    for line, half in about['open']:
        for (x0, z0, *_), (x1, z1, *_) in zip(line, line[1:]):
            t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2 + 1e-9), 0, 1)
            quiet |= np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0)) < half
    now['calm'][within | quiet] = 255
    if about['view']:
        # Felled from here to there: a way to look along, wider further out, and ragged.
        d, half = np.full((n, n), 1e9), np.zeros((n, n))
        for (x0, z0), (x1, z1), a, b in zip(about['view']['line'], about['view']['line'][1:], about['view']['half'], about['view']['half'][1:]):
            t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
            e = np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0))
            half, d = np.where(e < d, a + (b - a) * np.minimum(1, 3 * t), half), np.minimum(d, e)
        free = (d < half + 7 + 12 * fbm(xs.astype(np.float32), zs.astype(np.float32), SEED + 1540, 40, 2)) & ~within
        now['biomeA'][free], now['biomeB'][free], now['biomeW'][free] = C.BIOMES.index(about['view']['kind']), C.BIOMES.index(about['view']['kind']), 255
    return now
