"""The Sallowfen, drawn: a river that has forgotten which way the sea is. One stem, four arms that part and never cross; along them banks of silt,
between them reed on wet ground, meres, and islands firm enough for a house. Banks somebody once raised join the islands: whoever keeps to them has dry
feet, and where a bank meets an arm there is a place to wade. In the east the old shore stands over it as an edge."""
import cv2
import numpy as np

import drawn as D
import water as H
from native import fbm
from relief import SEED, blur, smooth

CELL = 5.0
# Ground that stays: the towns, the camps with a stone to wake at, the mill and the flat before it (somebody else builds behind that door), the mound, the bridges, the founding sites.
KEPT = [(-2974, 3074, 118, 40), (-3942, 3488, 104, 40), (-2336, 3942, 100, 40), (-3890, 3220, 34, 26), (-2944, 3968, 34, 26), (-2550, 4150, 78, 40), (-3350, 3900, 32, 22), (-2440, 3300, 70, 30), (-2610, 4690, 62, 30),
        (-2889, 3229, 12, 14), (-2766, 3349, 12, 14)]

# The stem from the last bend under the downs to the Drift, and on as the southern arm.
STEM = [(-2233, 2753), (-2262, 2840), (-2345, 2898), (-2450, 2905), (-2545, 2950), (-2588, 3035), (-2662, 3092), (-2738, 3078), (-2782, 3130), (-2757, 3210), (-2722, 3278), (-2766, 3349), (-2822, 3425), (-2800, 3520), (-2716, 3578), (-2652, 3650), (-2566, 3700), (-2503, 3776), (-2466, 3870), (-2490, 3960), (-2442, 4048), (-2402, 4130), (-2330, 4162), (-2258, 4124), (-2200, 4168), (-2176, 4240), (-2201, 4298), (-2185, 4345)]
# How high the water stands along it, by the number of the point.
STEM_LEVEL = {0: 4.25, 8: 2.3, 11: 1.9, 13: 1.35, 16: 0.75, 18: 0.4, 21: 0.15, 25: 0.03, 27: 0.0}
# The other arms: the points up to where the old course goes on, and how high the water stands at the fork.
WEST = [(-2782, 3130), (-2838, 3178), (-2889, 3229), (-2945, 3290), (-3040, 3345), (-3150, 3338), (-3243, 3400)]
MIDDLE = [(-2822, 3425), (-2892, 3488), (-2912, 3580), (-2868, 3668), (-2905, 3765), (-2982, 3826)]
EAST = [(-2450, 2905), (-2420, 2990), (-2435, 3075), (-2372, 3132), (-2276, 3192)]
SOUTH_EAST = [(-2402, 4130), (-2430, 4208), (-2396, 4300), (-2353, 4369)]

# Cuts somebody has dug from arm to arm, straight as such things are.
LODES = [([(-3262, 2946), (-3255, 3060), (-3268, 3190), (-3262, 3300), (-3272, 3392)], 2.1),
         ([(-3512, 3520), (-3400, 3552), (-3285, 3560), (-3165, 3596), (-3050, 3588), (-2908, 3608)], 2.3),
         ([(-3052, 3990), (-2930, 4072), (-2800, 4158), (-2680, 4262), (-2560, 4300), (-2412, 4262)], 2.4)]

# Firm ground: x, z, how long, how wide, which way (degrees), how high over the water.
ISLES = [(-3648, 3528, 95, 56, 70, 1.4), (-3335, 3092, 150, 82, 100, 1.5), (-3520, 3205, 90, 48, 60, 1.3), (-3700, 3230, 165, 98, 40, 2.4), (-3030, 3585, 150, 92, 20, 2.0), (-3240, 3690, 105, 72, 70, 4.2), (-3500, 3655, 120, 60, 10, 1.7), (-3395, 3915, 185, 118, 80, 2.5), (-3165, 3850, 80, 46, 30, 1.5),
         (-2640, 3560, 90, 52, 150, 1.7), (-2905, 3130, 80, 60, 10, 2.0), (-2500, 3150, 95, 66, 50, 1.9), (-2300, 3560, 170, 90, 20, 1.8), (-2130, 3830, 140, 70, 160, 1.5), (-2230, 3380, 110, 70, 30, 1.8), (-3850, 3850, 175, 92, 10, 2.1), (-4090, 3230, 160, 92, 30, 2.6), (-4075, 3760, 160, 60, 5, 2.2),
         (-3770, 4170, 150, 66, 60, 2.0), (-3600, 4120, 90, 52, 20, 1.6), (-3380, 4420, 100, 60, 130, 1.7), (-3130, 4330, 120, 62, 100, 1.7), (-3080, 4600, 175, 88, 80, 2.1), (-2820, 4420, 120, 70, 60, 1.7), (-2560, 4420, 130, 74, 30, 1.9), (-2380, 4470, 100, 52, 10, 1.7), (-2760, 3830, 130, 72, 0, 1.8), (-2700, 4060, 90, 58, 40, 1.8), (-3590, 3385, 100, 60, 90, 1.6), (-3900, 4060, 110, 52, 0, 1.6)]

