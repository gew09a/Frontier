"""Countries whose shape somebody has drawn (downs.py and its neighbours): edges of rock with an easy back, dry valleys, rivers that swing over
a plain of their own, cliffs at the sea. The drawing says where a thing lies and how high it is; here it is laid into the land that is there, so
that nothing begins or ends in the open, and what people have built keeps the ground it stands on. A stage of this kind changes nothing at all
outside its own country."""
import json
import os

import cv2
import numpy as np

import backs as U
import beds as B
import forms as M
import places as P
import resettle as R
import rift as K
import roads as Road
import sites as T
import water as H
from native import fbm, flood
from relief import HALF, SEED, blur, smooth

CELL = 5.0


# ---------------------------------------------------------------- lines

def lie(w, x, z, cols, far, X=None, Z=None):
    """Of every cell within `far` metres of a line: how far it is, on which side (1 left, looking along the line), and what the line carries there."""
    X, Z, n = (w.xs if X is None else X), (w.zs if Z is None else Z), w.shape
    c0, c1 = [int(np.clip((f(x) + s * (far + 30) - w.x0) / CELL, 0, n[1] - 1)) for f, s in ((np.min, -1), (np.max, 1))]
    r0, r1 = [int(np.clip((f(z) + s * (far + 30) - w.z0) / CELL, 0, n[0] - 1)) for f, s in ((np.min, -1), (np.max, 1))]
    win = np.s_[r0:r1 + 1, c0:c1 + 1]
    X, Z, x, z = X[win], Z[win], np.asarray(x, float), np.asarray(z, float)
    # The nearest cell of the line first, on a grid with a margin; then the pieces next to it to the hand's breadth.
    m, s = 40, H.along(x, z)
    t = np.linspace(0, s[-1], max(2, int(s[-1] / 2.5) + 1))
    of = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(x) - 2)
    q = lambda v, o: np.round((v - o) / CELL).astype(int) + m
    pr, pc = q(np.interp(t, s, z), w.z0 + r0 * CELL), q(np.interp(t, s, x), w.x0 + c0 * CELL)
    size = (X.shape[0] + 2 * m, X.shape[1] + 2 * m)
    ok = (pr >= 0) & (pc >= 0) & (pr < size[0]) & (pc < size[1])
    if not ok.any():
        return win, np.full(X.shape, 1e9, np.float32), np.ones(X.shape, np.float32), [np.zeros(X.shape, np.float32) for _ in cols]
    mark, id_ = np.ones(size, np.uint8), np.zeros(size, np.int32)
    mark[pr[ok], pc[ok]], id_[pr[ok], pc[ok]] = 0, of[ok]
    _d, lab = cv2.distanceTransformWithLabels(mark, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    table = np.zeros(lab.max() + 1, np.int32)
    zz, xx = np.nonzero(mark == 0)
    table[lab[zz, xx]] = id_[zz, xx]
    near = table[lab[np.clip(q(Z, w.z0 + r0 * CELL), 0, size[0] - 1), np.clip(q(X, w.x0 + c0 * CELL), 0, size[1] - 1)]]
    best, side, val = np.full(X.shape, 1e9, np.float32), np.ones(X.shape, np.float32), [np.zeros(X.shape, np.float32) for _ in cols]
    for j in (0, -1, 1, -2, 2):
        i = np.clip(near + j, 0, len(x) - 2)
        ax, az, dx, dz = x[i], z[i], x[i + 1] - x[i], z[i + 1] - z[i]
        u = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1)
        d = np.hypot(X - ax - u * dx, Z - az - u * dz)
        k = d < best
        best = np.where(k, d, best).astype(np.float32)
        side = np.where(k, np.where((X - ax) * dz - (Z - az) * dx >= 0, 1.0, -1.0), side).astype(np.float32)
        val = [np.where(k, np.asarray(c)[i] + u * (np.asarray(c)[i + 1] - np.asarray(c)[i]), v).astype(np.float32) for c, v in zip(cols, val)]
    return win, best, side, val


def along(pts, vals, x, z):
    """A number given at every point of a drawing, for every point of the line made from it."""
    if np.isscalar(vals):
        return np.full(len(x), float(vals))
    s = H.along(x, z)
    at = [0.0] + [float(s[int(np.argmin(np.hypot(x - a, z - b)))]) for a, b in pts[1:-1]] + [float(s[-1])]
    return np.interp(s, np.maximum.accumulate(at), vals)


def shaken(w, seed, pts, far, *steps):
    """The country's coordinates within `far` metres of a drawing, pushed about: what is drawn in them has bays, buttresses and clefts. steps: (metres, wave)."""
    x, z = [p[0] for p in pts], [p[1] for p in pts]
    c = np.s_[max(0, int((min(z) - far - w.z0) / CELL)):max(0, int((max(z) + far - w.z0) / CELL)) + 1, max(0, int((min(x) - far - w.x0) / CELL)):max(0, int((max(x) + far - w.x0) / CELL)) + 1]
    xs, zs = w.xs[c], w.zs[c]
    if not xs.size:
        return w.xs, w.zs
    X, Z = xs, zs
    for k, (much, wave) in enumerate(steps):
        X, Z = X + 1.6 * much * fbm(xs, zs, SEED + 1200 + seed + 7 * k, wave, 3), Z + 1.6 * much * fbm(xs + 911, zs - 377, SEED + 1203 + seed + 7 * k, wave, 3)
    U_, V_ = w.xs.copy(), w.zs.copy()
    U_[c], V_[c] = X, Z
    return U_, V_


def noise(w, *key):
    """The country's own noise, worked out once."""
    kept = w.__dict__.setdefault('kept', {})
    if key not in kept:
        kept[key] = w.noise(*key)
    return kept[key]


def depth(w, l):
    """Of every point of a line: metres inside the country, far below nought where it runs elsewhere."""
    there = (l['x'] > w.x0) & (l['x'] < w.xs[0, -1]) & (l['z'] > w.z0) & (l['z'] < w.zs[-1, 0])
    out = np.full(len(l['x']), -1e3)
    if there.any():
        out[there] = w.at(w.inside, l['x'][there], l['z'][there])
    return out


def rock(w, win, where):
    """Says where a wall has been drawn: what evens out half-steep ground leaves it alone."""
    if 'walls' not in w.__dict__:
        w.walls = np.zeros(w.shape, bool)
    w.walls[win] |= where


# ---------------------------------------------------------------- landforms

