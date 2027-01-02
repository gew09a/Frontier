"""The Giant Forest: old, gentle ground under trees sixty metres thick. Data only, in the words of saltshape.py; nought lies at 6400, 3200 on the map of the coast. Behind the four zones round the coast, so its two ways in come from them and not from the coast.

What one should be able to say of it. Over the Forest Pass one comes in high up, on a bench of wood at the height where the crowns of the valley begin, and goes down from the crowns to the roots. Below, a slow river winds through wide meadows from the
northern hollow to a bay in the south; the ground goes up and down as if something lay under it, and something does: roots. By the South Road one comes in at the bottom, between two trunks. In the east, before the game's own edge, a wooded ridge shuts it."""
import numpy as np

BORDER = (50, 230)
SWELL, ROLL, HUMPS = 0.5, 20.0, 12.0
WEAR = dict(steps=8, k=0.035, m=0.42, creep=10.0, talus=2.2)
SPRINGS = [(470, -1720), (560, -1480), (820, -560), (-1050, 1010), (560, 720)]
STILL = [(-1420, 250, 150), (60, 20, 150)]
# Dark water in the hollows between the roots.
POOLS = [('Moss Mere', 640, -960, 128, 74, 30, 62.0, 5.0), ('Root Mere', -640, 1010, 96, 60, -50, 23.0, 4.0)]
FALLS, FLATS = [], []
WIDEST, NEAR_WALL, INLAND, BROOKS = 15, 130, True, 9
NEXT_TO = ('eastwood', 'southcape')
# The first two are passes the neighbors have already, point for point; the other two lie on the ridge in the east, and their gates are shut.
PASSES = [
    [(-1660, -700, 292, 16, .5), (-1580, -440, 300, 12, 1.4), (-1510, -220, 306, 12, 1.7), (-1450, 0, 300, 12, 1.6), (-1400, 220, 280, 20, .7)],
    [(-2270, 1250, 92, 20, .5), (-2040, 1220, 118, 13, 1.2), (-1840, 1200, 128, 12, 1.5), (-1620, 1180, 104, 20, .8)],
    [(1000, -420, 104, 18, .5), (1160, -460, 128, 13, 1.2), (1320, -500, 150, 12, 1.6), (1560, -540, 130, 14, 1.2)],
    [(900, 960, 68, 18, .5), (1060, 1010, 98, 13, 1.2), (1240, 1060, 124, 12, 1.6), (1480, 1100, 100, 14, 1.2)],
]
LOW = [
    (420, -1700, 92), (700, -1500, 104), (120, -1450, 96), (330, -1250, 66), (640, -960, 64), (900, -1150, 104), (0, -1100, 84), (180, -880, 46), (480, -640, 52), (900, -700, 84), (-120, -700, 66), (260, -430, 34), (560, -260, 44), (920, -200, 76), (-120, -260, 42), (60, 0, 26),
    (450, 120, 36), (900, 260, 64), (-300, 120, 44), (120, 360, 18), (640, 560, 40), (980, 700, 72), (-260, 480, 32), (-60, 720, 10), (330, 860, 24), (760, 980, 54), (-420, 800, 26), (-640, 1010, 25), (-900, 820, 46), (-760, 560, 70), (-1200, 1050, 64), (-1500, 1160, 92), (-1100, 1350, 40),
    (-1450, 1500, 62), (-1250, 1750, 36), (-1600, 1950, 48), (-130, 1000, 3), (330, 1250, 18), (600, 1500, 30), (900, 1500, 56), (380, 1700, 14), (760, 1900, 26),
]
# The high wood: a bench at the height of the pass, along the western border. One goes along it at the foot of trees whose crowns the vale sees over its mountains.
TABLES = [
    dict(name='the high wood', least=60, roll=9.0, rag=46, pins=[(-1420, 250, 279), (-1250, 430, 254), (-1060, 430, 256), (-1330, 560, 236), (-1060, 540, 238), (-1150, 290, 276), (-880, 220, 276), (-720, -60, 284), (-600, -360, 276), (-500, -700, 262), (-330, -1040, 240), (-140, -1360, 212), (-900, -200, 310), (-700, -900, 300)], rim=[
        (-1900, 340, 340, .2), (-1560, 500, 350, .2), (-1270, 590, 350, .2), (-1000, 510, 350, .15), (-770, 360, 350, .2), (-580, 120, 340, .2), (-430, -180, 340, .2), (-340, -540, 340, .2), (-240, -860, 340, .2), (20, -1180, 290, .3), (160, -1480, 280, .25), (100, -1900, 260, .2), (-700, -2100, 250, .2), (-1900, -700, 250, .2)]),
]
# Long low backs: the oldest roots, with a hollow between each and the next.
FOLDS = [(520, -400, 640, 13, 210, 2.2, 70), (700, 420, 620, 13, 220, 2.2, 110), (-500, 520, 560, 11, 200, 2.2, 60), (120, -1150, 560, 12, 200, 2.2, 20), (-1250, 1400, 560, 12, 210, 2.2, 100), (600, 1500, 560, 11, 200, 2.2, 80)]
RIDGES = [
    dict(name='the back at the bend', line=[(330, 20, 8, 90), (470, 90, 22, 130), (640, 60, 9, 90)], steep=20, crag=.25),
    dict(name='the nose', line=[(-430, 300, 8, 80), (-330, 380, 20, 110), (-300, 520, 8, 80)], steep=90, crag=.3),
    dict(name='the back at the bay', line=[(380, 1050, 8, 90), (520, 1160, 24, 130), (560, 1330, 9, 90)], steep=270, crag=.3),
]
SPINES = []
CUTS = [
    dict(name='the river', far=420, shake=((16, 150), (5, 44)), line=[(470, -1720, 88, 14, .45), (400, -1480, 74, 24, .35), (310, -1230, 58, 40, .28), (200, -900, 43, 62, .24), (290, -560, 34, 72, .22), (190, -260, 28, 74, .22), (50, 10, 23, 80, .22), (130, 330, 16, 76, .22), (20, 620, 9, 74, .24), (-90, 850, 4, 80, .28), (-140, 1040, .8, 90, .35), (-170, 1200, .4, 120, .5)]),
    dict(name='the brook from the south road', line=[(-1050, 1010, 46, 12, .4), (-840, 960, 32, 18, .35), (-640, 1010, 23, 50, .3), (-470, 960, 15, 18, .35), (-280, 1010, 4, 26, .4), (-160, 1080, .6, 50, .5)]),
    dict(name='down from the high wood', bank=.45, line=[(-440, -800, 262, 22, .4), (-345, -850, 246, 9, .9), (-240, -900, 214, 9, .9), (-60, -1010, 176, 9, .9), (130, -1060, 128, 10, .8), (210, -1000, 92, 14, .5), (160, -860, 58, 24, .4)]),
]
TERRACES, PATHS, STACKS, BLOCKS = [], [], [], []
_S = dict(kind='whaleback', least=60, high=(3, 8), long=(30, 80), slim=(.3, .48), turn=None, free=1)
STANDS = [dict(_S, many=2.5)]
COAST = dict(strand=8, sway=12, cliff=2.2)
ROADS = [
    # Down from the crowns: along the bench, over its edge, and by the river to the middle.
    dict(paved=True, half=3.0, by=[(-1660, -700), (-1580, -440), (-1510, -220), (-1450, 0), (-1400, 220), (-1210, 400), (-980, 420), (-800, 200), (-560, -250), (-540, -600), (-440, -800), (-240, -900), (-60, -1010), (130, -1060), (150, -860), (150, -560), (60, -260), (-60, 20), (-130, 210)]),
    dict(paved=True, half=3.0, by=[(-2270, 1250), (-2040, 1220), (-1840, 1200), (-1620, 1180), (-1280, 1040), (-900, 820), (-560, 640), (-300, 400), (-130, 210), (40, 130), (330, 140), (620, 0), (880, -260), (1000, -420), (1160, -460), (1320, -500), (1560, -540)]),
    dict(half=2.6, by=[(330, 140), (430, 420), (590, 700), (740, 850), (900, 960), (1060, 1010), (1240, 1060), (1480, 1100)]),
    dict(half=2.6, by=[(-130, 210), (-190, 560), (-270, 820), (-300, 960)]),
    dict(half=2.2, by=[(-1280, 1040), (-1230, 1340), (-1330, 1640)]),
]

