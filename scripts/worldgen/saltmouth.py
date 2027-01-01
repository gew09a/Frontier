"""The first land behind the portal: the Saltmouth Coast. Cut out of the continent (continent/, docs/CONTINENT.md) with its coast and its border of mountains, and given its shape by saltshape.py (the tools
are zoneform.py's). What is said here is where people have settled on it, which roads join them, and what grows. Same fields as farshore.py had; metres on the map, x to the east, z to the south."""
import os

import numpy as np
from scipy import ndimage as nd

import saltshape
import zoneform
from farshore import CAMP, LOBES, lobes

T = {k: v for k, v in np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'continent', 'salt.npz')).items()}
# As the continent has it; and as it has been shaped, on the five metres of the finished land and on the ten that are enough to look for places and ways.
RAW, WALL, IN, O, C = [T[k].astype(np.float32) for k in ('h', 'wall', 'd_in', 'X0', 'CELL')]
O, C, M = float(O), float(C), RAW.shape[0]
G = O + C * np.arange(M)
SEA = T['land'] < 0
FINE, INNER = zoneform.of_zone(RAW, SEA, IN, WALL, O, C, saltshape)
H = FINE[::2, ::2]
ACC, REC = zoneform.runoff(H, SEA, saltshape.SPRINGS, O, C)
SMOOTH = nd.gaussian_filter(H, 3)
STEEP = np.hypot(*np.gradient(nd.gaussian_filter(H, 1.2), C))
STREAM = nd.distance_transform_edt(~((ACC > 1500) & ~SEA)) * C
SHORE = nd.distance_transform_edt(~SEA) * C
cell = lambda x, z: (int(round((z - O) / C)), int(round((x - O) / C)))

SIZE_OF = dict(threshold='camp', gullstair='post', redmeadow='village', bellows='works', underbough='works', longbridge='village', windgate='post', coldlantern='village', highseat='town', saltteeth='village', tanpits='works', drumfield='warcamp', stepfield='village', deafwater='post')
# Where people live off the land: how far their fields reach, metres.
FARMS = dict(redmeadow=600, longbridge=820, coldlantern=600, stepfield=640, saltteeth=380, highseat=460)
# About where, which way the gate looks (0 south, 90 east), how the level ground is turned.
ABOUT = dict(threshold=(-140, -860, 80, 0), gullstair=(-740, -1390, 150, 20), redmeadow=(360, -1610, 200, 0), bellows=(1400, -2330, -80, 60), underbough=(1790, 990, -70, 0), longbridge=(1520, -870, -80, 75), windgate=(2760, -790, 270, -30), coldlantern=(2160, 60, -60, 30), highseat=(2190, 670, -90, 0), saltteeth=(300, 900, 0, 80), tanpits=(990, 1450, -30, -40), drumfield=(1880, 1620, -90, 15), stepfield=(1190, 2650, -80, -60), deafwater=(2210, -1440, 200, 0))
# The fortress fills the top of its rock: less level ground before its wall than a town elsewhere has, and the drop begins there. How far the ground round a place is drawn to its level, metres.
# The first lobe of a place counts 32 m further than it says (frontbase.lobed rounds there), so here it is a small one.
LOBES_OF = dict(highseat=[(0, 0, 54), (96, 50, 92), (-2, -6, 88), (52, 34, 90), (58, -8, 84), (0, 10, 86)])
SOFT = dict(highseat=15)


def settle(id_, x, z, yaw, turn):
    """The levellest dry ground near by that is as large as the place."""
    l = LOBES_OF.get(id_) or lobes(SIZE_OF[id_], turn)
    r = max((a * a + b * b) ** .5 + q for a, b, q in l)
    X, Z = np.meshgrid(G, G)
    k = 0.62 * r / C
    rough = np.sqrt(np.maximum(nd.uniform_filter(H ** 2, int(2 * k) + 1) - nd.uniform_filter(H, int(2 * k) + 1) ** 2, 0))
    d = np.hypot(X - x, Z - z)
    cost = rough * 9 + 2.2 * d + 4 * np.maximum(0.8 * r - STREAM, 0) + 6 * np.maximum(r + 25 - SHORE, 0) + 5 * np.maximum(r + 260 - WALL, 0)
    cost[(d > 8) | SEA | (IN < 0)] = 1e9
    j, i = np.unravel_index(int(np.argmin(cost)), cost.shape)
    y = float(np.median(H[max(j - 6, 0):j + 7, max(i - 6, 0):i + 7]))
    return id_, float(G[i]), float(G[j]), round(max(y, 6.0), 1), yaw, l