def edge(w, h, e, k):
    """An edge: behind it the land comes up slowly, in front it breaks off. Drawn so that the high ground lies to the left. It dies out at both ends.

    pts; high: metres, one number or one for every point; back: how far behind the edge the land begins to rise; sink: which part of the height is taken
    from the ground in front; hang: how steep the wall is; rag: how far the wall leaves the line; ends: metres over which it dies out."""
    x, z = B.way(e['pts'], 300 + k, wild=e.get('wild', 14), step=7)
    s = H.along(x, z)
    a, b = e['ends'] if isinstance(e.get('ends'), tuple) else (e.get('ends', 110),) * 2
    high = along(e['pts'], e['high'], x, z) * (1 + 0.42 * fbm(s, np.full(len(s), k * 13.7), SEED + 1100, 150, 3)) * smooth(0, a, s) * smooth(0, b, s[-1] - s)
    rag = e.get('rag', 13)
    X, Z = shaken(w, 40 * k, e['pts'], e.get('back', 230) + 90, (1.5 * rag, 250), (rag, 100), (0.42 * rag, 37), (1.6, 15))
    back, front = e.get('back', 230), e.get('front', 70)
    win, d, side, (g,) = lie(w, x, z, [high], back + 20, X, Z)
    u, sink = d * side, e.get('sink', 0.25)
    behind = (1 - sink) * g * (1 - smooth(0.12, 1.0, np.maximum(u, 0) / back))
    before = -sink * g * (1 - smooth(0.1, 1.0, np.maximum(-u, 0) / front))
    # What the land falls by itself within `far` metres of the line falls in the wall as well; above and below it lies level there.
    far, was, there = e.get('gather', 40), h[win], smooth(0.4, 4, g)
    face = []
    for up, rise in ((1, behind), (-1, before)):
        m = (u * up > far) & (u * up < far + 25) & (d < back) & (far > 0)
        ground = blur(H.paint_cells(m, [was], CELL)[1][0], 13, CELL) if m.any() else was
        face.append(was + (ground - was) * there * np.where(u * up <= 0, 1, 1 - smooth(0.7 * far, 1.3 * far + 1e-3, u * up)) + rise)
    top, low = face
    drop = np.maximum(top - low, 0)
    hang = (0.34 + (e.get('hang', 2.3) - 0.34) * smooth(3.0, 4.6, drop)) * (1 + 0.35 * noise(w, 160, 34, 2)[win])
    t = np.clip(0.5 + u * hang / np.maximum(drop, 0.5), 0, 1)
    h = h.copy()
    h[win] = np.where((d < back + 20) & (g > 0.02), low + (top - low) * t, was).astype(np.float32)
    rock(w, win, (np.abs(u) < 0.5 * drop / hang + 4) & (drop > 4.4) & (g > 1))
    return h


def valley(w, h, v, k):
    """A dry valley, a combe through an edge, a hollow way: a floor one walks on, easy from end to end, one flank a slope and the other a wall, changing sides.

    pts; half: half the width of the floor, one number or one for every point; deep: how far it lies under the land beside it; grade: how steep the floor may be;
    walls: 0 none, 1 on both sides; ends: metres over which it opens into the land."""
    pts, grade = [tuple(q) for q in v['pts']], v.get('grade', 0.27)
    for _ in range(9):
        x, z = B.way(pts, 400 + k, wild=v.get('wild', 12), step=6)
        s = H.along(x, z)
        half = along(pts, v['half'] if np.isscalar(v.get('half', 13)) else v['half'] + [v['half'][-1]] * (len(pts) - len(v['half'])), x, z) * (1 + 0.55 * fbm(s, np.full(len(s), k * 7.9), SEED + 1101, 90, 2))
        ground = np.minimum.reduce([w.at(h, x + a, z + b) for a, b in ((0, 0), (9, 0), (-9, 0), (0, 9), (0, -9))]).astype(float)
        a, b = v['ends'] if isinstance(v.get('ends'), tuple) else (v.get('ends', 70),) * 2
        deep = along(pts, v['deep'] if np.isscalar(v.get('deep', 9)) else v['deep'] + [v['deep'][-1]] * (len(pts) - len(v['deep'])), x, z) * smooth(0, a, s) * smooth(0, b, s[-1] - s)
        # As low as the lowest ground near by: or a sill of rock would be left where the wall stood.
        lv = np.minimum(H.ease(ground, 3), H.ease(np.min([np.r_[np.full(max(0, -j), ground[0]), ground[max(0, j):len(s) + min(0, j)], np.full(max(0, j), ground[-1])] for j in range(-4, 5)], 0), 1.2)) - deep
        lv[[0, -1]] = ground[[0, -1]]
        if v.get('down'):
            lv = np.minimum.accumulate(lv)
        # It is dug and never banked up: from every low point the floor rises no faster than a cart can go.
        lv = np.min(lv[None] + grade * np.abs(s[:, None] - s[None]), 1)
        miss = ground[-1] - lv[-1]
        if v.get('down') or miss < 0.6:
            break
        # Still under the grass at its upper end: it reaches a little further back into the hill.
        ax, az = x[-1] - x[-6], z[-1] - z[-6]
        m = np.hypot(ax, az)
        far = min(max(miss / grade * 0.8, 14), 45)
        pts = (pts[:-1] if len(pts) > len(v['pts']) else pts) + [(float(x[-1] + ax / m * far), float(z[-1] + az / m * far))]
    lv = H.ease(lv, 2)
    X, Z = shaken(w, 40 * k + 700, v['pts'], 190, (6, 60), (2.4, 22))
    win, d, side, (y, hw) = lie(w, x, z, [lv, half], 130, X, Z)
    # Which flank is the steep one changes along the way; with 1 both are, with 0 neither.
    turn = fbm(w.xs[win], w.zs[win], SEED + 1110 + k, 210, 2)
    steep = smooth(-0.03, 0.03, turn * side + (v.get('walls', 0.5) - 0.5) * 0.9)
    # A bank one could jump down from is no wall yet: only where the land beside it is high enough does it break off.
    steep = steep * smooth(*v.get('least', (5.5, 9)), h[win] - y)
    lean = 0.40 + 1.75 * steep
    out = np.maximum(d - hw, 0)
    cut = y + 0.03 * d + 0.16 * np.minimum(out, 8) + lean * np.maximum(out - 5 * steep, 0)
    h = h.copy()
    rock(w, win, (d < 130) & (steep > 0.5) & (cut < h[win] + 3) & (out > 0) & (h[win] - y > 5))
    h[win] = np.minimum(h[win], np.where(d < 130, cut, 1e9))
    if v.get('bank'):
        # Over a dip it is banked up, but never as a dam in the open.
        h[win] = np.maximum(h[win], np.where(d < hw + 45, y - 0.45 * np.maximum(d - hw, 0), -1e9))
    return h.astype(np.float32), dict(x=x, z=z, level=lv, half=half)