# ---------------------------------------------------------------- the trees
# Name, x, z, metres through the trunk, metres high, season, shape (shared/src/frontline/near/forest/form.ts), and how far its top stands beside its foot. Each has a mound of its own; roads go round them.
GIANTS = [
    ('first', -70, -560, 76, 465, 'green', 'dome', (0, 0)), ('violet', -672, -300, 64, 475, 'violet', 'spread', (0, 0)), ('red', -330, 215, 58, 345, 'red', 'dome', (0, 0)),
    ('gate_n', -1470, 1040, 56, 335, 'green', 'twist', (0, 0)), ('gate_s', -1490, 1300, 57, 350, 'new', 'fork', (0, 0)), ('rim_a', -1120, 290, 58, 405, 'green', 'tiers', (0, 0)),
    ('rim_b', -870, 390, 55, 400, 'new', 'tower', (0, 0)), ('rim_c', -500, -420, 60, 460, 'green', 'dome', (0, 0)), ('arch_n', -440, -800, 60, 435, 'green', 'arch', (0, 0)),
    ('arch_s', -560, 640, 58, 340, 'gold', 'arch', (0, 0)), ('west', -1390, 1740, 62, 330, 'silver', 'spread', (0, 0)), ('pass', -1424, 440, 76, 445, 'green', 'dome', (0, 0)),
    ('crest', -665, -960, 57, 365, 'green', 'tower', (0, 0)), ('stump', 760, 330, 57, 0, 'green', 'stump', (0, 0)), ('stump_b', 300, 800, 52, 0, 'green', 'stump', (0, 0)),
    ('stump_c', 540, 1010, 54, 0, 'green', 'stump', (0, 0)), ('stump_d', 330, 1070, 50, 0, 'green', 'stump', (0, 0)), ('stump_e', 800, 620, 55, 0, 'green', 'stump', (0, 0)),
    ('stump_f', 150, 1290, 48, 0, 'green', 'stump', (0, 0)), ('g0', 188, 1749, 58, 316, 'green', 'twist', (4, -13)), ('g1', 549, -1393, 57, 307, 'new', 'tiers', (13, -22)),
    ('g2', 870, 1935, 60, 258, 'green', 'broken', (0, 0)), ('g3', 627, 1692, 54, 308, 'new', 'dome', (-26, -14)), ('g4', 804, 1384, 52, 345, 'green', 'tower', (23, 14)),
    ('g5', -578, -113, 60, 401, 'new', 'fork', (16, -15)), ('g6', 531, -574, 60, 318, 'green', 'twist', (14, 6)), ('g7', -711, 862, 57, 319, 'green', 'fork', (2, 2)),
    ('g8', 1006, -279, 59, 259, 'green', 'spread', (0, 0)), ('g9', 522, 1438, 59, 307, 'green', 'tiers', (-13, -18)), ('g10', 450, -987, 55, 357, 'green', 'tower', (-10, 26)),
    ('g11', -754, 1246, 51, 274, 'green', 'spread', (0, 0)), ('g12', 782, -1122, 59, 288, 'green', 'spread', (0, 0)), ('g13', 690, -793, 56, 300, 'new', 'fork', (-10, 11)),
    ('g14', 923, -608, 52, 308, 'new', 'dome', (-15, -14)), ('g15', -1115, 1100, 57, 298, 'green', 'tiers', (23, -13)), ('g16', 932, 1632, 60, 261, 'new', 'spread', (0, 0)),
    ('g17', 590, -164, 56, 370, 'gold', 'tower', (2, -7)), ('g18', 79, -1149, 57, 330, 'green', 'fork', (-23, -21)), ('g19', -1099, 1439, 56, 356, 'green', 'tower', (-24, 6)),
    ('g20', -421, 825, 50, 312, 'green', 'dome', (-1, 23)), ('g21', -464, 1289, 54, 328, 'new', 'twist', (2, 9)), ('g22', 957, 78, 56, 307, 'green', 'dome', (0, 15)),
    ('g23', -15, 285, 53, 307, 'new', 'tiers', (18, 0)), ('g24', -752, 154, 51, 339, 'green', 'twist', (-24, -20)), ('g25', 256, -82, 50, 318, 'new', 'fork', (-8, -12)),
    ('g26', -1351, 750, 55, 383, 'new', 'tower', (-21, -16)), ('g27', 1183, 500, 58, 250, 'green', 'broken', (0, 0)), ('g28', 302, 549, 51, 313, 'new', 'dome', (-19, -1)),
    ('g29', -194, -317, 50, 249, 'green', 'spread', (0, 0)), ('g30', 583, 144, 60, 314, 'new', 'tiers', (15, -11)), ('g31', 595, -1670, 56, 344, 'green', 'twist', (-3, 25)),
    ('g32', -155, -21, 57, 319, 'green', 'twist', (25, -18)), ('g33', -76, 534, 57, 376, 'green', 'tower', (-25, 2)), ('g34', 1221, -555, 61, 372, 'green', 'tower', (22, -4)),
    ('g35', 913, -937, 60, 347, 'gold', 'tiers', (6, -6)), ('g36', 12, 1544, 56, 313, 'new', 'fork', (-13, 3)), ('g37', 391, -345, 61, 291, 'green', 'spread', (0, 0)),
    ('g38', 923, -1628, 61, 358, 'green', 'dome', (1, 15)), ('g39', -399, 1062, 56, 251, 'new', 'spread', (0, 0)), ('g40', 33, -1479, 53, 350, 'green', 'dome', (-18, -18)),
    ('g41', 1193, -101, 54, 241, 'green', 'broken', (0, 0)), ('g42', 363, 1948, 55, 327, 'new', 'tiers', (-20, -10)), ('g43', -1633, 673, 57, 353, 'green', 'dome', (1, 8)),
    ('g44', -1533, 1544, 56, 351, 'green', 'twist', (10, 24)), ('g45', 279, 1496, 53, 275, 'green', 'spread', (0, 0)), ('g46', 126, 965, 60, 322, 'green', 'tiers', (-2, -7)),
    ('g47', -1559, 1975, 53, 319, 'green', 'tiers', (-22, -7)), ('g48', -6, -802, 60, 357, 'green', 'twist', (4, -12)), ('g49', 784, -385, 57, 335, 'green', 'fork', (-20, -12)),
    ('g50', 608, 1979, 55, 356, 'green', 'tower', (19, -21)), ('g51', -324, 564, 50, 302, 'green', 'fork', (3, 20)), ('g52', 260, -1534, 55, 359, 'green', 'tower', (-5, 17)),
    ('g53', 763, 1153, 52, 296, 'silver', 'fork', (-15, 10)), ('g54', -639, -604, 60, 360, 'new', 'twist', (-14, 2)), ('g55', 282, 244, 52, 272, 'green', 'spread', (0, 0)),
    ('g56', 1042, -1362, 59, 311, 'green', 'twist', (-23, 16)), ('g57', 1198, 1405, 51, 311, 'green', 'dome', (16, 23)),
]


