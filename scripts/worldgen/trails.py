"""Paths feet have worn, on the land as it lies (PATHS in saltshape.py says from where to where, and by which hillside).

A path up a slope is not drawn: it finds its ledges itself (native/trail.c), so its bends lie where the ground offers a place to turn, its legs are as long as the
hill lets them be, and it cuts into the hill only as deep as a path is wide. Paths that follow what has been cut for them (`level`) look for their way in a strip along
the drawn line; those along a crest (`over`) stay on it. What lies beside them (steps, walls, stones) the page works out from the ground: client/.../continent/trails.ts."""
import cv2
import numpy as np

import drawn as Dr
import water as H
from frontbase import CELL, SEED, X0, Z0, at, w
from native import f32, fbm, trail
from relief import smooth
from roads import limit
from zoneform import along

FINE = 2.5
# Rise over run that is still comfortable, and more than which there is none: there lie steps.
EASY, MOST = 0.22, 0.44


def on(a, X, Z):
    """The grid of the land, asked on a finer one."""
    return cv2.remap(f32(a), f32((X - X0) / CELL), f32((Z - Z0) / CELL), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def strip(p, X, Z):
    """What a metre costs because of where it is: the hillside the path was drawn on is free, further off it soon costs more than any way round."""
    x, z, _s = along(p['line'], 6)
    if p.get('level'):
        d = np.min([np.hypot(X - a, Z - b) for a, b in zip(x, z)], 0)
        return 0.25 * np.maximum(d - 5, 0)
    a, b = np.array(p['line'][0], float), np.array(p['line'][-1], float)
    u = (b - a) / np.hypot(*(b - a))
    wide = np.abs((x - a[0]) * u[1] - (z - a[1]) * u[0]).max() + 22
    d = np.abs((X - a[0]) * u[1] - (Z - a[1]) * u[0]) - wide
    far = np.maximum(-((X - a[0]) * u[0] + (Z - a[1]) * u[1]), (X - b[0]) * u[0] + (Z - b[1]) * u[1]) - 18
    return 0.12 * np.maximum(np.maximum(d, far), 0)


def found(h, p, shut, no):
    """Its line and its height, a point every four metres. shut: what a metre costs in water and where nobody goes, on the grid of the land."""
    if p.get('over'):
        x, z, s = along(p['line'], 5)
        x, z = x + 0.9 * fbm(s, np.full(len(s), 3.1 * no), SEED + 81, 24, 2), z + 0.9 * fbm(s, np.full(len(s), 7.7 * no), SEED + 82, 24, 2)
    else:
        l = np.array(p['line'], float)
        x0, z0, x1, z1 = *(l.min(0) - 90), *(l.max(0) + 90)
        X, Z = np.meshgrid(np.arange(x0, x1, FINE), np.arange(z0, z1, FINE))
        ground = on(h, X, Z)
        cost = strip(p, X, Z) + on(shut, X, Z) + 0.35 * np.maximum(fbm(X, Z, SEED + 83 + no, 46, 2), 0)

        def near(q):
            # To the shore of a lake, if that is where it goes, and not into it.
            r, c = np.unravel_index(int(np.argmin(np.hypot(X - q[0], Z - q[1]) + np.where(cost >= 1e6, 1e4, 0))), X.shape)
            return int(c), int(r)
        way = trail(ground, cost, FINE, near(l[0]), near(l[-1]), EASY)
        assert way is not None, p['name']
        x, z = way[:, 0] * FINE + x0, way[:, 1] * FINE + z0
        x, z = H.resample([x, z], 3)
        X, Z = H.ease(x, 2.2), H.ease(z, 2.2)
        # Nobody walks straight over a meadow: the gentler the ground, the more a path wanders. In a steep place it keeps to its ledge.
        s = H.along(X, Z)
        gz, gx = np.gradient(h, CELL)
        steep = np.hypot(at(gx, X, Z), at(gz, X, Z))
        sway = (5.5 * fbm(s, np.full(len(s), 3.1 * no), SEED + 81, 62, 2) + 1.7 * fbm(s, np.full(len(s), 7.7 * no), SEED + 82, 21, 2)) * smooth(0.62, 0.25, H.ease(steep, 2)) * smooth(0, 24, np.minimum(s, s[-1] - s))
        dx, dz = np.gradient(X), np.gradient(Z)
        long = np.hypot(dx, dz) + 1e-6
        x, z = np.r_[x[0], (X - sway * dz / long)[1:-1], x[-1]], np.r_[z[0], (Z + sway * dx / long)[1:-1], z[-1]]
    x, z = H.resample([x, z], 4)
    s = H.along(x, z)
    was = at(h, x, z).astype(float)
    ends = np.zeros(len(x), bool)
    ends[[0, -1]] = True
    return x, z, limit(H.ease(was, 2.0), s, MOST, ends, 400)


def wide(x, z, level, no, ledge=None):
    """Half its width: a man's here and two men's there, wider where one turns and at the foot of steps, where people have waited for each other. ledge: (from, to, half): between the two
    the hill falls away beside it, and it is at least so wide, for two and for a horse."""
    s = H.along(x, z)
    way = np.unwrap(np.arctan2(np.gradient(x), np.gradient(z)))
    turn, climb = np.abs(np.gradient(H.ease(way, 1), s)), np.abs(np.gradient(level, s))
    n = lambda size, k: fbm(s, np.full(len(s), 5.3 * no + k), SEED + 84 + k, size, 2)
    half = np.clip(1.02 * (1 + 0.42 * n(26, 0) + 0.3 * n(10, 1)) + 0.5 * smooth(0.05, 0.14, H.ease(turn, 1.2)) - 0.28 * smooth(0.28, 0.4, climb), 0.6, 1.75)
    if ledge:
        a, b = (s[int(np.argmin(np.hypot(x - q[0], z - q[1])))] for q in ledge[:2])
        half = np.maximum(half, ledge[2] * smooth(-14, 0, np.minimum(s - a, b - s)))
    return half


def cut(h, r):
    """Into the slope above as steep as earth will stand, the spoil below; nothing else of the hill is touched."""
    win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 40)
    out = np.maximum(d - hf - 1.2, 0)
    fade = smooth(17, 11, d)
    h[win] += (np.clip(h[win], lv - 1.0 * out, lv + 1.45 * out) - h[win]) * fade