def spring(w, h, r, k, high=6.5, sites=()):
    """Where a brook comes out of the ground: at the foot of a low bent face, open to where the water goes."""
    x0, z0, j = float(r['x'][0]), float(r['z'][0]), min(7, len(r['x']) - 1)
    a = np.arctan2(x0 - r['x'][j], z0 - r['z'][j])
    dice = lambda i: 0.5 + fbm(np.array([k * 17.3 + i * 5.1]), np.array([x0 * 0.01]), SEED + 1140, 1.0, 2)[0]
    # Longer on one side than on the other, and never the same bow twice.
    size, one, two = 13 + 9 * dice(1), 1.1 + 1.3 * dice(2), 1.1 + 1.3 * dice(3)
    t = a + np.linspace(one, -two, 9)
    far = size * (1 + 0.8 * np.abs(np.linspace(-1, 1, 9)) ** 1.5 * np.where(np.linspace(-1, 1, 9) < 0, one, two))
    pts = [(x0 + f * float(np.sin(b)), z0 + f * float(np.cos(b))) for f, b in zip(far, t)]
    clear = min([np.hypot(x0 - q['x'], z0 - q['z']) - q['r'] for q in sites] or [1e3])
    if clear < 30:
        return h
    return edge(w, h, dict(pts=pts, high=high * (0.8 + 0.5 * dice(4)), back=95, sink=0.1, front=30, ends=(26 + 20 * dice(5), 26 + 20 * dice(6)), rag=4, wild=3, gather=0, hang=2.1), 600 + k)


def seacliff(w, h, coast, c):
    """The land breaks off at the sea: a strand a few steps wide, a wall, and on top grass up to the edge. Low land keeps its beach."""
    inland = coast > c.get('from', 105)
    if not inland.any():
        return h
    _d, (top,) = H.paint_cells(inland, [h], CELL)
    top = blur(top, 26, CELL)
    # The top comes and goes in waves, where dry valleys run out over the edge.
    top = top + c.get('waves', 5) * w.noise(163, 150, 2) * 2
    strand = np.clip(5 + 26 * (w.noise(161, 130, 3) + 0.1), 2, 24)
    into = coast - strand + 11 * w.noise(162, 62, 3) + c.get('ragged', 1.0) * w.noise(164, 24, 2)
    wall = 0.5 + 0.09 * np.clip(coast, 0, 60) + c.get('hang', 2.5) * np.maximum(into, 0)
    if c.get('shingle'):
        # What the sea has thrown up before it: a low bank, here higher, there gone.
        wall = wall + c['shingle'] * np.exp(-((coast - 9) / 5.5) ** 2) * np.clip(0.55 + 1.6 * w.noise(165, 70, 2), 0, 1)
    new = np.minimum(top, wall)
    k = smooth(9, 14, top) * (1 - smooth(70, 105, coast)) * (coast > 0)
    if c.get('shingle'):
        # Of the old shore something stands outside the line the coast is drawn by: it would be left as a row of cones before the cliff.
        rest = (coast <= 0) & (h > 0.3)
        h = np.where(rest, h + (np.minimum(h, wall) - h) * smooth(9, 14, top), h)
    return (h + (new - h) * k).astype(np.float32)


def even(w, h, much, seed=170, soft=24, lines=()):
    """The land without the marks of the first drawing (combs beside every brook, steps of the grid), with a little unrest of its own. With `soft` small the
    hills keep their own roughness, and only along the `lines` they are evened out."""
    calm = blur(blur(h, 14, CELL), 20, CELL)
    if soft < 20:
        near = np.full(w.shape, 1e3, np.float32)
        for l in lines:
            if l['kind'] == 'river' and depth(w, l).max() > -50:
                win, d, _s, _v = lie(w, l['x'], l['z'], [], 190)
                near[win] = np.minimum(near[win], d)
        calm = calm + (blur(h, soft, CELL) - calm) * smooth(70, 180, near)
    return calm + much * (1.5 * w.noise(seed, 84, 3) + 0.5 * w.noise(seed + 1, 27, 2))


def oval(w, x, z, long, wide, turn, seed, rag=0.55):
    """Inside below nought, in metres to the shore: no oval at all once its shore has bays."""
    a = np.radians(turn)
    dx, dz = w.xs - x, w.zs - z
    u, v = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    v = v + 0.35 * wide * np.sin(u / long * 1.9 + seed)
    n = noise(w, 1300 + seed, 62, 3) + 0.5 * noise(w, 1301 + seed, 24, 2)
    return (np.hypot(u / long, v / wide) * (1 + rag * n) - 1) * np.sqrt(long * wide)


def ended(w, lines):
    """A brook ends in the first larger water it comes to, and does not cross it to end in another."""
    out = list(lines)
    for i, r in enumerate(out):
        if r['kind'] != 'river' or depth(w, r).max() <= 0:
            continue
        first = None
        for o in out:
            if o is r or o['kind'] != 'river' or o['half'].max() <= r['half'].max():
                continue
            d = np.hypot(r['x'][:, None] - o['x'][None], r['z'][:, None] - o['z'][None])
            j = d.argmin(1)
            touch = np.flatnonzero((d.min(1) < 0.8 * o['half'][j] + 0.5 * r['half']) & (depth(w, r) > 0))
            if len(touch) and 6 <= touch[0] < len(r['x']) - 2 and (first is None or touch[0] < first[0]):
                first = int(touch[0]), o, int(j[touch[0]])
        if first:
            k, o, j = first
            r = {f: (v[:k + 1].copy() if isinstance(v, np.ndarray) and v.ndim and len(v) == len(r['x']) else v) for f, v in r.items()}
            r['x'][-1], r['z'][-1] = o['x'][j], o['z'][j]
            out[i] = r
    return out


def outside(lake):
    return cv2.distanceTransform((~lake).astype(np.uint8), cv2.DIST_L2, 5) * CELL


def rimmed(h, lake, lv, streamside, away):
    """Whatever runs past it and is laid beside it, a lake keeps its bed and its rim."""
    return np.where((away > 0) & (away < 34) & (streamside > 4), np.maximum(h, lv + 0.4 + 0.03 * away), np.where(lake, np.minimum(h, lv - 0.3), h)).astype(np.float32)


