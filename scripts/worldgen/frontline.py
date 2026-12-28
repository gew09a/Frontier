"""The land of the second world (packages/shared/src/frontline), in the same files as the Aldermark's: python3 frontline.py [--pictures]

One man's drawing and nothing else: where the coast runs, what stands between the nodes, how high each of them lies, where the river
goes. Metres on the map, x to the east, z to the south. The tools are those of the old land (drawn.py, forms.py, roads.py); nothing here
touches it. Half a minute. Writes packages/shared/assets/frontline/land.* and packages/shared/src/frontline/laid.ts."""
import json
import os
import sys
import types

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator

import drawn as Dr
import forms as M
import pack
import water as H
from native import F, I, call, f32, fbm, flood, road, u8
from relief import blur, smax, smooth, warp

CELL, SEED, N = 5.0, 90210, 1025
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'packages', 'shared')

axis = np.linspace(-2560, 2560, N, dtype=np.float32)
xs, zs = np.meshgrid(axis, axis)
w = types.SimpleNamespace(xs=xs, zs=zs, x0=-2560.0, z0=-2560.0, shape=xs.shape)
w.noise = lambda seed, wave, octaves=4, **k: fbm(xs, zs, SEED + seed, wave, octaves, **k)


def at(a, x, z):
    m = cv2.remap(f32(a), f32(np.atleast_1d((np.asarray(x) - w.x0) / CELL)).reshape(1, -1), f32(np.atleast_1d((np.asarray(z) - w.z0) / CELL)).reshape(1, -1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).ravel()
    return m if np.ndim(x) else float(m[0])


# ---------------------------------------------------------------- the drawing

# id, x, z, height, metres of level ground round it, which way its gate looks (0 south, 90 east)
NODES = [
    ('threshold', -1330, 330, 10, 62, 80), ('gullstair', -1050, -200, 47, 46, -60), ('redmeadow', -850, 345, 25, 50, -90),
    ('bellows', -470, -430, 63, 50, 180), ('underbough', -225, 600, 45, 48, -60), ('longbridge', -300, 85, 23.5, 48, 200),
    ('windgate', 165, -400, 128, 46, 230), ('coldlantern', 330, 255, 104, 48, -70), ('highseat', 830, -165, 172, 74, -90),
]
PLACE = {n[0]: n for n in NODES}
LINKS = [('threshold', 'gullstair'), ('threshold', 'redmeadow'), ('gullstair', 'redmeadow'), ('gullstair', 'bellows'), ('redmeadow', 'underbough'), ('redmeadow', 'longbridge'),
         ('bellows', 'longbridge'), ('bellows', 'windgate'), ('underbough', 'longbridge'), ('underbough', 'coldlantern'), ('longbridge', 'windgate'), ('longbridge', 'coldlantern'),
         ('windgate', 'coldlantern'), ('windgate', 'highseat'), ('coldlantern', 'highseat')]
PAVED = {('windgate', 'highseat'), ('coldlantern', 'highseat'), ('windgate', 'coldlantern')}

COAST = [(-1690, -1150), (-1650, -760), (-1770, -470), (-1650, -190), (-1690, 30), (-1560, 170), (-1455, 300), (-1440, 440), (-1520, 590), (-1450, 800), (-1190, 900), (-960, 985), (-740, 960), (-600, 1010),
         (-380, 1090), (-60, 1030), (240, 1070), (560, 960), (800, 760), (1010, 560), (1090, 260), (1205, -20), (1190, -330), (1080, -620), (1130, -900), (1000, -1300), (1250, -1800), (900, -2560), (-1500, -2560), (-1900, -1900)]

# Height of the ground people walk on, besides the nodes themselves.
GROUND = [(-1470, 420, 2), (-1500, 60, 14), (-1560, -480, 64), (-1330, -80, 34), (-1250, -560, 70), (-1220, 640, 14), (-1000, 800, 26), (-1010, 120, 30), (-760, 60, 34), (-820, 620, 21), (-700, 930, 4), (-560, 640, 13),
          (-430, 420, 17), (-640, -330, 62), (-800, -330, 58), (-380, -160, 44), (-560, -620, 78), (-60, 60, 37), (90, -120, 82), (-160, -470, 98), (-380, 930, 40), (0, 850, 52), (120, 560, 74), (60, 230, 60),
          (440, -240, 134), (470, 40, 121), (360, 700, 88), (590, -330, 150), (610, 140, 134), (1000, -160, 176), (900, 180, 160), (840, -480, 184), (740, 480, 128)]

# Rock that stands between them. line, half its width, how high over the ground beside it, how steep its walls are, how torn its outline.
MASSES = [
    ([(-900, -900), (-880, -640), (-850, -470)], 95, 74, 2.2, 26),
    ([(-760, -190), (-690, -60), (-650, 90), (-690, 200)], 70, 52, 2.4, 24),
    ([(-1180, -330), (-1240, -250)], 34, 24, 2.4, 14),
    ([(-1010, -20), (-1090, 40)], 34, 20, 2.0, 14),
    ([(-690, -800), (-380, -700), (-230, -640)], 90, 96, 2.3, 28),
    ([(-250, -330), (-190, -230), (-150, -110)], 62, 62, 2.6, 24),
    ([(-20, -700), (60, -620)], 80, 90, 2.6, 24),
    ([(270, -120), (330, -20), (300, 80)], 84, 92, 2.6, 28),
    ([(560, -900), (590, -620), (580, -470)], 88, 120, 2.6, 30),
    ([(610, -190), (650, -80), (620, 20)], 72, 118, 2.8, 26),
    ([(590, 270), (560, 430), (620, 640), (560, 900)], 86, 104, 2.6, 30),
    ([(110, 380), (170, 440)], 44, 40, 2.4, 18),
    ([(-20, 700), (80, 760), (90, 880)], 52, 34, 2.4, 20),
    ([(-520, 800), (-430, 860)], 40, 30, 2.4, 16),
    ([(-1130, 640), (-1060, 600)], 34, 22, 2.2, 14),
    ([(820, 330), (980, 330)], 52, 46, 2.6, 22),
    ([(960, -420), (1040, -330)], 48, 64, 2.8, 20),
    ([(-1480, -230), (-1420, -170)], 30, 26, 2.4, 14),
]
# The land goes on to the north, and nobody goes there.
NORTH = [(-1900, -1240), (-1300, -1120), (-700, -1160), (-100, -1100), (420, -1190), (900, -1240), (1300, -1500)]

# name, points (x, z), level at the head and at the mouth (None: the sea), half its width there and here
RIVERS = [
    dict(name='The Long Water', pts=[(30, -560), (75, -440), (40, -300), (-40, -170), (-20, -60), (-105, 20), (-205, 90), (-235, 210), (-330, 330), (-470, 420), (-525, 560), (-630, 690), (-670, 850), (-690, 985), (-700, 1090)], levels=[(0, 137), (120, 126), (400, 80), (560, 42), (700, 25), (780, 20.5), (1200, 11), (1600, 3), (1900, 0)], half=(3.2, 11), falls=9),
    dict(name='The Rust', pts=[(-600, -700), (-560, -600), (-545, -480), (-520, -350), (-430, -230), (-370, -90), (-290, 10), (-222, 62)], levels=[(0, 82), (150, 70), (330, 60), (560, 43), (760, 26), (820, 20.9)], half=(1.6, 3.4), falls=5),
    dict(name='Doorwater', pts=[(-905, -60), (-985, 60), (-1090, 200), (-1160, 370), (-1225, 520), (-1350, 610), (-1500, 640), (-1600, 660)], levels=[(0, 41), (150, 31), (420, 18), (640, 9), (800, 3), (900, 0)], half=(1.3, 3.0), falls=0),
]


def poly(line):
    return np.array(line, float)


def away(line, shake=()):
    """Metres to a line of points; `shake`: (metres, wave, seed) pushes the map about, so that nothing follows the ruler."""
    X, Z = xs, zs
    for much, wave, seed in shake:
        X, Z = warp(X, Z, SEED + seed, much, wave, 3)
    p, best = poly(line), np.full(xs.shape, 1e9, np.float32)
    for (ax, az), (bx, bz) in zip(p[:-1], p[1:]):
        dx, dz = bx - ax, bz - az
        t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1)
        best = np.minimum(best, np.hypot(X - ax - t * dx, Z - az - t * dz))
    return best.astype(np.float32)