def mounds(h, X, Z, noise):
    """Every great tree has lifted the ground round herself, and it comes up over her roots as backs as high as a man on a horse, with hollows between them."""
    for k, (name, x, z, thick, *_r) in enumerate(GIANTS):
        big = thick / 56; R = 185 * big; d = np.hypot(X - x, Z - z); win = np.ix_(np.flatnonzero((d < R).any(1)), np.flatnonzero((d < R).any(0))); q = d[win] / big; a = np.arctan2(X[win] - x, Z[win] - z) + 0.35 * noise(win, 9000 + k, 90)
        up = 9.0 * np.exp(-(q / 74) ** 2); n = 7 + k % 3; back = np.clip(np.cos(a * n + k) - 0.1, 0, 1) ** 1.3 * np.exp(-((q - 74) / 40) ** 2) * 4.2
        flat = np.exp(-(q / 40) ** 4); mean = float(np.median(h[win][q < 42])) if (q < 42).any() else 0
        h[win] += (mean - h[win]) * 0.75 * flat + (up + back) * big
    return h


# ---------------------------------------------------------------- what grows
COUNTRIES = ['f_forest', 'f_highwood']
TINT = dict(greatwood='#4e6a30', greatglade='#7d9145', beach='#c9b58a')
ROCK_TINT = '#6f6c62'
SNOW, FALLEN = 900, 0.25
OPEN = [(60, 0, 150, 1), (200, -880, 140, 1), (290, -560, 130, 1), (130, 340, 140, 1), (-60, 760, 150, 1), (-130, 1000, 200, 1.2), (640, -960, 150, 1), (-640, 1010, 130, .9), (-1420, 260, 140, 1), (480, 560, 120, .7), (760, -420, 110, .7), (-1250, 1500, 130, .8), (640, 1560, 140, .8), (330, -1480, 120, .8), (-860, 180, 90, .8), (-500, 330, 90, .7), (-1260, 420, 210, 1.2), (-1020, 480, 190, 1.1), (-1180, 640, 180, 1)]
LANES = [(-1400, 220, -700, 420, 60, 170), (-760, 330, -100, 260, 90, 220), (60, -260, 200, -880, 120, 150), (60, 0, 130, 340, 120, 130), (130, 340, -60, 760, 120, 140), (-60, 760, -150, 1150, 140, 220), (-1620, 1180, -900, 820, 50, 110)]