def reshaped(w, h, q, name, parts, rag=0.42, ring=31):
    """A lake that was drawn with a round brush gets arms and bays, at its old height and in its old place. parts: (x, z, how long, how wide, which way).
    Returns the ground, the map of what lies under which lake, where it is wet here, and how high it stands."""
    n = [l['name'] for l in q['lakes']].index(name) + 1
    lv, under = q['lakes'][n - 1]['level'], q['under'].copy()
    part = under[w.win]
    was = part == n
    e = np.min([oval(w, x, z, long, wide, turn, 80 + k, rag) for k, (x, z, long, wide, turn) in enumerate(parts)], 0)
    # The old rim goes: the ground runs on over it as it does further out.
    near = cv2.dilate(was.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ring, ring))) > 0
    _d, (beyond,) = H.paint_cells(~near, [h], CELL)
    k = 1 - smooth(ring * 2.5 - 45, ring * 2.5 - 5, outside(was))
    h = (h + (np.maximum(blur(np.where(near, beyond, h).astype(np.float32), 24, CELL), lv + 1.2) - h) * k).astype(np.float32)
    # Here a strand, there rock a few steps from the water.
    h = np.where(e < 60, np.minimum(h, lv + 0.6 + 0.10 * np.maximum(e, 0) + 1.9 * np.maximum(e - 16 - 34 * np.clip(0.5 + 1.4 * noise(w, 192, 110, 2), 0, 1), 0)), h)
    h = np.where(e < 0, lv - 0.3 - 5.5 * smooth(0, 34, -e), np.where(e < 40, np.maximum(h, lv + 0.35 + 0.05 * e), h)).astype(np.float32)
    part[was] = 0
    part[e < 0] = n
    return h, under, e < 0, lv


def pond(w, h, e, deep, ids, lakes, wet, sea):
    """Shallow water in a hollow of its own: `e` metres to its shore, below nought inside. Writes its number into `ids`."""
    # Two waters of different height never touch.
    e = np.maximum(e, 22 - outside(wet)) if wet.any() else e
    n, lab, stat, _c = cv2.connectedComponentsWithStats((e < -4).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        if stat[i, cv2.CC_STAT_AREA] < 40:
            continue
        here = lab == i
        out = outside(here)
        # It is cut into the slope it lies on, never dammed up above it.
        lv = round(float(np.percentile(h[here], 12)) - 0.15, 2)
        lakes.append(dict(name='', kind='swamp', level=lv))
        f = blur(e.astype(np.float32), 6, CELL) + 4
        f = np.where(here, np.minimum(f, -0.5), np.where(out < 30, np.maximum(f, 0.55 * (out - 3)), 1e3))
        floor = np.where(f < 0, lv - deep * smooth(0, 24, -f), lv + 0.06 * f)
        h = np.where(f < 0, np.minimum(h, floor), np.where((f < 12) & ~sea, np.maximum(h, floor), h)).astype(np.float32)
        ids[here | (out < 11)] = len(lakes)
        wet = wet | here
    return h, wet


def pushed(w, lines, pushes):
    """Rivers led aside where the drawing says so, all by one field, so that what met still meets. pushes: (x, z, by x, by z, how far around)."""
    out = []
    for r in lines:
        if r['kind'] == 'river':
            x, z = np.asarray(r['x'], float).copy(), np.asarray(r['z'], float).copy()
            for a, b, dx, dz, far in pushes:
                g = np.exp(-(((x - a) ** 2 + (z - b) ** 2) / far ** 2))
                x, z = x + dx * g, z + dz * g
            if np.hypot(x - r['x'], z - r['z']).max() > 0.5:
                r = dict(r, x=x, z=z)
        out.append(r)
    return out


def redrawn(r, pts, seed, wild=0.0):
    """One river between two of its own points on another course: `pts` begins and ends on the old one."""
    i, j = (int(np.argmin(np.hypot(r['x'] - a, r['z'] - b))) for a, b in (pts[0], pts[-1]))
    x, z = np.array([p[0] for p in pts], float), np.array([p[1] for p in pts], float)
    x[0], z[0], x[-1], z[-1] = r['x'][i], r['z'][i], r['x'][j], r['z'][j]
    # Round every bend, not across it.
    x, z = curve(x, z, 8.0)
    t = np.linspace(0, 1, len(x))
    n = len(r['x'])
    old = np.linspace(0, 1, j - i + 1)
    out = {}
    for f, v in r.items():
        if isinstance(v, np.ndarray) and v.ndim and len(v) == n:
            mid = x if f == 'x' else z if f == 'z' else np.interp(t, old, v[i:j + 1])
            out[f] = np.r_[v[:i], mid, v[j + 1:]]
        else:
            out[f] = v
    return out


def curve(x, z, step):
    """A smooth line through all the points of a drawing (Catmull and Rom, evenly paced)."""
    p = np.stack([x, z], 1)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        t = np.linspace(0, 1, max(3, int(np.hypot(*(c - b)) / 3)), endpoint=False)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack([*out, p[-2:-1]])
    return H.resample([q[:, 0], q[:, 1]], step)


def bed(r, seed, wild=1.0, falls=0):
    """Banks, bars and a depth for a river people live beside: about as wide as they know it, broad and shallow on the inside of its bends."""
    x, z = r['x'], r['z']
    s, n = H.along(x, z), len(x)
    lv = np.minimum.accumulate(H.ease(np.asarray(r['level'], float), 2))
    if falls:
        # In the hills it comes down in steps: a stretch that hardly falls, a fall, the next stretch.
        ends = 1 - smooth(0, 40, np.minimum(s, s[-1] - s))
        if 'fast' in r:
            # Where a road goes through, and in a village, the water stands as high as people know it.
            ends = np.maximum(ends, r['fast'])
        lv = np.minimum.accumulate(B.falls(lv, s, seed, falls, 0.2) * (1 - ends) + (lv - 0.08 * ('fast' in r)) * ends)
    elif 'fast' in r:
        lv = np.minimum.accumulate(lv - 0.1 * r['fast'])
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 2)
    half = r['half'] * np.clip(1 + wild * (0.45 * fbm(s, np.full(n, seed * 5.9), SEED + 763, 130, 3) - 0.22 * smooth(0.03, 0.2, slope)), 0.7, 1.5)
    if r.get('young'):
        # Out of the ground comes a brook, not a river.
        half = np.maximum(half * (0.4 + 0.6 * smooth(0, 160, s)), np.minimum(half, 1.5))
    turn = H.ease(np.clip(1.6 * B.turning(x, z, max(5, int(3.5 * np.median(half) / 8))), -1, 1), 1.5)
    bar = 1.4 + 0.8 * half * (1 - smooth(0.06, 0.3, slope))
    left, right = 1.2 + bar * np.clip(0.55 - 0.8 * turn, 0, 1.4), 1.2 + bar * np.clip(0.55 + 0.8 * turn, 0, 1.4)
    bank = np.clip(0.5 + 0.045 * half + 0.5 * fbm(s, np.full(n, seed * 1.9), SEED + 764, 140, 2), 0.4, 1.3)
    deep = 0.35 + 0.13 * half
    for a, b, *to in r.get('fords', ()):
        # Where one wades through: wider, stones under foot, and the banks go down to it. A third number says how deep it is there, for carts.
        near = 1 - smooth(12, 34, np.hypot(x - a, z - b))
        half, deep, bank = half * (1 + 0.3 * near), deep + ((to[0] if to else 0.55) - deep) * near, bank + (0.35 - bank) * near
        left, right = left + 5 * near, right + 5 * near
    if lv[-1] < 0.05:
        half, bank = half * (1 + 0.8 * (1 - smooth(10, 110, s[-1] - s))), np.minimum(bank, 0.35 + 0.4 * lv)
    out = {k: v for k, v in r.items() if k not in ('young', 'fords', 'fast')}
    return dict(out, level=lv, half=half, bedL=half + left, bedR=half + right, deep=deep, bank=bank, crust=np.zeros(n), shaped=1, seed=seed)