def shore():
    """Metres inland, below nought at sea."""
    X, Z = xs, zs
    for much, wave, seed in ((26, 260, 1), (12, 90, 2), (5, 34, 3)):
        X, Z = warp(X, Z, SEED + seed, much, wave, 3)
    big = 4
    m = np.zeros((N * 1, N * 1), np.uint8)
    cv2.fillPoly(m, [np.round((poly(COAST) - (w.x0, w.z0)) / CELL * big).astype(np.int32)], 255, shift=2)
    ins = cv2.distanceTransform((m > 0).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((m == 0).astype(np.uint8), cv2.DIST_L2, 5)
    return cv2.remap((ins * CELL).astype(np.float32), f32((X - w.x0) / CELL), f32((Z - w.z0) / CELL), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def ground():
    pins = np.array(GROUND + [(n[1], n[2], n[3]) for n in NODES], float)
    f = RBFInterpolator(pins[:, :2] / 1000, pins[:, 2], kernel='thin_plate_spline', smoothing=1e-4)
    c = slice(None, None, 8)
    small = f(np.stack([xs[c, c].ravel(), zs[c, c].ravel()], 1) / 1000).reshape(xs[c, c].shape).astype(np.float32)
    g = np.clip(cv2.resize(small, (N, N), interpolation=cv2.INTER_CUBIC), 0.5, 240)
    return g + 4.2 * w.noise(10, 270, 3) * smooth(2, 16, g) + 1.5 * w.noise(11, 95, 3)


def river(r, k):
    p = poly(r['pts'])
    x, z = Dr.curve(p[:, 0], p[:, 1], 6)
    s = H.along(x, z)
    q = np.array(r['levels'], float)
    lv = np.interp(s / s[-1], q[:, 0] / q[-1, 0], q[:, 1])
    line = Dr.bed(dict(x=x, z=z, level=lv, half=np.interp(s / s[-1], [0, 1], r['half']), kind='river', name=r['name'], young=1, head='spring', mouth='sea' if lv[-1] < 0.05 else 'river'), 40 + k, 0.8, r['falls'])
    return line


def valley(h, r):
    """The ground beside a river belongs to it: it rises gently for a while, and then stands the hill."""
    win, d, _side, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 170)
    out = np.maximum(d - hf - 2, 0)
    room = (9 + 3.2 * hf) * (1 + 0.9 * w.noise(30, 150, 3)[win])
    high = lv + 0.9 + 0.045 * out + 0.75 * np.maximum(out - room, 0) + 0.012 * np.maximum(out - room, 0) ** 2
    was = h[win]
    least = lv + 0.55 + (was - lv - 0.55) * smooth(8, 60, out)
    got = np.where(d < 170, np.minimum(was, high), was)
    h = h.copy()
    h[win] = np.where((d < 60) & (lv > 0.6), np.maximum(got, least), got)
    return h


def lines_of(paths, rivers, h):
    out = []
    for (a, b), c in paths:
        x, z = c[:, 0] * CELL + w.x0, c[:, 1] * CELL + w.z0
        x, z = H.resample([x.astype(float), z.astype(float)], 8)
        for e in (5.0, 3.6, 2.4):
            X, Z = H.ease(x, e), H.ease(z, e)
            X[[0, -1]], Z[[0, -1]] = x[[0, -1]], z[[0, -1]]
            if np.abs(np.diff(at(h, X, Z))).max() < 3.2:
                break
        x, z = H.resample([X, Z], 6)
        s = H.along(x, z)
        lv, half, flag = H.ease(at(h, x, z).astype(float), 5), np.full(len(x), 2.9 if (a, b) in PAVED else 2.4), np.zeros(len(x), np.uint8)
        half = half * (1 + 0.16 * fbm(s, np.full(len(s), len(out) * 9.1), SEED + 60, 60, 2))
        fixed = np.zeros(len(x), bool)
        for e, n in ((0, a), (-1, b)):
            lv[e], fixed[e] = PLACE[n][3], True
        for c in sorted(Dr.Road.crossings(dict(x=x, z=z), rivers), key=lambda c: c['half']):
            t = s[c['i']] + c['t'] * (s[min(c['i'] + 1, len(s) - 1)] - s[c['i']])
            if c['half'] > 3.4:
                reach, deck, f = c['half'] + 8, c['level'] + 2.3 + 0.05 * c['half'], 2
            else:
                reach, deck, f = c['half'] + 2.5, c['level'] - 0.17, 1
            k = np.abs(s - t) <= max(reach, 5)
            lv[k], flag[k], fixed[k] = deck, f, True
            c['road'] = len(out)
            c['deck'] = deck
            c['reach'] = reach
            CROSS.append(c)
        out.append(dict(x=x, z=z, level=Dr.Road.limit(lv, s, 0.2, fixed, 300), half=half, flag=flag, paved=(a, b) in PAVED, dug=True, ends=(a, b), long=float(s[-1])))
    return out


CROSS = []


def make():
    inland = shore()
    g = ground()
    # Rock between the places, each piece torn in its own way.
    rise, wallish = np.zeros_like(g), np.zeros_like(g)
    for k, (line, half, high, steep, rag) in enumerate(MASSES):
        d = away(line, ((rag, 170, 100 + 9 * k), (0.5 * rag, 60, 103 + 9 * k), (0.22 * rag, 23, 106 + 9 * k)))
        tall = high * (1 + 0.34 * w.noise(200 + k, 120, 3) + 0.12 * w.noise(230 + k, 40, 2))
        wide = high / steep
        r = tall * smooth(half + 0.5 * wide, half - 0.5 * wide, d) + 0.16 * high * smooth(half - 0.4 * wide, 0, d)
        foot = 0.05 * high * smooth(half + 1.7 * wide + 30, half + 0.4 * wide, d)
        rise = np.maximum(rise, r + foot)
    north = away(NORTH + [(2600, -1900)], ((60, 420, 60), (24, 140, 61)))
    line = np.interp(xs, *zip(*NORTH)) + 60 * 1.6 * w.noise(62, 420, 3)
    n = np.where(zs < line, north, -north) + 300
    ridge = fbm(*warp(xs, zs, SEED + 70, 60, 400, 3), SEED + 71, 620, 6, mode='ridged')
    rise = np.maximum(rise, 120 * smooth(0, 60, n) + np.maximum(n - 40, 0) * (0.26 + 0.42 * ridge) + 60 * smooth(0, 200, n) * ridge)
    top = g + rise
    # The sea: a strand where the land is low, a wall where it is high.
    under = np.where(inland > 0, 0.5 + 0.02 * inland, np.maximum(0.16 * inland, -9 + 0.045 * inland)) + 0.8 * w.noise(20, 60, 3) * smooth(4, -20, inland)
    under = np.maximum(under, -34)
    reach = np.where(top < 9, 80, 9 + top / 2.1)
    lip = 3 + 9 * smooth(-0.3, 0.3, w.noise(21, 130, 2))
    h = under + (top - under) * smooth(lip, lip + reach, inland)
    # Nodes: level, and nobody sees where it stops.
    calm = np.zeros_like(h)
    for q, (_id, x, z, y, r, _yaw) in enumerate(NODES):
        X, Z = warp(xs, zs, SEED + 300 + q, 13, 60, 3)
        d = np.hypot((X - x), (Z - z))
        k = smooth(r + 46, r, d)
        h = h + (y + 0.5 * w.noise(320 + q, 60, 2) - h) * k
        calm = np.maximum(calm, smooth(r + 8, r - 14, d))
    rivers = [river(r, k) for k, r in enumerate(RIVERS)]
    # What flows into another ends where it meets it, at its height.
    for r in rivers[1:]:
        if r['mouth'] == 'river':
            i = int(np.argmin(np.hypot(rivers[0]['x'] - r['x'][-1], rivers[0]['z'] - r['z'][-1])))
            r['x'][-1], r['z'][-1] = rivers[0]['x'][i], rivers[0]['z'][i]
            r['level'] = np.maximum(r['level'], rivers[0]['level'][i])
    for r in rivers:
        h = valley(h, r)
    wet = np.zeros(h.shape, bool)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        wet[win] |= d < hf + 7
    hold = wet | (calm > 0.5) | (inland < 4)
    h, _low, stands = M.crisp(w, h.astype(np.float32), hold, calm)
    h = M.crumbs(h, hold)
    # Roads look for their own way through all this.
    d_wet, extra = np.full(h.shape, 1e3, np.float32), np.zeros(h.shape, np.float32)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        extra[win] += np.where(d < hf + 4, 5 + 1.5 * hf, 1.8 * np.clip(1 - (d - hf) / 26, 0, 1)).astype(np.float32)
    extra[inland < 12] = 1e7
    gz, gx = np.gradient(h, CELL)
    extra += 6 * smooth(0.5, 1.0, cv2.dilate(np.hypot(gx, gz).astype(np.float32), np.ones((5, 5))))
    extra = np.where(extra > 1e6, 1e7, np.maximum(extra + 0.35 * w.noise(50, 120, 2), 0)).astype(np.float32)
    used, paths = np.zeros(h.shape, np.uint8), []
    cell = lambda n: (int(round((PLACE[n][1] - w.x0) / CELL)), int(round((PLACE[n][2] - w.z0) / CELL)))
    for a, b in LINKS:
        # Not through somebody else's yard.
        shut = extra.copy()
        for o in NODES:
            if o[0] not in (a, b):
                shut[np.hypot(xs - o[1], zs - o[2]) < o[4] + 20] = 1e7
        way = road(h, shut, used, CELL, cell(a), cell(b), 0.13, 0.75)
        assert way is not None, (a, b)
        paths.append(((a, b), way))
        used[way[:, 1], way[:, 0]] = 1
    roads = lines_of(paths, rivers, h)
    for r in roads:
        win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 60)
        k = 1 - smooth(hf + 2, hf + 13 + 1.2 * np.abs(h[win] - lv).clip(0, 14), d)
        over = np.zeros(d.shape, bool)
        for c in CROSS:
            if roads[c['road']] is r:
                over |= np.hypot(xs[win] - c['x'], zs[win] - c['z']) < c['half'] + 5
        h[win] = np.where(over | wet[win] & (d > hf + 3), h[win], h[win] + (lv - h[win]) * k)
    return dict(h=h.astype(np.float32), inland=inland, calm=calm, rivers=rivers, roads=roads, wet=wet, stands=stands, top=top, rise=rise, north=n)