# Meres: x, z, how long, how wide, which way, how deep.
MERES = [(-3585, 3640, 105, 58, 25, 0.9), (-3425, 3215, 70, 36, 60, 0.7), (-3110, 3470, 78, 40, 70, 0.8), (-3300, 3795, 62, 30, 110, 0.7), (-4140, 3660, 74, 42, 0, 0.7), (-3560, 3990, 105, 46, 150, 0.9), (-3240, 4350, 88, 44, 20, 0.9), (-3010, 4500, 96, 62, 70, 1.15), (-2850, 4280, 92, 46, 110, 0.9), (-2700, 4540, 88, 48, 60, 0.9),
         (-2590, 3870, 66, 36, 10, 0.8), (-2300, 4080, 74, 40, 40, 0.8), (-2150, 3650, 84, 40, 20, 0.8), (-2350, 3240, 60, 34, 80, 0.7), (-2580, 3420, 82, 42, 30, 0.8), (-2960, 4200, 80, 40, 140, 0.9), (-3690, 4330, 92, 34, 55, 0.8), (-3480, 4210, 74, 36, 10, 0.8), (-2700, 3730, 48, 30, 60, 0.7), (-3760, 3400, 66, 34, 40, 0.7), (-2160, 4000, 66, 34, 170, 0.7)]

# Where peat is cut: x, z, how long, how wide, which way, how many steps go down.
CUTTINGS = [(-3668, 3262, 92, 58, 35, 3), (-3560, 3288, 58, 40, 118, 2), (-3745, 3178, 60, 36, 70, 2)]
# Banks one walks on, from island to island.
BANKS = [[(-3088, 3078), (-3190, 3108), (-3300, 3085), (-3420, 3130), (-3530, 3190), (-3640, 3212)],
         [(-3010, 3585), (-3110, 3622), (-3230, 3672), (-3350, 3630), (-3470, 3640), (-3530, 3568)],
         [(-3245, 3705), (-3265, 3790), (-3330, 3862)],
         [(-3395, 3920), (-3500, 3900), (-3610, 3872), (-3700, 3838), (-3800, 3846)],
         [(-3840, 3900), (-3850, 4000), (-3800, 4090), (-3765, 4180)],
         [(-3380, 3990), (-3290, 4080), (-3190, 4128), (-3140, 4230), (-3125, 4340), (-3085, 4460), (-3085, 4560)],
         [(-3000, 4595), (-2900, 4560), (-2820, 4470), (-2700, 4450), (-2570, 4425), (-2470, 4440), (-2395, 4470)],
         [(-2650, 3590), (-2620, 3680), (-2690, 3770), (-2750, 3850), (-2715, 3960), (-2700, 4060), (-2630, 4110)],
         [(-2610, 4205), (-2590, 4310), (-2560, 4405)],
         [(-2235, 3930), (-2150, 3880), (-2090, 3830), (-2040, 3880)],
         [(-2555, 3120), (-2480, 3150), (-2400, 3105), (-2300, 3122), (-2190, 3140), (-2110, 3130)],
         [(-2470, 3375), (-2380, 3440), (-2310, 3540), (-2330, 3650), (-2350, 3760), (-2340, 3835)],
         [(-3950, 3380), (-3990, 3300), (-4060, 3240)],
         [(-4010, 3590), (-4070, 3680), (-4070, 3790), (-3960, 3850), (-3890, 3850)],
         [(-2900, 3985), (-2820, 4010), (-2720, 4040)], [(-2990, 3965), (-3090, 3920), (-3180, 3880), (-3290, 3895)]]