def led(r, pts):
    """A river that ended in the open runs on: to the sea, or to where it meets another."""
    x, z = curve(np.r_[r['x'][-3], r['x'][-1], [p[0] for p in pts]].astype(float), np.r_[r['z'][-3], r['z'][-1], [p[1] for p in pts]].astype(float), 8.0)
    k = int(np.argmin(np.hypot(x - r['x'][-1], z - r['z'][-1]))) + 1
    n, t = len(r['x']), np.linspace(0, 1, len(x) - k + 1)[1:]
    end = dict(level=0.0)
    out = {f: (np.r_[v, x[k:] if f == 'x' else z[k:] if f == 'z' else v[-1] + (end.get(f, v[-1]) - v[-1]) * t] if isinstance(v, np.ndarray) and v.ndim and len(v) == n else v) for f, v in r.items()}
    out['mouth'] = 'sea'
    return out


def rejoin(lines, r, was):
    """What flowed into a river before it was led elsewhere flows into it again: cut off where it first meets it, or led on to it."""
    out = []
    left = np.array([np.hypot(r['x'] - a, r['z'] - b).min() for a, b in zip(was['x'], was['z'])]) > 3
    was = was['x'][left], was['z'][left]
    for o in lines:
        if o is r or o['kind'] != 'river' or np.hypot(was[0] - o['x'][-1], was[1] - o['z'][-1]).min() > 26:
            out.append(o)
            continue
        d = np.hypot(o['x'][:, None] - r['x'][None], o['z'][:, None] - r['z'][None])
        j, near = d.argmin(1), d.min(1)
        hit = np.flatnonzero(near < 0.7 * r['half'][j])
        n = len(o['x'])
        if len(hit) and hit[0] > 4:
            k = int(hit[0]) + 1
            o = {f: (v[:k].copy() if isinstance(v, np.ndarray) and v.ndim and len(v) == n else v) for f, v in o.items()}
        else:
            # On over the meadow to a point a little downstream.
            q = min(len(r['x']) - 1, int(j[-1]) + 5)
            # It turns downstream before it gets there.
            cx, cz = curve(np.array([o['x'][-6], o['x'][-2], o['x'][-1] * 0.35 + r['x'][q] * 0.65 + 0.3 * (o['x'][-1] - o['x'][-6]), r['x'][q]]), np.array([o['z'][-6], o['z'][-2], o['z'][-1] * 0.35 + r['z'][q] * 0.65 + 0.3 * (o['z'][-1] - o['z'][-6]), r['z'][q]]), 8.0)
            k = int(np.argmin(np.hypot(cx - o['x'][-2], cz - o['z'][-2]))) + 1
            o = {f: (np.r_[v[:-1], cx[k:] if f == 'x' else cz[k:] if f == 'z' else np.full(len(cx) - k, v[-1])] if isinstance(v, np.ndarray) and v.ndim and len(v) == n else v) for f, v in o.items()}
        q = int(np.argmin(np.hypot(r['x'] - o['x'][-1], r['z'] - o['z'][-1])))
        o['x'][-1], o['z'][-1] = r['x'][q], r['z'][q]
        lv, s = np.asarray(o['level'], float), H.along(o['x'], o['z'])
        end = float(r['level'][q])
        # It comes down to the level of the river it goes into over its last stretch.
        o['level'] = np.minimum.accumulate(np.maximum(np.where(lv < end, end, lv + (end - lv) * smooth(s[-1] - 90, s[-1], s)), end))
        o['mouth'] = 'river'
        out.append(o)
    return out