# ---------------------------------------------------------------- what grows, whose country

BIOMES = ['meadow', 'oldgrowth', 'beach', 'seacliff', 'heath', 'alpine', 'scree', 'tundra', 'snowpeak', 'steppe', 'savanna', 'badlands', 'ashland', 'stormrock', 'conifer', 'marsh', 'blight']
COUNTRIES = ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat']
# Where each country has its heart; the nearest one has the ground, by a ragged border.
HEARTS = [('f_strand', -1330, 330), ('f_strand', -1050, -200), ('f_strand', -1500, -450), ('f_strand', -1230, 720), ('f_longgrass', -830, 330), ('f_longgrass', -300, 80), ('f_longgrass', -560, 330), ('f_longgrass', -700, 760), ('f_bellows', -470, -430), ('f_bellows', -620, -560),
          ('f_bellows', -400, -240), ('f_underbough', -225, 600), ('f_underbough', -60, 820), ('f_underbough', 40, 520), ('f_underbough', -380, 800), ('f_shoulder', 165, -400), ('f_shoulder', 330, 255), ('f_shoulder', 400, -100), ('f_shoulder', 420, 640), ('f_shoulder', 60, -160), ('f_seat', 830, -165), ('f_seat', 760, 330), ('f_seat', 880, -480), ('f_seat', 760, 60)]


