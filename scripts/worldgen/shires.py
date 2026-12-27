"""Dawnreach, drawn: the broad valley under the capital. The Wend has laid down its plain and cut old banks into it; in the west the acres end at a long
step under the wood, in the east the ground goes up in terraces as money likes it, and towards the north it gets higher and emptier."""
import cv2
import numpy as np

import beds as B
import drawn as D
from relief import blur, smooth

CELL = 5.0
# Ground that stays: the capital and what lies below its walls, the towns and villages, the doors of both dungeons, the founding sites.
KEPT = [(-1260, -100, 196, 60), (-1460, 85, 104, 36), (-2087, 458, 112, 45), (-1396, 960, 120, 45), (-1773, -812, 112, 45), (-1890, -330, 30, 26), (-960, 900, 58, 36), (-2360, 940, 70, 40), (-970, -1990, 62, 40), (-2240, -1100, 54, 36)]

EDGES = [
    # The long step under the wood: above it the Letter Elm, below it the Promised Acres.
    dict(pts=[(-2222, 335), (-2192, 205), (-2218, 62), (-2176, -78), (-2194, -220), (-2158, -345)], high=[9, 16, 18, 15, 15, 8], back=200, gather=58),
    # Under the last trees of the Elderwood, over Fairlode: the slope between was one long even way with nowhere to stop.
    dict(pts=[(-2356, 600), (-2338, 508), (-2366, 412), (-2342, 330)], high=[7, 13, 14, 8], back=190, gather=64),
    # Between the Muster Fields and the Burnt Farms.
    dict(pts=[(-2262, 735), (-2150, 756), (-2040, 736), (-1930, 754), (-1838, 730)], high=[7, 12, 14, 12, 7], back=190),
    # The cloister stands under its own rock.
    dict(pts=[(-1988, -160), (-1960, -262), (-1986, -372), (-1955, -474)], high=[8, 14, 15, 8], back=150, gather=48),
    # Saint Orrin's looks down on Aldercote.
    dict(pts=[(-1838, -1032), (-1748, -1040), (-1655, -1010), (-1560, -1030), (-1482, -1000)], high=[8, 14, 16, 13, 7], back=190),
    # The high western bank of the Wend in the north, and the eastern one.
    dict(pts=[(-1452, -1090), (-1428, -1190), (-1396, -1280), (-1424, -1385)], high=[8, 15, 16, 9], back=180, gather=56),
    dict(pts=[(-1188, -1270), (-1150, -1170), (-1172, -1062)], high=[9, 14, 8], back=150, gather=46, ends=80),
    dict(pts=[(-1232, -930), (-1190, -826), (-1218, -720), (-1180, -612)], high=[8, 15, 16, 9], back=180, gather=56),
    # The Last Mile runs beside a step.
    dict(pts=[(-2166, -1172), (-2136, -1280), (-2168, -1390), (-2140, -1494)], high=[8, 14, 14, 8], back=160, gather=48),
    # The Long Terraces, one, two, three.
    dict(pts=[(-1016, -668), (-986, -562), (-1008, -460), (-974, -366)], high=[7, 11, 12, 7], back=110, gather=38),
    dict(pts=[(-856, -696), (-828, -582), (-852, -470), (-812, -366)], high=[8, 13, 14, 8], back=120, gather=38),
    dict(pts=[(-718, -648), (-690, -545), (-712, -440)], high=[8, 13, 8], back=130, gather=40, ends=80),
    # Over the Slow Meadows.
    dict(pts=[(-1088, 168), (-968, 208), (-846, 232), (-724, 252), (-612, 302)], high=[8, 16, 18, 16, 9], back=180, gather=48),
    dict(pts=[(-802, 592), (-774, 696), (-802, 796)], high=[8, 14, 8], back=140, gather=46, ends=80),
    # The Chase, in its own valley.
    dict(pts=[(-1010, -1062), (-900, -1082), (-790, -1052), (-690, -1070)], high=[8, 14, 14, 8], back=160),
    # Where the north begins.
    dict(pts=[(-1880, -1480), (-1770, -1462), (-1650, -1488), (-1540, -1470)], high=[8, 14, 14, 8], back=160),
]