# Where one wades: a point near the arm.
FORDS = [(-3266, 3351, 0.2), (-3700, 3838), (-3190, 4128), (-3110, 3622), (-2905, 3590), (-2690, 3770), (-2400, 3105), (-2470, 4440), (-3530, 3568), (-3850, 4120), (-2790, 3620), (-3640, 3160), (-3470, 2960), (-2230, 3230), (-2350, 2900), (-2110, 3500), (-3420, 4350), (-4010, 3440), (-2620, 3062), (-2620, 3680), (-3060, 3905), (-2395, 4395), (-3340, 3400), (-3650, 3745)]

# The old shore, and the ways up through it.
EDGES = [dict(pts=[(-2140, 2735), (-2092, 2840), (-2052, 2950), (-2040, 3050), (-2010, 3150), (-1968, 3250), (-1915, 3365)], high=[4, 7, 9, 9, 7, 6, 4], back=170, gather=66, sink=0.05, front=40)]
VALLEYS = [dict(pts=[(-2150, 3020), (-2050, 3010), (-1960, 2985)], half=[15, 10, 14], deep=0.6), dict(pts=[(-2085, 3215), (-1990, 3190), (-1900, 3150)], half=[15, 10, 14], deep=0.6), dict(pts=[(-2180, 2850), (-2090, 2842), (-2000, 2800)], half=[14, 10, 14], deep=0.6)]


def arm(r, head, level, name=None):
    """An arm on its new first stretch and then on its old course, without the corners that had."""
    j = int(np.argmin(np.hypot(r['x'] - head[-1][0], r['z'] - head[-1][1])))
    x, z = np.r_[[p[0] for p in head], r['x'][j + 9::9], r['x'][-1]].astype(float), np.r_[[p[1] for p in head], r['z'][j + 9::9], r['z'][-1]].astype(float)
    x, z = D.curve(x, z, 8.0)
    x, z = H.ease(x, 3), H.ease(z, 3)
    x, z = H.resample([x, z], 8.0)
    s = H.along(x, z)
    k = int(np.argmin(np.hypot(x - head[-1][0], z - head[-1][1])))
    old = np.interp(np.linspace(0, 1, len(x) - k), np.linspace(0, 1, len(r['x']) - j), r['level'][j:])
    lv = np.r_[np.interp(s[:k], [0, s[k]], [level, min(level, old[0])]), np.minimum(old, level)]
    return dict(kind='river', name=r.get('name', ''), x=x, z=z, level=np.minimum.accumulate(lv), half=np.interp(np.linspace(0, 1, len(x)), np.linspace(0, 1, len(r['x'])), r['half']), head='fork', mouth='sea')


def oval(w, x, z, long, wide, turn, seed, rag=0.55):
    """Inside below nought, in metres to the shore: no oval at all once its shore has bays."""
    a = np.radians(turn)
    dx, dz = w.xs - x, w.zs - z
    u, v = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    v = v + 0.35 * wide * np.sin(u / long * 1.9 + seed)
    n = fbm(w.xs, w.zs, SEED + 1300 + seed, 62, 3) + 0.5 * fbm(w.xs, w.zs, SEED + 1301 + seed, 24, 2)
    return (np.hypot(u / long, v / wide) * (1 + rag * n) - 1) * np.sqrt(long * wide)


