"""The land made for playing: places one can stand on, ways between them, walls everywhere else.

Nature has said (relief.py, shape.py, water.py) how high a country lies and where its mountains are. Here that becomes
ground to walk on (gentle) and rock (steep), with as little as possible in between. One line per country in STYLE.
"""
import json
import os
import pickle

import cv2
import numpy as np

import beds as B
import countries as C
import downs
import drawn
import fens
import figures as G
import fire as Y
import fords as W
import forms as M
import holes as O
import ice as I2
import meadow as E
import places as P
import resettle as R
import roads as Road
import shires
import rift as K
import sites as T
import sketch as S
import backs as U
import water as H
import woods
from native import CACHE, F, I, call, carve, claim, drops, f32, fbm, flood, slump
from relief import HALF, SEED, blur, smax, smooth, warp

CELL = 5.0
# space: metres from one place to the next; big: largest radius of a place; thick: how thick the rock between two places is; hang: how steep
# it hangs; grade: how the floors themselves rise; gap: half the width of a pass; open: share of the borders without any wall (over 1: all);
# beds: how much ledges show in its walls; rain: how deep gullies have been cut into them;
# crest: how high its rock stands over the floors at most, unless the old land stood higher; sunk: 1 where the ground between two places goes down instead of up (rift.py);
# swing: how much its rivers leave the straight lines they were drawn with;
# valley: how much the floors follow the whole land (1) and not only its valleys (0); soft: metres over which the old ground is evened out.
MOUNTAIN = dict(space=252, big=112, thick=(46, 100), hang=(1.6, 2.9), grade=0.22, gap=(9, 19), open=0.0, valley=0.12, soft=60, beds=1.0, rain=1.0, sunk=0, crest=999, swing=0)
HILLS = dict(space=330, big=165, thick=(26, 84), hang=(1.6, 2.7), grade=0.26, gap=(13, 30), open=0.5, valley=0.7, soft=26, beds=0.7, rain=0.8, sunk=0, crest=22, swing=0)
PLAIN = dict(space=420, big=420, thick=(14, 40), hang=(1.5, 2.4), grade=0.34, gap=(18, 40), open=1.3, valley=1.0, soft=10, beds=1.0, rain=1.0, sunk=0, crest=999, swing=1)
STYLE = {
    'cinderlands': dict(PLAIN, space=320, thick=(14, 48), hang=(1.7, 3.0), grade=0.20, gap=(16, 34), open=1.2, valley=0.5, soft=60),
    'wyrmspine': MOUNTAIN,
    # Not switched on yet. Tried in a copy: Stormcrown and the Highmarch; the others are first guesses.
    'stormcrown': dict(MOUNTAIN, hang=(1.7, 3.2), thick=(56, 120), space=270, beds=0.35, rain=0.45), 'highmarch': dict(HILLS, open=0.72, thick=(26, 80), crest=30, hang=(1.7, 3.0)), 'skerrow': dict(HILLS, open=0.86, thick=(22, 70), crest=17, hang=(1.8, 3.0)),
    'frostmere': dict(PLAIN, open=1.1, grade=0.46, crest=15),
    'riven': dict(MOUNTAIN, space=310, big=420, thick=(46, 100), hang=(2.0, 3.2), grade=0.16, gap=(9, 17), valley=1.0, soft=30, beds=0.8, rain=0.3, sunk=1),
    # The gentle ones keep the shape nature gave them (meadow.py). keep: roads, bridges and houses stay where they are and rivers in their
    # courses, for people live there; swing: how much rivers leave the straight lines they were drawn with; spring: how high the rock over a spring is.
    'gloamwood': dict(PLAIN, land=dict(bow=0.17, keep=0, swing=1.0, spring=9, stands=1)), 'palewaste': dict(PLAIN, land=dict(bow=0.17, keep=0, swing=0.6, spring=8, stands=1)),
    'amberveldt': dict(PLAIN, land=dict(keep=0, swing=1.0, spring=8, stands=1)), 'jadewater': dict(PLAIN, land=dict(bow=0.17, keep=0, swing=0.8, spring=14, stands=1)), 'sunscar': dict(PLAIN, land=dict(bow=0.17, keep=0, swing=1.0, spring=10, stands=1)),
    'sallowfen': dict(PLAIN, land=dict(bow=0.17, keep=1, swing=0, spring=4, stands=0)), 'elderwood': dict(PLAIN, land=dict(bow=0.17, keep=1, swing=0, spring=8, stands=1)),
    'dawnreach': dict(PLAIN, land=dict(bow=0.17, keep=1, swing=0, spring=6, stands=0)), 'hollowdown': dict(PLAIN, land=dict(bow=0.17, keep=1, swing=0, spring=6, stands=0)),
}
# Towards a mountain country a gentle one turns into its foothills: backs and scarps between the places. How much, and from which neighbour.
FOOT = dict(open=0.74, thick=(26, 78), crest=30, hang=(1.7, 3.0), space=320, big=190, gap=(13, 30))
RANGES = {'stormcrown': 1.0, 'wyrmspine': 1.0, 'highmarch': 0.55, 'skerrow': 0.35}
# The countries that have had this done to them, one stage after the other: a stage finds the land as the one before has left it and
# touches nothing of what is finished. Adding a line is all it takes.
STAGES = [('cinderlands', 'wyrmspine'), ('stormcrown',), ('riven',), ('skerrow',), ('highmarch',), ('four passes in Skerrow',), ('hollowdown',), ('sallowfen',), ('elderwood',), ('the gap at Highanvil',), ('amberveldt',), ('jadewater',), ('sunscar',), ('frostmere',), ('gloamwood',), ('palewaste',), ('three passes in Stormcrown',), ('the plate above Fourwinds',), ('two passes in the ice wall',), ('steps under the arrow',), ('heath and open ground',), ('dawnreach',), ('a shelf at Old Reedwick',)]
# Harbours whose shore has gone: where the new one lies.
LANDINGS = {'ember_quay_harbour': [(4372, -2572), (4290, -2590), (4200, -2540), (4115, -2530)]}
# Places that stand over the others, and by how much.
# Places that have to be, whatever the dice say: halfway along a stretch that would be too long.
WISHED = [(1345, 262), (905, -2490), (806, -3050), (1024, -3872), (1385, -470), (-3166, -1800), (-3740, -2420), (-4540, -2050), (1110, 850), (240, -905), (1010, 1250)]
# Neighbours that have to be joined, or a country falls into pieces.
# Where a landmark belongs that would otherwise go to the next level spot.
WISHES = {'jadewater_landmark_2': (862, 2872), 'palewaste_landmark_2': (1285, -4195), 'stormcrown_landmark_2': (975, -1410)}
JOINS = [((4136, -1080), (4568, -1048)), ((4456, 20), (4608, -88)), ((4548, 308), (4600, 660)), ((4164, 560), (4600, 660)), ((3704, -844), (3816, -176)), ((1428, -1350), (1492, -1040)), ((1492, -1040), (1288, -1054)), ((912, -388), (1112, -34)), ((1016, -1444), (1058, -1160)), ((1020, 112), (768, 104)), ((1592, -624), (1248, -674)), ((1628, 208), (1458, 500)), ((1328, 116), (1204, 360)), ((1592, -624), (1364, -480)), ((1628, 208), (1572, -60)), ((1020, 112), (1112, -34)), ((1140, -1538), (1384, -1398)), ((1384, -1398), (1284, -1058)), ((424, -1406), (516, -1674)), ((1120, -430), (1112, -34)), ((1120, -430), (776, -578))]
# Places side by side with a back of rock between them, that shall have a combe through it. New ones go to the end: the place in the list is the dice.
COMBES = [((1636, -1256), (1810, -1420)), ((1700, -950), (1900, -720)), ((1690, -1070), (1970, -1060)), ((4230, 2760), (4440, 2800)), ((4200, 3400), (4330, 3420)), ((-180, -4640), (-20, -4440)), ((-2340, -4730), (-2200, -4480)), ((816, -4080), (840, -4652)), ((840, -4652), (1308, -4420)), ((1304, -4424), (1508, -4064)), ((-3252, -2632), (-2960, -3120)), ((-2664, -2692), (-3252, -2632)), ((320, -1908), (28, -1780)), ((460, 436), (408, 212)), ((560, 1124), (388, 1428)), ((-176, 308), (-120, 760)), ((392, 1436), (824, 1604))]
LOOKOUTS = {'wyrmspine_landmark_2': 26, 'wyrmspine_ruin_2': 22, 'wyrmspine_landmark_1': 18}
SEAM = (-170.0, 25.0)  # metres inside the border where nothing is changed yet, and where all is


# These were made before there were foothills. All the others are strict: nothing at all changes outside the country itself, neither ground nor
# water, road or map, so that what has been finished stays finished and the order of their stages does not matter.
FINISHED = {'cinderlands', 'wyrmspine', 'stormcrown', 'riven', 'skerrow', 'highmarch'}


