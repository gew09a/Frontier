"""The lands of the second world (packages/shared/src/frontline), in the same files as the Aldermark's: python3 frontline.py [--pictures]

One man's drawing and nothing else: where the coast runs, what stands between the nodes, how high each of them lies, where the river
goes. Metres on the map, x to the east, z to the south. The tools are those of the old land (drawn.py, forms.py, roads.py); nothing here
touches it. Half a minute. Writes packages/shared/assets/frontline/land.* and packages/shared/src/frontline/laid.ts."""
import itertools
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

# id, x, z where its roads meet, height, which way its gate looks (0 south, 90 east), and the level ground: lobes (dx, dz, radius) that run into each other, so that no place is a circle
NODES = [
    ('threshold', -1330, 330, 10, 80, [(0, 0, 44), (-34, -14, 44), (6, 40, 34)]), ('gullstair', -1035, -190, 47, -60, [(0, 0, 40), (26, -30, 40), (-30, 14, 34)]), ('redmeadow', -800, 365, 25, -90, [(0, 0, 42), (34, 16, 40), (-8, -34, 32)]),
    ('bellows', -470, -425, 63, 180, [(0, 0, 40), (22, 34, 38), (-32, 18, 36)]), ('underbough', -195, 590, 45, -20, [(0, 0, 42), (22, 32, 40), (-34, 14, 32)]), ('longbridge', -310, 95, 23.5, 200, [(0, 0, 40), (-34, -16, 42), (-10, 32, 32)]),
    ('windgate', 150, -385, 126, 230, [(0, 0, 40), (32, -14, 40), (4, 34, 34)]), ('coldlantern', 275, 242, 96, -70, [(0, 0, 40), (30, 26, 40), (22, -26, 34)]), ('highseat', 735, -130, 172, -90, [(0, 0, 46), (44, 4, 58), (20, -44, 44), (24, 48, 44)]),
]
# The second land, behind the High Seat: through a pass, and down into a green country by an eastern sea.
NODES += [
    ('cutting', 750, -1080, 192, 0, [(0, 0, 38), (6, 34, 34), (-14, -34, 32)]), ('sourmill', 320, -1570, 108, 120, [(0, 0, 42), (34, -18, 38), (-30, -20, 32)]), ('tallowgreen', 935, -1535, 86, 250, [(0, 0, 42), (-10, 36, 38), (34, 10, 34)]),
    ('eelweir', 985, -1985, 25, -70, [(0, 0, 40), (32, -20, 38), (-14, -36, 32)]), ('longtable', 325, -2140, 77, 60, [(0, 0, 46), (-44, -14, 50), (-8, -48, 42), (10, 44, 40)]),
]
# What belongs to which land, in the order of the numbers of its nodes.
LANDS = {'shore': [n[0] for n in NODES[:9]], 'larder': [n[0] for n in NODES[9:]]}
PLACE = {n[0]: n for n in NODES}
LINKS = [('threshold', 'gullstair'), ('threshold', 'redmeadow'), ('gullstair', 'redmeadow'), ('gullstair', 'bellows'), ('redmeadow', 'underbough'), ('redmeadow', 'longbridge'),
         ('bellows', 'longbridge'), ('bellows', 'windgate'), ('underbough', 'longbridge'), ('underbough', 'coldlantern'), ('longbridge', 'coldlantern'),
         ('windgate', 'coldlantern'), ('windgate', 'highseat'), ('coldlantern', 'highseat')]
# Where a road has to pass, or it would borrow another one's way.
VIA = {('coldlantern', 'highseat'): [(440, 190), (552, 138)], ('gullstair', 'redmeadow'): [(-930, 60)], ('longbridge', 'coldlantern'): [(-214, 140), (40, 180)], ('underbough', 'longbridge'): [(-120, 330), (-214, 140)], ('underbough', 'coldlantern'): [(70, 455)], ('bellows', 'windgate'): [(66, -405)], ('windgate', 'coldlantern'): [(128, -20)]}
# Those of the second land; the first of them is the gate: its ends lie in two lands. A land's roads are laid after those of the lands before it, so those stay where they are.
LINKS += [('highseat', 'cutting'), ('cutting', 'sourmill'), ('cutting', 'tallowgreen'), ('sourmill', 'tallowgreen'), ('sourmill', 'longtable'), ('tallowgreen', 'eelweir'), ('eelweir', 'longtable')]
LAND_OF = {id_: l for l, ids in LANDS.items() for id_ in ids}
GATES = [l for l in LINKS if LAND_OF[l[0]] != LAND_OF[l[1]]]
VIA.update({('highseat', 'cutting'): [(685, -197), (800, -470), (775, -690)], ('sourmill', 'longtable'): [(330, -1840)], ('tallowgreen', 'eelweir'): [(1040, -1760)], ('eelweir', 'longtable'): [(680, -2020)]})
PAVED = {('windgate', 'highseat'), ('coldlantern', 'highseat'), ('windgate', 'coldlantern')}

COAST = [(-1690, -1150), (-1650, -760), (-1770, -470), (-1650, -190), (-1690, 30), (-1560, 170), (-1455, 300), (-1440, 440), (-1520, 590), (-1450, 800), (-1190, 900), (-960, 985), (-740, 960), (-600, 1010),
         (-380, 1090), (-60, 1030), (240, 1070), (560, 960), (800, 760), (1010, 560), (1090, 260), (1205, -20), (1190, -330), (1080, -620), (1130, -900), (1230, -1180), (1400, -1420), (1330, -1640), (1480, -1860), (1390, -2120), (1240, -2300), (1050, -2560), (-1500, -2560), (-1900, -1900)]

# Height of the ground people walk on, besides the nodes themselves.
GROUND = [(-1470, 420, 2), (-1500, 60, 14), (-1560, -480, 64), (-1330, -80, 34), (-1250, -560, 70), (-1220, 640, 14), (-1000, 800, 26), (-1010, 120, 30), (-760, 60, 34), (-820, 620, 21), (-700, 930, 4), (-560, 640, 13),
          (-430, 420, 17), (-640, -330, 62), (-800, -330, 58), (-380, -160, 44), (-560, -620, 78), (-60, 60, 37), (90, -120, 82), (-160, -470, 98), (-380, 930, 40), (0, 850, 52), (120, 560, 74), (60, 230, 57), (-60, 160, 40),
          (440, -240, 134), (470, 40, 121), (360, 700, 88), (500, -330, 146), (520, 140, 124), (930, -160, 176), (860, 180, 160), (840, -480, 184), (740, 480, 128), (195, 240, 85), (165, 170, 78), (110, 240, 70), (395, 240, 103), (455, 185, 113), (230, 420, 87), (640, 130, 143)]