NODES = [settle(k, *v) for k, v in ABOUT.items()]
_AT = {n[0]: n[1:3] for n in NODES}
ORDER = ('threshold', 'gullstair', 'redmeadow', 'bellows', 'underbough', 'longbridge', 'windgate', 'coldlantern', 'highseat', 'saltteeth', 'tanpits', 'drumfield', 'stepfield', 'deafwater')
assert tuple(_AT) == ORDER
TWO_CAMPS = ('gullstair', 'saltteeth', 'deafwater')
LINKS = [('threshold', 'gullstair'), ('threshold', 'redmeadow'), ('threshold', 'saltteeth'), ('gullstair', 'redmeadow'), ('redmeadow', 'bellows'), ('redmeadow', 'longbridge'), ('bellows', 'deafwater'), ('bellows', 'longbridge'), ('longbridge', 'deafwater'), ('deafwater', 'windgate'), ('longbridge', 'coldlantern'),
         ('longbridge', 'saltteeth'), ('longbridge', 'underbough'), ('saltteeth', 'tanpits'), ('tanpits', 'underbough'), ('underbough', 'coldlantern'), ('tanpits', 'stepfield'), ('underbough', 'drumfield'), ('windgate', 'coldlantern'), ('windgate', 'highseat'), ('coldlantern', 'highseat'), ('stepfield', 'drumfield'), ('drumfield', 'highseat')]
# The emperor's road: from the port to the gate in the east.
# Where the four roads out of the zone go through its border, as the map of the continent has it: name, from which place, where. Until the land behind is built a shut gate stands in them.
EXITS = [('eastgate', 'highseat', 2943, 615), ('moor_pass', 'bellows', 2687, -2585), ('coast_road', 'gullstair', -3329, -1625), ('cape_road', 'stepfield', 255, 3687)]
# On the way there it goes by these.
EXIT_VIA = {'coast_road': [(-1022, -1560), (-1142, -1560), (-1500, -1600), (-1680, -1690), (-1850, -1830), (-2230, -1960)]}
# Where these turn back on themselves so sharply that one leg cut the other off: there they turn on a wide round (frontroads.spread).
BENDS = {'coast_road': [(-2910, -1606, 13), (-2989, -1548, 14.5), (-2996, -1722, 14), (-3050, -1660, 16)], 'moor_pass': [(2602, -2322, 13), (2613, -2418, 13)], 'eastgate': [(2829, 459, 13)]}
# Bridges from rim to rim over a gorge: where they begin and end. Such a one is as high as the lower rim.
BRIDGES = [(2366, -1436, 2474, -1444), (-1142, -1560, -1022, -1560), (1462, -902, 1374, -800)]
# Rise over run that is still comfortable, for roads that have to take what has been cut for them; elsewhere 0.13. Without it they climb in small loops.
EASY = {('threshold', 'gullstair'): 0.22, ('drumfield', 'highseat'): 0.2, ('stepfield', 'drumfield'): 0.18, ('windgate', 'coldlantern'): 0.2}
PAVED = {('saltteeth', 'tanpits'), ('tanpits', 'underbough'), ('underbough', 'coldlantern'), ('coldlantern', 'highseat')}