def plain(w, h, r, o, seed, held):
    """The valley of a river: a plain it has laid down itself, wide inside its bends, and where it leans against the land the land breaks off.

    room: half the width of the plain in the middling case; wall: how readily the outer bank of a bend is a cliff."""
    there = (r['x'] > w.x0 - 60) & (r['x'] < w.xs[0, -1] + 60) & (r['z'] > w.z0 - 60) & (r['z'] < w.zs[-1, 0] + 60)
    if there.sum() < 4:
        return h, None
    k = np.flatnonzero(there)
    a, b = k[0], k[-1] + 1
    s = H.along(r['x'], r['z'])
    over = max(3, int(round(4 * float(np.median(r['half'])) / 8)))
    turn = np.clip(1.5 * B.turning(r['x'], r['z'], over), -1, 1)
    turn = H.ease(turn, 2)
    bl, br, bank = r['bedL'], r['bedR'], r['bank']
    calm = H.ease(r['level'], 8)
    win, d, side, (lv, bL, bR, bk, tn, cl, end) = lie(w, r['x'][a:b], r['z'][a:b], [v[a:b] for v in (r['level'], bl, br, bank, turn, calm, np.minimum(s, s[-1] - s))], o['room'] * 3 + 90)
    away = np.maximum(d - np.where(side > 0, bL, bR), 0)
    # To the right positive: then the left bank lies outside.
    outer = tn * side
    n = np.clip(0.5 + 1.3 * fbm(w.xs[win], w.zs[win], SEED + 1120 + seed, 5 * o['room'], 3), 0, 1)
    room = o['room'] * (0.35 + 1.25 * n) * np.clip(1 - 1.15 * outer, 0.06, 2.1) + 2
    fray = 1 + 0.5 * fbm(w.xs[win], w.zs[win], SEED + 1121 + seed, 44, 2)
    out = np.maximum(away * fray - room, 0)
    steep = smooth(0.08, 0.26, outer + 0.5 * (o.get('wall', 0.5) - 0.5) + 0.35 * fbm(w.xs[win], w.zs[win], SEED + 1122 + seed, 160, 2))
    steep = steep * smooth(3.5, 6.5, h[win] - lv - bk)
    if o.get('falls'):
        # Beside a fall the ground goes down as a slope: one walks round it.
        lv = lv + (cl - lv) * smooth(4, 24, away)
    floor = lv + bk + 0.013 * away + 0.5 * fbm(w.xs[win], w.zs[win], SEED + 1123 + seed, 46, 2) * smooth(2, 14, away)
    upper = floor + (o.get('rise', 0.26) + 2.0 * steep) * out
    if not o.get('cuts', 1):
        # What stands beside it was drawn: it only keeps its own banks low.
        upper = floor + 0.25 * np.maximum(away - 6, 0) + 1e3 * smooth(16, 40, away)
    # The plain lies nowhere lower than its banks: where the river ran before, there is ground now.
    lower = floor - 0.6 - 0.30 * out
    fits = np.clip(h[win], lower, np.maximum(upper, lower))
    keep = (1 - held[win]) if held is not None else 1
    keep = np.maximum(keep, 1 - smooth(4, 16, away))
    new = h.copy()
    new[win] = np.where(d < o['room'] * 3 + 90, h[win] + (fits - h[win]) * keep, h[win])
    rock(w, win, (steep > 0.5) & (out > 0) & (upper < h[win] + 3) & (h[win] - floor > 5) & (keep > 0.5) & bool(o.get('cuts', 1)))
    streamside = np.full(w.shape, 1e3, np.float32)
    streamside[win] = away
    return new.astype(np.float32), streamside


def waters(w, h, lines, keep, sites, lies=(), big=dict(room=78, wall=0.62), small=dict(room=20, wall=0.5, rise=0.22), heads=6.5, wild=1.0, over=7, first=200, falls=0, roads=()):
    """Every river that runs here gets a bed, a plain and, where it begins, a face to come out of. Abroad it stays what it is to the last number.
    lies: (x, z, how it lies) for rivers that are not like the others. Returns the ground, the lines, and metres to the nearest bank."""
    fresh, streamside = {}, np.full(w.shape, 1e3, np.float32)
    for k in sorted(range(len(lines)), key=lambda k: -float(np.max(lines[k]['half'])) if lines[k]['kind'] == 'river' else 0):
        r, inside = lines[k], depth(w, lines[k])
        if r['kind'] != 'river' or inside.max() < 12:
            fresh[k] = {f: v for f, v in r.items() if f not in ('fords', 'young')}
            continue
        meets = any(o is not r and o['kind'] == 'river' and np.hypot(o['x'] - r['x'][0], o['z'] - r['z'][0]).min() < 14 for o in lines)
        r_ = dict(r, young=not meets and inside[0] > 0)
        if len(roads):
            s = H.along(r['x'], r['z'])
            near = np.min([np.hypot(l['x'][:, None] - r['x'], l['z'][:, None] - r['z']).min(0) for l in roads], 0) < 14
            near |= w.at(keep, r['x'], r['z']) > 0.5
            r_['fast'] = 1 - smooth(14, 50, np.abs(s[:, None] - s[near]).min(1)) if near.any() else np.zeros(len(s))
        # A river's dice are its number at the time it was last drawn (sculpt.py, anew): what other countries drop from the list must not shift them.
        no = r.get('no', k)
        new = bed(r_, first + no, wild, falls)
        new['head'], new['mouth'] = r.get('head') or ('river' if meets else 'spring'), r.get('mouth') or ('sea' if r['level'][-1] < 0.05 else 'river')
        t, out = smooth(0, 60, inside), inside <= 4
        for f in ('level', 'half'):
            new[f] = np.where(inside <= 0, r[f], r[f] + (new[f] - r[f]) * t)
        for f in ('bedL', 'bedR'):
            new[f] = np.maximum(new[f], new['half'] + 1)
        if r.get('shaped'):
            for f in ('bedL', 'bedR', 'deep', 'bank', 'crust'):
                new[f] = np.where(out, r[f], new[f])
        else:
            # Abroad it keeps the plain trough it had: a depth of nought says so (land/data.ts).
            new['deep'] = np.where(out, 0.0, new['deep'])
        fresh[k] = new
        wide = float(np.max(np.where(inside > 0, r['half'], 0))) > over
        o = next((o for a, b, o in lies if np.hypot(new['x'] - a, new['z'] - b).min() < 12), big if wide else small)
        h, side = plain(w, h, new, o, no, None if wide and not o.get('held') else keep)
        if side is not None:
            streamside = np.minimum(streamside, side)
        if heads and not meets and inside[0] > 30 and w.at(keep, r['x'][:1], r['z'][:1])[0] < 0.3:
            h = spring(w, h, new, no, heads, sites)
    # What flows into a larger river goes down into its bed, and does not end on a sill over it.
    for k, r in fresh.items():
        if not r.get('shaped') or r['kind'] != 'river' or depth(w, r)[-1] < 0:
            continue
        for o in fresh.values():
            if o is not r and o['kind'] == 'river' and 'deep' in o:
                d = np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1])
                j = int(np.argmin(d))
                if d[j] < 14 and o['half'][j] > r['half'][-1]:
                    s = H.along(r['x'], r['z'])
                    least = (o['deep'][j] or 0.4 + 0.13 * min(o['half'][j], 28)) + max(0.0, float(r['level'][-1] - o['level'][j]))
                    r['deep'] = np.where(r['deep'] > 0, np.maximum(r['deep'], least * (1 - smooth(4, 26, s[-1] - s))), 0)
    return h, [fresh[k] for k in range(len(lines))], streamside