def grown(m):
    h, inland = m['h'], m['inland']
    X, Z = warp(xs, zs, SEED + 400, 34, 130, 4)
    near, who = np.full(h.shape, 1e9, np.float32), np.zeros(h.shape, np.uint8)
    for c, x, z in HEARTS:
        d = np.hypot(X - x, Z - z)
        k = d < near
        near, who = np.where(k, d, near), np.where(k, COUNTRIES.index(c) + 1, who).astype(np.uint8)
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep, lie = np.hypot(gx, gz), blur(h, 60, CELL) - h
    share = {b: np.zeros(h.shape, np.float32) for b in BIOMES}
    n1, n2, n3 = w.noise(410, 210, 4), w.noise(411, 90, 3), w.noise(412, 320, 3)
    is_ = {c: cv2.GaussianBlur((who == i + 1).astype(np.float32), (0, 0), 3.2) for i, c in enumerate(COUNTRIES)}
    s, l, b, u, t, k = (is_[c] for c in COUNTRIES)
    # The strand: pale grass over black rock, bent pines on the cliffs.
    share['heath'] += s * (0.55 + 0.9 * n1)
    share['steppe'] += s * (0.45 - 0.7 * n1)
    share['seacliff'] += s * 1.5 * smooth(85, 25, inland) * smooth(12, 26, h)
    # Long grass, trees far apart; by the water it is greener.
    share['savanna'] += l * (0.75 + 0.8 * n1)
    share['steppe'] += l * (0.35 - 0.8 * n1)
    share['meadow'] += l * 0.9 * smooth(0.5, 4, lie) * smooth(-0.2, 0.3, n2)
    # The Bellows: red rock, ash where they smelt.
    share['badlands'] += b * (0.6 + 0.9 * n2)
    share['ashland'] += b * (0.6 - 0.9 * n2) * 1.1
    share['oldgrowth'] += u * 1.3
    share['meadow'] += u * 0.5 * smooth(0.15, 0.4, n1)
    share['alpine'] += t * (0.8 + 0.7 * n1)
    share['tundra'] += t * smooth(100, 140, h) * (0.7 - 0.6 * n1)
    share['conifer'] += t * 0.9 * smooth(0.1, 0.35, n3) * smooth(150, 110, h)
    share['steppe'] += k * (0.55 + 0.8 * n1)
    share['stormrock'] += k * (0.45 - 0.7 * n1 + 0.4 * n2)
    share['blight'] += k * 0.9 * smooth(0.12, 0.34, n3)
    # Whatever the country: walls are rock, high tops snow, the sea's edge sand.
    wall = smooth(0.75, 1.15, steep)
    rock = {'f_strand': 'seacliff', 'f_longgrass': 'badlands', 'f_bellows': 'badlands', 'f_underbough': 'seacliff', 'f_shoulder': 'scree', 'f_seat': 'stormrock'}
    for v in share.values():
        v *= 1 - 0.85 * wall
    for c, r in rock.items():
        share[r] += 1.6 * wall * is_[c]
    high = smooth(250, 330, h + 40 * n1)
    for q, v in share.items():
        v *= 1 - high
    share['snowpeak'] += 1.5 * high
    scree = smooth(170, 260, h) * (1 - high) * (1 - smooth(-0.1, 0.3, n1))
    share['scree'] += 1.1 * scree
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
    return who, a, b, share_a, crag, steep


