"""The pencils a zone of the continent is given its shape with: high country that breaks off in an edge, gorges and combes cut into it, rocky hills, terraces, coves and stacks at the sea. What is drawn
stands in a file of data per zone (saltshape.py); nothing here knows which zone it is. Metres on the map, x to the east, z to the south; every form works on any grid, so the ten metres places are looked
for on and the five metres of the finished land are the same land."""
import hashlib
import os

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter1d

from native import CACHE, carve, f32, fbm, flood, gather, line_field, slump
from relief import smooth, warp

SEED = 90210


def curve(pts, step=12.0):
    """A smooth line through the points of a drawing; whatever else a point carries goes along with it."""
    p = np.array(pts, float)
    if len(p) < 3:
        return p
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        t = np.linspace(0, 1, max(2, int(np.hypot(*(c - b)[:2]) / step)), endpoint=False)[:, None]
        s = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
        # Only the way is rounded; heights and widths go straight from one point to the next, or a brook would run uphill.
        s[:, 2:] = (b + (c - b) * t)[:, 2:]
        out.append(s)
    return np.vstack([*out, p[-1:]])


class Sheet:
    """The grid one draws on: where its points are, and a window of it round whatever is drawn."""
    def __init__(self, xs, zs):
        self.xs, self.zs, self.x0, self.z0 = xs, zs, float(xs[0, 0]), float(zs[0, 0])
        self.cell = float(xs[0, 1] - xs[0, 0])

    def box(self, pts, far):
        n, p = self.xs.shape, np.asarray(pts, float)
        lo = [int(np.clip((v.min() - far - o) / self.cell, 0, m - 2)) for v, o, m in ((p[:, 1], self.z0, n[0]), (p[:, 0], self.x0, n[1]))]
        hi = [int(np.clip(np.ceil((v.max() + far - o) / self.cell), 1, m - 1)) for v, o, m in ((p[:, 1], self.z0, n[0]), (p[:, 0], self.x0, n[1]))]
        return np.s_[lo[0]:hi[0] + 1, lo[1]:hi[1] + 1]

    def noise(self, win, seed, wave, octaves=3, **k):
        return fbm(self.xs[win], self.zs[win], SEED + seed, wave, octaves, **k)

    def shaken(self, win, seed, steps):
        """The map pushed about: what is drawn in it gets bays, buttresses and clefts. steps: (metres, wave)."""
        X, Z = self.xs[win], self.zs[win]
        for k, (much, wave) in enumerate(steps):
            X, Z = warp(X, Z, SEED + 5000 + seed + 11 * k, much, wave, 3)
        return X, Z

    def lie(self, pts, far, seed, steps=()):
        """Round a line: the window, metres to it, and all that its points carry."""
        c = curve(pts)
        win = self.box(c, far)
        X, Z = self.shaken(win, seed, steps)
        cols = [line_field(X, Z, [[(a[0], a[1], a[k]) for a in c]], 1e5) for k in range(2, c.shape[1])]
        return win, cols[0][0], [v for _d, v in cols]