def hollow(w, h, pts, half, level, seed, wall=0.6):
    """A bed the water has left: broad, flat, its old banks still standing. pts: from where it left the river to where it came back; level: over the river there, at both ends."""
    x, z = curve(np.array([p[0] for p in pts], float), np.array([p[1] for p in pts], float), 7.0)
    s = H.along(x, z)
    lv = np.interp(s, [0, s[-1]], level) + 0.25 * fbm(s, np.full(len(s), seed * 3.3), SEED + 1130, 60, 2)
    turn = H.ease(np.clip(1.5 * B.turning(x, z, 6), -1, 1), 2)
    hw = along(pts, half, x, z) * (1 + 0.4 * fbm(s, np.full(len(s), seed * 1.7), SEED + 1131, 120, 2))
    X, Z = shaken(w, 40 * seed + 900, pts, 260, (10, 95), (5, 38), (1.8, 16))
    win, d, side, (y, hf, tn) = lie(w, x, z, [lv, hw, turn], 210, X, Z)
    outer = tn * side
    out = np.maximum(d - hf, 0)
    room = 10 + 70 * np.clip(-outer + 0.25, 0, 1)
    steep = smooth(-0.05, 0.2, outer + 0.4 * (wall - 0.5) + 0.7 * noise(w, 172, 150, 2)[win]) * smooth(4, 7.5, h[win] - y)
    # A lip one steps over, a meadow inside the bend, and outside the bank it once cut.
    cut = y + 1.7 * smooth(0, 7, out) + 0.02 * out + (0.28 + 1.9 * steep) * np.maximum(out - room, 0)
    new = h.copy()
    new[win] = np.where(d < 210, np.minimum(h[win], cut), h[win])
    rock(w, win, (d < 210) & (steep > 0.5) & (out > room) & (cut < h[win] + 3) & (h[win] - y > 6))
    low = d < hf
    new[win] = np.where(low, np.minimum(new[win], y + 0.4 * (d / hf) ** 2), new[win])
    return new.astype(np.float32)


# ---------------------------------------------------------------- a whole country

def border(w, to=45):
    """0 on the border and outside, 1 well inside: outside not one cell changes."""
    return smooth(0, to, w.inside - 6)


def held(w, spots, far=70):
    """1 where the ground stays as it is to the centimetre, running out over `far` metres. spots: (x, z, r) or (x, z, r, far)."""
    out = np.zeros(w.shape, np.float32)
    ragged = 1 + 0.35 * w.noise(171, 90, 2)
    for x, z, r, *f in spots:
        d = np.hypot(w.xs - x, w.zs - z)
        out = np.maximum(out, 1 - smooth(0, 1, np.maximum(d - r, 0) * ragged / (f[0] if f else far)))
    return out


def relevelled(w, roads, h, steepest=0.2, sunk=()):
    """The roads stay where they are and lie on the new ground: cut in or banked up a little, never steeper than `steepest`. What goes over water and
    over the border keeps its height."""
    out, mine = [], []
    for l in roads:
        inside = depth(w, l)
        if inside.max() < 24:
            out.append(l)
            continue
        s, flag = H.along(l['x'], l['z']), np.asarray(l.get('flag', np.zeros(len(l['x']))))
        fixed = (inside < 24) | (cv2.dilate((flag > 0).astype(np.uint8), np.ones((5, 1), np.uint8)).ravel() > 0)
        ground = np.where(inside > -900, w.at(h, l['x'], l['z']), l['level'])
        lv = np.where(fixed, l['level'], H.ease(ground.astype(float), 2.2))
        for a, b, far, low in sunk:
            # Worn into the ground by four hundred years of wheels.
            lv = np.where(fixed, lv, lv - low * (1 - smooth(0.5 * far, far, np.hypot(l['x'] - a, l['z'] - b))))
        lv = Road.limit(lv, s, steepest, fixed, 6000)
        lv = np.where(fixed, l['level'], lv)
        if l.get('dug') != 1:
            k = np.flatnonzero(inside > 4)
            was = l['dug'] if isinstance(l.get('dug'), tuple) else (int(k[0]), int(k[-1]) + 1)
            l = dict(l, dug=(min(was[0], int(k[0])), max(was[1], int(k[-1]) + 1)))
        l = dict(l, level=lv)
        out.append(l)
        mine.append(l)
    return out, mine


def scree(w, away, tall, apart):
    """What has come down from a wall lies at its foot, in heaps, here broad and there gone."""
    wide = 17 * np.clip(0.35 + 1.7 * noise(w, 173, 48, 3), 0, 1.3) * np.clip(tall / 24, 0.25, 1) * apart
    return np.maximum(wide - away, 0) * 0.42


def eased(h, hold, walls=None, rounds=7, least=0.46):
    """What is too steep for a meadow and too easy for a wall gives way until it is a slope one walks; walls keep their face."""
    walls = np.zeros(h.shape, bool) if walls is None else walls
    for _ in range(rounds):
        s = U.slope(blur(h, 4, CELL))
        wall = cv2.dilate(((s > 1.12) | walls).astype(np.uint8), np.ones((3, 3), np.uint8))
        mid = blur(cv2.dilate((smooth(least, least + 0.14, s) * (wall == 0)).astype(np.float32), np.ones((3, 3), np.uint8)), 7, CELL) * (1 - blur(wall.astype(np.float32), 4, CELL).clip(0, 1))
        h = np.where(hold, h, h + (blur(h, 15, CELL) - h) * 0.85 * mid).astype(np.float32)
    return h


def blunted(h, hold, much=3.5):
    """No needles: what stands over everything twenty-five metres round it comes down, until it is a knoll."""
    y, x = np.mgrid[-7:8, -7:8]
    d = np.hypot(x, y)
    ring = ((d >= 4.6) & (d <= 6.4)).astype(np.uint8)
    for _ in range(3):
        most = cv2.dilate(h, ring) + much
        h = np.where(hold, h, np.minimum(h, most + 0.15 * np.maximum(h - most, 0))).astype(np.float32)
    return h