def grows(g):
    s = g['smooth']; d = g['giants']
    wood = 0.56 + 0.42 * g['n1'] + 0.42 * g['n2'] + 0.25 * g['n3'] - 0.95 * g['wish'](OPEN) - 0.8 * g['bare'] - 0.8 * s(34, 10, g['road'] + 10 * g['n2']) - 0.9 * s(70, 26, g['water'] + 22 * g['n2']) - 0.9 * g['lanes'](LANES) - 0.9 * s(122, 84, d + 18 * g['n2'])
    deep = s(0.28, 0.46, wood)
    who = np.where(s(190, 236, g['h'] + 20 * g['n2']) > 0.5, 1, 0).astype(np.uint8)
    # Along the water it is fern and moss as under the trees, and no marsh: where there is one the page lays out what grows in a broadleaf wood as well (LENDS in patch.ts), and that weighed more than all the great trees.
    wet = s(22, 6, g['water']) * s(0.3, 0.12, g['steep']) * s(-0.1, 0.25, g['n2']) * s(60, 120, g['inland'])
    return who, dict(greatwood=1.3 * deep + 0.8 * wet, greatglade=1.05 * (1 - deep) + 0.12)


VIEWS = [('1 pass', -1390, 300, 5, 110, -3), ('2 bench', -860, 230, 6, 130, -8), ('3 middle', -160, 240, 4, 60, 3), ('4 north', 170, -820, 4, 185, 2), ('5 south road', -1600, 1180, 4, 100, 2), ('6 bay', -330, 930, 6, 150, -2)]
FRAME = (-2400, 2000, -2400, 2400)