# The second land lies open between the mountains: a pass (x, z, half its width) and a country (its outline). Within them the ground goes by heights of their own, so that nothing of the first land moves.
PASS = [(800, -500, 62), (770, -700, 54), (790, -860, 60), (766, -1000, 82), (740, -1130, 84), (690, -1240, 74), (640, -1340, 90)]
OPEN = [(760, -1270), (560, -1300), (400, -1350), (150, -1390), (-60, -1480), (-190, -1700), (-150, -2000), (0, -2240), (270, -2390), (700, -2370), (1050, -2430), (1500, -2440), (1800, -1900), (1700, -1350), (1250, -1330), (1000, -1310)]
BEYOND = [(800, -480, 184), (770, -640, 204), (786, -790, 212), (770, -950, 203), (750, -1080, 192), (700, -1220, 168), (640, -1330, 146), (560, -1420, 128), (400, -1400, 126), (60, -1500, 128), (320, -1570, 108), (-90, -1760, 118), (-60, -2020, 108), (60, -2200, 92), (325, -2140, 77), (520, -2280, 70), (330, -1830, 92), (560, -1560, 102), (820, -1420, 108), (935, -1535, 86), (640, -1840, 60),
          (1060, -1760, 44), (985, -1985, 25), (680, -2020, 48), (900, -2230, 34), (1180, -2200, 14), (1250, -1540, 46), (1200, -1700, 32), (1330, -1960, 10), (1160, -1380, 84), (840, -1660, 72)]

# Between the nodes: where beasts have their dens, where something old lies buried, where the sky may tear. x, z, metres of room.
WILDS = {'den_grass': (-600, 230, 17), 'den_shoulder': (430, 640, 17), 'ruin': (-20, 330, 22), 'cache': (-250, -560, 10), 'rift_strand': (-1170, 560, 13), 'rift_grass': (-560, 520, 13), 'rift_bough': (-330, 830, 13)}
WILDS_2 = {'den_reeds': (760, -1880, 17), 'barrow': (560, -2260, 22), 'loft': (60, -1470, 10), 'rift_fields': (820, -1500, 13)}
ALL_WILDS = {**WILDS, **WILDS_2}

# What one knows a node by from the next one: metres it takes up on the ground, how far from where the roads meet, and which way from there (0 south, 90 east; None: wherever it stands highest).
MARKS = {'gullstair': (8, 60, 110, 165), 'redmeadow': (14, 66, 120, None), 'bellows': (9, 62, 120, 50), 'underbough': (30, 110, 170, 10), 'longbridge': (7, 52, 100, 70), 'windgate': (13, 66, 125, 150), 'coldlantern': (8, 60, 120, 40), 'highseat': (17, 78, 118, 90),
         'cutting': (9, 56, 120, 180), 'sourmill': (9, 60, 120, None), 'tallowgreen': (14, 62, 120, None), 'eelweir': (8, 60, 120, None), 'longtable': (13, 78, 130, None)}

# Hollows without a way out, as frontline_feet.py finds them on the game's own ground: x, z, metres.
HOLLOWS = [(60, 925, 60), (45, 985, 40), (113, 950, 40), (126, 897, 18), (842, 332, 30), (-774, -104, 26), (-186, -111, 14), (594, -186, 12), (610, -31, 10), (605, -169, 10), (-474, -819, 40), (-397, -787, 14),
           (1202, -1197, 26), (1077, -2464, 14), (631, -1168, 14), (614, -154, 10)]

# Rock that stands between them: ridges, each with a foot in the mountains, in the sea or in the next one. Points (x, z, half its width, how high its crest
# stands over the ground beside it), how steep its walls are, how torn its outline.
MASSES = [
    ([(-930, -1000, 110, 110), (-900, -800, 96, 88), (-880, -640, 84, 92), (-850, -480, 58, 62), (-832, -405, 20, 30)], 2.3, 24),
    ([(-806, -222, 18, 22), (-762, -150, 54, 52), (-690, -60, 60, 66), (-648, 70, 56, 58), (-690, 212, 24, 30)], 2.4, 22),
    ([(-1700, -470, 50, 40), (-1500, -400, 32, 34), (-1330, -345, 30, 34), (-1215, -290, 18, 18)], 2.4, 16),
    ([(-1010, -34, 14, 12), (-1085, 36, 32, 26), (-1122, 104, 14, 12)], 2.2, 13),
    ([(-1200, 930, 40, 26), (-1130, 770, 32, 34), (-1088, 660, 24, 26), (-1010, 592, 10, 10)], 2.4, 15),
    ([(-760, -1000, 110, 120), (-640, -790, 84, 104), (-390, -700, 76, 96), (-240, -650, 48, 72), (-175, -640, 18, 30)], 2.4, 26),
    ([(-280, -385, 16, 24), (-243, -315, 54, 66), (-190, -220, 54, 78), (-148, -118, 36, 50), (-150, -58, 12, 16)], 2.6, 22),
    ([(-70, -1000, 90, 110), (-24, -800, 72, 104), (52, -660, 52, 92), (98, -585, 18, 40)], 2.6, 22),
    ([(285, -212, 16, 34), (296, -130, 56, 92), (352, -34, 68, 122), (326, 58, 54, 94), (332, 112, 16, 34)], 2.6, 24),
    ([(560, -1000, 110, 140), (592, -800, 84, 132), (590, -620, 76, 134), (574, -500, 54, 112), (558, -430, 18, 50)], 2.6, 26),
    ([(520, -222, 18, 50), (538, -150, 56, 122), (570, -84, 60, 142), (545, 10, 50, 112), (540, 66, 14, 40)], 2.8, 22),
    ([(566, 212, 16, 46), (556, 290, 62, 104), (540, 430, 72, 120), (600, 640, 78, 128), (560, 880, 74, 96), (560, 1010, 60, 60)], 2.6, 26),
    ([(-14, 688, 12, 14), (66, 742, 38, 36), (96, 870, 40, 46), (58, 1020, 50, 46)], 2.4, 18),
    ([(-548, 768, 10, 12), (-470, 830, 30, 30), (-404, 930, 30, 36), (-380, 1080, 40, 36)], 2.4, 15),
    ([(790, 330, 14, 26), (880, 336, 42, 50), (1000, 320, 52, 62), (1130, 300, 60, 66)], 2.6, 20),
    ([(925, -442, 16, 34), (990, -400, 42, 70), (1064, -330, 46, 80), (1190, -290, 50, 60)], 2.8, 20),
    # The second land.
    ([(560, -1660, 12, 12), (640, -1650, 36, 40), (730, -1700, 40, 46), (790, -1770, 16, 16)], 2.4, 18),
    ([(660, -2440, 60, 80), (672, -2300, 50, 64), (640, -2180, 34, 40), (650, -2100, 12, 12)], 2.4, 20),
    ([(-60, -1760, 60, 70), (60, -1800, 46, 48), (150, -1860, 14, 14)], 2.4, 18),
    ([(1120, -1300, 60, 70), (1190, -1400, 44, 46), (1210, -1470, 14, 14)], 2.4, 18),
    ([(1240, -2060, 14, 12), (1290, -2130, 34, 30), (1390, -2200, 30, 26)], 2.6, 14),
]
# Steps in the land: behind such a line it lies higher, in front of it there is a wall, and at both ends it dies out. The high ground is on the left of whoever
# goes along it. Where a road comes up there is a gap between two of them.
EDGES = [
    dict(pts=[(-1610, 60), (-1480, 100), (-1370, 72), (-1272, 96)], high=17, ends=(60, 34), back=190),
    dict(pts=[(-1196, 76), (-1130, 118), (-1060, 150)], high=13, ends=(30, 60), back=150),
    dict(pts=[(-1590, -190), (-1420, -118), (-1270, -146), (-1178, -108)], high=15, ends=(60, 34), back=170),
    dict(pts=[(-985, 170), (-1000, 250), (-972, 334)], high=14, ends=(50, 26), back=170),
    dict(pts=[(-986, 424), (-1008, 520), (-960, 630), (-880, 720), (-780, 760)], high=15, ends=(26, 80), back=200),
    dict(pts=[(-640, 560), (-560, 470), (-470, 330), (-440, 240)], high=11, ends=(60, 50), back=170),
]
# The land goes on to the north, and nobody goes there: the mountains begin three hundred metres this side of the line.
NORTH = [(-1900, -1060), (-1300, -960), (-1000, -950), (-700, -1100), (-300, -1090), (50, -1070), (420, -970), (700, -940), (1000, -910), (1300, -1100)]