def finish(done, w, h, streams, streamside, still, keep, sites, say, roads=None, nest=(), crisp=None, pairs=(), rock=1.0, sunk=(), pools=None, pits=True, crumbs=0, coast=None):
    """What all of them have in common once the landforms stand: ground or wall and nothing between, scree, roads, places, ways out of every hollow."""
    p, q = done['people'], done['water']
    old = p['h'][w.win].astype(np.float32)
    pools = np.zeros(w.shape, bool) if pools is None else pools
    wet = still | pools | (streamside < 5)
    dug, laid = relevelled(w, p['roads'] if roads is None else roads, h, sunk=sunk)
    road = np.full(w.shape, 1e3, np.float32)
    for l in laid:
        win, d, _s, (hw,) = lie(w, l['x'], l['z'], [l['half']], 60)
        road[win] = np.minimum(road[win], d - hw)
    hold = wet | (keep > 0.6) | (road < 2)
    calm = np.zeros(w.shape, np.float32)
    for t in sites:
        calm = np.maximum(calm, 1 - smooth(t['r'] + 4, t['r'] + 30, np.hypot(w.xs - t['x'], w.zs - t['z'])))
    if crisp:
        h, _low, _wall = M.crisp(w, h, hold, np.maximum(calm, keep), crisp)
    h = eased(h, hold, w.__dict__.get('walls'))
    if crumbs:
        h = blunted(h, hold)
        h = M.crumbs(h, hold | (cv2.dilate(hold.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0), crumbs)
    steep = U.slope(h) > 0.95
    tall = blur(cv2.dilate(np.where(steep, h - cv2.erode(h, np.ones((9, 9), np.uint8)), 0).astype(np.float32), np.ones((7, 7), np.uint8)), 9, CELL)
    away = cv2.distanceTransform((~steep).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    foot = h < blur(h, 22, CELL) - 0.3
    apart = smooth(2, 14, streamside) * smooth(4, 18, road) * (1 - calm) * (1 - keep) * rock
    if coast is not None:
        # The sea takes away what falls into it: under a cliff on the shore no heap stands.
        apart = apart * smooth(34, 66, coast)
    h = np.where(still | steep | ~foot, h, h + scree(w, away, tall, apart) * smooth(5, 10, tall)).astype(np.float32)
    # Its own border first, then roads and places, or they would be laid into ground that is not there.
    b = border(w)
    new = np.where(still, old, old + (h - old) * b).astype(np.float32)
    whole = p['h'].copy()
    whole[w.win] = new
    before = whole.copy()
    for t in sites:
        if t['kind'] in ('town', 'village', 'capital') and t['id'] not in nest:
            continue
        T.nestle(whole, t, CELL)
    d_, (level, half) = H.paint(streams, whole.shape, CELL)
    again, laid = relevelled(w, p['roads'] if roads is None else roads, whole[w.win], sunk=sunk)
    whole = R.dig(whole, laid, d_, half)
    part = whole[w.win]
    kept = np.clip(np.maximum(1 - b, smooth(0.55, 0.95, keep)), 0, 1)
    was = before[w.win]
    part[:] = np.where((w.inside <= 6) | still, p['h'][w.win], was + (part - was) * np.minimum(b * 1.6, 1))
    part[:] = np.where(keep > 0.999, old, part)
    h = part.copy()
    # No hollow one falls into and never leaves.
    hold = still | (keep > 0.6) | (w.inside < 12)
    h = K.fill(w, h, (~(wet | hold | (road < 2))).astype(np.float32))
    was = h.copy()
    h = U.ways_up(w, h, still, w.inside > 20, say)
    if len(pairs):
        h = U.between(w, h, still, pairs, say)
    # Never into a village, a road or the bed of a river.
    h = np.where(hold | (streamside < 5) | (road < 1), was, h)
    _n, lab, stat, _c = cv2.connectedComponentsWithStats(((U.slope(h) < 0.76) & ~still).astype(np.uint8), connectivity=4)
    base = still | pools | (streamside < 6) | (lab == 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA])))
    full, _r, _o = flood(h, base, 0.12, 0)
    # On ground as flat as a fen a hollow is a wet spot and nobody's trap.
    pit = (full > h + 0.3) & ~hold & ~pools & bool(pits)
    say(f'  {int(pit.sum()) * 25} m2 of pits filled')
    h = np.where(pit, full, h).astype(np.float32)
    whole[w.win] = h
    sl, m = U.slope(h), (w.inside > 0) & ~still
    say(f'the ground: {float((sl[m] < 0.6).mean()) * 100:.0f} % to walk on, {float((sl[m] > 1.2).mean()) * 100:.0f} % rock')
    return whole, again


def handed(done, w, whole, streams, roads, sites, moved, coast5=None, lakes=None, under=None, pool=None, cold=None):
    """What a stage gives to the next one and to `pack`."""
    from people import face
    p, q, g = done['people'], done['water'], done['shape']
    by = {t['id']: t for t in sites}
    all_ = [dict(by.get(s['id'], s)) for s in p['sites']]
    d, (level, half) = H.paint(streams, whole.shape, CELL)
    dr, (_l, hr) = H.paint(roads, whole.shape, CELL, ('level', 'half'))
    ten = lambda a, fill=0.0: (lambda m: (m.__setitem__(w.win, a), m)[1])(np.full(whole.shape, fill, np.float32))[::2, ::2]
    here = (w.inside > 0).astype(np.float32)
    none = np.zeros(w.shape, np.float32)
    built = p.get('built')
    if built is not None and moved:
        xs, zs = np.meshgrid(np.linspace(-HALF, HALF, 1025, dtype=np.float32), np.linspace(-HALF, HALF, 1025, dtype=np.float32))
        built = built.copy()
        for s in all_:
            if s['id'] in moved:
                built = np.maximum(built, 1 - smooth(s['r'] * 0.9, s['r'] * 1.4 + 10, np.hypot(xs - s['x'], zs - s['z'])))
    people = dict(p, h=whole.astype(np.float32), sites=all_, roads=roads, d_road=(dr - hr)[::2, ::2], **({'built': built} if built is not None else {}))
    water = dict(q, rivers=streams, d=d, level=level, half=half, **({'lakes': lakes} if lakes is not None else {}), **({'under': under} if under is not None else {}), **({'pool': pool} if pool is not None else {}))
    return dict(people=people, water=water, shape=dict(g, **({'coast': coast5} if coast5 is not None else {})), new=dict(w=ten(here), young=ten(none), cold=ten(none if cold is None else cold), away=ten(none + 1e3, 1e3)),
                moved=sorted(moved), at={s['id']: [s['x'], s['z'], s['r']] for s in sites}, plan=dict(places=[], links=[]))


def shelf(done, w, x, z, long, wide, turn, deep, seed=140):
    """A flat floor under shallow water in one part of a mere, for what stands in it: `deep` metres under the surface. Water, shore and all else stay."""
    p, q = done['people'], done['water']
    r, c = int(round((z - w.z0) / CELL)), int(round((x - w.x0) / CELL))
    n = int(q['pool'][w.win][r, c])
    assert n, 'no water there'
    lv, h = q['lakes'][n - 1]['level'], p['h'].copy()
    part, here = h[w.win], q['pool'][w.win] == n
    floor = lv - deep + 0.07 * noise(w, seed, 22, 2)
    lift = (1 - smooth(0, 16, oval(w, x, z, long, wide, turn, seed, 0.4))) * here
    part[:] = np.maximum(part, part + (floor - part) * lift)
    return dict(done, people=dict(p, h=h))