class Window:
    """The rectangle the chosen countries lie in, on the 5 m grid."""

    def __init__(self, region10, on, made=()):
        ids = [P.REGIONS.index(r) + 1 for r in on]
        mine = np.isin(region10, ids).astype(np.uint8)
        inside = (cv2.distanceTransform(mine, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - mine, cv2.DIST_L2, 5)) * 10
        n = 2 * (region10.shape[0] - 1) + 1
        far = inside > SEAM[0] - 40
        r, c = np.flatnonzero(far.any(1)) * 2, np.flatnonzero(far.any(0)) * 2
        self.win = np.s_[max(0, r[0] - 8):min(n, r[-1] + 9), max(0, c[0] - 8):min(n, c[-1] + 9)]
        a = np.linspace(-HALF, HALF, n, dtype=np.float32)
        self.xs, self.zs = np.meshgrid(a[self.win[1]], a[self.win[0]])
        self.x0, self.z0 = float(self.xs[0, 0]), float(self.zs[0, 0])
        self.shape = self.xs.shape
        self.inside = self.ten(inside)
        self.w = smooth(*SEAM, self.inside)
        # A neighbour who is finished gives forty metres for the seam and not more.
        done = self.ten(np.isin(region10, [P.REGIONS.index(r) + 1 for r in made]).astype(np.float32)) > 0.5
        self.w = np.where(done, np.minimum(self.w, smooth(-40, -4, self.inside)), self.w)
        self.on, self.strict = on, not FINISHED & set(on)
        if self.strict:
            self.w = smooth(0, 32 + 20 * np.clip(0.5 + 1.2 * fbm(self.xs, self.zs, SEED + 789, 120, 2), 0, 1), self.inside)
        self.foot = np.zeros(self.shape, np.float32)
        if not FINISHED & set(on):
            for r, much in RANGES.items():
                if r not in on:
                    away = self.ten(cv2.distanceTransform((region10 != P.REGIONS.index(r) + 1).astype(np.uint8), cv2.DIST_L2, 5) * 10)
                    self.foot = np.maximum(self.foot, much * (1 - smooth(90, 480, away + 110 * fbm(self.xs, self.zs, SEED + 790, 260, 3))))
        share = {r: blur(self.ten((region10 == P.REGIONS.index(r) + 1).astype(np.float32)), 45, CELL) for r in on}
        total = sum(share.values()) + 1e-6
        # Countries that are not on lend nothing: near the border the nearest of ours has all the say.
        self.share = {r: np.where(total > 0.02, v / total, 1 / len(on)) for r, v in share.items()}

    def ten(self, a):
        """Out of a 10 m map."""
        q = lambda v: ((v + HALF) / 10).astype(np.float32)
        return cv2.remap(a.astype(np.float32), q(self.xs), q(self.zs), cv2.INTER_LINEAR)

    def style(self, key, k=None):
        v = sum(self.share[r] * (STYLE[r][key] if k is None else STYLE[r][key][k]) for r in self.on).astype(np.float32)
        if key in FOOT and self.foot.any():
            hills = FOOT[key] if k is None else FOOT[key][k]
            v = np.where(self.foot > 0.12, np.minimum(v, hills), v) if key == 'crest' else v + (hills - v) * self.foot
        return v

    def at(self, a, x, z):
        q = lambda v, o: ((np.asarray(v, float) - o) / CELL).astype(np.float32).reshape(1, -1)
        return cv2.remap(a.astype(np.float32), q(x, self.x0), q(z, self.z0), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]

    def noise(self, seed, wave, octaves=3, **k):
        return fbm(self.xs, self.zs, SEED + 700 + seed, wave, octaves, **k)

    def path(self, x, z, cols, far, sides=False):
        """Metres to a line, what it carries there, and with `sides` on which side one is (1 left, looking along it); only within `far`."""
        n = self.shape
        c0, c1 = [int(np.clip((f(x) + s * far - self.x0) / CELL, 0, n[1] - 1)) for f, s in ((np.min, -1), (np.max, 1))]
        r0, r1 = [int(np.clip((f(z) + s * far - self.z0) / CELL, 0, n[0] - 1)) for f, s in ((np.min, -1), (np.max, 1))]
        win = np.s_[r0:r1 + 1, c0:c1 + 1]
        X, Z = self.xs[win], self.zs[win]
        best, val, side = np.full(X.shape, 1e9, np.float32), [np.zeros(X.shape, np.float32) for _ in cols], np.ones(X.shape, np.float32)
        for i in range(len(x) - 1):
            dx, dz = x[i + 1] - x[i], z[i + 1] - z[i]
            t = np.clip(((X - x[i]) * dx + (Z - z[i]) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1)
            d = np.hypot(X - x[i] - t * dx, Z - z[i] - t * dz)
            m = d < best
            best = np.where(m, d, best)
            if sides:
                side = np.where(m, np.where((X - x[i]) * dz - (Z - z[i]) * dx >= 0, 1.0, -1.0), side)
            val = [np.where(m, c[i] + t * (c[i + 1] - c[i]), v) for c, v in zip(cols, val)]
        return (win, best, val, side) if sides else (win, best, val)


def gentle(h, grade):
    """The highest ground under `h` that rises nowhere more than `grade` (a number, or one per cell)."""
    h = f32(h).copy()
    call('gentle', h, I(h.shape[1]), I(h.shape[0]), F(CELL), f32(np.broadcast_to(grade, h.shape)), I(40))
    return h


def middle(h, grade, low=0.5):
    """The same, but taken from above as well: `low` says how much of it from below."""
    return low * gentle(h, grade) - (1 - low) * gentle(-h, grade)


def massif(w, nature, floor, inland, hang, still, rocky=True):
    """The old mountains, with places and passes cut into them. Whatever stood there stays: its ridge line that runs on over several places,
    its saddles, spurs and shoulders. At the foot it breaks off as a wall, so that nobody walks up; above that its beds stand out as ledges
    and cliffs. A few chief peaks rise over the rest, so that one knows from afar where one is."""
    # Old hills no higher than the new floors are lifted, all of a hill together.
    short = np.where(inland > 0, np.maximum(floor + 34 + 0.30 * inland - nature, 0), 0).astype(np.float32)
    lift = blur(cv2.dilate(blur(short, 15, CELL), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))), 32, CELL)
    even = blur(nature, 85, CELL)
    old = nature + lift + 0.12 * (nature - even)
    # Ribs that run down from the crests between the basins, and gullies between them, on two scales.
    x, z = warp(w.xs, w.zs, SEED + 790, 22, 160, 3)
    old = old + 20 * (fbm(x, z, SEED + 791, 300, 3, 0.42, mode='ridged') - 0.5) + 5 * (fbm(x, z, SEED + 792, 80, 2, 0.45, mode='ridged') - 0.5)
    # The ranges: long backs from north to south, some of them higher than what lies between.
    turn = 0.22
    u, v = warp(w.xs * np.cos(turn) + w.zs * np.sin(turn), w.zs * np.cos(turn) - w.xs * np.sin(turn), SEED + 793, 70, 520, 4)
    back = smooth(0.42, 0.92, fbm(u / 300 * 100, v / 1100 * 100, SEED + 794, 100, 3, 0.42, mode='ridged'))
    old = old + 58 * back * (0.75 + 0.5 * np.clip(0.5 + w.noise(58, 420, 2), 0, 1))
    high, chiefs = blur(np.where((inland > 20) & rocky, old, 0), 60, CELL) * (w.w > 0.9), []
    for i in np.argsort(-high.ravel())[::37]:
        a, b = float(w.xs.flat[i]), float(w.zs.flat[i])
        if inland.flat[i] > 40 and all(np.hypot(a - c, b - d) > 900 for c, d in chiefs):
            chiefs.append((a, b))
            if len(chiefs) == 6:
                break
    peak = np.zeros(w.shape, np.float32)
    for k, (a, b) in enumerate(chiefs):
        u, v = (w.xs - a) * np.cos(turn) + (w.zs - b) * np.sin(turn), (w.zs - b) * np.cos(turn) - (w.xs - a) * np.sin(turn)
        r = np.hypot(u / 0.85, v / 1.8) * (1 + 0.9 * w.noise(38, 150, 4))
        peak = peak + (92 - 11 * k) * np.exp(-(r / 165) ** 1.6)
    old = old + peak
    flat = lambda k: (lambda v: v if np.ptp(v) > 1e-3 else float(np.round(v.mean(), 3)))(w.style(k))
    ledge, rain = flat('beds'), flat('rain')
    # Beds of rock, tilted to the east: a ledge, a cliff, a ledge.
    storey = 25 * (1 + 0.35 * w.noise(39, 380, 2))
    lean = 0.07 * w.xs - 0.03 * w.zs + 8 * w.noise(45, 170, 3)
    k = (old + lean) / storey
    f = k - np.floor(k)
    beds = (np.floor(k) + 0.30 * f + 0.70 * smooth(0.52, 0.80, f)) * storey - lean
    old = old + ledge * (beds - old) * (0.55 + 0.45 * smooth(-0.15, 0.15, w.noise(46, 150, 3)))
    # The foot: buttresses and clefts, nowhere a sheet.
    out = np.maximum(inland * (1 + 0.9 * w.noise(47, 48, 3) + 0.35 * w.noise(48, 19, 2)) + 5 * w.noise(49, 30, 2), 0.5 * inland)
    roof = 2 + out * 1.35 * hang
    # A range keeps its height over several places: what a broad block could carry alone is cut down to a shoulder, and the ridge runs on.
    # Without this every block between four basins ends in a point, and they stand side by side like teeth.
    share = np.where(inland > 12, roof, 0).astype(np.float32) ** 3
    line = blur(roof * share, 75, CELL) / (blur(share, 75, CELL) + 1e-3)
    broken = 26 * (fbm(x, z, SEED + 795, 140, 4, 0.55, mode='ridged') - 0.5) + 34 * w.noise(59, 300, 2) + 0.35 * np.clip(nature - even, -40, 40)
    crest = floor + np.maximum(0.50 * line + broken, 26) + peak
    h = np.minimum(floor + roof, -smax(-old, -crest, 12)).astype(np.float32)
    # Rain has run down it for a long time: gullies that gather and deepen, ribs that stay between them.
    shut = (still | (inland <= 0)).astype(np.uint8)
    h = np.where(shut > 0, floor, h).astype(np.float32)
    soft = rain * np.clip(0.27 * (1 + 1.1 * w.noise(57, 110, 3)), 0.06, 0.8)
    for i in range(7):
        h = carve(h, CELL, np.full(w.shape, 1.8, np.float32), soft, np.ones(w.shape, np.float32), shut, np.zeros(w.shape, np.float32), 0.36, 1.0, 1, 0.1, SEED + 950 + i)
        h = np.where(shut > 0, floor, h).astype(np.float32)
    # The beds come out on the wall as well: a ledge a goat could use, and a cliff again. They break off and begin anew.
    k = (h + lean) / storey
    f = k - np.floor(k)
    step = (np.floor(k) + 0.10 * f + 0.90 * smooth(0.40, 0.92, f)) * storey - lean
    h = h + ledge * (step - h) * 0.9 * smooth(-0.10, 0.08, w.noise(44, 85, 3)) * smooth(10, 22, h - floor)
    keep = still | (inland <= 0)
    h = np.where(keep, floor, h).astype(np.float32)
    h = np.where(keep, h, drops(h, CELL, np.where(keep, 0.0, 0.8).astype(np.float32), np.full(w.shape, 0.45, np.float32), keep, 260000, 11, life=40, cap=2.0, take=0.22, drop=0.25))
    # Whatever rain and beds have done to it, the foot stays a wall.
    h = np.where(keep, h, np.maximum(h, np.minimum(floor + np.minimum(1.75 * np.minimum(out, inland + 3), 27), old + 20))).astype(np.float32)
    h = slump(h, CELL, hang + 0.5, keep, 24, 0.2)
    # No needles.
    ring = np.ones((3, 3), np.uint8)
    ring[1, 1] = 0
    return np.where(keep, floor, np.minimum(h, cv2.dilate(h, ring) + 1.5)).astype(np.float32), chiefs