def lay(sheet, win, pins, smoothing=2e-4):
    """An even ground through heights somebody has named: (x, z, y)."""
    p = np.array(pins, float)
    f = RBFInterpolator(p[:, :2] / 1000, p[:, 2], kernel='thin_plate_spline', smoothing=smoothing)
    X, Z = sheet.xs[win], sheet.zs[win]
    k = max(1, int(40 / sheet.cell))
    ax, az = np.append(X[0, ::k], X[0, -1]), np.append(Z[::k, 0], Z[-1, 0])
    small = f(np.stack([v.ravel() for v in np.meshgrid(ax, az)], 1) / 1000).reshape(len(az), len(ax))
    at = lambda v, a: np.interp(v, a, np.arange(len(a)))
    U, V = np.meshgrid(at(X[0], ax), at(Z[:, 0], az))
    return cv2.remap(f32(small), f32(U), f32(V), cv2.INTER_LINEAR if min(small.shape) < 4 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


# ---------------------------------------------------------------- forms

def table(sheet, h, t, k):
    """High country and the edge in which it ends.

    pins: how high it lies, (x, z, y); rim: its outline, (x, z, how wide the slope below is, which share of the height breaks off as a crag at the top); rag: how far the edge leaves its line.
    Below the crag the slope begins steep and runs out, as fallen ground does. Where the land outside is as high as the high country there is no edge."""
    c = curve(np.vstack([t['rim'], t['rim'][:1]]), 20)
    far = max(q[2] for q in t['rim']) + 120
    win, rag = sheet.box(c, far), t.get('rag', 26)
    X, Z = sheet.shaken(win, 40 * k, ((rag, 430), (0.5 * rag, 170), (0.24 * rag, 64), (0.10 * rag, 27)))
    seg = lambda q: line_field(X, Z, [[(a[0], a[1], a[q]) for a in c]], 1e5)
    (d, wide), (_d, crag) = seg(2), seg(3)
    inside = np.zeros(sheet.xs.shape, np.uint8)
    cv2.fillPoly(inside, [np.round(np.stack([(c[:, 0] - sheet.x0), (c[:, 1] - sheet.z0)], 1) / sheet.cell * 16).astype(np.int32)], 1, shift=4)
    put = cv2.remap(inside, f32((X - sheet.x0) / sheet.cell), f32((Z - sheet.z0) / sheet.cell), cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
    d = np.where(put > 0, d, -d)
    top = lay(sheet, win, t['pins']) + t.get('roll', 12.0) * sheet.noise(win, 5100 + k, 460, 4) + 3 * sheet.noise(win, 5130 + k, 140, 3)
    was = h[win]
    # An edge is one all along: however low the high country happens to roll there, it stands `least` metres over the ground before it. Where the rim says grass it may come down.
    rock = smooth(0.5, 0.66, crag)
    front = cv2.blur(was, (2 * int(90 / sheet.cell) + 1,) * 2)
    top = top + np.maximum(t.get('least', 0) - (top - front), 0) * rock * smooth(190, 40, d)
    drop = np.maximum(top - was, 0)
    # How much of it is crag goes up and down along the edge, and where it is meant to be climbed it is a slope of grass.
    share = np.clip(crag * (1 + (1.1 - 0.85 * rock) * sheet.noise(win, 5160 + k, 170, 3)), 0, 0.88)
    share = share * smooth(5, 14, share * drop)
    wall = np.maximum(share * drop / 2.7, 0.01)
    wide = wide * np.clip(0.55 + drop / 130, 0.5, 1.25) * (1 + 0.5 * sheet.noise(win, 5190 + k, 210, 2))
    out = np.maximum(-d, 0)
    below = np.clip(1 - np.maximum(out - wall, 0) / wide, 0, 1)
    face = np.where(out < wall, 1 - share * out / wall, (1 - share) * below ** 1.75)
    h[win] = was + drop * np.where(d >= 0, 1, face)
    return h


def cut(sheet, h, v, k):
    """A valley, a combe, a gorge: down to the floor that is named, never banked up. line: (x, z, y, half the width of its floor, how steep its sides are: 0.4 grass, over 1.2 rock)."""
    # A height that is not named is that of the ground there: so a way up ends level, wherever the hills of chance have put its upper end.
    def ground(x, z):
        c, r = (x - sheet.x0) / sheet.cell, (z - sheet.z0) / sheet.cell
        win = np.s_[max(int(r) - 4, 0):int(r) + 5, max(int(c) - 4, 0):int(c) + 5]
        return float(np.median(h[win]))
    line = [(p[0], p[1], ground(p[0], p[1]) if p[2] is None else p[2], p[3], p[4]) for p in v['line']]
    win, d, (y, half, side) = sheet.lie(line, v.get('far', 260), 300 + 40 * k, v.get('shake', ((10, 120), (4, 42))))
    half = half * (1 + 0.5 * sheet.noise(win, 5400 + k, 130, 2))
    side = side * (1 + 0.55 * sheet.noise(win, 5430 + k, 90, 2))
    out = np.maximum(d - half, 0)
    # The foot of a side is easy, then it goes up; high above the floor a rock wall leans back.
    up = 0.10 * np.minimum(d, 60) + np.where(side < 1.1, side * np.maximum(out - 2, 0) ** 1.08, side * np.maximum(out - 4, 0))
    floor = y + up
    was = h[win]
    if v.get('bank'):
        # Where it comes out of the edge its floor runs on as a spur of the slope, and the road with it.
        was = np.maximum(was, np.where(d < 160, y - v['bank'] * np.maximum(out - 2, 0) + 0.02 * d, -1e3))
    s = 5.0
    # Rounded where side and land meet: nobody has cut it with a knife. Rock keeps its edge.
    soft = np.where(side < 1.1, s * np.clip(1 - np.abs(floor - was) / (2 * s), 0, 1) ** 2, 0)
    h[win] = np.where(d < v.get('far', 260) - 10, np.minimum(was, floor) - 0.5 * soft, h[win])
    return h


def along(pts, step=6.0):
    """A path from its drawing: points every few metres, and how far along it each lies."""
    c = curve([(p[0], p[1]) for p in pts], step)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    t = np.linspace(0, s[-1], max(3, int(s[-1] / step) + 1))
    return np.interp(t, s, c[:, 0]), np.interp(t, s, c[:, 1]), t


def path(sheet, h, p, k):
    """A path feet have worn: a shelf two men wide in the hillside, rising evenly from one end to the other. level: it only follows what is cut there already."""
    if p.get('level'):
        return h
    x, z, t = along(p['line'], 10.0)
    if p.get('over'):
        # Along a crest that has been made for it (spine) it goes up and down with it, and only its steps are taken off.
        c, r = [np.clip(((a - o) / sheet.cell).round().astype(int), 0, n - 1) for a, o, n in ((x, sheet.x0, h.shape[1]), (z, sheet.z0, h.shape[0]))]
        win, d, (lv,) = sheet.lie(np.stack([x, z, gaussian_filter1d(h[r, c].astype(float), 2.0, mode='nearest')], 1), 70, 0)
        h[win] = np.where(d < 7, lv, h[win])
        return h
    at = lambda a, b: float(np.median(h[max(int((b - sheet.z0) / sheet.cell) - 1, 0):, max(int((a - sheet.x0) / sheet.cell) - 1, 0):][:3, :3]))
    y0, y1 = at(x[0], z[0]), at(x[-1], z[-1])
    y = y0 + (y1 - y0) * t / t[-1]
    win, d, (lv,) = sheet.lie(np.stack([x, z, y], 1), 70, 0)
    out = np.maximum(d - 2.6, 0)
    was = h[win]
    # Cut into the slope above, banked up below; both as steep as earth and stones will lie.
    h[win] = np.where(d < 60, np.clip(was, lv - 1.05 * out, lv + 1.5 * out), was)
    return h


def ridge(sheet, h, r, k):
    """A rocky hill or a row of them. line: (x, z, how high over the land, half its width); steep: which side breaks off, degrees (0 south, 90 east); crag: how much of it is rock."""
    pts = r['line'] if len(r['line']) > 1 else [r['line'][0], (r['line'][0][0] + 1, r['line'][0][1] + 1, *r['line'][0][2:])]
    far = max(p[3] for p in pts) * 1.3 + 60
    c = np.array(pts, float)
    win, d, (high, half) = sheet.lie(pts, far, 700 + 40 * k, ((0.20 * c[:, 3].max(), 190), (0.10 * c[:, 3].max(), 70), (5, 30)))
    X, Z, a = sheet.xs[win], sheet.zs[win], np.radians(r.get('steep', 270))
    # Which side of the crest one is on: against the height of the line itself, sampled one way.
    mid = lambda col: line_field(X, Z, [[(p[0], p[1], p[col]) for p in curve(pts)]], 1e5)[1]
    to = ((X - mid(0)) * np.sin(a) + (Z - mid(1)) * np.cos(a)) / np.maximum(d, 6)
    lean = smooth(0.15, 0.75, to)
    wide = half * (1 - 0.55 * lean * r.get('crag', 0.5) * 1.4)
    u = np.clip(1 - d / np.maximum(wide, 1), 0, 1)
    rough = r.get('crag', 0.5)
    body = u ** (1.25 - 0.45 * lean * rough)
    knobs = 1 + rough * (0.34 * sheet.noise(win, 5600 + k, 58, 3, mode='ridged') + 0.26 * sheet.noise(win, 5630 + k, 120, 2)) * smooth(0.25, 0.7, u)
    h[win] += high * body * knobs / (1 + 0.16 * rough)
    return h


def spine(sheet, h, r, k):
    """A comb of rock with a crest one can walk along. line: (x, z, how high over the land, half the width of the crest, how steep on the right hand going along it, how steep on the left)."""
    c = curve(r['line'], 8)
    win = sheet.box(c, 170)
    X, Z = sheet.xs[win], sheet.zs[win]
    of = lambda q: line_field(X, Z, [[(a[0], a[1], a[q]) for a in c]], 1e5)
    (d, high), (_d, half), (_d, right), (_d, left) = of(2), of(3), of(4), of(5)
    run = np.gradient(c[:, :2], axis=0)
    ahead = [line_field(X, Z, [[(a[0], a[1], b) for a, b in zip(c, run[:, q])]], 1e5)[1] for q in (0, 1)]
    mid = [of(q)[1] for q in (0, 1)]
    on_right = smooth(-0.3, 0.3, ((Z - mid[1]) * ahead[0] - (X - mid[0]) * ahead[1]) / np.maximum(d * np.hypot(*ahead), 1e-3))
    side = (left + (right - left) * on_right) * (1 + 0.7 * sheet.noise(win, 6100 + k, 46, 3))
    out = np.maximum(d - half * (1 + 0.5 * sheet.noise(win, 6130 + k, 60, 2)), 0)
    # Buttresses and clefts come forward out of its flanks, and below them lies what has fallen.
    teeth = 7 * sheet.noise(win, 6160 + k, 34, 3, mode='ridged') * smooth(4, 22, out)
    crest = cv2.GaussianBlur(h, (0, 0), 45 / sheet.cell)[win] + high
    body = crest - np.maximum(side, 0.45) * out + (teeth - 3) * smooth(6, 20, out)
    h[win] = np.where(d < 160, np.maximum(h[win], body), h[win])
    return h


def folds(sheet, h, some):
    """Long backs with dales between them, all running one way in one stretch of country and another way in the next: (x, z, metres round it, how high, from one to the next, how much longer than wide, which way they run)."""
    for k, (x, z, r, high, wave, slim, turn) in enumerate(some):
        win = sheet.box([(x, z)], 1.9 * r)
        X, Z = sheet.shaken(win, 2300 + 9 * k, ((0.22 * wave, 2.2 * wave), (0.05 * wave, 0.4 * wave)))
        a = np.radians(turn)
        u, v = (X * np.sin(a) + Z * np.cos(a)) / slim, X * np.cos(a) - Z * np.sin(a)
        back = fbm(u, v, SEED + 5950 + k, wave, 2, mode='ridged') - 0.45
        h[win] += (high * back * smooth(1.8, 0.7, np.hypot(sheet.xs[win] - x, sheet.zs[win] - z) / r)).astype(np.float32)
    return h


def terraces(sheet, h, t, k):
    """A slope people have cut into steps to plough it: level strips with a bank between them, and gaps where a cart gets up. field: outline; step: how high a bank is."""
    p = np.array(t['field'], float)
    win = sheet.box(p, 80)
    m = np.zeros(sheet.xs.shape, np.uint8)
    cv2.fillPoly(m, [np.round(np.stack([(p[:, 0] - sheet.x0), (p[:, 1] - sheet.z0)], 1) / sheet.cell * 16).astype(np.int32)], 1, shift=4)
    in_ = cv2.distanceTransform(m, cv2.DIST_L2, 5)[win] * sheet.cell
    s, was = t['step'], cv2.GaussianBlur(h, (0, 0), 38 / sheet.cell)[win]
    q = was / s + 0.25 * sheet.noise(win, 5700 + k, 300, 2)
    f = q - np.floor(q)
    flat = (np.floor(q) + 0.16 * f + 0.84 * smooth(0.80, 0.97, f) - (q - was / s)) * s
    much = smooth(4, 50, in_) * smooth(-0.42, -0.30, sheet.noise(win, 5730 + k, 150, 2))
    h[win] += (flat - h[win]) * much
    return h


def stacks(sheet, h, some):
    """Rocks in the sea: (x, z, half their length, half their width, turned, how high). What the sea has left of a head: a wall all round, broken into blocks that stand at different heights, a step half way up on one side, a top that leans, and rubble at the foot."""
    for k, (x, z, long, wide, turn, high) in enumerate(some):
        win = sheet.box([(x, z)], 2 * long + 60)
        X, Z = sheet.shaken(win, 1500 + 7 * k, ((0.55 * wide, 46), (0.30 * wide, 19)))
        a, die = np.radians(turn), np.random.default_rng(700 + k).random(6)
        u, v = (X - x) * np.sin(a) + (Z - z) * np.cos(a), (X - x) * np.cos(a) - (Z - z) * np.sin(a)
        # No round one: a wedge, blunt at one end.
        v = v / (1 - 0.34 * np.clip(u / long, -1, 1))
        e = 1 - (np.abs(u / long) ** 2.6 + np.abs(v / wide) ** 2.6) ** (1 / 2.6)
        # Cleft across: each block has a height of its own.
        joint = u / (0.62 * wide) + 0.35 * v / wide + 3 * die[0]
        part = np.floor(joint)
        rise = 0.62 + 0.38 * np.sin(2.4 * part + 6.28 * die[1]) * np.sign(die[2] - 0.3)
        rise = np.where(np.abs(u / long + 0.25 * (die[3] - 0.5)) < 0.36, np.maximum(rise, 0.94), np.clip(rise, 0.34, 0.86))
        lean = 0.16 * v / wide * (1 if die[4] > 0.5 else -1) + 0.10 * u / long
        cleft = 0.80 + 0.20 * smooth(0.02, 0.16, np.minimum(joint - part, 1 - joint + part))
        step = np.where(v * (1 if die[5] > 0.5 else -1) > 0.45 * wide, 0.62, 1.0)
        top = high * rise * (1 + lean) * cleft * step * (1 + 0.16 * sheet.noise(win, 5800 + k, 17, 2))
        body = np.minimum(top, 9.0 * np.maximum(e, 0) * wide)
        # What has come down lies round it and comes out of the water here and there.
        rubble = -3.2 + 3.4 * smooth(-0.95, 0.0, e) + 2.6 * sheet.noise(win, 5830 + k, 13, 2, mode='ridged') * smooth(-0.8, -0.1, e)
        h[win] = np.where(e > -0.95, np.maximum(h[win], np.where(e > 0, np.maximum(body - 1.2, rubble), rubble)), h[win])
    return h


def worn(sheet, h, inner, base, w, still=()):
    """What rain has done to it since: brooks cut back into every edge, slopes get folds, high country valleys of its own. steps and k: how long and how hard; creep: how round soil makes it."""
    c = sheet.cell
    k = w['k'] * inner * np.clip(1 + 1.3 * sheet.noise(np.s_[:, :], 5900, 300, 3), 0.25, 2.2)
    for x, z, r in still:
        win = sheet.box([(x, z)], 1.6 * r)
        k[win] *= 0.08 + 0.92 * smooth(0.8 * r, 1.5 * r, np.hypot(sheet.xs[win] - x, sheet.zs[win] - z))
    out = h
    for q in range(w['steps']):
        out = carve(out, c, np.zeros_like(h), k, np.ones_like(h), base, np.full_like(h, w['creep']), w.get('m', 0.4), 1.0, 1, 0.12, SEED + 77 + q)
    # Rock falls from what has become too steep, and lies below.
    out = slump(out, c, np.full_like(h, w['talus']), base, 8)
    return h + (out - h) * inner


def runoff(h, sea, springs=(), o=0.0, c=10.0):
    """How much land drains through every cell, in cells, and which cell each runs on to."""
    base = sea.astype(np.uint8)
    base[[0, -1]] = base[:, [0, -1]] = 1
    _filled, recv, order = flood(h, base, 1e-3)
    rain = np.ones(h.shape, np.float32)
    for x, z in springs:
        rain[int(round((z - o) / c)), int(round((x - o) / c))] += 1700
    return gather(recv, order, rain), recv


def of_zone(raw, sea, within, wall, o, c, Z):
    """The shape of a zone on a grid twice as fine as the continent's piece of it, kept until its drawing or the tools change; and where the drawing counts."""
    here = os.path.dirname(os.path.abspath(__file__))
    key = hashlib.sha1(b''.join(open(f, 'rb').read() for f in (Z.__file__, os.path.join(here, 'zoneform.py'), os.path.join(here, 'native.py'))) + raw.tobytes()).hexdigest()[:12]
    kept, n = os.path.join(CACHE, f'shape-{key}.npz'), 2 * raw.shape[0] - 1
    if os.path.exists(kept):
        q = np.load(kept)
        return q['h'], q['inner']
    xs, zs = [a.astype(np.float32) for a in np.meshgrid(o + c / 2 * np.arange(n), o + c / 2 * np.arange(n))]
    fine = lambda a, how=cv2.INTER_CUBIC: cv2.remap(f32(a), f32((xs - o) / c), f32((zs - o) / c), how, borderMode=cv2.BORDER_REPLICATE)
    water = fine(sea, cv2.INTER_LINEAR) > 0.5
    # How far one is inside the border of rock. The coast is no such border: the drawing holds up to the water and on under it, so that a cliff is as high as the land behind it.
    out = fine((within < 0) & ~sea, cv2.INTER_LINEAR) > 0.5
    inner = smooth(*Z.BORDER, np.where(out, -1, 1) * fine(wall, cv2.INTER_LINEAR)).astype(np.float32)
    h = shaped(fine(cv2.GaussianBlur(raw, (0, 0), 2.5)), xs, zs, inner, water.astype(np.uint8), Z)
    np.savez(kept, h=h, inner=inner)
    return h, inner


def shaped(h, xs, zs, inner, base, Z):
    """The zone as it is drawn, laid into the land the continent has given: `inner` is 1 well inside its border and nought where the mountains begin. Low country first, then the high country over it, then what is cut into both."""
    s, all_ = Sheet(xs, zs), np.s_[:, :]
    # What the rain has made of the continent stays as a gentle swell under the drawing.
    swell = h - cv2.GaussianBlur(f32(h), (0, 0), 170 / s.cell)
    low = lay(s, all_, Z.LOW) + Z.SWELL * np.clip(swell, -14, 14) + Z.ROLL * s.noise(all_, 5090, 420, 3) + Z.HUMPS * s.noise(all_, 5091, 150, 3)
    g = (h + (low - h) * inner).astype(np.float32)
    for k, t in enumerate(Z.TABLES):
        g = table(s, g, t, k)
    # In the mountains the drawing says nothing: it goes over into them.
    g = np.maximum(g, h) * (1 - inner) + g * inner
    g = g + (folds(s, g.copy(), getattr(Z, 'FOLDS', [])) - g) * inner
    for k, r in enumerate(Z.RIDGES):
        g = ridge(s, g, r, k)
    for k, r in enumerate(getattr(Z, 'SPINES', [])):
        g = spine(s, g, r, k)
    for k, v in enumerate(Z.CUTS):
        g = cut(s, g, v, k)
    g = worn(s, g.astype(np.float32), inner, base, Z.WEAR, Z.STILL)
    # People came after the rain.
    for k, t in enumerate(Z.TERRACES):
        g = terraces(s, g, t, k)
    # What has been silted up again and has to be open: the river, the ways through an edge.
    for k, v in enumerate(Z.CUTS):
        if v.get('open', True):
            g = cut(s, g, v, k)
    for k, p in enumerate(Z.PATHS):
        g = path(s, g, p, k)
    return g.astype(np.float32)
