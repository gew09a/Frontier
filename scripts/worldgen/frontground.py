"""The ground of the first zone before anybody has built on it: the continent's mountains outside its border, what saltshape.py draws inside, and which of its countries every spot belongs to."""
import cv2
import numpy as np

import drawn as Dr
import frontplan as P
import saltmouth as S
import saltshape as Z
from frontbase import CELL, SEED, box, far_from, w, xs, zs
from frontplan import NODES
from native import f32
from relief import blur, smooth, warp
from zoneform import along


def terrain():
    """The land as it was worn out of the continent (continent/salt.py), laid into the window: heights, metres from the sea, the rock of its border, and whose ground is whose."""
    q = lambda a: cv2.remap(f32(a), f32((xs - S.O) / S.C), f32((zs - S.O) / S.C), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    h, land, wall, in_ = q(S.RAW), q(S.T['land'].astype(np.float32)), q(S.WALL), q(S.IN)
    dry = (blur(land, 14, CELL) + 5 * w.noise(2, 90, 3) > 0).astype(np.uint8)
    # What is no more than a crumb in the sea is none.
    _n, lab, st, _c = cv2.connectedComponentsWithStats(dry, connectivity=4)
    dry[st[lab, cv2.CC_STAT_AREA] < 60] = 0
    inland = ((cv2.distanceTransform(dry, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - dry, cv2.DIST_L2, 5)) * CELL).astype(np.float32)
    # The continent was drawn in cells of thirty metres, and its water ran along them: that is smoothed away on every slope, and the land gets the crests and gullies no map of a continent has. Outside the border nobody walks, there it is all mountain.
    lean = blur(np.hypot(*np.gradient(blur(h, 40, CELL), CELL)).astype(np.float32), 50, CELL)
    beyond, high = smooth(20, 220, -in_), smooth(0.28, 0.7, lean) * smooth(40, 130, h)
    wild_ = np.maximum(high, 0.75 * beyond * smooth(20, 90, h))
    h += (blur(h, 26, CELL) - h) * smooth(0.06, 0.18, lean)
    h += (blur(h, 60, CELL) - h) * smooth(0.0, 0.6, wild_)
    bent = lambda k, m, o: w.noise(k, m, o, mode='ridged') - 0.42
    # What is finer than eighty metres stands only where one comes near it: from three kilometres off the picture of it is a weave.
    close = smooth(320, 60, -in_)
    h += wild_ * (92 * bent(601, 520, 3) + 34 * bent(606, 210, 2) + close * (18 * bent(602, 110, 3) + 7 * w.noise(603, 44, 3))) + (1 - wild_) * smooth(0.10, 0.24, lean) * (9 * bent(604, 260, 4) + 2.2 * w.noise(605, 70, 3))
    calm = smooth(0.5, 0.2, np.hypot(*np.gradient(blur(h, 30, CELL), CELL)))
    h = np.maximum(h, 1.5) + (2.2 * w.noise(9, 150, 3) + 0.8 * w.noise(11, 45, 3)) * smooth(2, 16, h) * calm + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.6, 1.1, np.hypot(*np.gradient(blur(h, 12, CELL), CELL)))
    # Inside the border it is as saltshape.py draws it, with the unrest of a meadow and of rock.
    drawn = S.FINE + (1.5 * w.noise(9, 120, 3) + 0.7 * w.noise(11, 45, 3)) * smooth(2, 12, S.FINE) + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.65, 1.2, np.hypot(*np.gradient(blur(S.FINE, 9, CELL), CELL)))
    h = h + (np.maximum(drawn, 1.5) - h) * S.INNER
    wall = np.where(in_ < 0, -wall, wall)
    core = np.clip(1 - np.abs(wall) / 85, 0, 1) * (inland > -20)
    who, bare, heath = grounds(h, inland, wall, water=far_from(q(S.ACC) > 9000))
    return h.astype(np.float32), inland, core.astype(np.float32), wall, who, bare, heath


def drawn_at(pins, X, Z_):
    """0 to 1 and more: how much of it somebody has wished for here. pins: (x, z, metres round it, how much)."""
    out = np.zeros(X.shape, np.float32)
    for x, z, r, much in pins:
        win = box(x, z, 2.4 * r + 90)
        out[win] = np.maximum(out[win], much * np.exp(-((X[win] - x) ** 2 + (Z_[win] - z) ** 2) / r ** 2))
    return out