def land(done, w, say):
    p, q, g = done['people'], done['water'], done['shape']
    old, coast = p['h'][w.win].astype(np.float32), g['coast'][w.win]
    sites = [dict(s) for s in p['sites'] if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    sea = (coast <= 0) & (old <= 0.3)
    keep = D.held(w, KEPT)
    h = D.even(w, old, 0.7)
    for k, e in enumerate(EDGES):
        h = D.edge(w, h, e, 100 + k)
    for k, v in enumerate(VALLEYS):
        h, _v = D.valley(w, h, v, 100 + k)
    # The arms: by the ends they had.
    lines = list(q['rivers'])
    ends = lambda a, b: int(np.argmin([np.hypot(r['x'][-1] - a, r['z'][-1] - b) if r['kind'] == 'river' else 1e9 for r in lines]))
    wend, west, east, middle, south = ends(-2185, 4345), ends(-3992, 4231), ends(-1950, 3682), ends(-3483, 4623), ends(-2297, 4567)
    r = D.redrawn(lines[wend], STEM, 9)
    r['level'] = np.asarray(r['level'], float).copy()
    q0 = int(np.argmin(np.hypot(r['x'] - STEM[0][0], r['z'] - STEM[0][1])))
    seen = [int(np.argmin(np.hypot(r['x'] - STEM[n][0], r['z'] - STEM[n][1]))) for n in STEM_LEVEL]
    r['level'][q0:] = np.interp(np.arange(q0, len(r['level'])), seen, [min(v, float(r['level'][q0])) for v in STEM_LEVEL.values()])
    r['level'] = np.minimum.accumulate(r['level'])
    lines[wend] = r
    at = lambda x, z: float(r['level'][int(np.argmin(np.hypot(r['x'] - x, r['z'] - z)))])
    for i, head in ((west, WEST), (middle, MIDDLE), (east, EAST), (south, SOUTH_EAST)):
        lines[i] = arm(lines[i], head, at(*head[0]))
        j = int(np.argmin(np.hypot(r['x'] - head[0][0], r['z'] - head[0][1])))
        lines[i]['x'][0], lines[i]['z'][0] = r['x'][j], r['z'][j]
    wet = [l for l in lines if l['kind'] == 'river']
    near = lambda x, z: min(((float(np.hypot(l['x'] - x, l['z'] - z).min()), n) for n, l in enumerate(wet)))[1]
    lodes = []
    for pts, half in LODES:
        a, b = wet[near(*pts[0])], wet[near(*pts[-1])]
        i, j = int(np.argmin(np.hypot(a['x'] - pts[0][0], a['z'] - pts[0][1]))), int(np.argmin(np.hypot(b['x'] - pts[-1][0], b['z'] - pts[-1][1])))
        x, z = np.r_[a['x'][i], [p_[0] for p_ in pts[1:-1]], b['x'][j]].astype(float), np.r_[a['z'][i], [p_[1] for p_ in pts[1:-1]], b['z'][j]].astype(float)
        x, z = H.resample([x, z], 8.0)
        x, z = H.ease(x, 1.5), H.ease(z, 1.5)
        lv = np.linspace(float(a['level'][i]), min(float(a['level'][i]), float(b['level'][j])), len(x))
        lodes.append(dict(kind='river', name='', x=x, z=z, level=lv, half=np.full(len(x), half) * (1 + 0.25 * fbm(np.arange(len(x)) * 8.0, np.full(len(x), half * 31), SEED + 1310, 90, 2)), head='fork', mouth='river'))
    # A stub of a hundred metres beside the western mouth goes; the first cut takes its number, so that nobody else's changes.
    stub = ends(-3965, 4290)
    lines[stub], more = lodes[0], lodes[1:]
    lines += more
    for i in (wend, west, east, middle, south, stub, *range(len(lines) - len(more), len(lines))):
        lines[i]['fords'] = [f for f in FORDS if np.hypot(lines[i]['x'] - f[0], lines[i]['z'] - f[1]).min() < 26]
    # How high the water stands everywhere: by the arms, falling to the sea.
    mark, vals = np.ones(w.shape, np.uint8), np.zeros(w.shape, np.float32)
    for l in lines:
        if l['kind'] == 'river':
            c, z_ = np.round((l['x'] - w.x0) / CELL).astype(int), np.round((l['z'] - w.z0) / CELL).astype(int)
            ok = (c >= 0) & (z_ >= 0) & (c < w.shape[1]) & (z_ < w.shape[0])
            mark[z_[ok], c[ok]], vals[z_[ok], c[ok]] = 0, np.asarray(l['level'])[ok]
    _d, (table,) = H.paint_cells(mark == 0, [vals], CELL)
    table = np.minimum(blur(np.clip(table, 0.05, 4), 70, CELL), 0.12 + 0.006 * np.maximum(coast, 0))
    # Wet ground and firm ground, and the islands people know.
    low = 1 - smooth(5.0, 10.5, blur(h, 28, CELL))
    firm = smooth(0.02, 0.14, D.noise(w, 180, 210, 3) + 0.03)
    fen = table + 0.30 + 0.24 * D.noise(w, 181, 60, 3) + 0.14 * D.noise(w, 182, 19, 2) + 0.75 * firm
    # The gradual shore: mud, then reed.
    fen = np.minimum(fen, 0.22 + 0.016 * np.maximum(coast, 0))
    for k, (x, z, long, wide, turn, high) in enumerate(ISLES):
        e = oval(w, x, z, long, wide, turn, k)
        fen = np.maximum(fen, table + 1.35 * high * (1 - smooth(-0.26 * wide, 0.10 * wide, e)) * (0.82 + 0.18 * smooth(0, 0.7 * wide, -e)) + (0.25 * D.noise(w, 183, 34, 2)) * (e < 0) - 6 * (e > 0.3 * wide))
    for k, (x, z, long, wide, turn, steps) in enumerate(CUTTINGS):
        # A face, a step to stand on, the next face: straight, as a spade leaves it, and open at one end.
        a = np.radians(turn)
        dx, dz = w.xs - x, w.zs - z
        u, v = dx * np.sin(a) + dz * np.cos(a) + 3 * D.noise(w, 190, 40, 2), dx * np.cos(a) - dz * np.sin(a) + 2 * D.noise(w, 191, 30, 2)
        into = np.minimum.reduce([long / 2 - u, wide / 2 - np.abs(v), (u + long / 2) * 0.35 + 2])
        n = np.floor(into / 11)
        down = np.clip(n + smooth(0.0, 0.42, into / 11 - n), 0, steps)
        fen = np.where(into > 0, np.minimum(fen, table + 1.9 - 1.45 * down), fen)
    h = blur((h + (fen - h) * low).astype(np.float32), 4.5, CELL)
    # Banks of silt along the arms, low and broken, and the rivers in them.
    arms_ = dict(room=16, wall=-2, rise=0.2, cuts=0)
    h, streams, streamside = D.waters(w, h, lines, keep, sites, [(l['x'][len(l['x']) // 2], l['z'][len(l['z']) // 2], dict(room=7, wall=-2, rise=0.3, cuts=0)) for l in lodes], big=arms_, small=arms_, wild=0.8, first=300)
    silt = 1.15 * np.exp(-((streamside - 13) / 9.5) ** 2) * smooth(-0.13, 0.06, D.noise(w, 184, 120, 2)) * low * (coast > 0)
    h = h + silt * (streamside > 1)
    # Banks somebody raised, joined to what they lead to; low where one wades.
    level_ = np.zeros(w.shape, np.float32)
    dry = np.full(w.shape, 1e3, np.float32)
    for k, pts in enumerate(BANKS):
        x, z = D.B.way(pts, 500 + k, wild=6, step=6)
        s = H.along(x, z)
        top = H.ease(np.maximum(w.at(table, x, z) + 2.45, 1.4), 6) + 0.35 * fbm(s, np.full(len(s), k * 3.1), SEED + 1311, 46, 2)
        half = 4.2 + 1.2 * fbm(s, np.full(len(s), k * 5.3), SEED + 1312, 38, 2)
        win, d, _side, (y, hw) = D.lie(w, x, z, [top, half], 40)
        d = d + 1.6 * D.noise(w, 185, 20, 2)[win]
        bank = y - 0.44 * np.maximum(d - hw, 0)
        there = (d < 26) & (streamside[win] > 2)
        h[win] = np.where(there, np.maximum(h[win], bank), h[win])
        dry[win] = np.minimum(dry[win], d)
    # Meres, and many small pools: dug under the water that stands in them.
    lakes, pool, under = [dict(l) for l in q['lakes']], q['pool'].copy(), q['under']
    ids = pool[w.win]
    inside = w.inside > 0
    spare = [int(i) for i in np.unique(ids[inside & (ids > 0)]) if lakes[int(i) - 1]['kind'] == 'swamp' and not (ids == i)[~inside].any()]
    ids[inside] = 0
    free = np.minimum.reduce([streamside - 9, dry - 9, w.inside - 64, coast - 16, 60 - 1e3 * keep, 1e3 * (low - 0.9)])
    for l in p['roads']:
        t = D.depth(w, l)
        if t.max() > 0:
            win, d, _s, _v = D.lie(w, l['x'], l['z'], [], 60)
            free[win] = np.minimum(free[win], d - 12)
    for t in sites:
        free = np.minimum(free, np.hypot(w.xs - t['x'], w.zs - t['z']) - t['r'] - 8)
    basins = []
    for k, (x, z, long, wide, turn, deep) in enumerate(MERES):
        basins.append((np.maximum(oval(w, x, z, long, wide, turn, 60 + k, 0.8), -free), deep + 1.0, 0))
    speck = D.noise(w, 186, 82, 3) - 0.015 + 0.45 * firm + 0.10 * smooth(0, 60, 40 - streamside)
    basins.append((np.maximum(speck * 90, -free), 0.55, 1))
    still = sea.copy()
    made = 0
    for e, deep, small in basins:
        m = e < -4
        n, lab, stat, _c = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
        for i in sorted(range(1, n), key=lambda i: -stat[i, cv2.CC_STAT_AREA])[:130 if small else 3]:
            area = stat[i, cv2.CC_STAT_AREA]
            if area < (14 if small else 60) or (small and area > 1100):
                continue
            here = lab == i
            if (still & (cv2.dilate(here.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)).any():
                continue
            lv = round(float(np.percentile(table[here], 30)) + 0.06, 2)
            if lv < 0.1:
                continue
            if spare:
                n_ = spare.pop(0)
                lakes[n_ - 1] = dict(name='', kind='swamp', level=lv)
            elif len(lakes) < 190:
                lakes.append(dict(name='', kind='swamp', level=lv))
                n_ = len(lakes)
            else:
                break
            out = cv2.distanceTransform((~here).astype(np.uint8), cv2.DIST_L2, 5) * CELL
            # Its shore is where its floor comes up through the water, not the edge of a cell.
            f = blur(e.astype(np.float32), 6, CELL) + 4
            f = np.where(here, np.minimum(f, -0.5), np.where(out < 30, np.maximum(f, 0.55 * (out - 3)), 1e3))
            # Reed stands in water up to a man's thigh: a mere has a fringe of it, and is open and deep behind that.
            floor = np.where(f < 0, lv - deep * smooth(0, 24 if small else 17, -f) * (1 + (0.4 if small else 0.2) * D.noise(w, 187, 30, 2)) + 0.05 * f.clip(-3, 0), lv + 0.06 * f)
            h = np.where(f < 0, np.minimum(h, floor), np.where((f < 12) & ~sea, np.maximum(h, floor), h)).astype(np.float32)
            ids[here | (out < 11)] = n_
            still |= here
            made += 1
    say(f'  {made} meres and pools, {len(lakes)} still waters')
    h = old + (h - old) * (1 - keep)
    # Mud lies off the coast, and the arms run out over it.
    flats = -0.25 - 0.030 * np.maximum(-coast, 0) - 0.3 * D.noise(w, 188, 70, 2)
    shoal = smooth(-0.02, 0.18, D.noise(w, 189, 340, 2) + 0.06) * (coast <= 0) * (1 - smooth(70, 120, -coast)) * smooth(0, 60, w.inside)
    h = np.where(sea, np.minimum(h + (np.maximum(h, flats) - h) * shoal, -0.12), h).astype(np.float32)
    p2 = dict(p, h=p['h'].copy())
    p2['h'][w.win] = np.where(sea, h, p['h'][w.win])
    roads = [l for l in p['roads'] if not (np.hypot(l['x'][0] + 2859, l['z'][0] - 3278) < 6 and np.hypot(l['x'][-1] + 2992, l['z'][-1] - 3266) < 6)]
    whole, roads = D.finish(dict(done, people=p2), w, h, streams, streamside, sea, keep, sites, say, roads=roads, pools=still & ~sea, pits=False)
    # Whatever has been laid beside a pool since: water that finds lower ground runs on over it, and is not a wall there.
    end = whole[w.win]
    for _ in range(4):
        beside = cv2.dilate(ids, np.ones((3, 3), np.uint8))
        lv = np.array([0.0] + [l['level'] for l in lakes], np.float32)[beside]
        ids[(ids == 0) & (beside > 0) & (end < lv + 0.05) & ~sea] = beside[(ids == 0) & (beside > 0) & (end < lv + 0.05) & ~sea]
    out = D.handed(done, w, whole, streams, roads, sites, [], lakes=lakes, pool=pool)
    out['people']['sites'] = [t for t in out['people']['sites'] if t['id'] not in ('bridge_12', 'bridge_13', 'bridge_14', 'bridge_15')]
    return out