# ---------------------------------------------------------------- what stands where at a node

def places(m, steep):
    """Banner, captain, camps, yard and plots: level, dry, off the road, and never in each other's way."""
    h, laid = m['h'], {}
    d_road = np.full(h.shape, 1e3, np.float32)
    for r in m['roads']:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        d_road[win] = np.minimum(d_road[win], np.where(d > 59, 1e3, d - hf))
    rough = cv2.dilate(h, np.ones((5, 5))) - cv2.erode(h, np.ones((5, 5)))
    dry = cv2.distanceTransform((~(m['wet'] | (m['inland'] < 12))).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    busy = []

    def find(x0, z0, lo, hi, room, off, want, seed, more=lambda x, z: 0.0, rough_most=2.6, reach=None):
        d = np.hypot(xs - x0, zs - z0)
        ok = (d >= lo) & (d <= hi) & (d_road > off) & (rough < rough_most) & (dry > room + 3)
        if reach is not None:
            ok &= reach
        for bx, bz, br in busy:
            ok &= np.hypot(xs - bx, zs - bz) > br + room
        r, c = np.nonzero(ok)
        if not len(r):
            return None
        X, Z = xs[r, c], zs[r, c]
        cost = rough[r, c] * 2.0 + np.array([more(a, b) for a, b in zip(X, Z)]) + 1.5 * (1 + fbm(X, Z, SEED + 500 + seed, 40, 2))
        if want is not None:
            cost = cost + 0.09 * np.hypot(X - want[0], Z - want[1])
        i = int(np.argmin(cost))
        busy.append((float(X[i]), float(Z[i]), room))
        return round(float(X[i]), 1), round(float(Z[i]), 1)

    look = lambda p, q: round(float(np.arctan2(q[0] - p[0], q[1] - p[1])), 2)
    from native import reach as walk
    start = PLACE['threshold']
    feet = walk(h, (m['inland'] < 2), CELL, (int((start[1] - w.x0) / CELL), int((start[2] - w.z0) / CELL)), 0.7) > 0
    for i, (id_, x, z, y, r, yaw) in enumerate(NODES):
        busy.append((x, z, 9))
        front = (x + 24 * np.sin(np.radians(yaw)), z + 24 * np.cos(np.radians(yaw)))
        back = (x - 26 * np.sin(np.radians(yaw)), z - 26 * np.cos(np.radians(yaw)))
        cap = find(x, z, 20, r + 6, 9, 4, back, i, rough_most=1.8) or back
        yard = find(x, z, 16, r + 14, 9, 1.5, front, 20 + i, rough_most=1.8)
        plots = []
        for p in range(5):
            a = np.radians(yaw) + (p - 2) * 1.05 + 0.5
            q = find(x, z, 17, r + 16, 7.5, 2, (x + 34 * np.sin(a), z + 34 * np.cos(a)), 40 + 7 * i + p, rough_most=2.2)
            plots.append(q)
        assert yard and all(plots), (id_, yard, plots)
        camps = []
        if i:
            ways = [q for q in m['roads'] if id_ in q['ends']]
            for q in range(3):
                # Along the roads that lead here, a stone's throw off them, so that one passes them on the way.
                l = ways[q % len(ways)]
                s = H.along(l['x'], l['z'])
                t = 125 + 14 * q if l['ends'][0] == id_ else s[-1] - 125 - 14 * q
                px, pz = np.interp(t, s, l['x']), np.interp(t, s, l['z'])
                c = find(x, z, r + 42, 215, 15, 9, (px, pz), 90 + 5 * i + q, rough_most=3.0, reach=feet)
                if c:
                    camps.append(c)
        laid[id_] = dict(x=x, z=z, y=y, r=r, yaw=round(float(np.radians(yaw)), 2), captain=(*cap, look(cap, (x, z))), yard=(*yard, look(yard, (x, z))), plots=[(*p, look(p, (x, z))) for p in plots], camps=[(*c, look(c, (x, z))) for c in camps])
    return laid, feet, d_road, find


def main():
    m = make()
    who, a, b, wa, crag, steep = grown(m)
    laid, feet, d_road, find = places(m, steep)
    H5, off = np.full((2049, 2049), -34.0, np.float32), 512
    # Far off the sea floor is everywhere the same; round the window it runs out to it.
    out = np.minimum.reduce([xs - w.x0, -w.x0 - xs, zs - w.z0, -w.z0 - zs])
    h = np.where(m['north'] > 200, m['h'], m['h'] + (-34 - m['h']) * smooth(120, 0, out))
    H5[off:off + N, off:off + N] = h
    # The mountains in the north go on past the window, and sink into the sea behind.
    edge = h[0]
    for k in range(off):
        H5[off - 1 - k, off:off + N] = np.maximum(edge - 1.2 * k + 0 * edge, -34)
    big = lambda q, fill, dtype=np.uint8: (lambda A: (A.__setitem__(np.s_[256:256 + 513, 256:256 + 513], q[::2, ::2]), A)[1])(np.full((1025, 1025), fill, dtype))
    sea = (m['inland'] < 45) & (h < 1.6)
    maps = dict(crag=big(crag, 0), biomeA=big(a, BIOMES.index('beach')), biomeB=big(b, BIOMES.index('beach')), biomeW=big(wa, 255), region=big(np.where(m['inland'] > -30, who, 0), 0), lake=big(np.where(sea, 255, 0), 255), calm=big(np.clip(235 * m['calm'], 0, 255), 0))
    maps['lake'][:256, 256:769] = np.where(H5[:512:2, 512:1537:2] < 1, 255, 0)
    for k in ('biomeA', 'biomeB'):
        maps[k][:256, 256:769] = maps[k][256, 256:769]
    sites = []
    region = lambda x, z: COUNTRIES[int(who[int(round((z - w.z0) / CELL)), int(round((x - w.x0) / CELL))]) - 1]
    names = json.load(open(os.path.join(HERE, 'frontline.names.json')))
    for id_, x, z, y, r, yaw in NODES:
        sites.append(dict(id=id_, kind='founding', region=region(x, z), x=x, z=z, yaw=round(float(np.radians(yaw)), 3), r=r - 8, name=names[id_]))
    for c in CROSS:
        if c['half'] > 3.4:
            sites.append(dict(id=f'f_bridge_{len(sites)}', kind='bridge', region=region(c['x'], c['z']), x=round(c['x'], 1), z=round(c['z'], 1), yaw=round(c['yaw'], 3), r=round(c['reach'], 1), level=round(c['deck'], 2)))
    pack.OUT = os.path.join(OUT, 'assets', 'frontline')
    pack.write(H5, maps, m['rivers'], m['roads'], sites, [], dict(biomes=BIOMES, regions=COUNTRIES))
    ways = [dict(a=r['ends'][0], b=r['ends'][1], long=round(r['long']), paved=r['paved'], points=[(round(float(x), 1), round(float(z), 1)) for x, z in zip(r['x'][::2], r['z'][::2])] + [(round(float(r['x'][-1]), 1), round(float(r['z'][-1]), 1))]) for r in m['roads']]
    spots = extras(m, feet, d_road, find, region)
    write_ts(laid, ways, spots)
    np.savez_compressed(os.path.join(os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache'), 'frontline.npz'), h=h, who=who, a=a, steep=steep, inland=m['inland'], feet=feet)
    for r in m['roads']:
        s = np.abs(np.diff(r['level'])) / np.maximum(np.diff(H.along(r['x'], r['z'])), 0.1)
        print(f"  {r['ends'][0]:>12} - {r['ends'][1]:<12} {r['long']:5.0f} m, steepest {s.max():.2f}")
    land = m['inland'] > 8
    walk_ = land & feet
    print(f"  land {land.sum() * 25 / 1e6:.2f} km2, reached on foot {walk_.sum() * 25 / 1e6:.2f} km2; between walkable and wall (0.6 to 1.2): {100 * ((steep > 0.6) & (steep < 1.2) & land & (zs > -900)).sum() / (land & (zs > -900)).sum():.1f} %")
    if '--pictures' in sys.argv:
        picture(m, laid, spots)


def extras(m, feet, d_road, find, region):
    """Dens, the cache behind its climb, the ruin that sleeps: away from every road."""
    out = {}
    for id_, x, z, off in (('den_grass', -640, 210, 34), ('den_shoulder', 430, 760, 30), ('ruin', -60, 330, 26)):
        p = find(x, z, 0, 190, 16, off, (x, z), 200 + len(out), rough_most=3.4, reach=feet)
        assert p, id_
        out[id_] = p
    return out


def write_ts(laid, ways, spots):
    j = lambda v: json.dumps(v, separators=(', ', ': ')).replace('"', "'")
    head = "/** Made by scripts/worldgen/frontline.py together with the land: do not edit. Metres on the map; the third number of a spot is which way it looks. */\n"
    rows = [f"  {k}: {{ x: {v['x']}, z: {v['z']}, y: {v['y']}, r: {v['r']}, yaw: {v['yaw']}, captain: {j(v['captain'])}, yard: {j(v['yard'])}, plots: {j(v['plots'])}, camps: {j(v['camps'])} }}," for k, v in laid.items()]
    rows2 = [f"  {{ a: '{q['a']}', b: '{q['b']}', long: {q['long']}, paved: {'true' if q['paved'] else 'false'}, points: {json.dumps(q['points'], separators=(',', ':'))} }}," for q in ways]
    text = (head + "type Spot = readonly [x: number, z: number, yaw: number];\nexport interface Laid { x: number; z: number; y: number; r: number; yaw: number; captain: Spot; yard: Spot; plots: readonly Spot[]; camps: readonly Spot[] }\n"
            + "export const LAID = {\n" + "\n".join(rows) + "\n} satisfies Record<string, Laid>;\n\n"
            + "export interface LaidWay { a: keyof typeof LAID; b: keyof typeof LAID; long: number; paved: boolean; points: readonly (readonly [x: number, z: number])[] }\nexport const LAID_WAYS: readonly LaidWay[] = [\n" + "\n".join(rows2) + "\n];\n\n"
            + "export const LAID_SPOTS = { " + ", ".join(f"{k}: [{p[0]}, {p[1]}]" for k, p in spots.items()) + " } as const satisfies Record<string, readonly [x: number, z: number]>;\n")
    open(os.path.join(OUT, 'src', 'frontline', 'laid.ts'), 'w').write(text)


def picture(m, laid, spots):
    from atlas import COLOUR
    npz = np.load(os.path.join(os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache'), 'frontline.npz'))
    h, a = npz['h'], npz['a']
    pal = np.array([COLOUR[b] for b in BIOMES], np.float32)[:, ::-1]
    rgb = pal[a]
    gz, gx = np.gradient(h, CELL)
    light = np.clip(0.75 + 0.55 * (-gx * 0.6 - gz * 0.6) / np.sqrt(1 + gx * gx + gz * gz) + 0.0, 0.25, 1.35)
    wall = smooth(0.8, 1.2, np.hypot(gx, gz))[..., None]
    rgb = (rgb * (1 - 0.6 * wall) + np.array((92, 96, 104)) * 0.6 * wall) * light[..., None]
    rgb[h < 0] = np.array((120, 88, 52)) * np.clip(1 + h[h < 0] / 60, 0.5, 1)[..., None]
    c = np.s_[260:760, 130:790]
    im = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8)[c], None, fx=2.4, fy=2.4, interpolation=cv2.INTER_CUBIC)
    q = lambda x, z: (int(((x - w.x0) / CELL - 130) * 2.4), int(((z - w.z0) / CELL - 260) * 2.4))
    for r in m['rivers']:
        for i in range(len(r['x']) - 1):
            cv2.line(im, q(r['x'][i], r['z'][i]), q(r['x'][i + 1], r['z'][i + 1]), (190, 140, 70), max(1, int(r['half'][i] * 0.9)), cv2.LINE_AA)
    for r in m['roads']:
        cv2.polylines(im, [np.array([q(x, z) for x, z in zip(r['x'], r['z'])], np.int32)], False, (60, 80, 110) if not r['paved'] else (170, 185, 200), 3, cv2.LINE_AA)
    names = json.load(open(os.path.join(HERE, 'frontline.names.json')))
    for k, v in laid.items():
        for p in v['plots']:
            cv2.circle(im, q(p[0], p[1]), 3, (240, 240, 240), -1, cv2.LINE_AA)
        for p in v['camps']:
            cv2.circle(im, q(p[0], p[1]), 5, (30, 30, 200), -1, cv2.LINE_AA)
        cv2.circle(im, q(v['yard'][0], v['yard'][1]), 4, (60, 200, 240), -1, cv2.LINE_AA)
        cv2.circle(im, q(v['captain'][0], v['captain'][1]), 5, (20, 20, 120), -1, cv2.LINE_AA)
        x, y = q(v['x'], v['z'])
        for col, t in (((0, 0, 0), 4), ((255, 255, 255), 1)):
            cv2.putText(im, f"{list(laid).index(k)} {names[k]}", (x - 50, y - 14), cv2.FONT_HERSHEY_SIMPLEX, .6, col, t, cv2.LINE_AA)
    for k, p in spots.items():
        cv2.putText(im, k, q(*p), cv2.FONT_HERSHEY_SIMPLEX, .45, (0, 220, 255), 1, cv2.LINE_AA)
    cv2.putText(im, '500 m', (20, im.shape[0] - 24), cv2.FONT_HERSHEY_SIMPLEX, .6, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.line(im, (20, im.shape[0] - 14), (260, im.shape[0] - 14), (255, 255, 255), 2)
    to = os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/portal')
    cv2.imwrite(os.path.join(to, 'land-map.png'), im)


if __name__ == '__main__':
    main()