def grounds(h, inland, wall, water):
    """Whose ground is whose, and how bare it is. Wood stands where it is drawn and in the folds; faces, rims and tops are open, so that one sees the rock from below and the country from above."""
    X, Z_ = warp(xs, zs, SEED + 640, 55, 260, 3)
    X, Z_ = warp(X, Z_, SEED + 645, 16, 70, 2)
    near, wide = blur(h, 9, CELL), blur(h, 95, CELL)
    steep = np.hypot(*np.gradient(near, CELL))
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    tall = blur(cv2.dilate(near, disc) - cv2.erode(near, disc), 20, CELL)
    # A face: steep, and part of something high. A top or a rim: well over the country round it.
    face = blur((smooth(0.34, 0.58, steep) * smooth(16, 30, tall)).astype(np.float32), 14, CELL)
    top = smooth(5, 12, near - wide) * smooth(12, 26, tall)
    bare = np.clip(1.25 * face + top, 0, 1)
    n1, n2, n3 = w.noise(410, 620, 4), w.noise(411, 190, 3), w.noise(413, 70, 2)
    soft, slope = blur(h, 60, CELL), blur(steep.astype(np.float32), 60, CELL)
    wood = 0.42 * n1 + 0.30 * n2 + 0.10 * n3 + 0.95 * drawn_at(Z.WOODS, X, Z_) - 0.75 * drawn_at(Z.OPEN, X, Z_) + 0.25 * smooth(0.10, 0.22, slope) - 0.5 * smooth(260, 90, inland) - 0.55 * bare
    of = lambda c: P.COUNTRIES.index(c) + 1
    who = np.full(h.shape, of('f_longgrass'), np.uint8)
    who[wood > 0.34] = of('f_underbough')
    who[(inland < 170 + 60 * n2) & (wood < 0.6)] = of('f_strand')
    who[(drawn_at(Z.FENS, X, Z_) > 0.42) & (slope < 0.16) & (inland > 110)] = of('f_fen')
    heath = drawn_at(Z.HEATHS, X, Z_)
    who[(heath > 0.45) | (soft > 150 + 25 * n1) | (np.abs(wall) < 430 + 120 * n2)] = of('f_shoulder')
    for _k in range(3):
        votes = [blur((who == i + 1).astype(np.float32), 24, CELL) for i in range(len(P.COUNTRIES))]
        who = (np.argmax(votes, 0) + 1).astype(np.uint8)
    return who, bare.astype(np.float32), smooth(0.35, 0.6, heath) * smooth(0.9, 0.3, wood)


def old_wood():
    """Where the trees are very old, 0 to 1."""
    X, Z_ = warp(xs, zs, SEED + 650, 40, 150, 3)
    return smooth(0.35, 0.6, drawn_at(Z.OLD, X, Z_)).astype(np.float32)


def drawn_ways():
    """Metres to the nearest path that lies where it is drawn, where a valley or a way has been cut (0 to 1), and how much of its drawn face the ground keeps (0 to 1): the shelf of such a path, and the rock on both sides of a narrow. What evens out half-steep ground would open them again."""
    far, keep, dug = np.full(xs.shape, 1e3, np.float32), np.zeros(xs.shape, np.float32), np.zeros(xs.shape, np.float32)
    for p in Z.PATHS:
        if not (p.get('level') or p.get('over')):
            continue
        x, z, _t = along(p['line'], 6)
        win, d, _s, _c = Dr.lie(w, x, z, [x], 60)
        far[win] = np.minimum(far[win], d)
    keep = np.maximum(keep, smooth(24, 7, far))
    for v in Z.CUTS:
        x, z = Dr.curve(*np.array([p[:2] for p in v['line']], float).T, 6)
        win, d, _s, _c = Dr.lie(w, x, z, [x], 90)
        dug[win] = np.maximum(dug[win], smooth(62, 34, d))
        for a, b in zip(v['line'][:-1], v['line'][1:]):
            if max(a[4], b[4]) >= 1.4 or v.get('keep'):
                x, z = np.linspace([a[0], a[1]], [b[0], b[1]], 5).T
                win, d, _s, _c = Dr.lie(w, x, z, [x], 90)
                keep[win] = np.maximum(keep[win], smooth(max(a[3], b[3]) + 48, max(a[3], b[3]) + 18, d))
    # Nor does anything round off a comb of rock.
    for v in Z.SPINES:
        x, z = Dr.curve(*np.array([p[:2] for p in v['line']], float).T, 6)
        win, d, _s, _c = Dr.lie(w, x, z, [x], 90)
        keep[win] = np.maximum(keep[win], smooth(60, 34, d))
    # And where walls stand on a rock its shoulder falls away as it was drawn.
    for t in Z.TABLES:
        if t.get('keep'):
            r = np.array([p[:2] for p in t['rim']] + [t['rim'][0][:2]], float)
            x, z = Dr.curve(*r.T, 6)
            win, d, _s, _c = Dr.lie(w, x, z, [x], 90)
            keep[win] = np.maximum(keep[win], smooth(70, 40, d))
    # The banks between the fields stay as they were made.
    for t in Z.TERRACES:
        p = np.round(np.stack([(np.array(t['field'], float)[:, 0] - xs[0, 0]), (np.array(t['field'], float)[:, 1] - zs[0, 0])], 1) / CELL).astype(np.int32)
        m = np.zeros(xs.shape, np.uint8)
        cv2.fillPoly(m, [p], 1)
        keep = np.maximum(keep, 0.9 * smooth(5, 40, cv2.distanceTransform(m, cv2.DIST_L2, 5) * CELL))
    return far, np.maximum(dug, keep), keep