def way(a, b):
    """A few points a road would go by: round hills, and over water where it is narrow."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    k = 2
    s, wet, w = STEEP[::k, ::k], nd.maximum_filter(ACC, 3)[::k, ::k], np.minimum(WALL, SHORE)[::k, ::k]
    c = 1 + (s / .13) ** 2 + 5 * np.clip((np.log10(np.maximum(wet, 1)) - 2.9) / .6, 0, 2.5) + 6 * (w < 60)
    c[nd.binary_dilation(SEA, iterations=3)[::k, ::k] | (IN < 40)[::k, ::k]] = 1e6
    n = c.shape[0]
    idx, R, Q, V = np.arange(n * n).reshape(n, n), [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
        A, B = idx[:n - dy, max(0, -dx):n - max(0, dx)], idx[dy:, max(0, dx):n - max(0, -dx)]
        R.append(A.ravel()); Q.append(B.ravel()); V.append((c.ravel()[A] + c.ravel()[B]).ravel() / 2 * np.hypot(dy, dx))
    way.graph = way.graph if hasattr(way, 'graph') else coo_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(Q))), (n * n, n * n)).tocsr()
    f = lambda p: cell(*p)[0] // k * n + cell(*p)[1] // k
    _d, P = dijkstra(way.graph, directed=False, indices=f(_AT[a]), return_predecessors=True)
    t, out = f(_AT[b]), []
    while t >= 0:
        out.append((float(G[t % n * k]), float(G[t // n * k])))
        t = P[t]
    out = np.array(out[::-1])
    m = max(1, int(round(len(out) * C * k / 330)))
    return [tuple(out[int(i)]) for i in np.linspace(0, len(out) - 1, m + 1)[1:-1]]


# Where a road goes on purpose: up the Edge there are only a few ways, and over the gorge one bridge.
# Where the hill leaves a road no choice: a leg between two of these points is laid as it is drawn. The bend in the ravine under the heath.
SWITCHBACK = [(2284, 1196), (2310, 1202), (2331, 1224), (2347, 1250), (2368, 1267), (2387, 1254), (2389, 1222), (2375, 1178), (2362, 1136), (2342, 1098), (2306, 1066)]
STRAIGHT = set(SWITCHBACK)
THROUGH = {('threshold', 'gullstair'): [(-172, -921), (-236, -985), (-370, -1010), (-545, -1150), (-638, -1213), (-672, -1250), (-706, -1290), (-738, -1345)],
           # Out of the camp to the north, to the west and to the south, as its streets lie, and never through the portal itself.
           ('threshold', 'saltteeth'): [(-127, -816), (-116, -752), (-62, -716), (18, -690), (74, -640), (110, -450), (50, 10), (250, 430)], ('threshold', 'redmeadow'): [(-149, -905), (-140, -955), (-60, -1000), (60, -1020), (200, -1210), (295, -1420)], ('redmeadow', 'longbridge'): [(740, -1620), (960, -1500), (1190, -1270), (1330, -1040), (1338, -860), (1337, -800), (1355, -778), (1374, -800), (1462, -902), (1482, -925), (1507, -906)],
           ('bellows', 'longbridge'): [(1330, -2000), (1180, -1700), (1010, -1470), (1190, -1270), (1330, -1040), (1338, -860), (1337, -800), (1355, -778), (1374, -800), (1462, -902), (1482, -925), (1507, -906)], ('longbridge', 'deafwater'): [(1720, -1040), (1930, -1220), (2110, -1370)], ('deafwater', 'windgate'): [(2366, -1436), (2474, -1444), (2590, -1290), (2640, -1050)],
           ('windgate', 'coldlantern'): [(2700, -520), (2695, -445), (2668, -398), (2570, -260), (2400, -40)], ('tanpits', 'stepfield'): [(1060, 1780), (1125, 2050), (1085, 2400)], ('longbridge', 'saltteeth'): [(1507, -906), (1482, -925), (1462, -902), (1374, -800), (1300, -600), (1090, -190), (1060, 220), (880, 640), (560, 830)], ('longbridge', 'underbough'): [(1462, -902), (1374, -800), (1340, -600), (1480, -330), (1530, 60), (1510, 300), (1600, 520)], ('underbough', 'drumfield'): [(1500, 1010), (1435, 1105), (1520, 1330), (1660, 1470)],
           ('stepfield', 'drumfield'): [(1430, 2560), (1580, 2450), (1720, 2280), (1790, 2080), (1820, 2010), (1930, 1985), (2050, 1862), (2106, 1816), (2120, 1780), (2140, 1720)], ('drumfield', 'highseat'): [(2190, 1440), (2240, 1300), *SWITCHBACK, (2275, 1062), (2170, 1010), (2115, 945), (2190, 925), (2234, 868), (2217, 800)],
           ('coldlantern', 'highseat'): [(1905, 505), (1880, 562), (1893, 710), (1935, 835), (2015, 922), (2115, 945), (2190, 925), (2234, 868), (2217, 800)], ('windgate', 'highseat'): [(2700, -520), (2695, -445), (2668, -398), (2570, -260), (2400, -40), (2150, 180), (1905, 505), (1880, 562), (1893, 710), (1935, 835), (2015, 922), (2115, 945), (2190, 925), (2234, 868), (2217, 800)]}
VIA = {l: THROUGH.get(l) or way(*l) for l in LINKS}


# ---------------------------------------------------------------- water: as it runs off the land
def streams():
    out, taken = [], {}
    names = iter(['Saltmouth River', 'Camp Brook', 'North Brook', 'Mill Stream', 'East Brook', 'Quarry Brook', 'Green River', 'Ford Brook', 'Moor Stream', 'Stony Brook', 'Reed Brook', 'Gate Stream', 'Long Brook', 'Vale Brook', 'Ridge Brook', 'Cold Brook', 'Marsh Brook', 'West Brook', 'Low Brook', 'High Brook'])
    # None goes through the mountains yet: what is behind them is not made.
    ok = ((IN > 60) | (SHORE < 200)) & (WALL > 170) & ~SEA
    # Mouths first, the greatest water before the smaller; each followed up to where it is no more than a ditch.
    ups = {}
    big = np.flatnonzero(((ACC > 700) & ok).ravel())
    for i in big:
        ups.setdefault(int(REC.ravel()[i]), []).append(int(i))
    A = ACC.ravel()
    starts = [(int(i), None) for i in big if SEA.ravel()[REC.ravel()[i]] or not ok.ravel()[REC.ravel()[i]]]
    todo = sorted(starts, key=lambda q: -A[q[0]])
    while todo:
        todo.sort(key=lambda q: -A[q[0]])
        i, into = todo.pop(0)
        path = [i]
        while path[-1] in ups:
            u = sorted(ups[path[-1]], key=lambda q: -A[q])
            path.append(u[0])
            todo += [(q, path[-2]) for q in u[1:]]
        if len(path) * C < 420 or A[i] < 1500 or (into is None and not SEA.ravel()[REC.ravel()[i]]):
            continue
        p = path[::-1] + [int(REC.ravel()[i])]
        x, z = np.array([G[q % M] for q in p]), np.array([G[q // M] for q in p])
        if into is None:
            # Out into the sea, so that its mouth is one.
            d = np.array([x[-1] - x[-8], z[-1] - z[-8]]); d = d / (np.hypot(*d) + 1e-6)
            x, z = np.r_[x, x[-1] + 70 * d[0]], np.r_[z, z[-1] + 70 * d[1]]
        for f in (nd.gaussian_filter1d,):
            X, Z = f(x, 3, mode='nearest'), f(z, 3, mode='nearest')
        X[0], Z[0], X[-1], Z[-1] = x[0], z[0], x[-1], z[-1]
        s = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Z)))]
        lv = nd.gaussian_filter1d(np.array([float(H[q // M, q % M]) for q in p] + [0.0] * (len(X) - len(p))), 1, mode='nearest') - 1.0
        lv = np.minimum.accumulate(np.maximum(lv, 0))
        if into is None:
            lv[-1] = 0
        k = np.unique(np.r_[0, np.searchsorted(s, np.arange(45, s[-1] - 20, 45)), len(s) - 1])
        hw = lambda a: float(np.clip(0.055 * a ** 0.5, 1.3, 12))
        out.append(dict(name=next(names), pts=[(round(float(X[q]), 1), round(float(Z[q]), 1)) for q in k], levels=[(round(float(a), 1), round(float(b), 2)) for a, b in zip(s, lv)], half=(hw(A[p[0]]), hw(A[i])), falls=0, sea=into is None))
        if len(out) == 18:
            break
    return out


RIVERS = streams()

# ---------------------------------------------------------------- off the roads
KINDS = {'den_grass': 18, 'den_shoulder': 18, 'den_cliff': 17, 'den_salt': 17, 'den_slag': 18, 'den_fen': 17, 'den_bough': 18, 'den_hollow': 20, 'den_falls': 18, 'den_drums': 20, 'den_steps': 17, 'den_seat': 20,
         'cave_sea': 12, 'cave_anvil': 12, 'cave_slag': 12, 'cave_falls': 12, 'cave_roots': 12, 'cave_gorge': 12, 'cave_steps': 12, 'cave_drums': 12,
         'ruin': 22, 'ruin_strand': 22, 'ruin_grass': 22, 'ruin_fen': 20, 'ruin_shoulder': 22, 'ruin_drums': 22,
         'rift_strand': 15, 'rift_grass': 15, 'rift_bough': 15, 'rift_salt': 15, 'rift_fen': 15, 'rift_slag': 15, 'rift_shoulder': 15, 'rift_steps': 15, 'cache': 20, 'cache_teeth': 20, 'cache_anvil': 20, 'cache_falls': 20}


def wilds():
    """Spread over the land, each as far from the others and from people as there is room: caves where it goes up steeply."""
    X, Z = np.meshgrid(G, G)
    room = np.full(H.shape, 1e4, np.float32)
    for id_, x, z, _y, _a, l in NODES:
        room = np.minimum(room, np.hypot(X - x, Z - z) - (150 if id_ == 'threshold' else 60))
    for v in VIA.values():
        for x, z in v:
            room = np.minimum(room, 2.2 * np.hypot(X - x, Z - z))
    up = nd.maximum_filter(SMOOTH, 9) - SMOOTH
    good = (IN > 330) & (SHORE > 90) & (STREAM > 45) & (WALL > 330)
    flat, foot = good & (STEEP < .16), (IN > 200) & (SHORE > 60) & (STREAM > 40) & (up > 14) & (STEEP < .3)
    out = {}
    for id_ in sorted(KINDS, key=lambda k: not k.startswith('cave')):
        f = np.where(foot if id_.startswith('cave') else flat, np.minimum(room, 900), -1)
        # The first of them near the portal, the later ones further out: their numbers go with the way.
        j, i = np.unravel_index(int(np.argmax(f)), f.shape)
        out[id_] = (float(G[i]), float(G[j]), KINDS[id_])
        room = np.minimum(room, np.hypot(X - G[i], Z - G[j]) * (1.15 if id_.startswith('cave') else 1))
    return {k: out[k] for k in KINDS}


WILDS = wilds()
_by = lambda id_, dx, dz: (_AT[id_][0] + dx, _AT[id_][1] + dz)
DOORS = {'tally': _by('redmeadow', 330, 60), 'hammer': _by('bellows', -60, 330), 'lamp': _by('coldlantern', -170, -330)}
HILLS = [(*_by('gullstair', 330, -130), 'gullstair'), (*_by('longbridge', -330, 330), 'longbridge'), (*_by('coldlantern', -380, 260), 'coldlantern'), (*_by('drumfield', -380, 200), 'drumfield')]
MARKS = {
    'gullstair': (8, 84, 170, None), 'redmeadow': (14, 132, 230, None), 'bellows': (9, 114, 210, None), 'underbough': (12, 120, 240, None), 'longbridge': (7, 124, 220, None), 'windgate': (13, 92, 200, None), 'coldlantern': (8, 126, 220, None), 'highseat': (15, 138, 176, 232),
    'saltteeth': (10, 124, 220, None), 'tanpits': (9, 114, 210, None), 'drumfield': (14, 142, 250, None), 'stepfield': (10, 130, 230, None), 'deafwater': (9, 86, 190, None),
}

LAKES = saltshape.POOLS
COUNTRIES = ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat', 'f_teeth', 'f_fen', 'f_falls', 'f_drums', 'f_steps']
# One country in five kinds of ground; the others rest until their own zones are made.
USED = dict(f_strand='The Shore', f_longgrass='The Farmland', f_underbough='The Greenwood', f_shoulder='The Foothills', f_fen='The Marsh')
CALLED = USED
HEARTS, COAST, ISLES, GROUND, BORDERS, MASSES, NARROWS, TORS, EDGES, _LAKES, RAMPS, HOLLOWS, SHEER, NORTH = [], [], [], [], [], [], [], [], [], [], [], [], [], []
# Clefts into which one falls and does not get out again (frontline_feet.py says where): filled up. (x, z, metres).
HOLLOWS = [(2000, -2706, 20), (2804, 444, 14), (2941, -2527, 14)]
GROWS = dict(
    f_strand=[('meadow', 0.9, {}), ('heath', 0.55, dict(sway=-1.1)), ('broadleaf', 1.3, dict(patches=(0.30, 0.42))), ('seacliff', 1.5, dict(shore=(60, 20), low=(12, 26)))],
    f_longgrass=[('meadow', 1.0, {}), ('broadleaf', 1.5, dict(patches=(0.30, 0.40)))],
    f_underbough=[('broadleaf', 1.2, {}), ('meadow', 1.6, dict(spots=(0.34, 0.46)))],
    f_shoulder=[('conifer', 1.0, dict(sway=0.6)), ('heath', 0.75, dict(sway=-1.0)), ('alpine', 0.9, dict(low=(150, 230)))],
    f_fen=[('marsh', 1.2, {}), ('meadow', 0.7, dict(patches=(0.05, 0.3)))],
)
ROCKS = dict(f_strand='seacliff', f_longgrass='scree', f_underbough='scree', f_shoulder='scree', f_fen='scree')
_S = dict(kind='whaleback', least=60, high=(4, 10), long=(30, 70), slim=(0.30, 0.48), turn=None, free=1)
_BED = dict(kind='cuesta', least=70, high=(5, 12), long=(50, 110), slim=(0.26, 0.4), turn=None, free=1)
_HEAP = dict(kind='kopje', least=60, high=(4, 9), long=(28, 70), slim=(0.4, 0.62), turn=None, free=1)
STANDS = dict(f_strand=[dict(_HEAP, many=2), dict(_BED, many=1.5), dict(_S, many=1)], f_longgrass=[dict(_BED, many=1.4), dict(_HEAP, many=1.2), dict(_S, many=0.8)], f_underbough=[dict(_HEAP, many=3), dict(_BED, many=1.5), dict(_S, many=1)], f_shoulder=[dict(_HEAP, many=3), dict(_BED, many=3, high=(6, 16), long=(60, 130)), dict(_S, many=2, high=(6, 14), long=(36, 90))])
