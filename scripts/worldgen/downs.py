"""Hollowdown, drawn: sheep country on chalk. Long edges break off white, dry valleys run down between them, the Wend swings over its own meadow and has
left one of its beds; at the sea the downs end as if cut with a spade. x grows to the east, z to the south; an edge has its high ground on the left."""
import cv2
import numpy as np

import drawn as D

# Ground that stays to the centimetre: the gate and the stone where the coach turns, the towns people live in, the abbey's door, the cave under the ewe, she herself, the founding sites.
KEPT = [(-3250, 1450, 46, 24), (-2509, 1482, 138, 45), (-3222, 1791, 118, 45), (-1546, 2115, 132, 45), (-1920, 2340, 46), (-3792, 2288, 16, 26), (-3826, 2336, 30, 30), (-3856, 2378, 34, 30), (-3905, 2440, 82), (-3820, 2440, 40), (-3630, 3000, 70), (-2800, 2520, 62), (-660, 2310, 54)]

EDGES = [
    # The Aunts' Edge, over the road from the gate to Wethercross: the first thing one sees of the country.
    dict(pts=[(-3012, 1352), (-2925, 1338), (-2830, 1372), (-2730, 1330), (-2640, 1292), (-2545, 1225)], high=[14, 22, 26, 23, 19, 12], back=250, sink=0.4, front=130),
    # Gibbet Down looks east over High Fold.
    dict(pts=[(-3470, 1985), (-3425, 1880), (-3398, 1770), (-3412, 1680), (-3450, 1590), (-3490, 1500)], high=[8, 13, 17, 17, 12, 8], back=170),
    # South of the Long Hedges.
    dict(pts=[(-2625, 1912), (-2740, 1888), (-2850, 1852), (-2950, 1858), (-3050, 1885)], high=[7, 12, 14, 12, 7], back=120, gather=34),
    # The Edge itself: here Hollowdown ends, and below lies the fen.
    dict(pts=[(-3790, 2745), (-3680, 2790), (-3560, 2822), (-3420, 2842), (-3280, 2848), (-3150, 2822), (-3030, 2772), (-2920, 2728), (-2810, 2690), (-2690, 2640), (-2580, 2585), (-2480, 2545), (-2390, 2500)], high=[8, 13, 16, 19, 22, 20, 14, 13, 14, 13, 12, 9, 6], back=260, sink=0.06, gather=62, rag=20),
    # Gallows Rise over the Dawnhold road.
    dict(pts=[(-2262, 1182), (-2170, 1152), (-2080, 1162), (-1985, 1142), (-1900, 1122), (-1825, 1080)], high=[9, 17, 23, 22, 15, 8], back=190),
    # North and south of the Home Farms.
    dict(pts=[(-1700, 1578), (-1590, 1552), (-1480, 1562), (-1370, 1570), (-1255, 1588)], high=[6, 9, 11, 11, 7], back=200, gather=55),
    dict(pts=[(-1235, 1806), (-1330, 1778), (-1440, 1768), (-1530, 1788), (-1612, 1806)], high=[6, 9, 10, 9, 6], back=190, gather=55),
    dict(pts=[(-1722, 1800), (-1800, 1782), (-1885, 1790), (-1960, 1770)], high=[6, 10, 11, 6], back=170, gather=45, ends=80),
    # Behind the Prize Field.
    dict(pts=[(-925, 1865), (-898, 1950), (-915, 2050), (-965, 2150)], high=[8, 15, 16, 8], back=180, gather=45, ends=80),
    # Over the abbey, towards the Hanging Oak.
    dict(pts=[(-1470, 2482), (-1580, 2512), (-1690, 2556), (-1790, 2590), (-1890, 2598)], high=[7, 12, 15, 13, 8], back=180),
    # Where the ground goes up to the Shieling.
    dict(pts=[(-1300, 1235), (-1252, 1340), (-1262, 1445), (-1205, 1540)], high=[8, 14, 14, 8], back=200, ends=90),
    # The White Bend: the river leans against the downs, and they stand in it white.
    dict(pts=[(-2325, 2412), (-2400, 2372), (-2455, 2302), (-2484, 2212)], high=[7, 12, 13, 8], back=150, gather=26, ends=60, sink=0.05),
    # Between the farms and Oxcombe, beside the road.
    dict(pts=[(-2062, 1602), (-1960, 1562), (-1850, 1572)], high=[7, 10, 6], back=170, gather=45, ends=80),
]