# name, points (x, z), level at the head and at the mouth (None: the sea), half its width there and here
RIVERS = [
    dict(name='The Long Water', pts=[(30, -560), (75, -440), (40, -300), (-40, -170), (-20, -60), (-105, 20), (-205, 90), (-235, 210), (-330, 330), (-470, 420), (-525, 560), (-630, 690), (-670, 850), (-690, 985), (-700, 1090)], levels=[(0, 137), (120, 126), (400, 80), (560, 42), (700, 25), (780, 20.5), (1200, 11), (1600, 3), (1900, 0)], half=(3.2, 11), falls=9),
    dict(name='The Rust', pts=[(-600, -700), (-560, -600), (-545, -480), (-520, -350), (-430, -230), (-370, -90), (-290, 10), (-222, 62)], levels=[(0, 82), (150, 70), (330, 60), (560, 43), (760, 26), (820, 20.9)], half=(1.6, 3.4), falls=5),
    dict(name='Doorwater', pts=[(-905, -60), (-985, 60), (-1090, 200), (-1160, 370), (-1225, 520), (-1350, 610), (-1500, 640), (-1600, 660)], levels=[(0, 41), (150, 31), (420, 18), (640, 9), (800, 3), (900, 0)], half=(1.3, 3.0), falls=0),
    dict(name='The Buttery', pts=[(-140, -1640), (-20, -1660), (90, -1700), (250, -1735), (400, -1790), (560, -1850), (720, -1870), (900, -1880), (1060, -1890), (1240, -1930), (1420, -1990), (1540, -2010)], levels=[(0, 112), (180, 101), (420, 88), (640, 68), (820, 52), (1010, 37), (1180, 24), (1370, 9), (1540, 2), (1650, 0), (1720, 0)], half=(2.2, 7.5), falls=3, own=True),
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


def ridge_of(line, shake):
    """Metres to a line of rock, and what the line says there: half its width and how high it is. At its ends it runs out."""
    X, Z = xs, zs
    for much, wave, seed in shake:
        X, Z = warp(X, Z, SEED + seed, much, wave, 3)
    p, best, half, high = np.array(line, float), np.full(xs.shape, 1e9, np.float32), np.zeros(xs.shape, np.float32), np.zeros(xs.shape, np.float32)
    for a, b in zip(p[:-1], p[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        t = np.clip(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1)
        d, hw, hg = np.hypot(X - a[0] - t * dx, Z - a[1] - t * dz), a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t
        k = d - hw < best - half
        best, half, high = [np.where(k, u, v).astype(np.float32) for u, v in ((d, best), (hw, half), (hg, high))]
    return best, half, high


def lobed(x, z, lobes, seed):
    """Metres outside a place made of lobes that run into each other; below nought within."""
    X, Z = warp(xs, zs, SEED + seed, 9, 50, 3)
    out = np.full(xs.shape, 1e9, np.float32)
    for dx, dz, r in lobes:
        d = np.hypot(X - x - dx, Z - z - dz) - r
        k = np.clip(0.5 + 0.5 * (out - d) / 16, 0, 1)
        out = (out + (d - out) * k - 16 * k * (1 - k)).astype(np.float32)
    return out


def outer(h, inland, calm, wet):
    """Outer camps, two or three to a node, on the ways its neighbours come by; and the places of the wild. Chosen on the land as it lies, then made level."""
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep = blur(np.hypot(gx, gz).astype(np.float32), 14, CELL)
    dry = cv2.distanceTransform((~(wet | (inland < 14))).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    # All one can walk to: rock stands in it as islands.
    _n, lab = cv2.connectedComponents(((steep < 0.5) & (inland > 4)).astype(np.uint8), connectivity=4)
    here = lab == lab[int((NODES[0][2] - w.z0) / CELL), int((NODES[0][1] - w.x0) / CELL)]
    spots, taken = {}, [(n[1] + dx, n[2] + dz, r + 24) for n in NODES for dx, dz, r in n[5]]

    def pick(want, room, lo=0, hi=1e9, of=None, far=70):
        ok = here & (dry > room + 8) & (np.hypot(xs - want[0], zs - want[1]) < far)
        if of is not None:
            d = np.hypot(xs - of[0], zs - of[1])
            ok &= (d > lo) & (d < hi)
        for bx, bz, br in taken:
            ok &= np.hypot(xs - bx, zs - bz) > br + room
        r, c = np.nonzero(ok)
        if not len(r) and far < 250:
            return pick(want, room, lo - 8, hi + 25, of, far * 1.5)
        assert len(r), (want, room)
        i = int(np.argmin(steep[r, c] * 260 + np.hypot(xs[r, c] - want[0], zs[r, c] - want[1])))
        got = float(xs[r[i], c[i]]), float(zs[r[i], c[i]])
        taken.append((*got, room + 14))
        return got

    def camps(q, node):
        id_, x, z = node[:3]
        near = [(b if a == id_ else a) for a, b in LINKS if id_ in (a, b) and (a, b) not in GATES[:1] * (id_ == 'highseat')]
        many, out = (2 if id_ in ('gullstair', 'redmeadow', 'cutting') else 3), []
        for k in range(many):
            n = PLACE[near[k % len(near)]]
            a = np.arctan2(n[1] - x, n[2] - z) + (0.3 if (q + k) % 2 else -0.3)
            out.append(pick((x + 150 * np.sin(a), z + 150 * np.cos(a)), 14, 112, 190, (x, z)))
        spots[id_] = out

    # Land after land, so that a new one moves nothing in those before it.
    for wilds, nodes in ((WILDS, NODES[1:9]), (WILDS_2, NODES[9:])):
        for node in nodes:
            camps(NODES.index(node) - 1, node)
        for id_, (x, z, room) in wilds.items():
            spots[id_] = [pick((x, z), room, far=90)]
    for q, (id_, l) in enumerate(spots.items()):
        for k, (x, z) in enumerate(l):
            r = ALL_WILDS[id_][2] if id_ in ALL_WILDS else 14
            d = lobed(x, z, [(0, 0, r), (0.6 * r * np.sin(q + 2.1 * k), 0.6 * r * np.cos(q + 2.1 * k), 0.7 * r)], 700 + 11 * q + k)
            y = float(np.mean(h[d < 0]))
            h = h + (y - h) * smooth(24, 1, d)
            calm = np.maximum(calm, 0.9 * smooth(3, -5, d))
    return h, calm, spots


def filled(h, rise, wet, inland):
    """No ditch at the foot of a wall: whoever fell into one would never get out."""
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    full = cv2.erode(cv2.dilate(h, disc), disc)
    far = cv2.distanceTransform((~wet).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    k = smooth(1.2, 3.2, full - h) * smooth(24, 44, far) * smooth(45, 20, rise) * smooth(12, 30, inland)
    return (h + (blur(full, 5, CELL) - h) * k).astype(np.float32)


def no_traps(h):
    """Hollows behind a crest and clefts into which one falls and never gets out again: raised to the lower of their rims."""
    for x, z, r in HOLLOWS:
        k = int(np.ceil(r / CELL)) * 2 + 1
        c, q = np.s_[int((z - w.z0 - 3 * r) / CELL):int((z - w.z0 + 3 * r) / CELL), int((x - w.x0 - 3 * r) / CELL):int((x - w.x0 + 3 * r) / CELL)], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
        full = blur(cv2.erode(cv2.dilate(h[c], q), q), 5, CELL)
        h[c] += np.maximum(full - h[c], 0) * smooth(1.6 * r, r, np.hypot(xs[c] - x, zs[c] - z))
    return h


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
    pins = np.array(GROUND + [(n[1], n[2], n[3]) for n in NODES[:9]], float)
    f = RBFInterpolator(pins[:, :2] / 1000, pins[:, 2], kernel='thin_plate_spline', smoothing=1e-4)
    c = slice(None, None, 8)
    small = f(np.stack([xs[c, c].ravel(), zs[c, c].ravel()], 1) / 1000).reshape(xs[c, c].shape).astype(np.float32)
    g = np.clip(cv2.resize(small, (N, N), interpolation=cv2.INTER_CUBIC), 0.5, 240)
    return g + 4.2 * w.noise(10, 270, 3) * smooth(2, 16, g) + 1.5 * w.noise(11, 95, 3)


def beyond(g):
    """The second land's own ground, and how far one is inside of it: metres, below nought in the rock round it."""
    pins = np.array(BEYOND, float)
    f = RBFInterpolator(pins[:, :2] / 1000, pins[:, 2], kernel='thin_plate_spline', smoothing=1e-4)
    c = slice(None, None, 8)
    small = f(np.stack([xs[c, c].ravel(), zs[c, c].ravel()], 1) / 1000).reshape(xs[c, c].shape).astype(np.float32)
    own = np.clip(cv2.resize(small, (N, N), interpolation=cv2.INTER_CUBIC), 0.5, 230)
    own = own + 3.4 * w.noise(12, 240, 3) * smooth(2, 16, own) + 1.4 * w.noise(13, 90, 3)
    X, Z = xs, zs
    for much, wave, seed in ((34, 230, 80), (14, 80, 83)):
        X, Z = warp(X, Z, SEED + seed, much, wave, 3)
    m = np.zeros((N, N), np.uint8)
    cv2.fillPoly(m, [np.round((poly(OPEN) - (w.x0, w.z0)) / CELL * 4).astype(np.int32)], 255, shift=2)
    within = (cv2.distanceTransform((m > 0).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((m == 0).astype(np.uint8), cv2.DIST_L2, 5)) * CELL
    within = cv2.remap(within.astype(np.float32), f32((X - w.x0) / CELL), f32((Z - w.z0) / CELL), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    d, half, _ = ridge_of([(x, z, r, 0) for x, z, r in PASS], ((20, 150, 86), (8, 50, 89)))
    within = np.maximum(within, half - d)
    # Where the pass begins the first land's ground goes over into it.
    k = smooth(-150, -20, within) * smooth(-420, -640, zs)
    return g + (own - g) * k, within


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


def lay(h, extra, rivers):
    """The roads, one after the other: where one meets another it goes on in it, to the metre. So a way between two nodes is a chain of pieces, and each piece lies in the land once."""
    lines, ways, used = [], [], np.zeros(h.shape, np.uint8)
    cell = lambda x, z: (int(round((x - w.x0) / CELL)), int(round((z - w.z0) / CELL)))
    for a, b in sorted(LINKS, key=lambda l: (list(LANDS).index(LAND_OF[l[1]]), l not in PAVED)):
        shut = extra.copy()
        for o in NODES:
            if o[0] not in (a, b):
                shut[lobed(o[1], o[2], o[5], 0) < 12] = 1e7
        stops, c = [PLACE[a][1:3], *VIA.get((a, b), []), PLACE[b][1:3]], []
        for p, q in zip(stops[:-1], stops[1:]):
            way = road(h, shut, used, CELL, cell(*p), cell(*q), 0.13, 1.2)
            assert way is not None, (a, b)
            c += [tuple(v) for v in way[1 if c else 0:]]
        # Round a point it had to pass it does not go there and back.
        k = 0
        while k < len(c):
            last = len(c) - 1 - c[::-1].index(c[k])
            c[k:last] = []
            k += 1
        c = np.array(c)
        used[c[:, 1], c[:, 0]] = 1
        x, z = c[:, 0] * CELL + w.x0, c[:, 1] * CELL + w.z0
        x, z = H.resample([x.astype(float), z.astype(float)], 5)
        # Which of its points lie on a road that is there.
        cat = lambda k: np.concatenate([l[k] for l in lines]) if lines else np.zeros(0)
        px, pz, pl = cat('x'), cat('z'), cat('level')
        near = np.array([int(np.argmin(np.hypot(px - u, pz - v))) if len(px) else -1 for u, v in zip(x, z)])
        flat = np.array([len(px) > 0 and np.hypot(px[n] - u, pz[n] - v) < 9 for n, u, v in zip(near, x, z)])
        runs = lambda: [list(v) for _k, v in itertools.groupby(range(len(x)), key=lambda i: flat[i])]
        for r in runs()[1:-1]:
            if len(r) < 7:
                flat[r] = not flat[r[0]]
        chain, all_ = [], runs()
        for q, r in enumerate(all_):
            if flat[r[0]]:
                chain += [(px[k], pz[k]) for k in dict.fromkeys(near[r])]
                continue
            X, Z, lo, hi = x[r], z[r], near[r[0] - 1] if q else -1, near[r[-1] + 1] if q < len(all_) - 1 else -1
            if q:
                X, Z = np.r_[px[lo], X], np.r_[pz[lo], Z]
            if q < len(all_) - 1:
                X, Z = np.r_[X, px[hi]], np.r_[Z, pz[hi]]
            l = line_of(X, Z, pl[lo] if q else PLACE[a][3], pl[hi] if q < len(all_) - 1 else PLACE[b][3], rivers, h, len(lines), (a, b) in PAVED)
            lines.append(l)
            chain += list(zip(l['x'], l['z']))
        cx, cz = np.array(chain, float).T
        keep = np.r_[True, np.hypot(np.diff(cx), np.diff(cz)) > 0.5]
        cx, cz = H.resample([cx[keep], cz[keep]], 6)
        X, Z = H.ease(cx, 1.2), H.ease(cz, 1.2)
        X[[0, -1]], Z[[0, -1]] = cx[[0, -1]], cz[[0, -1]]
        ways.append(dict(x=X, z=Z, ends=(a, b), long=float(H.along(X, Z)[-1]), paved=(a, b) in PAVED))
    ways.sort(key=lambda q: LINKS.index(q['ends']))
    return lines, ways


def line_of(x, z, y0, y1, rivers, h, no, paved):
    x, z = H.resample([x.astype(float), z.astype(float)], 8)
    for e in (5.0, 3.6, 2.4):
        X, Z = H.ease(x, e), H.ease(z, e)
        X[[0, -1]], Z[[0, -1]] = x[[0, -1]], z[[0, -1]]
        if np.abs(np.diff(at(h, X, Z))).max() < 3.2:
            break
    x, z = H.resample([X, Z], 6)
    s = H.along(x, z)
    lv, half, flag = H.ease(at(h, x, z).astype(float), 5), np.full(len(x), 2.9 if paved else 2.4), np.zeros(len(x), np.uint8)
    half = half * (1 + 0.16 * fbm(s, np.full(len(s), no * 9.1), SEED + 60, 60, 2))
    fixed = np.zeros(len(x), bool)
    lv[0], lv[-1], fixed[0], fixed[-1] = y0, y1, True, True
    for c in sorted(Dr.Road.crossings(dict(x=x, z=z), rivers), key=lambda c: c['half']):
        t = s[c['i']] + c['t'] * (s[min(c['i'] + 1, len(s) - 1)] - s[c['i']])
        if c['half'] > 3.4:
            reach, deck, f = c['half'] + 8, c['level'] + 2.3 + 0.05 * c['half'], 2
        else:
            reach, deck, f = c['half'] + 2.5, c['level'] - 0.17, 1
        k = np.abs(s - t) <= max(reach, 5)
        lv[k], flag[k], fixed[k] = deck, f, True
        CROSS.append(dict(c, road=no, deck=deck, reach=reach))
    return dict(x=x, z=z, level=Dr.Road.limit(lv, s, 0.2, fixed, 300), half=half, flag=flag, paved=paved, dug=True)


CROSS = []


def make():
    inland = shore()
    g, within = beyond(ground())
    # Rock between the places, each piece torn in its own way.
    rise, wallish = np.zeros_like(g), np.zeros_like(g)
    for k, (line, steep, rag) in enumerate(MASSES):
        d, half, high = ridge_of(line, ((rag, 170, 100 + 9 * k), (0.5 * rag, 60, 103 + 9 * k), (0.22 * rag, 23, 106 + 9 * k)))
        crest = 1 + 0.42 * w.noise(200 + k, 110, 3) + 0.16 * w.noise(230 + k, 38, 2)
        wide = 0.62 * high / steep
        # Six tenths of it are the wall, the rest leans back to a crest that goes up and down.
        r = 0.62 * high * (0.75 + 0.25 * crest) * smooth(half + 0.5 * wide, half - 0.5 * wide, d) + 0.46 * high * crest * np.clip(1 - d / np.maximum(half, 1), 0, 1) ** 0.8
        foot = 0.05 * high * smooth(half + 1.7 * wide + 30, half + 0.4 * wide, d)
        rise = np.maximum(rise, np.maximum(r, 0) + foot)
    north = away(NORTH + [(2600, -1900)], ((60, 420, 60), (24, 140, 61)))
    line = np.interp(xs, *zip(*NORTH)) + 60 * 1.6 * w.noise(62, 420, 3)
    n = np.where(zs < line, north, -north) + 300
    ridge = fbm(*warp(xs, zs, SEED + 70, 60, 400, 3), SEED + 71, 620, 6, mode='ridged')
    wall = 120 * smooth(0, 60, n) + np.maximum(n - 40, 0) * (0.26 + 0.42 * ridge) + 60 * smooth(0, 200, n) * ridge
    # Round the second land they come down in one great wall, and no higher right behind it than one can take in from below.
    wall = np.minimum(wall, 150 + 0.75 * np.maximum(-within, 0) * (0.6 + 0.8 * ridge))
    shut = smooth(6, -46, within)
    rise = np.maximum(rise, np.where(zs < -420, wall * shut, wall))
    n = np.where((within > -120) & (zs < -420), np.minimum(n, 0), n)
    top = g + rise
    # The sea: a strand where the land is low, a wall where it is high.
    under = np.where(inland > 0, 0.5 + 0.02 * inland, np.maximum(0.16 * inland, -9 + 0.045 * inland)) + 0.8 * w.noise(20, 60, 3) * smooth(4, -20, inland)
    under = np.maximum(under, -34)
    reach = np.where(top < 9, 80, 9 + top / 2.1)
    lip = 3 + 9 * smooth(-0.3, 0.3, w.noise(21, 130, 2))
    h = under + (top - under) * smooth(lip, lip + reach, inland)
    for k, e in enumerate(EDGES):
        h = Dr.edge(w, h, dict(e, gather=0, rag=10, wild=10, sink=0.3, hang=2.5), 20 + k)
    # Nodes: level, and nobody sees where it stops.
    calm = np.zeros_like(h)
    for q, (_id, x, z, y, _yaw, lobes) in enumerate(NODES):
        d = lobed(x, z, lobes, 300 + q)
        k = smooth(80 if q else 46, 2, d)
        h = h + (y + 0.4 * w.noise(320 + q, 60, 2) - h) * k
        calm = np.maximum(calm, smooth(4, -8, d))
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
    h, calm, outside = outer(h, inland, calm, wet)
    hold = wet | (calm > 0.5) | (inland < 4)
    h, _low, stands = M.crisp(w, h.astype(np.float32), hold, calm)
    h = M.crumbs(h, hold)
    h = filled(h, rise, wet, inland)
    h = no_traps(h)
    # Roads look for their own way through all this.
    d_wet, extra = np.full(h.shape, 1e3, np.float32), np.zeros(h.shape, np.float32)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        extra[win] += np.where(d < hf + 4, 5 + 1.5 * hf, 1.8 * np.clip(1 - (d - hf) / 26, 0, 1)).astype(np.float32)
    extra[inland < 12] = 1e7
    gz, gx = np.gradient(h, CELL)
    extra += 6 * smooth(0.5, 1.0, cv2.dilate(np.hypot(gx, gz).astype(np.float32), np.ones((5, 5))))
    extra = np.where(extra > 1e6, 1e7, np.maximum(extra + 0.35 * w.noise(50, 120, 2), 0)).astype(np.float32)
    for l in outside.values():
        for x, z in l:
            extra += 30 * smooth(32, 22, np.hypot(xs - x, zs - z))
    roads, ways = lay(h, extra, rivers)
    for r in roads:
        win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 60)
        k = 1 - smooth(hf + 2, hf + 13 + 1.2 * np.abs(h[win] - lv).clip(0, 14), d)
        over = np.zeros(d.shape, bool)
        for c in CROSS:
            if roads[c['road']] is r:
                over |= np.hypot(xs[win] - c['x'], zs[win] - c['z']) < c['half'] + 5
        h[win] = np.where(over | wet[win] & (d > hf + 3), h[win], h[win] + (lv - h[win]) * k)
    # The outer camps once more, now that the rock and the roads are there.
    d_road = np.full(h.shape, 1e3, np.float32)
    for r in roads:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        d_road[win] = np.minimum(d_road[win], np.where(d > 59, 1e3, d - hf))
    for id_, l in outside.items():
        for x, z in l:
            d = np.hypot(xs - x, zs - z) - (ALL_WILDS[id_][2] if id_ in ALL_WILDS else 14)
            y = float(np.median(h[d < 0]))
            h = h + (y - h) * smooth(16, 1, d) * smooth(2, 9, d_road)
    marks = {}
    rough = cv2.dilate(h, np.ones((5, 5))) - cv2.erode(h, np.ones((5, 5)))
    dry = cv2.distanceTransform((~(wet | (inland < 10))).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    for id_, (room, lo, hi, way) in MARKS.items():
        x, z = PLACE[id_][1:3]
        d = np.hypot(xs - x, zs - z)
        ok = (d > lo) & (d < hi) & (d_road > room + 3) & (dry > room) & (cv2.dilate(rough, np.ones((2 * int(room / 10) + 1,) * 2)) < 5)
        for q, l in outside.items():
            for cx, cz in l:
                ok &= np.hypot(xs - cx, zs - cz) > room + (ALL_WILDS[q][2] if q in ALL_WILDS else 14) + 5
        cost = -0.5 * h + 3 * rough
        if way is not None:
            cost = cost + 14 * np.abs(np.angle(np.exp(1j * (np.arctan2(xs - x, zs - z) - np.radians(way)))))
        cost = np.where(ok, cost, 1e9)
        r, c = np.unravel_index(int(np.argmin(cost)), cost.shape)
        assert cost[r, c] < 1e8, id_
        mx, mz = float(xs[r, c]), float(zs[r, c])
        k = np.hypot(xs - mx, zs - mz) - room
        h = h + (float(np.median(h[k < 0])) - h) * smooth(14, 0, k) * smooth(1, 6, d_road)
        marks[id_] = (mx, mz, round(float(np.arctan2(x - mx, z - mz)), 2))
    # Beyond the wall of mountains in the north there is no strand: they stand in the sea.
    h = h + (np.minimum(h, -6) - h) * smooth(250, 310, n) * smooth(75, 55, inland)
    return dict(h=h.astype(np.float32), inland=inland, calm=calm, rivers=rivers, roads=roads, ways=ways, outside=outside, marks=marks, wet=wet, stands=stands, top=top, rise=rise, north=n)


# ---------------------------------------------------------------- what grows, whose country

BIOMES = ['meadow', 'oldgrowth', 'beach', 'seacliff', 'heath', 'alpine', 'scree', 'tundra', 'snowpeak', 'steppe', 'savanna', 'badlands', 'ashland', 'stormrock', 'conifer', 'marsh', 'blight']
COUNTRIES = ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat', 'f_larder']
# Where each country has its heart; the nearest one has the ground, by a ragged border.
HEARTS = [('f_strand', -1330, 330), ('f_strand', -1050, -200), ('f_strand', -1500, -450), ('f_strand', -1230, 720), ('f_longgrass', -830, 330), ('f_longgrass', -300, 80), ('f_longgrass', -560, 330), ('f_longgrass', -700, 760), ('f_bellows', -470, -430), ('f_bellows', -620, -560),
          ('f_bellows', -400, -240), ('f_underbough', -225, 600), ('f_underbough', -60, 820), ('f_underbough', 40, 520), ('f_underbough', -380, 800), ('f_shoulder', 165, -400), ('f_shoulder', 330, 255), ('f_shoulder', 400, -100), ('f_shoulder', 420, 640), ('f_shoulder', 60, -160), ('f_seat', 830, -165), ('f_seat', 760, 330), ('f_seat', 880, -480), ('f_seat', 760, 60), ('f_larder', 250, -1600), ('f_larder', 1000, -1520), ('f_larder', 1010, -1980), ('f_larder', 300, -2150), ('f_larder', 680, -1500), ('f_larder', 660, -1900), ('f_larder', 700, -2250), ('f_larder', 1300, -1700)]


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
    s, l, b, u, t, k, f = (is_[c] for c in COUNTRIES)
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
    # The Larder: fat grass, reeds where it is low and wet, dark woods along the foot of the mountains.
    share['meadow'] += f * (1.0 + 0.5 * n1)
    share['marsh'] += f * 1.5 * smooth(1, 5, lie) * smooth(70, 30, h)
    share['conifer'] += f * 1.6 * smooth(0.02, 0.3, n3) * smooth(60, 100, h)
    # Whatever the country: walls are rock, high tops snow, the sea's edge sand.
    wall = smooth(0.75, 1.15, steep)
    rock = {'f_strand': 'seacliff', 'f_longgrass': 'badlands', 'f_bellows': 'badlands', 'f_underbough': 'seacliff', 'f_shoulder': 'scree', 'f_seat': 'stormrock', 'f_larder': 'scree'}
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

# What is built at a node: metres along the front and deep. Rounds are free ground: the banner's, and the captain's camp.
SIZES = dict(yard=(24, 16), palisade=(16, 6), barracks=(14, 10), workshop=(12, 10), shrine=(9, 9), board=(6, 5))
ROUNDS = dict(banner=12.0, captain=11.0)
KINDS = ('barracks', 'workshop', 'palisade', 'shrine', 'board')


def outline(x, z, yaw, wide, deep, more=0.0):
    """Corners of a thing that looks along `yaw`: its front lies that way."""
    f, r = np.array([np.sin(yaw), np.cos(yaw)]), np.array([np.cos(yaw), -np.sin(yaw)])
    a, b = wide / 2 + more, deep / 2 + more
    return np.array([np.array([x, z]) + u * a * r + v * b * f for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], np.float32)


def round_(x, z, r):
    t = np.arange(12) * np.pi / 6
    return np.stack([x + r * np.sin(t), z + r * np.cos(t)], 1).astype(np.float32)


def places(m):
    """Banner, captain, yard and plots: on level dry ground, off the road, and never in each other's way. The yard lies with its long side to the road."""
    laid = {}
    rx, rz, rh = [np.concatenate([r[k] for r in m['roads']]) for k in ('x', 'z', 'half')]
    # A point every metre and a half is near enough.
    fine = [H.resample([r['x'], r['z'], r['half']], 1.5) for r in m['roads']]
    rx, rz, rh = [np.concatenate([f[k] for f in fine]) for k in range(3)]
    wetness = cv2.distanceTransform((~(m['wet'] | (m['inland'] < 8))).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    for q, (id_, x, z, y, yaw, lobes) in enumerate(NODES):
        near = np.hypot(rx - x, rz - z) < 150
        X, Z, R = rx[near], rz[near], rh[near]
        road = lambda px, pz: (np.hypot(X[None] - np.atleast_1d(px)[:, None], Z[None] - np.atleast_1d(pz)[:, None]) - R[None]).min(1)
        nearest = lambda px, pz: int(np.argmin(np.hypot(X - px, Z - pz)))
        within = -lobed(x, z, lobes, 300 + q)
        cx, cz = np.mean([l[0] for l in lobes]) + x, np.mean([l[1] for l in lobes]) + z
        g = np.arange(-78, 79, 3.0)
        gx, gz = [v.ravel() for v in np.meshgrid(g + cx, g + cz)]
        good = (at(within, gx, gz) > 3) & (at(wetness, gx, gz) > 14)
        gx, gz = gx[good], gz[good]
        away_, front = road(gx, gz), np.array([np.sin(np.radians(yaw)), np.cos(np.radians(yaw))])
        ahead = (gx - cx) * front[0] + (gz - cz) * front[1]
        middle = np.hypot(gx - cx, gz - cz)
        dice = fbm(gx, gz, SEED + 500 + q, 30, 2)
        built, out = [round_(x - 62, z - 18, 16) if id_ == 'threshold' else round_(*m['marks'][id_][:2], MARKS[id_][0])], {}

        def put(what, cost, clear, face):
            for i in np.argsort(cost):
                if clear and away_[i] < clear:
                    continue
                px, pz = float(gx[i]), float(gz[i])
                if what in ROUNDS:
                    poly_, big, a = round_(px, pz, ROUNDS[what]), round_(px, pz, ROUNDS[what] + 1.5), np.arctan2(face[0] - px, face[1] - pz)
                else:
                    if what == 'yard':
                        k = nearest(px, pz)
                        a = np.arctan2(X[k] - px, Z[k] - pz)
                    elif what == 'palisade':
                        a = np.radians(yaw)
                    else:
                        a = np.arctan2(face[0] - px, face[1] - pz)
                    poly_, big = outline(px, pz, a, *SIZES[what]), outline(px, pz, a, *SIZES[what], 1.5)
                e = np.concatenate([np.linspace(big[k], big[(k + 1) % len(big)], 8, endpoint=False) for k in range(len(big))])
                y_ = at(m['h'], np.r_[e[:, 0], 0.5 * (e[:, 0] + px)], np.r_[e[:, 1], 0.5 * (e[:, 1] + pz)])
                if road(e[:, 0], e[:, 1]).min() < 0.4 or at(within, e[:, 0], e[:, 1]).min() < -1 or np.ptp(y_) > 1.1:
                    continue
                if any(cv2.intersectConvexConvex(big, o)[0] > 0 for o in built):
                    continue
                built.append(big)
                out[what] = (round(px, 1), round(pz, 1), round(float(a), 2))
                return
            raise AssertionError((id_, what))

        put('yard', np.abs(away_ - 9.5) * 2 + 0.25 * np.hypot(gx - x, gz - z) + 3 * dice, 8.5, None)
        put('banner', middle + 4 * dice, 12.5, (x, z))
        put('captain', 0.6 * ahead + 0.25 * middle + 4 * dice, 12, (x, z))
        b = out['banner'][:2]
        put('palisade', -0.8 * ahead + np.abs(away_ - 9) + 2 * dice, 6, None)
        for k, what in enumerate(('barracks', 'workshop', 'shrine', 'board')):
            put(what, 0.4 * np.abs(np.hypot(gx - b[0], gz - b[1]) - 27) + 0.35 * np.hypot(gx - x, gz - z) + 7 * fbm(gx, gz, SEED + 520 + 9 * q + k, 34, 2), 4, b)
        camps = []
        for k, (px, pz) in enumerate(m['outside'].get(id_, [])):
            camps.append((round(px, 1), round(pz, 1), round(float(np.arctan2(X[nearest(px, pz)] - px, Z[nearest(px, pz)] - pz)), 2), 14))
        reach = max([np.hypot(px - x, pz - z) + 14 for px, pz, *_ in camps] + [np.hypot(dx, dz) + r for dx, dz, r in lobes])
        mark = m['marks'].get(id_, (x - 62, z - 18, 1.4))
        reach = max(reach, np.hypot(mark[0] - x, mark[1] - z) + MARKS.get(id_, (16,))[0])
        laid[id_] = dict(x=x, z=z, y=y, mark=mark, r=round(float(reach)), yaw=round(float(np.radians(yaw)), 2), banner=out['banner'], captain=out['captain'], yard=out['yard'], plots=[(k, *out[k], *SIZES[k]) for k in KINDS], camps=camps)
    return laid


def main():
    m = make()
    who, a, b, wa, crag, steep = grown(m)
    laid = places(m)
    from native import reach as walk
    feet = walk(m['h'], m['inland'] < 2, CELL, (int((NODES[0][1] - w.x0) / CELL), int((NODES[0][2] - w.z0) / CELL)), 0.7) > 0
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
    sea = ((m['inland'] < np.where(m['north'] > 230, 95, 45)) & (h < 1.6)) | ((h < -0.5) & (zs < -900))
    maps = dict(crag=big(crag, 0), biomeA=big(a, BIOMES.index('beach')), biomeB=big(b, BIOMES.index('beach')), biomeW=big(wa, 255), region=big(np.where(m['inland'] > -30, who, 0), 0), lake=big(np.where(sea, 255, 0), 255), calm=big(np.clip(235 * m['calm'], 0, 255), 0))
    maps['lake'][:256, 256:769] = np.where(H5[:512:2, 512:1537:2] < 1, 255, 0)
    for k in ('biomeA', 'biomeB'):
        maps[k][:256, 256:769] = maps[k][256, 256:769]
    sites = []
    region = lambda x, z: COUNTRIES[int(who[int(round((z - w.z0) / CELL)), int(round((x - w.x0) / CELL))]) - 1]
    names = json.load(open(os.path.join(HERE, 'frontline.names.json')))
    for id_, x, z, y, yaw, lobes in NODES:
        # Nothing grows on the level ground of a node.
        cx, cz = np.mean([l[0] for l in lobes]) + x, np.mean([l[1] for l in lobes]) + z
        sites.append(dict(id=id_, kind='camp', region=region(x, z), x=round(float(cx), 1), z=round(float(cz), 1), yaw=round(float(np.radians(yaw)), 3), r=round(float(max(np.hypot(l[0] + x - cx, l[1] + z - cz) + l[2] for l in lobes))), name=names[id_]))
    for c in CROSS:
        if c['half'] > 3.4:
            sites.append(dict(id=f'f_bridge_{len(sites)}', kind='bridge', region=region(c['x'], c['z']), x=round(c['x'], 1), z=round(c['z'], 1), yaw=round(c['yaw'], 3), r=round(c['reach'], 1), level=round(c['deck'], 2)))
    pack.OUT = os.path.join(OUT, 'assets', 'frontline')
    pack.write(H5, maps, m['rivers'], m['roads'], sites, [], dict(biomes=BIOMES, regions=COUNTRIES))
    write_ts(laid, m)
    np.savez_compressed(os.path.join(os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache'), 'frontline.npz'), h=h, who=who, a=a, steep=steep, inland=m['inland'], feet=feet)
    for r in m['ways']:
        lv = at(m['h'], r['x'], r['z'])
        s = np.abs(np.diff(lv)) / np.maximum(np.diff(H.along(r['x'], r['z'])), 0.1)
        print(f"  {r['ends'][0]:>12} - {r['ends'][1]:<12} {r['long']:5.0f} m, steepest {s.max():.2f}, {'ALL REACHED' if at(feet.astype(np.float32), r['x'], r['z']).min() > 0.2 else 'NOT ALL REACHED'}")
    for id_, l in m['outside'].items():
        for x, z in l:
            if at(feet.astype(np.float32), x, z) < 0.9:
                print('  NOT REACHED:', id_, x, z)
    land = m['inland'] > 8
    walk_ = land & feet
    print(f"  land {land.sum() * 25 / 1e6:.2f} km2, reached on foot {walk_.sum() * 25 / 1e6:.2f} km2; between walkable and wall (0.6 to 1.2): {100 * ((steep > 0.6) & (steep < 1.2) & land & (zs > -900)).sum() / (land & (zs > -900)).sum():.1f} %")
    if '--pictures' in sys.argv:
        picture(m, laid)


def write_ts(laid, m):
    """packages/shared/src/frontline/laid.ts: what plan.ts gives names to."""
    j = lambda v: json.dumps(v, separators=(', ', ': ')).replace('"', "'")
    head = "/** Made by scripts/worldgen/frontline.py together with the land: do not edit. Metres on the map; the third number of a spot is which way it looks. */\n"
    rows = [f"  {k}: {{ x: {v['x']}, z: {v['z']}, y: {v['y']}, r: {v['r']}, yaw: {v['yaw']}, mark: {j(v['mark'])}, banner: {j(v['banner'])}, captain: {j(v['captain'])}, yard: {j(v['yard'])},\n    plots: {j(v['plots'])}, camps: {j(v['camps'])} }}," for k, v in laid.items()]
    pts = lambda q: [(round(float(x), 1), round(float(z), 1)) for x, z in zip(q['x'], q['z'])]
    rows2 = [f"  {{ a: '{q['ends'][0]}', b: '{q['ends'][1]}', long: {round(q['long'])}, paved: {'true' if q['paved'] else 'false'}, points: {json.dumps(pts(q), separators=(',', ':'))} }}," for q in m['ways']]
    spots = {k: (*[round(v, 1) for v in m['outside'][k][0]], v[2]) for k, v in ALL_WILDS.items()}
    text = (head + "import type { PlotKind } from './types.ts';\n\ntype Spot = readonly [x: number, z: number, yaw: number];\nexport interface Laid { x: number; z: number; y: number; r: number; yaw: number; mark: Spot; banner: Spot; captain: Spot; yard: Spot; plots: readonly (readonly [kind: PlotKind, x: number, z: number, yaw: number, w: number, d: number])[]; camps: readonly (readonly [x: number, z: number, yaw: number, r: number])[] }\n"
            + "export const LAID = {\n" + "\n".join(rows) + "\n} as const satisfies Record<string, Laid>;\n\n"
            + "export interface LaidWay { a: keyof typeof LAID; b: keyof typeof LAID; long: number; paved: boolean; points: readonly (readonly [x: number, z: number])[] }\nexport const LAID_WAYS: readonly LaidWay[] = [\n" + "\n".join(rows2) + "\n];\n\n"
            + "/** Which places each land has, in the order of the numbers of its nodes. A way whose ends lie in two of them is a gate. */\nexport const LAID_LANDS = { " + ", ".join(f"{l}: {j(ids)}" for l, ids in LANDS.items()) + " } as const satisfies Record<string, readonly (keyof typeof LAID)[]>;\n\n"
            + "/** Middle, and metres of level ground round it. */\nexport const LAID_SPOTS = { " + ", ".join(f"{k}: [{p[0]}, {p[1]}, {p[2]}]" for k, p in spots.items()) + " } as const satisfies Record<string, readonly [x: number, z: number, r: number]>;\n")
    with open(os.path.join(OUT, 'src', 'frontline', 'laid.ts'), 'w') as f:
        f.write(text)


def picture(m, laid):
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
    c = np.s_[0:760, 130:830]
    im = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8)[c], None, fx=2.4, fy=2.4, interpolation=cv2.INTER_CUBIC)
    q = lambda x, z: (int(((x - w.x0) / CELL - 130) * 2.4), int((z - w.z0) / CELL * 2.4))
    for r in m['rivers']:
        for i in range(len(r['x']) - 1):
            cv2.line(im, q(r['x'][i], r['z'][i]), q(r['x'][i + 1], r['z'][i + 1]), (190, 140, 70), max(1, int(r['half'][i] * 0.9)), cv2.LINE_AA)
    for r in m['roads']:
        cv2.polylines(im, [np.array([q(x, z) for x, z in zip(r['x'], r['z'])], np.int32)], False, (60, 80, 110) if not r['paved'] else (170, 185, 200), 3, cv2.LINE_AA)
    names = json.load(open(os.path.join(HERE, 'frontline.names.json')))
    for k, v in laid.items():
        for p in v['plots']:
            cv2.circle(im, q(p[1], p[2]), 3, (240, 240, 240), -1, cv2.LINE_AA)
        for p in v['camps']:
            cv2.circle(im, q(p[0], p[1]), 5, (30, 30, 200), -1, cv2.LINE_AA)
        cv2.circle(im, q(v['yard'][0], v['yard'][1]), 4, (60, 200, 240), -1, cv2.LINE_AA)
        cv2.circle(im, q(v['captain'][0], v['captain'][1]), 5, (20, 20, 120), -1, cv2.LINE_AA)
        x, y = q(v['x'], v['z'])
        for col, t in (((0, 0, 0), 4), ((255, 255, 255), 1)):
            cv2.putText(im, f"{list(laid).index(k)} {names[k]}", (x - 50, y - 14), cv2.FONT_HERSHEY_SIMPLEX, .6, col, t, cv2.LINE_AA)
    for k in ALL_WILDS:
        cv2.putText(im, k, q(*m['outside'][k][0]), cv2.FONT_HERSHEY_SIMPLEX, .45, (0, 220, 255), 1, cv2.LINE_AA)
    cv2.putText(im, '500 m', (20, im.shape[0] - 24), cv2.FONT_HERSHEY_SIMPLEX, .6, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.line(im, (20, im.shape[0] - 14), (260, im.shape[0] - 14), (255, 255, 255), 2)
    to = os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/portal')
    cv2.imwrite(os.path.join(to, 'land-map.png'), im)


if __name__ == '__main__':
    main()