def roll(*key):
    """A dice that always falls the same way for the same place: 0..1."""
    v = 2166136261
    for k in key:
        v = ((v ^ (int(round(k)) & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
        v ^= v >> 13
    return (v * 2654435761 & 0xFFFFFFFF) / 4294967296


def centres(w, ground, ok, fixed, bulk):
    """Where the places lie: first where something stands already, then where valleys widen, about `space` apart, none in the heart of a mountain."""
    space = w.style('space')
    out = []
    for x, z, r, id in sorted(fixed, key=lambda f: -f[2]):
        gap = float(w.at(space, [x], [z])[0])
        host = min(out, key=lambda o: np.hypot(o['x'] - x, o['z'] - z), default=None)
        if host and np.hypot(host['x'] - x, host['z'] - z) < 0.52 * gap:
            host['more'].append((x, z, r))
        else:
            out.append(dict(x=x, z=z, r=r, ids=[id], more=[]))
    low = ground - blur(ground, 240, CELL)
    gz, gx = np.gradient(blur(ground, 40, CELL), CELL)
    score = low / 40 + 1.2 * np.hypot(gx, gz) + 0.8 * w.noise(1, 300, 2) + 60 * bulk
    pick = np.argwhere(ok[4::8, 4::8]) * 8 + 4
    for r, c in pick[np.argsort(score[pick[:, 0], pick[:, 1]], kind='stable')]:
        x, z = float(w.xs[r, c]) + 30 * (roll(r, c, 1) - 0.5), float(w.zs[r, c]) + 30 * (roll(r, c, 2) - 0.5)
        if score[r, c] < 20 and all(np.hypot(o['x'] - x, o['z'] - z) > space[r, c] * (0.86 + 0.3 * roll(r, c, 3)) for o in out):
            out.append(dict(x=x, z=z, r=0, ids=[], more=[]))
    # Longer than wide, along the hill and not up it: a terrace, the bottom of a valley.
    gx, gz = blur(gx, 60, CELL), blur(gz, 60, CELL)
    for p in out:
        a, b = float(w.at(gx, [p['x']], [p['z']])[0]), float(w.at(gz, [p['x']], [p['z']])[0])
        turn = np.arctan2(a, -b) + 1.1 * (roll(p['x'], p['z'], 5) - 0.5)
        p.update(ux=float(np.cos(turn)), uz=float(np.sin(turn)), long=float(np.sqrt(1.15 + 0.95 * roll(p['x'], p['z'], 6))))
    return out


def cells_of(w, pts, seed=5, wild=0):
    """Every cell's nearest centre, the distance to it, and metres to the border with the next one."""
    x, z = warp(w.xs, w.zs, SEED + 700 + seed, 34, 210, 4)
    if wild:
        # A break in rock runs in zigzags and splinters, never straight for long.
        x, z = warp(x, z, SEED + 798, wild, 120, 4)
    d1, d2, a, b = (np.full(w.shape, v, t) for v, t in ((1e9, np.float32), (1e9, np.float32), (-1, np.int16), (-1, np.int16)))
    for i, p in enumerate(pts):
        u, v = x - p['x'], z - p['z']
        d = np.hypot((u * p['ux'] + v * p['uz']) / p['long'], (v * p['ux'] - u * p['uz']) * p['long'])
        first = d < d1
        second = ~first & (d < d2)
        d2, b = np.where(first, d1, np.where(second, d, d2)), np.where(first, a, np.where(second, i, b)).astype(np.int16)
        d1, a = np.where(first, d, d1), np.where(first, i, a).astype(np.int16)
    return a, b, d1, ((d2 - d1) * 0.5).astype(np.float32)


def net(w, pts, a, b, d1, border, cost, closed, need):
    """Which neighbours a pass joins, and where it goes over the border between them. Loops, not a tree: cheap ones first until every
    place has two ways or more, then those that spare a long way round, and none that leaves next to another."""
    from collections import defaultdict
    near = (border < 6) & ~closed
    best = {}
    rows, cols = np.nonzero(near)
    hard = d1 * 1.15 + cost
    for r, c in zip(rows, cols):
        k = (min(a[r, c], b[r, c]), max(a[r, c], b[r, c]))
        v = hard[r, c]
        if k not in best or v < best[k][0]:
            best[k] = (v, r, c)
    links = []
    for (i, j), (v, r, c) in best.items():
        m = (float(w.xs[r, c]), float(w.zs[r, c]))
        links.append(dict(i=int(i), j=int(j), at=m, cost=float(v), len=np.hypot(pts[i]['x'] - m[0], pts[i]['z'] - m[1]) + np.hypot(pts[j]['x'] - m[0], pts[j]['z'] - m[1])))
    links.sort(key=lambda l: (l['cost'], l['i'], l['j']))
    n, up = len(pts), list(range(len(pts)))

    def root(i):
        while up[i] != i:
            i = up[i]
        return i

    ways, chosen = defaultdict(list), []

    def turn(i, l):
        return np.arctan2(l['at'][0] - pts[i]['x'], l['at'][1] - pts[i]['z'])

    def crowd(i, l):
        return any(abs(np.angle(np.exp(1j * (turn(i, l) - turn(i, o))))) < 0.8 for o in ways[i])

    def take(l):
        chosen.append(l)
        ways[l['i']].append(l)
        ways[l['j']].append(l)

    for i, j in sorted(need - {(l['i'], l['j']) for l in links}):
        print('  no border between', *[(round(pts[k]['x']), round(pts[k]['z'])) for k in (i, j)])
    for l in [l for l in links if (l['i'], l['j']) in need]:
        take(l)
        up[root(l['i'])] = root(l['j'])
    for l in links:
        if root(l['i']) != root(l['j']):
            up[root(l['i'])] = root(l['j'])
            take(l)

    def far(i, j, without=None):
        dist, todo = {i: 0.0}, [i]
        while todo:
            k = min(todo, key=dist.get)
            todo.remove(k)
            if k == j:
                return dist[k]
            for l in ways[k]:
                if l is without:
                    continue
                o = l['j'] if l['i'] == k else l['i']
                v = dist[k] + l['len']
                if v < dist.get(o, 1e9):
                    if o not in dist or o not in todo:
                        todo.append(o)
                    dist[o] = v
        return 1e9

    for need_ in (2, 3, 4):
        for l in links:
            if any(l is c for c in chosen):
                continue
            few = min(len(ways[l['i']]), len(ways[l['j']])) < need_
            if few and not (crowd(l['i'], l) or crowd(l['j'], l)) and (need_ == 2 or (l['len'] < 330 and far(l['i'], l['j']) > 1.9 * l['len'])):
                take(l)
    # What still hangs on a single thread gets a second one, even if it is dear.
    for l in links:
        if any(l is c for c in chosen):
            continue
        alone = [c for i in (l['i'], l['j']) for c in ways[i] if far(c['i'], c['j'], c) > 1e8]
        if alone and far(l['i'], l['j'], alone[0]) > 1e8:
            take(l)
    return chosen, ways


def bend(p, m, q, seed, wild=0.3):
    """From one place over a saddle to the next: never a straight line."""
    k = np.linspace(0, 1, 9)[:, None]
    p, m, q = (np.array(v, float) for v in (p, m, q))
    c = 2 * m - 0.5 * (p + q)
    way = (1 - k) ** 2 * p + 2 * k * (1 - k) * c + k ** 2 * q
    x, z = H.resample([way[:, 0], way[:, 1]], 10)
    s = H.along(x, z)
    nx, nz = -np.gradient(z), np.gradient(x)
    l = np.hypot(nx, nz) + 1e-9
    off = wild * s[-1] * fbm(s, np.full(len(s), seed * 71.3), SEED + 720, max(60, s[-1] * 0.45), 2) * np.sin(np.pi * s / s[-1])
    return H.ease(x + nx / l * off, 1.5), H.ease(z + nz / l * off, 1.5)


def rubble(w, edge, tall, apart):
    """What has come down from a wall lies at its foot: slopes of scree in heaps, and here and there a block as big as a house. `apart`: 0 where nothing may lie."""
    n = w.noise(27, 46, 3)
    wide = 16 * np.clip(0.55 + 1.6 * n, 0, 1.3) * np.clip(tall / 30, 0.25, 1) * apart
    lie = np.maximum(wide + np.minimum(edge, 0), 0) * 0.42
    knots = w.noise(28, 17, 2) + 0.5 * np.minimum(w.noise(29, 130, 2), 0.1) - 0.5 * (1 - apart) - 0.3 * smooth(-24, -34, edge)
    return np.where(edge < 0, lie + 4.5 * smooth(0.34, 0.42, knots) * smooth(14, 40, tall), 0)


def ledges(w, h, floor, edge):
    """Beds of hard rock between soft ones: a wall goes up in storeys, no two alike, none all the way round."""
    storey = 21 * (1 + 0.35 * w.noise(31, 420, 2))
    lean = 0.09 * w.xs - 0.06 * w.zs + 9 * w.noise(32, 150, 3)
    k = (h + lean) / storey
    f = k - np.floor(k)
    step = (0.24 * f + 0.76 * smooth(0.42, 0.86, f) - f) * storey
    there = smooth(-0.22, 0.12, w.noise(33, 95, 3)) * smooth(4, 16, edge) * smooth(8, 22, h - floor)
    return h + step * there * 0.85


def storeys(w, h, info):
    """The great cone goes up in two or three steps one can see from the plain: each breaks off here and there, and none runs all the way round."""
    for cone in info.values():
        if cone['foot'] < 300:
            continue
        r, a = np.hypot(w.xs - cone['x'], w.zs - cone['z']), np.arctan2(w.xs - cone['x'], w.zs - cone['z'])
        lean = 26 * np.sin(a * 1.0 + 0.7) + 24 * w.noise(35, 190, 3)
        k = (h + lean - cone['low']) / 72
        f = k - np.floor(k)
        step = (0.45 * f / 0.42 * 0.2 * (f < 0.42) + (f >= 0.42) * (0.09 + 0.91 * (f - 0.42) / 0.58) - f) * 72
        there = smooth(-0.20, 0.02, w.noise(36, 170, 3)) * smooth(cone['rim'] * 1.02, cone['rim'] * 1.16, r) * (1 - smooth(cone['foot'] * 0.93, cone['foot'] * 1.12, r)) * smooth(16, 34, h - cone['low'])
        h = h + step * there * 0.8
    return h


def grow(w, floor, target, open_, still, hang, rounds=46):
    """Rock between the floors: lifted, cut by rain from the floors upwards, and fallen until it holds."""
    base = (open_ | still).astype(np.uint8)
    h = np.where(open_ | still, floor, np.minimum(floor + 3, target)).astype(np.float32)
    rain = np.ones(w.shape, np.float32)
    k = 0.62 * (1 + 0.5 * w.noise(11, 130, 3))
    creep = np.full(w.shape, 0.6, np.float32)
    for i in range(rounds):
        h = carve(h, CELL, np.where(h < target, 6.0, 0.0), k, rain, base, creep, 0.25, 1.0, 1, 0.25, SEED + 900 + i)
        h = np.where(base > 0, floor, np.minimum(h, target + 2))
        h = np.where(base > 0, floor, slump(h, CELL, hang, base, 3))
    return h.astype(np.float32)


def joins(w, pts):
    """The pairs in JOINS as numbers of places."""
    out = set()
    for a, b in JOINS:
        if min(w.at(w.w, [a[0], b[0]], [a[1], b[1]])) < 0.9:
            continue
        i, j = (int(np.argmin([np.hypot(p['x'] - q[0], p['z'] - q[1]) for p in pts])) for q in (a, b))
        if i != j:
            out.add((min(i, j), max(i, j)))
    return out


def floors(w, ground, coast, bulk, sites, gates, lines, special):
    """The plan of the land: how far every cell is from ground one can walk on (`edge`, metres, negative on it), and how high that ground lies."""
    thick0, thick1 = w.style('thick', 0), w.style('thick', 1)
    land = (coast > 14) & (w.w > 0.25)
    fixed = [(s['x'], s['z'], s['r'], s['id']) for s in sites] + [(x, z, 16, 'gate') for x, z in gates] + [(x, z, 30, 'wished') for x, z in WISHED if w.at(w.w, [x], [z])[0] > 0.9]
    pts = centres(w, ground, land & (coast > 45) & (bulk < 0.2), fixed, bulk)
    a, b, d1, border = cells_of(w, pts, wild=special.get('wild', 0))
    size = np.array([1.0 if p['ids'] else 0.72 + 0.4 * roll(p['x'], p['z'], 9) for p in pts], np.float32)
    big = w.style('big') * size[a]
    thick = thick0 + (thick1 - thick0) * np.clip(0.5 + 1.3 * w.noise(2, 260, 3), 0, 1)
    # Where a country lies open, some borders have no wall at all.
    gone = smooth(0.0, 0.10, w.style('open') - np.clip(0.5 + 1.1 * w.noise(3, 420, 2), 0, 1))
    lobes = 1 + 0.75 * w.noise(8, 150, 3)
    edge = np.maximum(thick * 0.5 * (1 - gone) - border - 30 * gone, d1 * lobes - big)
    for p in pts:
        for x, z, r in [(p['x'], p['z'], p['r'])] * bool(p['r']) + p['more']:
            edge = np.minimum(edge, np.hypot(w.xs - x, w.zs - z) * lobes - r - 12)
    rough = np.maximum(blur(ground, 25, CELL) - blur(ground, 180, CELL), 0)
    rooms = edge.copy()
    links, ways = net(w, pts, a, b, d1, border, 2.2 * rough + 500 * bulk + 260 * (1 - w.w), (~land) | (w.w < 0.6) | special['shut'], joins(w, pts))
    ragged = 14 * w.noise(4, 80, 3) + 6 * w.noise(5, 26, 2)
    edge = edge + ragged
    g0, g1 = w.style('gap', 0), w.style('gap', 1)
    for l in links:
        x, z = bend((pts[l['i']]['x'], pts[l['i']]['z']), l['at'], (pts[l['j']]['x'], pts[l['j']]['z']), l['i'] * 7 + l['j'])
        s = H.along(x, z)
        k = roll(l['at'][0], l['at'][1], 4)
        half = w.at(g0, x, z) * (1 - k) + w.at(g1, x, z) * k
        half = half * (1 + 0.9 * fbm(s, np.full(len(s), l['i'] * 3.7 + l['j']), SEED + 721, 55, 2)) * (1 + 0.8 * (1 - smooth(0, 60, np.minimum(s, s[-1] - s))))
        half = np.maximum(half, 7.5)
        win, d, (hw,) = w.path(x, z, [half], 90)
        edge[win] = np.minimum(edge[win], d - hw + 0.35 * ragged[win] * smooth(6, 14, hw))
        l.update(x=x, z=z, half=half)
    # Where the land outside is easy, it runs on into the country instead of ending at a wall.
    return pts, links, ways, edge, rooms


def hand_over(w, old, edge):
    """In the seam the old land has a say in what is a wall."""
    gz, gx = np.gradient(blur(old, 12, CELL), CELL)
    easy = blur(np.hypot(gx, gz), 20, CELL) < 0.42
    d = cv2.distanceTransform((~easy).astype(np.uint8), cv2.DIST_L2, 5) * CELL - cv2.distanceTransform(easy.astype(np.uint8), cv2.DIST_L2, 5) * CELL
    k = smooth(0.25, 0.8, w.w)
    return np.where(w.w < 0.8, d + (edge - d) * k, edge)


def sculpt(done, say, on, made=()):
    """The chosen countries anew; everywhere else, and beyond a seam, the land stays as it is."""
    on = list(on)
    # The first two countries were accepted as they are: what has been learned about lakes and roads since is not done to them.
    first = 'cinderlands' in on
    p, q, g = done['people'], done['water'], done['shape']
    w = Window(p['region'], on, made)
    W = w.win
    gentle_ = STYLE[on[0]].get('land')
    # What the neighbours have built stands on ground of theirs.
    for o in p['sites']:
        if o['region'] not in on and o['kind'] not in ('bridge', 'waystone'):
            w.w = np.minimum(w.w, smooth(o['r'] * 1.35 + 8, o['r'] * 1.35 + 70, np.hypot(w.xs - o['x'], w.zs - o['z'])))
    if gentle_:
        return E.land(done, w, say, gentle_, COMBES, {**(dict([G.on_back()]) if 'amberveldt' in on else {}), **{k: v for k, v in WISHES.items() if w.at(w.w, [v[0]], [v[1]])[0] > 0.9}})
    old, coast, raw = p['h'][W].astype(np.float32), g['coast'][W], q['h'][W]
    if not first and not {'stormcrown', 'riven'} & set(on):
        # A spot of sea in the middle of the land, thirty metres down, is a fault of the drawing and not a bay.
        n, lab, stat, _c = cv2.connectedComponentsWithStats((coast <= 0).astype(np.uint8), connectivity=8)
        coast = np.where(np.isin(lab, 1 + np.flatnonzero(stat[1:, cv2.CC_STAT_AREA] < 900)), 8, coast).astype(np.float32)
    sea = (coast <= 0) & (old <= 0.3)
    # Lakes stay where they are, with their shores.
    standing, bluff = q['under'][W], np.zeros(w.shape, np.float32)
    if 'stormcrown' in on or 'skerrow' in on or 'highmarch' in on or 'frostmere' in on:
        old, standing, bluff = I2.tarns(w, old, standing, q['lakes'], q['rivers'], [t for t in p['sites'] if t['kind'] not in ('bridge', 'waystone', 'landmark')], roll, say)
    if 'frostmere' in on:
        old, standing, more = I2.shores(w, old, standing, q['lakes'], q['rivers'], [t for t in p['sites'] if t['kind'] not in ('bridge', 'waystone', 'landmark')], say)
        bluff = np.maximum(bluff, more)
    water = np.isin(standing, [i + 1 for i, l in enumerate(q['lakes']) if l['kind'] == 'lake'])
    lakeside = cv2.distanceTransform((~water).astype(np.uint8), cv2.DIST_L2, 5) * CELL if water.any() else np.full(w.shape, 1e3, np.float32)
    fiery = w.share.get('cinderlands', np.zeros(w.shape, np.float32))
    # Where fire has built, begin with the ground as it was before.
    nature = raw + (done['grow']['h'][W] - raw) * fiery
    if not FINISHED & set(on) and w.style('swing').max() > 0:
        free = smooth(40, 130, w.inside) * smooth(24, 95, lakeside) * smooth(20, 90, coast)
        for t in p['sites']:
            if t['kind'] not in ('bridge', 'waystone'):
                free = free * smooth(t['r'] + 22, t['r'] + 95, np.hypot(w.xs - t['x'], w.zs - t['z']))
        lines, nature = B.swing(w, q['rivers'], nature, w.style('swing'), free)
        q = dict(q, rivers=lines)
    low = blur(cv2.erode(nature.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))), 40, CELL)
    v = w.style('valley')
    soft = w.style('soft')
    even = blur(nature, 10, CELL)
    even = even + (blur(nature, 60, CELL) - even) * smooth(10, 60, soft)
    ground = np.maximum(low * (1 - v) + even * v, 0.6)
    # At the border it lies as high as the neighbour's, and takes three hundred metres to become its own.
    ground = ground + (np.maximum(blur(old, 30, CELL), 0.6) - ground) * (1 - smooth(-20, 320, w.inside))
    held = np.zeros(w.shape, bool)
    # How much of a mountain country it is: 1 where rock is the rule, 0 where it is the exception.
    alps = 1 - smooth(0.1, 0.7, w.style('open'))
    sunk = bool(np.median(w.style('sunk')) > 0.5)
    if sunk:
        # A table's height is asked of its top, not of the cracks in it.
        alps = alps * 0
        ground = np.maximum(blur(cv2.dilate(blur(nature, 8, CELL), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))), 40, CELL), 0.6)
        ground = ground + (np.maximum(blur(old, 30, CELL), 0.6) - ground) * (1 - smooth(-20, 220, w.inside))
    floor = middle(ground, w.style('grade') * 0.9, 0.5 + 0.35 * alps)
    floor = floor + (blur(floor, 18, CELL) - floor) * smooth(8, 40, soft)
    # From every river the floors rise as gently as from everywhere else: nobody stands on a meadow over a gorge and cannot get down.
    sites = [dict(s) for s in p['sites'] if s['region'] in on and s['kind'] not in ('bridge', 'waystone')]
    if 'cinderlands' not in on:
        # The ground opens where they are going to stand, not where they stood.
        settled = json.load(open(R.NEW)) if os.path.exists(R.NEW) else {}
        for t in sites:
            t['x'], t['z'] = settled.get(t['id'], WISHES.get(t['id'], (t['x'], t['z'])))
    brooks = B.worth(w, q['rivers'], sites)
    for r in brooks:
        near = (r['x'] > w.x0) & (r['x'] < w.xs[0, -1]) & (r['z'] > w.z0) & (r['z'] < w.zs[-1, 0])
        if r['kind'] == 'river' and near.sum() > 3 and w.at(w.inside, r['x'][near], r['z'][near]).max() > 0:
            k = np.flatnonzero(near)
            win, d, (lv, hw) = w.path(r['x'][k[0]:k[-1] + 1], r['z'][k[0]:k[-1] + 1], [r['level'][k[0]:k[-1] + 1], r['half'][k[0]:k[-1] + 1]], 40)
            wet = (d < hw + 7) & (w.w[win] > 0.4)
            floor[win] = np.where(wet, lv + 0.9, floor[win])
            held[win] |= wet
    # A lake's shore is low all round, and from there the floors rise as gently as from a river.
    # On the side of the rock the shore is a few steps wide or none at all.
    ashore = (lakeside < (40 if first else 20 + 34 * np.clip(0.3 + 1.7 * w.noise(64, 90, 3), 0, 1) - 14 * bluff)) & (w.w > 0.4)
    table = np.full(w.shape, -1e3, np.float32)
    if water.any():
        _d, (table,) = H.paint_cells(water, [np.array([0.0] + [l['level'] for l in q['lakes']], np.float32)[standing]], CELL)
        rim = np.where(water, old, table + 0.9 + 0.09 * lakeside + 0.8 * np.clip(w.noise(29, 40, 2), 0, 1))
        # Where a spring comes out far below the lake a cliff lies between them; the lake keeps a narrow rim there.
        ashore &= ~(held & (floor < table - 5) & (lakeside > 14))
        floor = np.where(ashore, rim, floor)
        held |= ashore
    if held.any():
        fix = np.where(held, floor, 1e4)
        rise = w.style('grade') * 0.95
        floor = np.minimum(floor, gentle(fix, rise))
        floor = np.maximum(floor, -gentle(np.where(held, -floor, 1e4), rise))
        floor = np.where(held, floor, blur(floor, 9, CELL))
        if ashore.any():
            floor = np.where(ashore, rim, floor)
    # No floor is a table: swells and hollows, a step here and there.
    floor = floor + np.where(held | sea, 0, (3.0 * w.noise(25, 75, 3) + 1.2 * w.noise(26, 24, 2)) * smooth(3, 14, floor) * smooth(8, 40, soft))
    # Bays with a beach, and between them cliffs.
    beach = 1 - smooth(9, 22, floor + 10 * w.noise(20, 500, 2))
    floor = np.where(coast > -20, floor + (np.minimum(floor, 0.35 + 0.11 * np.maximum(coast, 0)) - floor) * beach, floor)
    floor = np.where(sea, old, floor)
    bulk = np.zeros(w.shape, np.float32)
    for _n, x, z, _t, rim, *_ in Y.CONES if 'cinderlands' in on else []:
        bulk = np.maximum(bulk, 1 - smooth(rim * 1.7, rim * 2.1 + 40, np.hypot(w.xs - x, w.zs - z)))
    pts, links, _ways, edge, rooms = floors(w, ground, coast, bulk, sites, [] if 'cinderlands' in on else R.entries(p['roads'], w), [], dict(shut=np.zeros(w.shape, bool) if first else lakeside < 16, wild=30 if sunk else 0))
    if sunk:
        plate = cells_of(w, pts, wild=30)[0]
        floor = np.where(held | sea, floor, floor + (K.tables(w, pts, plate, ground, roll) + 1.6 * w.noise(25, 75, 3) - floor) * smooth(40, 200, w.inside) * smooth(10, 70, coast))
    edge = hand_over(w, old, edge)
    if sunk:
        floor = np.where(held | sea, floor, K.slabs(w, floor, edge, sites, links))
    streams, floor, edge, streamside = B.rivers(w, brooks, floor, edge, sea, sites)
    if ashore.any() and not first:
        # A tarn lies on a step, as the ice has left it: a shelf, here broad and there narrow, and below it a wall. The way up is a pass like any other.
        broad = 23 + 170 * np.clip(0.22 + 1.9 * w.noise(63, 135, 4), 0, 1) ** 1.3
        shelf = table + 0.9 - 0.12 * lakeside - 1.9 * np.maximum(lakeside - broad, 0)
        broad = broad * (1 - 0.92 * bluff)
        for q in sites:
            shelf = np.where(np.hypot(w.xs - q['x'], w.zs - q['z']) < q['r'] * 1.3 + 12, np.where(lakeside < 23, shelf, -1e3), shelf)
        floor = np.where((streamside > 7) & ~sea & (w.w > 0.4) & (lakeside < 200), np.maximum(floor, shelf), floor)
    say(len(pts), 'places', len(links), 'passes')
    landing = np.zeros(w.shape, bool)
    puddles = []
    beds, away, shell, crust = [], np.full(w.shape, 1e9, np.float32), np.zeros(w.shape, np.float32), np.zeros(w.shape, np.float32)
    target = np.full(w.shape, -1e9, np.float32)
    info = {}
    if 'cinderlands' in on:
        floor, edge, target, info = Y.cones(w, floor, edge, target, sea)
        floor = np.where(sea, old, floor)
        beds = Y.routes(w, floor, coast, info)
        floor, toes, made = Y.fans(w, floor, beds)
        beds += toes
        coast = np.where(made > 0.3, np.maximum(coast, 4), coast)
        sea = sea & (made < 0.3)
        floor, edge, away, shell = Y.dig(w, floor, edge, beds)
        floor, crust = Y.cold(w, floor, away)
        floor = Y.ravines(w, Y.scarps(w, floor, away), away)
        edge, target = Y.ribs(w, floor, edge, target, away, coast, sites, p['roads'])
        say(len(beds), 'streams of lava')
    # Where people land with boats the shore is low, whatever it is beside that.
    for id, shore in LANDINGS.items():
        x, z = shore[0]
        if w.at(w.w, [x], [z])[0] < 0.9:
            continue
        d = np.hypot(w.xs - x, w.zs - z) + 30 * w.noise(24, 80, 3)
        floor = np.where(sea, floor, np.minimum(floor, 1.0 + 0.10 * np.maximum(d - 40, 0) + 2.4 * np.maximum(d - 85, 0)))
        edge = np.where(d < 200, np.minimum(edge, d - 82), edge)
        landing |= d < 130
        # And from there a way up to the houses.
        px, pz = B.way(shore, 7, 10)
        floor, edge = Y.passage(w, floor, edge, px, pz, None, 1.5, 15)
    # Where a road comes in over the border it finds its way on, as high as it was.
    for x, z, y in R.anchors(p['roads'], w):
        win, d, (lv,) = w.path(x, z, [y], 70)
        out = 1 - smooth(40, 150, w.inside[win])
        floor[win] += (lv - floor[win]) * (1 - smooth(8, 60, d)) * out
        edge[win] = np.minimum(edge[win], d - 13 + 5 * w.noise(23, 40, 2)[win])
    # A few heights one can get up to: short, steep, and with a view.
    for q in sites:
        if q['id'] in LOOKOUTS:
            d = np.hypot(w.xs - q['x'], w.zs - q['z']) + 14 * w.noise(34, 60, 3)
            high = LOOKOUTS[q['id']]
            floor = floor + high * (1 - smooth(q['r'] + 4, q['r'] + 4 + high * 3.4, d))
    older = bool({'cinderlands', 'stormcrown'} & set(on))
    # Every pass is walked once from end to end: where a gorge or a shore has cut it, it goes down and up again, never too steep.
    for l in links:
        if np.median(w.at(fiery, l['x'], l['z'])) > 0.5 or w.at(w.w, l['x'], l['z']).min() < 0.5:
            continue
        s, lv = H.along(l['x'], l['z']), w.at(floor, l['x'], l['z']).astype(float)
        if {'cinderlands', 'stormcrown'} & set(on):
            # Cut into the ground, never banked up over it.
            way = np.min(lv[None] + 0.38 * np.abs(s[:, None] - s[None]), 1)
        else:
            # Both ends stay as high as their places; between them it is cut where it must be and banked up where it dips.
            fixed = np.zeros(len(s), bool)
            fixed[[0, 1, -2, -1]] = True
            way = Road.limit(H.ease(lv, 1.5), s, 0.36, fixed, 3000)
        win, d, (y, hw, end) = w.path(l['x'], l['z'], [way, l['half'], np.minimum(s, s[-1] - s)], 120)
        # It has no round end: where it comes into its place it is the place's ground again.
        was, comes = floor[win].copy(), 1 if older else smooth(4, 48, end + 10 * w.noise(36, 40, 2)[win])
        # It leaves the bed of a river alone, and a floor that is easy as it is.
        cut = y + 0.30 * np.maximum(d - 0.7 * hw, 0) + 600 * smooth(hw + 10, hw + 70, d) + 60 * smooth(-2, 3, 6 - streamside[win])
        floor[win] = np.minimum(floor[win], cut)
        if not {'cinderlands', 'stormcrown'} & set(on):
            bank = y - 1.7 * np.maximum(d - hw - 1.5, 0) - 60 * smooth(-2, 3, 9 - streamside[win]) - 1e3 * (d > hw + 45)
            floor[win] = np.where(sea[win], floor[win], np.maximum(floor[win], bank))
        floor[win] = was + (floor[win] - was) * comes
        edge[win] = np.minimum(edge[win], np.where(d < hw + 14, d - hw, 1e3))
    # Cliffs: rock from the water up to where the land lies.
    cliff = np.where((coast > 0) & (floor > 9) & (w.w > 0.5), (floor - 3) / 2.0 * (1 + 0.7 * w.noise(21, 90, 3)) - coast, -1e3)
    if 'cinderlands' not in on:
        # A cliff lets through whoever has a way there.
        for l in links:
            win, d, (hw,) = w.path(l['x'], l['z'], [l['half']], 50)
            cliff[win] = np.where(d < hw + 7, -1e3, cliff[win])
    rocky = cliff > edge
    edge = np.maximum(edge, np.where((away < 30) | landing, -1e3, cliff))
    still = sea | (w.w <= 0) | water | (ashore & (lakeside < (12 if first else 9)))
    open_ = 60 if first else 26 + 70 * np.clip(0.3 + 1.7 * w.noise(65, 110, 3), 0, 1)
    edge = np.where(lakeside < open_, np.minimum(edge, lakeside - open_ + 1e3 * (bluff > 0.5)), edge)
    # Rock comes down into the water, but for a pass that has to go by.
    edge = np.where((bluff > 0.5) & (lakeside > 3) & (edge > -60) & (lakeside < 70), np.maximum(edge, np.minimum(lakeside - 3, 70 - lakeside)), edge)
    f = np.where(water | (still & ~ashore), old, floor)
    if 'cinderlands' in on:
        f = np.where(sea, np.minimum(floor, 0), f)
    inland = cv2.distanceTransform((edge >= 0).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    # Nothing falls on a road, a pass or a roof.
    apart = np.ones(w.shape, np.float32)
    for x, z, r in [(q['x'], q['z'], q['r'] + 8) for q in sites]:
        apart = np.minimum(apart, smooth(r, r + 25, np.hypot(w.xs - x, w.zs - z)))
    for l in links:
        win, d, (hw,) = w.path(l['x'], l['z'], [l['half']], 40)
        apart[win] = np.minimum(apart[win], smooth(4, 16, d))
    k = np.clip(0.5 + 1.2 * w.noise(6, 120, 3), 0, 1)
    top = floor + 5 + inland * (1.5 + 1.0 * k)
    crest = w.style('crest')
    if crest.min() < 500:
        # Hills: the old back stays, with an edge of rock round it; none grows into a mountain.
        lid = np.maximum(nature + 1.5 * w.noise(66, 60, 2), floor + crest * np.clip(0.75 + 1.3 * w.noise(67, 170, 3), 0.3, 1.5))
        top = np.where(crest < 500, np.minimum(top, lid), top)
    top = np.where(rocky, floor + 1.5 * w.noise(22, 40, 2), top)
    target = np.where(target > -1e8, target, top)
    hang = w.style('hang', 0) + (w.style('hang', 1) - w.style('hang', 0)) * np.clip(0.5 + 1.3 * w.noise(7, 70, 3), 0, 1)
    h = grow(w, f, target, edge < 0, still, hang)
    if sunk:
        deep, puddles = K.cracks(w, f, np.where(rocky, 0, inland), hang, still, links, coast, say)
        h = np.where(rocky, h, deep)
    if alps.max() > 0.5:
        tall, chiefs = massif(w, nature, f, np.where(rocky, 0, inland), hang, still, True if 'cinderlands' in on else alps > 0.5)
        # At the sea the cliffs grown from the water stay.
        h = np.where(rocky, h, h + (tall - h) * smooth(0.4, 0.6, alps))
        say('chief peaks:', ' '.join(f'({a:.0f}, {b:.0f})' for a, b in chiefs))
    where_steep = 1
    if crest.min() < 500:
        # On the back of a hill there are no storeys, only where it breaks off.
        gz, gx = np.gradient(blur(h, 9, CELL), CELL)
        where_steep = smooth(0.55, 1.0, np.hypot(gx, gz))
    h = np.where((edge > 0) & ~still, h + (ledges(w, storeys(w, h, info), floor, inland) - h) * (1 - smooth(0.4, 0.6, alps)) * (not sunk) * where_steep, h)
    h = np.where(still, f, slump(h, CELL, hang + 1.1, still, 6))
    if 'frostmere' in on:
        clear = M.empty(w, h, still, sites, links, streamside, lakeside, coast)
        h, edge, _made = M.stand(w, h, edge, np.where(w.foot > 0.5, -1e3, clear), still, 'frostmere', float(((w.inside > 0) & ~still & (w.foot < 0.5)).sum()) * 25e-6, say)
    tall = blur(cv2.dilate(np.maximum(h - floor, 0), np.ones((9, 9), np.uint8)), 12, CELL)
    out = -cv2.distanceTransform((edge < 0).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    h = h + np.where(still | landing, 0, rubble(w, np.where(edge < 0, out, 1), tall, apart * smooth(2, 16, away) * smooth(2, 12, streamside)))
    if 'cinderlands' not in on:
        h = K.fill(w, h, (~(water | sea)).astype(np.float32))
        # Rock has no holes in it: rain would have found its way out. The bottoms of cracks are ground as well, where they are large enough.
        big = lambda m, least: (lambda c: np.isin(c[1], 1 + np.flatnonzero(c[2][1:, cv2.CC_STAT_AREA] > least)))(cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8))
        ground_ = big(still | (inland <= 0), 160)
        if sunk:
            gz, gx = np.gradient(h, CELL)
            ground_ |= big((np.hypot(gx, gz) < 0.6) & (inland > 0), 160)
            for _n, _l, m in puddles:
                ground_ |= m
        full, _r, _o = flood(h, ground_, 0.05, 0)
        h = np.where(ground_, h, np.maximum(h, full)).astype(np.float32)
    if 'highmarch' in on or w.foot.any():
        h = U.between(w, U.ways_up(w, h, still, w.inside > 0, say), still, COMBES, say)
    if 'amberveldt' in on:
        h = G.lion(w, h).astype(np.float32)
    say('rock')
    new = old + (h - old) * np.where(sea, 1, w.w)
    lines = Y.written(beds)
    wishes = {**(dict([G.on_back()]) if 'amberveldt' in on else {}), **{k: v for k, v in WISHES.items() if w.at(w.w, [v[0]], [v[1]])[0] > 0.9}, **({'cinderlands_landmark_1': (3222, -3372)} if info else {}), **{k: v[0] for k, v in LANDINGS.items() if landing.any()}}
    return dict(w=w, wishes=wishes, h=new.astype(np.float32), edge=edge, floor=floor, lines=lines, streams=streams, beds=beds, sites=sites, coast=coast, standing=standing, puddles=puddles, plate=plate if sunk else None, lakeside=lakeside, table=table, away=away, shell=shell, cold=crust, info=info, places=pts, links=links)


# Mended in finished countries afterwards, as stages of their own: a way along the ground as it lies, and how far to either side the rock is cut back.
GAPS = {'four passes in Skerrow': [([(-4528, -3264), (-4563, -3280), (-4604, -3289)], 12.0, 0.36), ([(-4244, -3469), (-4230, -3534), (-4231, -3578)], 16.0, 0.36),
                                   ([(-3624, -3380), (-3630, -3335), (-3622, -3275)], 12.0, 0.36), ([(-4493, -2550), (-4511, -2504), (-4540, -2456)], 16.0, 0.36)],
        'the gap at Highanvil': [([(820, -1934), (846, -1943), (868, -1953), (890, -1969), (912, -1983), (932, -1984)], 11.0),
                                 ([(814, -1744), (816, -1728), (824, -1713), (836, -1703), (850, -1694), (862, -1688)], 11.0),
                                 ([(1196, -1526), (1218, -1514), (1240, -1500), (1254, -1482), (1274, -1461), (1306, -1455)], 11.0),
                                 ([(1610, -1484), (1626, -1496), (1641, -1508), (1658, -1523), (1674, -1536)], 11.0)],
        'three passes in Stormcrown': [([(1508, -1800), (1503, -1820), (1501, -1842), (1503, -1860), (1495, -1876), (1484, -1892), (1476, -1908), (1468, -1928), (1454, -1944)], 8.0, 0.3, True),
                                     ([(1430, -458), (1460, -444), (1486, -434), (1512, -424), (1542, -414)], 11.0, 0.3, True),
                                       ([(1388, -132), (1404, -118), (1418, -104), (1431, -91), (1444, -77), (1458, -62)], 8.0, 0.3, True)],
        # Over the lip in the west, up the step in the middle, and out by the ravine in the south.
        'the plate above Fourwinds': [([(3856, -962), (3878, -970), (3898, -983), (3918, -994), (3936, -1003), (3956, -1006), (3982, -1005)], 7.0, 0.3, True),
                                      ([(4068, -998), (4094, -1000), (4118, -1008), (4144, -1022)], 8.0, 0.32, True),
                                      ([(4200, -968), (4201, -930), (4199, -890), (4202, -850), (4197, -815), (4182, -792), (4156, -784), (4122, -792)], 10.0, 0.39, True)],
        # Down to the Long Silence, and from the Rows to the north coast.
        'two passes in the ice wall': [([(-486, -4342), (-505, -4375), (-530, -4405), (-552, -4440), (-566, -4480), (-578, -4520), (-592, -4560)], 9.0, 0.48, True),
                                       ([(-212, -4608), (-192, -4610), (-172, -4615), (-150, -4621), (-126, -4622), (-106, -4618)], 8.0, 0.42, True)],
        # Where the map's arrow led over lips of a metre or two that feet do not get up.
        'steps under the arrow': [([(-3738, -3030), (-3735, -3038), (-3728, -3047), (-3719, -3056), (-3711, -3066), (-3708, -3077), (-3704, -3090)], 8.0, 0.42, True),
                                 # From the beach up to Father Crake, and over the ridge west of his chapel: the arrow's own way.
                                 ([(-3680, -3118), (-3665, -3135), (-3657, -3143), (-3655, -3151), (-3658, -3159), (-3651, -3165), (-3643, -3173), (-3635, -3180), (-3612, -3180), (-3602, -3182), (-3586, -3198), (-3570, -3212), (-3552, -3223), (-3537, -3231), (-3522, -3243), (-3509, -3251), (-3504, -3274)], 8.0, 0.42, True),
                                 ([(-3722, -3302), (-3733, -3316), (-3740, -3324), (-3742, -3334), (-3742, -3345), (-3741, -3356), (-3737, -3365), (-3739, -3376), (-3748, -3392)], 8.0, 0.42, True),
                                 # To the Cape, to Cold Skerry, to the Glass Sands, off the beach at the Hard.
                                 ([(-3808, -3585), (-3808, -3557), (-3812, -3546), (-3818, -3537), (-3817, -3527), (-3813, -3516), (-3807, -3506), (-3798, -3495), (-3786, -3483)], 10.0, 0.42, True),
                                 ([(-3841, -3164), (-3844, -3179), (-3844, -3190), (-3840, -3200), (-3836, -3210), (-3832, -3220), (-3828, -3230), (-3823, -3240), (-3812, -3250)], 8.0, 0.42, True),
                                 ([(-3900, -2352), (-3898, -2339), (-3896, -2327), (-3891, -2316), (-3889, -2304), (-3886, -2292), (-3886, -2276)], 8.0, 0.42, True), ([(-3588, -2656), (-3584, -2663), (-3582, -2675), (-3574, -2683), (-3558, -2682)], 7.0, 0.42, True),
                                 # A hillside that was neither slope nor wall.
                                 ([(-3930, -3316), (-3908, -3319), (-3888, -3321), (-3868, -3321), (-3848, -3321), (-3830, -3322)], 7.0, 0.42, True),
                                  # Wyrmspine; the Cinderlands: a terrace in a valley no feet came up to, its neighbour, a ravine to cross, and a ledge before the Long Acres.
                                  ([(1612, -2056), (1610, -2036), (1608, -2014), (1606, -1996), (1602, -1974)], 7.0, 0.42, True),
                                  ([(3142, -3890), (3147, -3852), (3152, -3832), (3165, -3815), (3185, -3806), (3198, -3792)], 7.0, 0.42, True), ([(3236, -3898), (3238, -3875), (3242, -3855), (3247, -3832)], 7.0, 0.42, True),
                                  ([(3412, -3996), (3436, -3990), (3456, -3982), (3474, -3971), (3492, -3963), (3516, -3957)], 7.0, 0.42, True), ([(2932, -2388), (2931, -2360), (2931, -2340), (2931, -2316)], 7.0, 0.42, True),
                                  # Small ones: Frostmere, the Gloamwood, the Pale Waste, Stormcrown, Jadewater.
                                  ([(305, -2574), (302, -2550), (299, -2535), (297, -2512)], 7.0, 0.42, True), ([(-2818, -3320), (-2801, -3339), (-2789, -3350), (-2776, -3357), (-2760, -3347)], 7.0, 0.42, True),
                                  ([(-472, -4296), (-450, -4294), (-438, -4292), (-424, -4290), (-404, -4288)], 7.0, 0.42, True), ([(1411, -464), (1420, -445), (1427, -428), (1428, -408), (1424, -388)], 7.0, 0.36, True),
                                  ([(54, 3300), (70, 3301), (80, 3301), (92, 3300), (113, 3298)], 7.0, 0.42, True)]}

# Stones to wake up at, set by hand where one walks back for minutes and no road comes by: number, country, where, and which way they look.
STONES = {'the plate above Fourwinds': [(64, 'jadewater', 1100.0, 2000.0, 0.44)]}

# Finished countries that get another growth, and nothing else: no height, no water, no road. Skerrow whole, in others the clearings of LATE (countries.py).
FACES = {'heath and open ground': 'skerrow'}
# Sand strewn over what has grown in a finished country (countries.py), and nothing else.
SANDS = {'three strands on Skerrow': 'skerrow'}
# Where a road stands over the ground beside it like a step: a spot on it, and how far to both sides along it its shoulders are laid gently.
SHOULDERS = {'steps under the arrow': [(-3628.4, -2916.4, 32)]}


def shoulders(h, roads, spots):
    """The ground beside a road comes up to it, a quarter as steep as one climbs at most; nothing is taken away."""
    h, roads = h.copy(), list(roads)
    for x, z, far in spots:
        n = min(range(len(roads)), key=lambda n: np.hypot(roads[n]['x'] - x, roads[n]['z'] - z).min())
        l, d = roads[n], np.hypot(roads[n]['x'] - x, roads[n]['z'] - z)
        # Where the road itself breaks it is evened out, most at the spot and not at all where the shoulders end.
        lv = np.asarray(l['level'], float)
        l = roads[n] = dict(l, level=lv + (H.ease(lv, 2.2) - lv) * (1 - smooth(0.4 * far, far, d)))
        k = np.flatnonzero(d < far)
        s = H.along(l['x'][k], l['z'][k])
        t = np.linspace(0, s[-1], int(s[-1]) + 1)
        px, pz, lv, half = [np.interp(t, s, np.asarray(l[q], float)[k]) for q in ('x', 'z', 'level', 'half')]
        lv = H.ease(lv, 4)
        c, r = [slice(int((v.min() - 25 + HALF) / CELL), int((v.max() + 25 + HALF) / CELL) + 2) for v in (px, pz)]
        xs, zs = np.meshgrid(np.arange(c.start, c.stop) * CELL - HALF, np.arange(r.start, r.stop) * CELL - HALF)
        over = np.maximum(np.hypot(xs[..., None] - px, zs[..., None] - pz) - half, 0)
        h[r, c] = np.maximum(h[r, c], (lv - 0.05 - 0.22 * over).max(-1))
    return h, roads


def widen(done, line, half, grade=None, _quiet=False, far=45):
    """The rock beside a way that is too narrow. The way itself keeps its height, and nothing is banked up. With a `grade` there was no way yet:
    a gorge is cut that rises no steeper than that from its lower end to where it meets the ground above. `_quiet`: see `anew`, the bottom
    of the gorge gets no steps of rock two metres wide, which nobody can climb and no map of five metres shows."""
    h = done['people']['h'].copy()
    x, z = B.way(line, 5, wild=0, step=4)
    c, r = [slice(int((min(v) - 60 + HALF) / CELL), int((max(v) + 60 + HALF) / CELL) + 1) for v in (x, z)]
    xs, zs = np.meshgrid(np.arange(c.start, c.stop) * CELL - HALF, np.arange(r.start, r.stop) * CELL - HALF)
    d = np.hypot(xs[..., None] - x, zs[..., None] - z)
    level = H.ease(np.minimum.reduce([H.sample(h, x + a, z + b, CELL) for a, b in ((0, 0), (4, 0), (-4, 0), (0, 4), (0, -4))]), 1.5)
    s = H.along(x, z)
    level = Road.limit(level, s, 0.36, np.isin(np.arange(len(s)), (0, len(s) - 1)), 400) if grade is None else np.min(level[None] + grade * np.abs(s[:, None] - s[None]), 1)
    near, i = d.min(-1), d.argmin(-1)
    end = np.minimum(s, s[-1] - s)[i]
    wide = half * (0.55 + 0.45 * smooth(0, 16, end) if grade is None else 1) + (3 if grade is None else 1.5) * fbm(xs.astype(np.float32), zs.astype(np.float32), SEED + 795, 30, 2)
    cut = level[i] + 0.12 * near + 2.3 * np.maximum(near - wide, 0)
    part = h[r, c]
    h[r, c] = np.minimum(part, np.where(near < far, cut, 1e9))
    return dict(done, people=dict(done['people'], h=h))


# Countries somebody has drawn (drawn.py), and where.
DRAWN = {'hollowdown': downs.land, 'sallowfen': fens.land, 'elderwood': woods.land, 'dawnreach': shires.land}
# Floors under shallow water, laid when all countries stand: country, then x, z, how long, how wide, which way, how deep (drawn.py).
FLOORS = {'a shelf at Old Reedwick': [('sallowfen', -3036, 4492, 58, 38, 0, 0.45)]}


# Valleys and coves cut into finished countries for a dungeon that lies in them, as large outside as inside (holes.py): last of all.
HOLES = O.stages()
STAGES += [*[(k,) for k in SANDS], *[(k,) for k in HOLES]]


def anew(done, say, grows, base):
    """Stage by stage. $WORLDGEN_STAGE=2 takes the first stage from the cache, $WORLDGEN_LAST=2 stops after the second.
    `grows` says what grows on a land, `base` what grew on it before."""
    first, out, made = int(os.environ.get('WORLDGEN_STAGE', 1)), None, ()
    # Only the last of the finished stages is asked for: it holds all that went before.
    ready = max([k for k in range(1, first) if os.path.exists(os.path.join(CACHE, f'stage{k}.pkl'))], default=0)
    for k, on in enumerate(STAGES[:int(os.environ.get('WORLDGEN_LAST', len(STAGES)))], 1):
        path = os.path.join(CACHE, f'stage{k}.pkl')
        if k <= ready:
            if k == ready:
                with open(path, 'rb') as f:
                    out = pickle.load(f)
        elif on[0] in FLOORS:
            say('stage', k, *on)
            for country, *what in FLOORS[on[0]]:
                out = drawn.shelf(out, Window(out['people']['region'], (country,), ()), *what)
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        elif on[0] in HOLES:
            say('stage', k, *on)
            was = out['people']['h']
            out, about = O.cut(out, HOLES[on[0]], say)
            fresh = grows(dict(done, **{q: out[q] for q in ('people', 'water', 'shape')}, sculpt=dict(out, new=out.get('all', out['new']))))['maps']
            out['maps'] = O.maps(out, about, was, fresh, out.get('maps') or base)
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        elif on[0] in SANDS:
            say('stage', k, *on)
            names = np.array(['', *P.REGIONS])
            out = dict(out, maps=C.strewn(out['maps'], HALF, names[base['region']], SANDS[on[0]]))
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        elif on[0] in FACES:
            say('stage', k, *on)
            maps = grows(dict(done, **{q: out[q] for q in ('people', 'water', 'shape')}, sculpt=dict(out, new=out.get('all', out['new']))))['maps']
            here = base['region'] == P.REGIONS.index(FACES[on[0]]) + 1
            out = dict(out, maps=C.opened({q: np.where(here, maps[q], m).astype(np.uint8) if q in ('biomeA', 'biomeB', 'biomeW') else m for q, m in out['maps'].items()}, HALF, C.LATE))
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        elif on[0] in GAPS:
            say('stage', k, *on)
            for gap in GAPS[on[0]]:
                # A step is no gorge: beside it no hillside is taken down.
                out = widen(out, *gap, far=22 if on[0] == 'steps under the arrow' else 45)
            # Once strict countries stand on it, every river and lake lies where it lies.
            late = bool(set(made) - FINISHED)
            out = out if late else levelled(out, made, say)
            h, roads = W.mend(*shoulders(out['people']['h'], out['people']['roads'], SHOULDERS.get(on[0], [])), out['water']['rivers'], say, name=on[0])
            stones = [dict(id=f'waystone_{n}', kind='waystone', region=c, x=x, z=z, yaw=yaw, r=5, name='') for n, c, x, z, yaw in STONES.get(on[0], [])]
            out = dict(out, people=dict(out['people'], h=h, roads=roads, sites=[*out['people']['sites'], *stones]))
            xs, zs = np.meshgrid(np.linspace(-HALF, HALF, base['region'].shape[1]), np.linspace(-HALF, HALF, base['region'].shape[0]))
            beside = np.min([np.hypot(xs - x, zs - z) for gap in [*GAPS[on[0]], *[([p[:2]],) for p in W.NAMED.get(on[0], [])]] for x, z in gap[0]], 0) < 70
            # The rock map asks what has been made for walking, and a strict stage speaks of its own country only.
            maps = grows(dict(done, **{q: out[q] for q in ('people', 'water', 'shape')}, sculpt=dict(out, new=out.get('all', out['new']))))['maps']
            out['maps'] = {q: np.where(beside & ~(late & (q == 'lake')), m, (out.get('maps') or base)[q]).astype(np.uint8) for q, m in maps.items()}
            for line, half, *more in GAPS[on[0]]:
                if len(more) > 1:
                    x, z = B.way(line, 5, wild=0, step=4)
                    near = np.min([np.hypot(xs - p, zs - q) for p, q in zip(x, z)], 0)
                    out['maps']['calm'] = np.maximum(out['maps']['calm'], np.round(255 * (1 - smooth(half + 4, half + 18, near)))).astype(np.uint8)
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        else:
            say('stage', k, *on)
            before = dict(done, **{q: out[q] for q in ('people', 'water', 'shape')}) if out else done
            got = one(before, say, on, made)
            if not FINISHED & set(on):
                got = fenced(before, got, on, say)
                got['all'] = {q: (np.minimum if q == 'away' else np.maximum)(v, got['new'][q]) for q, v in out.get('all', out['new']).items()}
                mine = got['new']['w'] > 0
                maps = grows(dict(done, **{q: got[q] for q in ('people', 'water', 'shape')}, sculpt=got))['maps']
                maps = C.opened(maps, HALF)
                got['maps'] = {q: np.where(mine, m, (out.get('maps') or base)[q]).astype(np.uint8) for q, m in maps.items()}
            elif out:
                for q, v in out['new'].items():
                    got['new'][q] = (np.minimum if q == 'away' else np.maximum)(v, got['new'][q])
            if out:
                got['moved'], got['at'] = out['moved'] + got['moved'], {**out['at'], **got['at']}
                n = len(out['plan']['places'])
                for l in got['plan']['links']:
                    l.update(i=l['i'] + n, j=l['j'] + n)
                got['plan'] = {q: v + got['plan'][q] for q, v in out['plan'].items()}
            out = got
            if on[0] in DRAWN:
                # The next country that is drawn throws its dice by these numbers, however many brooks the stages between them drop.
                out['water'] = dict(out['water'], rivers=[dict(r, no=i) for i, r in enumerate(out['water']['rivers'])])
            with open(path, 'wb') as f:
                pickle.dump(out, f, protocol=4)
        made += tuple(r for r in on if r not in GAPS and r not in FACES and r not in FLOORS and r not in HOLES and r not in SANDS)
    # The first stages stay as they are in the cache; what follows is done to all of them together.
    return out if 'maps' in out else levelled(out, made, say)


def levelled(out, made, say):
    clear = B.below_roads(out['water']['rivers'], out['people']['roads'])
    mine = np.isin(out['people']['region'], [P.REGIONS.index(r) + 1 for r in made])
    return dict(out, water=dict(out['water'], rivers=B.level_out(clear, out['people']['h'], mine, say)))


def fenced(done, got, on, say):
    """What lies outside the country is taken from the land as it was, to the last cell. Said aloud if a line has not kept to it."""
    p, new, id = done['people'], dict(got['people']), P.REGIONS.index(on[0]) + 1
    mine = p['region'] == id
    five = cv2.resize(mine.astype(np.uint8), None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)[:p['h'].shape[0], :p['h'].shape[1]]
    # A point between two cells of ten metres is the country's only if both are.
    a = np.pad(mine, ((0, 1), (0, 1)), mode='edge')
    five[1::2] &= a[1:p['h'].shape[0] // 2 + 1, :].repeat(2, 1)[:, :p['h'].shape[1]].astype(np.uint8)
    five[:, 1::2] &= a[:, 1:p['h'].shape[1] // 2 + 1].repeat(2, 0)[:p['h'].shape[0]].astype(np.uint8)
    five[1::2, 1::2] &= a[1:p['h'].shape[0] // 2 + 1, 1:p['h'].shape[1] // 2 + 1].astype(np.uint8)
    new['h'] = np.where(five > 0, new['h'], p['h']).astype(np.float32)
    here = lambda x, z: mine[np.clip(((np.asarray(z) + HALF) / 10).round().astype(int), 0, mine.shape[0] - 1), np.clip(((np.asarray(x) + HALF) / 10).round().astype(int), 0, mine.shape[1] - 1)]
    rivers = B.level_out(B.below_roads(got['water']['rivers'], new['roads'], here), new['h'], mine, say, True)

    # Now that the water stands where it stays: every ford shallow, and none on the lip of a fall.
    if on[0] not in W.AS_DRAWN:
        ground, new['roads'] = W.mend(new['h'], new['roads'], rivers, say, here, on[0])
        new['h'] = np.where(five > 0, ground, p['h']).astype(np.float32)

    def outside(lines):
        """Every point that lies in somebody else's country, once, and how it is there."""
        return {(round(float(x) * 5), round(float(z) * 5)): (round(float(y) / 0.025), round(float(w) / 0.02)) for l in lines for x, z, y, w, m in zip(l['x'], l['z'], l['level'], l['half'], here(l['x'], l['z'])) if not m}

    for name, was, now in (('river', done['water']['rivers'], rivers), ('road', p['roads'], new['roads'])):
        a, b = outside(was), outside(now)
        gone, fresh, other = set(a) - set(b), set(b) - set(a), [q for q in a if q in b and max(abs(a[q][0] - b[q][0]), abs(a[q][1] - b[q][1])) > 1]
        if gone or fresh or other:
            say(f'  abroad, points of a {name}: {len(gone)} gone, {len(fresh)} new, {len(other)} other', *[(q[0] / 5, q[1] / 5) for q in (*gone, *fresh, *other)][:6])
    return dict(got, people=new, water=dict(got['water'], rivers=rivers))


def one(done, say, on, made):
    """The whole map with the chosen countries made anew: everything `pack` needs, in the place of what it had."""
    if on[0] in DRAWN:
        return DRAWN[on[0]](done, Window(done['people']['region'], on, made), say)
    p, q, g = done['people'], done['water'], done['shape']
    sc = sculpt(done, say, on, made)
    w = sc['w']
    W10 = lambda a: a[::2, ::2]
    h, coast = p['h'].copy(), g['coast'].copy()
    h[w.win] = sc['h']
    coast[w.win] = sc['coast']
    # Water: lines that ran here are gone, the new ones come last, so that nobody else's number changes.
    lines = []
    for r in sc['streams']:
        k = ((r['z'] - w.z0) / 5).round().astype(int), ((r['x'] - w.x0) / 5).round().astype(int)
        there = (k[0] >= 0) & (k[1] >= 0) & (k[0] < w.shape[0]) & (k[1] < w.shape[1])
        mine = np.zeros(len(r['x']), bool)
        mine[there] = w.inside[k[0][there], k[1][there]] > 0
        if r['kind'] == 'lava' and mine.mean() > 0.3:
            continue
        lines.append(r)
    # Nobody else's river may get lost or come twice.
    abroad = lambda ls: sorted((round(float(r['x'][0])), round(float(r['z'][0])), len(r['x'])) for r in ls if r['kind'] == 'river' and not np.any(w.at(w.inside, r['x'], r['z']) > 0))
    assert abroad(lines) == abroad(q['rivers']) and len({(float(r['x'][0]), float(r['z'][0]), float(r['x'][-1])) for r in lines if r['kind'] == 'river'}) == sum(r['kind'] == 'river' for r in lines), 'rivers lost or doubled'
    lines += sc['lines']
    lakes, under, pool = [dict(l) for l in q['lakes']], q['under'].copy(), q['pool'].copy()
    if sc['info']:
        for i, l in enumerate(lakes):
            if l['kind'] == 'lava' and l['name'] in Y.POOLS:
                under[under == i + 1] = 0
                cone = sc['info'][Y.POOLS[l['name']]]
                m = cone['pool']
                l['level'] = round(cone['low'] - 3.4, 2)
                part = under[w.win]
                part[m] = i + 1
                under[w.win] = part
    shape = dict(g)
    for name, lv, where in sc['puddles']:
        # The bottom holds its water, whatever has been laid beside it since.
        out = cv2.distanceTransform((~where).astype(np.uint8), cv2.DIST_L2, 5) * CELL
        part = h[w.win]
        part[:] = np.where((out > 0) & (out < 32), np.maximum(part, lv + 0.5 - 1.8 * np.maximum(out - 14, 0)), part)
    if sc['puddles']:
        for i, l in enumerate(lakes):
            if l['name'] in [d[0] for d in S.DEEPS]:
                pool[pool == i + 1] = 0
        part = pool[w.win]
        for name, lv, where in sc['puddles']:
            i = next(i for i, l in enumerate(lakes) if l['name'] == name)
            part[where] = i + 1
            lakes[i]['level'] = lv
        # Each plate has gone over to one of the four, as it was; only the plates are others now.
        dice = np.array([roll(q['x'], q['z'], 31) for q in sc['places']], np.float32)[sc['plate']]
        shape['plates'] = dict(win=w.win, dice=dice * w.w, edge=np.maximum(-sc['edge'], 0) * w.w)
    part = under[w.win]
    lake = np.isin(sc['standing'], [i + 1 for i, l in enumerate(lakes) if l['kind'] == 'lake'])
    part[:] = np.where(np.isin(part, [i + 1 for i, l in enumerate(lakes) if l['kind'] == 'lake']) | lake, np.where(lake, sc['standing'], 0), part)
    sites = [dict(s) for s in p['sites']]
    mine = [s for s in sites if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    far = np.full(h.shape, 1e3, np.float32)
    far[w.win] = sc['away']
    keep = bool((STYLE[on[0]].get('land') or {}).get('keep'))
    if keep:
        d, (level, half) = H.paint(lines, h.shape, 5.0)
        roads, laid = E.widened(p['roads'], w, [(t['x'], t['z'], t['r']) for t in mine if t['kind'] in ('town', 'village', 'camp', 'harbour', 'capital')])
        h = R.dig(h, laid, d, half).astype(np.float32)
        dr, _ = H.paint(roads, h.shape, 5.0, ('level', 'half'))
        say(f'{len(laid)} roads stay where they are')
        ten = lambda a, fill=0.0: W10((lambda m: (m.__setitem__(w.win, a), m)[1])(np.full(h.shape, fill, np.float32)))
        new = dict(w=ten(w.w), young=ten(sc['shell']), cold=ten(sc['cold']), away=ten(sc['away'], 1e3))
        return dict(people=dict(p, h=h, roads=roads, d_road=W10(dr - _[1])), water=dict(q, rivers=lines, lakes=lakes, under=under, pool=pool, d=d, level=level, half=half), shape=dict(shape, coast=coast), new=new, moved=[], at={s['id']: [s['x'], s['z'], s['r']] for s in mine}, plan=dict(places=[], links=[]))
    if STYLE[on[0]].get('land'):
        E.hold_on(w, [t for t in mine if t['id'] not in sc['wishes']], h, (sc['lakeside'] < 8) | (coast[w.win] < 4))
    moved = R.stand(sc, mine, h, coast, (sc['away'] < 0) | (sc['lakeside'] < 12), say)
    settled = [s for s in mine if s['kind'] in ('town', 'village')]
    # How low a place may lie is asked of the water that runs there now, not of what ran there once.
    wet = [r for r in lines if r['kind'] == 'river']
    dw, (lw, hw) = H.paint(wet, h.shape, 5.0)
    for s in mine:
        s.pop('least', None)
        i = int(round((s['z'] + HALF) / 5)), int(round((s['x'] + HALF) / 5))
        if dw[i] < s['r'] + 60 and h[i] > lw[i] - 12:
            s['least'] = float(lw[i] + 1.0)
    seat = T.level if {'cinderlands', 'stormcrown'} & set(w.on) else T.nestle
    # Nobody levels the shore of a stream of lava away.
    spared, before = smooth(6, 30, far), h.copy()
    for s in settled:
        seat(h, s, 5.0)
    h = before + (h - before) * spared
    def rimmed(h, where):
        # A lake keeps its rim whatever has been cut, dug and levelled beside it; a river goes through it by itself.
        part = h[w.win]
        rim = sc['table'] + 0.6 - 0.09 * np.maximum(sc['lakeside'] - 16, 0) - 2.2 * np.maximum(sc['lakeside'] - 27, 0)
        part[:] = np.where((sc['lakeside'] > 0) & (sc['lakeside'] < 45) & (w.w > 0) & where[w.win], np.maximum(part, rim), part)
        return h

    first = 'cinderlands' in on
    if not first:
        h = rimmed(h, np.ones(h.shape, bool))
    roads, gates = R.cut_off(p['roads'], w)
    # A road must not come back so close to itself that its two legs share a slope: other ways are tried until none does.
    best = None
    for k in range(1 if 'cinderlands' in on else 7):
        laid, bridges = R.lay(h, w, gates, mine, sc['away'], sc['edge'], sc['lakeside'], lines, coast, say, 780 + 13 * k, 60 if first else 4000, 14 if first else 36)
        bad = R.crowded(laid, roads)
        if best is None or bad < best[0]:
            best = bad, laid, bridges
        if not bad:
            break
    bad, laid, bridges = best
    if bad:
        say(f'  {bad} points where a road lies too close to itself')
    d, (level, half) = H.paint(lines, h.shape, 5.0)
    cut = R.dig(h, laid, d, half)
    # A road cuts into the hill, but not into the bed of a stream.
    h = np.where(far > 3, cut, h)
    before = h.copy()
    for s in mine:
        if s not in settled:
            if s['kind'] == 'harbour':
                s['least'] = 1.2
            seat(h, s, 5.0)
    h = (before + (h - before) * spared).astype(np.float32)
    roads = roads + laid
    dr, _ = H.paint(roads, h.shape, 5.0, ('level', 'half'))
    if not first:
        h = rimmed(h, dr - _[1] > 9)
    here = {id(r) for r in sc['lines']}
    lines = [r for r in lines if id(r) not in here] + Y.settled(w, h[w.win], [r for r in lines if id(r) in here], say)
    road10 = W10(dr - _[1])
    from people import face
    here = [s for s in sites if s['region'] in w.on]
    turned = [dict(s) for s in mine]
    face(turned, road10, W10(coast))
    for s, t in zip(mine, turned):
        s['yaw'] = t['yaw']
    R.waystones(here, laid, w)
    def inland(s):
        i = int(round((s['z'] - w.z0) / 5)), int(round((s['x'] - w.x0) / 5))
        return 0 <= i[0] < w.shape[0] and 0 <= i[1] < w.shape[1] and w.inside[i] > (0 if w.strict else -8)
    sites = [s for s in sites if not (s['kind'] == 'bridge' and inland(s))]
    n = max([int(s['id'].split('_')[1]) for s in p['sites'] if s['kind'] == 'bridge'], default=0)
    for i, b in enumerate(bridges):
        k = int(round((b['z'] + HALF) / 10)), int(round((b['x'] + HALF) / 10))
        sites.append(dict(id=f'bridge_{n + i + 1}', kind='bridge', region=P.REGIONS[max(1, int(p['region'][k])) - 1], x=b['x'], z=b['z'], yaw=b['yaw'], r=round(b['half'] + 7, 1), name='', level=b['level']))
    say(f'{len(laid)} new roads, {len(gates)} ends at the border, {len(bridges)} bridges')
    xs, zs = np.meshgrid(np.linspace(-HALF, HALF, 1025, dtype=np.float32), np.linspace(-HALF, HALF, 1025, dtype=np.float32))
    built = np.zeros(xs.shape, np.float32)
    for s in sites:
        built = np.maximum(built, 1 - smooth(s['r'] * 0.9, s['r'] * 1.4 + 10, np.hypot(xs - s['x'], zs - s['z'])))
    ten = lambda a, fill=0.0: W10((lambda m: (m.__setitem__(w.win, a), m)[1])(np.full(h.shape, fill, np.float32)))
    new = dict(w=ten(w.w), young=ten(sc['shell']), cold=ten(np.clip(sc['cold'] / 3, 0, 1)), away=ten(sc['away'], 1e3))
    return dict(people=dict(p, h=h.astype(np.float32), sites=sites, roads=roads, d_road=road10, built=built), water=dict(q, rivers=lines, lakes=lakes, under=under, pool=pool, d=d, level=level, half=half), shape=dict(shape, coast=coast), new=new, moved=moved, at={s['id']: [s['x'], s['z'], s['r']] for s in mine}, plan=dict(places=sc['places'], links=sc['links']))