VALLEYS = [
    # Combes through the edges.
    dict(pts=[(-2866, 1412), (-2874, 1372), (-2892, 1300), (-2872, 1190)], half=[12, 9, 10, 16], deep=0.6),
    dict(pts=[(-2658, 1378), (-2672, 1330), (-2645, 1235), (-2590, 1130)], half=[12, 9, 11, 16], deep=0.6),
    dict(pts=[(-3352, 1848), (-3430, 1842), (-3530, 1822)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-2868, 1765), (-2884, 1845), (-2862, 1930)], half=[12, 9, 12], deep=0.6),
    dict(pts=[(-3064, 2900), (-3024, 2800), (-3022, 2700), (-3052, 2600)], half=[15, 11, 11, 15], deep=0.6, walls=0.7),
    dict(pts=[(-3552, 2915), (-3548, 2820), (-3512, 2715), (-3470, 2620)], half=[16, 11, 12, 18], deep=0.6),
    dict(pts=[(-2628, 2690), (-2648, 2600), (-2632, 2510), (-2602, 2430)], half=[14, 11, 12, 18], deep=0.6),
    dict(pts=[(-3300, 2940), (-3305, 2845), (-3342, 2750), (-3330, 2650)], half=[14, 9, 10, 16], deep=0.6),
    dict(pts=[(-2118, 1212), (-2112, 1130), (-2068, 1040)], half=[12, 9, 15], deep=0.6),
    dict(pts=[(-1482, 1645), (-1472, 1560), (-1432, 1455)], half=[14, 9, 14], deep=0.6),
    dict(pts=[(-1405, 1700), (-1412, 1770), (-1392, 1865)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-990, 1975), (-900, 1990), (-805, 1960)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-1165, 1395), (-1255, 1400), (-1350, 1385)], half=[14, 9, 14], deep=0.6),
    dict(pts=[(-1725, 2440), (-1738, 2570), (-1702, 2680)], half=[13, 9, 15], deep=0.6),
    dict(pts=[(-1948, 1925), (-1862, 1936), (-1770, 1956)], half=[14, 10, 15], deep=0.6),
    # Shearers' Bottom: the long dry valley from the sheepwalks down to the osiers. One walks in it from the first fold to the river.
    dict(pts=[(-3400, 2010), (-3300, 2078), (-3180, 2125), (-3090, 2215), (-2985, 2320), (-2880, 2385), (-2770, 2405), (-2660, 2378), (-2545, 2370)], half=[20, 19, 22, 17, 20, 34, 24, 26, 34], deep=[6, 11, 11, 9, 12, 11, 9, 8, 4], ends=120, down=1, walls=0.55, wild=20),
    # Two that run out over the cliffs, and one that comes down to the strand.
    dict(pts=[(-3420, 1395), (-3530, 1372), (-3625, 1398), (-3712, 1392)], half=[10, 13, 13, 18], deep=[4, 9, 9, 5], ends=(90, 40), down=1, walls=0.6),
    dict(pts=[(-3560, 1925), (-3640, 1955), (-3720, 1945), (-3795, 1905)], half=[10, 13, 13, 20], deep=[4, 9, 9, 4], ends=(90, 40), down=1, walls=0.6),
    dict(pts=[(-3500, 1290), (-3590, 1250), (-3680, 1262)], half=[12, 16, 20], deep=[4, 10, 10], ends=(80, 5), down=1, walls=0.3),
]

# The Wend from below the bridges to where the fen begins.
WEND = [(-2150, 1512), (-2118, 1590), (-2168, 1668), (-2268, 1700), (-2362, 1738), (-2428, 1812), (-2418, 1900), (-2338, 1948), (-2290, 2020), (-2328, 2092), (-2402, 2140), (-2438, 2222), (-2402, 2300), (-2318, 2356), (-2242, 2402), (-2200, 2470), (-2168, 2560)]
FORDS = [(-2132, 1628), (-2300, 1985), (-2222, 2430)]
# Where it ran until two winters ago.
OLD_BED = [(-2268, 1862), (-2160, 1810), (-2030, 1812), (-1930, 1868), (-1888, 1960), (-1938, 2038), (-2040, 2062), (-2140, 2060), (-2225, 2104), (-2300, 2150)]

# Brooks that ended in a field, and where they go now.
LED = [(-3845, 2790, (-3880, 2838), (-3925, 2895))]


# How a river lies, where it is not like the others: a point of it, half the width of its plain, how readily it cuts a bank.
LIES = [(-2519, 2657, dict(room=58, cuts=0))]
# Lanes worn deep: x, z, how far, how deep.
SUNK = [(-2965, 1518, 80, 2.8), (-3118, 1965, 80, 2.4), (-1625, 1880, 70, 2.2)]


def land(done, w, say):
    p, q, g = done['people'], done['water'], done['shape']
    old, coast = p['h'][w.win].astype(np.float32), g['coast'][w.win]
    sites = [dict(s) for s in p['sites'] if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    sea = (coast <= 0) & (old <= 0.3)
    keep = D.held(w, KEPT)
    h = D.even(w, old, 1.0)
    # Near the sea the old cliffs are neither: there the land begins behind them.
    for k, e in enumerate(EDGES):
        h = D.edge(w, h, e, k)
    h = D.seacliff(w, h, coast, dict(waves=6, shingle=1.3))
    h = old + (h - old) * (1 - keep)
    # Rivers.
    lines = list(q['rivers'])
    i = int(np.argmax([len(r['x']) if r['kind'] == 'river' and np.hypot(r['x'] - WEND[0][0], r['z'] - WEND[0][1]).min() < 60 else 0 for r in lines]))
    was, lines[i] = lines[i], dict(D.redrawn(lines[i], WEND, 5), fords=FORDS)
    lines = D.rejoin(lines, lines[i], was)
    for a, b, *pts in LED:
        k = int(np.argmin([np.hypot(r['x'][-1] - a, r['z'][-1] - b) for r in lines]))
        lines[k] = D.led(lines[k], pts)
    h, streams, streamside = D.waters(w, h, lines, keep, sites, LIES)
    h = D.hollow(w, h, OLD_BED, [13, 15, 17, 18, 17, 16, 16, 15, 14, 13], (15.4, 12.6), 3)
    for k, v in enumerate(VALLEYS):
        h, _v = D.valley(w, h, v, k)
    h = old + (h - old) * (1 - keep)
    still = sea
    whole, roads = D.finish(done, w, h, streams, streamside, still, keep, sites, say, sunk=SUNK, coast=coast)
    return D.handed(done, w, whole, streams, roads, sites, [])