VALLEYS = [
    dict(pts=[(-2272, 478), (-2350, 470), (-2446, 452)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-2110, 120), (-2205, 132), (-2300, 110)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-2090, -140), (-2184, -150), (-2280, -140)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-2110, 280), (-2206, 268), (-2300, 280)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-2098, 820), (-2092, 744), (-2100, 650)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-1890, 820), (-1884, 742), (-1890, 650)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-1900, -262), (-1968, -300), (-2060, -300)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1704, -950), (-1700, -1026), (-1712, -1130)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-1352, -1172), (-1428, -1190), (-1520, -1200)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1238, -1180), (-1156, -1172), (-1070, -1190)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1278, -775), (-1204, -770), (-1100, -790)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-2070, -1330), (-2152, -1336), (-2240, -1350)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1062, -510), (-996, -512), (-920, -520)], half=[12, 9, 13], deep=0.6),
    dict(pts=[(-905, -590), (-834, -582), (-760, -590)], half=[12, 9, 13], deep=0.6),
    dict(pts=[(-762, -500), (-700, -492), (-620, -500)], half=[12, 9, 13], deep=0.6),
    dict(pts=[(-906, 320), (-902, 222), (-912, 120)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-706, 350), (-712, 254), (-700, 150)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-860, 700), (-782, 696), (-690, 690)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-850, -980), (-846, -1066), (-852, -1160)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1712, -1390), (-1716, -1474), (-1722, -1570)], half=[13, 9, 14], deep=0.6),
]
# The lake at Lampwater, with bays; and the meadows the sluices have drowned: x, z, how long, how wide, which way, how deep.
LAMPWATER = ('Heron Pool', [(-2122, -884, 84, 48, 105), (-2036, -852, 78, 50, 80), (-2076, -832, 40, 30, 20)])
DROWNED = [(-908, 408, 40, 17, 78, 0.9), (-826, 430, 40, 17, 84, 0.9), (-860, 492, 38, 15, 80, 0.8), (-776, 500, 36, 14, 84, 0.8), (-1050, 458, 44, 22, 70, 0.9), (-1010, 268, 60, 30, 95, 1.0)]

# Where one wades: from the Long Leave over to Long Quern, as the letters go.
FORDS = [(-1641, 822)]


def land(done, w, say):
    p, q, g = done['people'], done['water'], done['shape']
    old, coast = p['h'][w.win].astype(np.float32), g['coast'][w.win]
    sites = [dict(s) for s in p['sites'] if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    sea = (coast <= 0) & (old <= 0.3)
    keep = D.held(w, KEPT)
    # A brook that runs beside the Wend in one and the same meadow ends where it first comes to it.
    lines = D.ended(w, B.joined(w, list(q['rivers'])))
    for k, r in enumerate(lines):
        here = [f for f in FORDS if r['kind'] == 'river' and np.hypot(r['x'] - f[0], r['z'] - f[1]).min() < 20 and r['half'].max() > 6]
        if here:
            lines[k] = dict(r, fords=here)
    h = D.even(w, old, 1.0, soft=16, lines=lines)
    h, under, lake, lv = D.reshaped(w, h, q, *LAMPWATER, ring=51)
    for k, s in enumerate(EDGES):
        h = D.edge(w, h, s, 300 + k)
    h = np.where(lake, np.minimum(h, lv - 0.3), h)
    h = old + (h - old) * (1 - keep)
    h, streams, streamside = D.waters(w, h, lines, keep, sites, big=dict(room=70, wall=0.62, held=1), small=dict(room=20, wall=0.45, rise=0.22), first=500, over=6, roads=p['roads'])
    lakes, pool = [dict(l) for l in q['lakes']], q['pool'].copy()
    ids = pool[w.win]
    road = np.full(w.shape, 1e3, np.float32)
    for l in p['roads']:
        if D.depth(w, l).max() > 0:
            win, d, _s, _v = D.lie(w, l['x'], l['z'], [], 60)
            road[win] = np.minimum(road[win], d - 10)
    free = np.minimum.reduce([streamside - 5, road, 60 - 1e3 * keep, w.inside - 64])
    wet = np.zeros(w.shape, bool)
    for k, (x, z, long, wide, turn, deep) in enumerate(DROWNED):
        e = np.maximum(D.oval(w, x, z, long, wide, turn, 100 + k, 0.7), -free)
        h, wet = D.pond(w, h, e, deep, ids, lakes, wet, sea)
    for k, v in enumerate(VALLEYS):
        h, _v = D.valley(w, h, v, 300 + k)
    h = old + (h - old) * (1 - keep)
    h = D.rimmed(h, lake, lv, streamside, D.outside(lake))
    whole, roads = D.finish(done, w, h, streams, streamside, sea, keep, sites, say, pools=lake | wet, crumbs=40)
    return D.handed(done, w, whole, streams, roads, sites, [], under=under, lakes=lakes, pool=pool)
