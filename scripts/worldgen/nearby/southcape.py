"""The Southwest Cape: short grass on white cliffs over deep blue water. Data only, in the words of saltshape.py; nought lies at 1280, 4800 on the map of the coast.

What one should be able to say of it. The land rises towards the sea and is broken off there: seven kilometres of white and ochre wall, ninety metres high, with bays bitten out of it and rows of pillars standing before it in the water.
In the middle a dry gorge goes down through the wall to a hidden beach. Inland, behind the downs, runs one green valley."""
import numpy as np

BORDER = (120, 420)
SWELL, ROLL, HUMPS = 0.5, 26.0, 10.0
WEAR = dict(steps=10, k=0.03, m=0.42, creep=9.0, talus=2.8)
BAYS = [(-2520, 1330, 130), (-700, 1540, 130), (-180, 1470, 150), (330, 1560, 110), (1330, 1560, 190), (1750, 1830, 110), (2560, 1800, 190), (3260, 1250, 130), (-2620, 330, 120)]
SPRINGS = [(-800, -900), (1900, -1000), (500, -700)]
STILL = []
POOLS = []
FALLS = []
PASSES = [
    [(-1050, -1640, 104, 12, 1.5), (-1005, -1436, 104, 12, 1.6), (-960, -1270, 98, 14, 1.3), (-900, -1080, 84, 18, .8), (-840, -860, 68, 28, .4)],
    [(2850, -350, 92, 20, .5), (3080, -380, 118, 13, 1.2), (3280, -400, 128, 12, 1.5), (3500, -420, 104, 16, 1.0)],
]
LOW = [(-2350, 700, 92), (-2100, 1050, 96), (-1600, 1080, 88), (-1100, 1020, 94), (-600, 1080, 84), (-150, 1050, 90), (300, 1080, 82), (800, 1100, 92), (1250, 1150, 98), (1500, 1450, 104), (1900, 1550, 96), (2400, 1450, 88), (2900, 1350, 92), (3150, 1000, 88),
       (-2300, 200, 74), (-1900, 300, 58), (-1300, 350, 46), (-700, 250, 40), (0, 250, 42), (700, 300, 48), (1300, 400, 54), (2000, 500, 58), (2600, 500, 64), (-1700, -350, 60), (-900, -500, 56), (-300, -300, 62), (500, -400, 84), (1300, -700, 96), (2000, -600, 92), (2700, -500, 96), (-1300, -900, 80)]
TABLES = [
    dict(name='the high down', least=34, roll=14.0, rag=50, pins=[(-2250, 780, 118), (-2050, 980, 122), (-1800, 900, 112)], rim=[(-2900, 500, 90, .4), (-2300, 480, 110, .2), (-1900, 620, 110, .15), (-1600, 860, 100, .25), (-1560, 1300, 90, .5), (-2000, 1700, 90, .5), (-2900, 1500, 90, .5)]),
]
FOLDS = [(-1100, -300, 900, 16, 360, 2.6, 80), (900, -300, 900, 18, 360, 2.6, 95), (2300, 200, 800, 16, 340, 2.6, 70), (-300, 700, 700, 10, 300, 2.4, 85)]
RIDGES = [
    dict(name='the back in the valley', line=[(-450, -60, 10, 110), (-250, 30, 30, 140), (0, -20, 10, 110)], steep=200, crag=.55),
    dict(name='the bluff', line=[(1500, -150, 14, 120), (1700, -80, 46, 160), (1900, -120, 16, 120)], steep=180, crag=.8),
    dict(name='the hill at the pass', line=[(-1500, -700, 14, 120), (-1350, -620, 44, 150), (-1180, -640, 14, 110)], steep=120, crag=.7),
]
SPINES = []
CUTS = [
    dict(name='the valley', line=[(1900, -1000, 100, 14, .5), (1500, -500, 76, 22, .45), (1100, 100, 52, 40, .35), (500, 260, 42, 60, .3), (-200, 330, 34, 70, .3), (-800, 420, 26, 70, .3), (-1300, 520, 16, 66, .35), (-1500, 860, 7, 60, .5), (-1450, 1200, 1, 90, .6)]),
    dict(name='the brook from the pass', line=[(-800, -900, 66, 12, .5), (-620, -500, 50, 20, .45), (-640, 0, 36, 28, .4), (-760, 360, 27, 40, .35)]),
    dict(name='the dry gorge', shake=((12, 100), (5, 34)), line=[(620, 420, 56, 14, .5), (560, 600, 46, 10, 1.4), (650, 760, 34, 9, 2.4), (540, 930, 22, 10, 2.8), (620, 1090, 10, 14, 2.6), (560, 1260, 2, 46, 1.8), (540, 1420, .6, 80, 1.6)]),
    dict(name='the way to the eastern beach', shake=((6, 70),), line=[(2150, 1000, None, 12, .4), (2180, 1180, 62, 8, 1.4), (2120, 1340, 34, 9, 1.8), (2180, 1500, 12, 16, 1.8), (2160, 1660, .8, 80, 1.5)]),
]
TERRACES, PATHS = [], []
# What stands between the villages: pillars too small to live on.
STACKS = [(-2000, 1500, 40, 24, 30, 74), (-2230, 1700, 24, 16, 10, 40), (-1330, 1700, 20, 13, 40, 52), (-700, 1560, 17, 12, 90, 58), (-930, 1905, 15, 11, 20, 44), (-60, 1610, 22, 13, 100, 40), (640, 1575, 17, 12, 30, 78), (985, 1930, 15, 11, 70, 66), (1325, 1585, 17, 12, 110, 86), (1345, 1965, 20, 13, 10, 92), (700, 1900, 16, 12, 140, 54), (1215, 2120, 14, 10, 60, 48),
          (2470, 1880, 18, 12, 20, 62), (2780, 2090, 15, 11, 90, 54), (3080, 1830, 20, 13, 60, 70), (-2700, 900, 30, 18, 0, 56), (-2780, 1040, 22, 14, 50, 36)]
# The high villages (holms.py): seven before the great bay, three to the west, three to the east, and one far out with nothing on it but a tower without a light. Who lives where and which bridge goes where: shared/src/frontline/near/capes/south.ts.
HOLMS = [(1105, 1590, 66, 52, 20, 104, 7), (905, 1500, 54, 44, 100, 97, 8), (790, 1700, 60, 46, 40, 110, 8), (1010, 1795, 50, 42, 70, 92, 6), (1240, 1765, 58, 50, 130, 114, 8), (1110, 1995, 54, 47, 20, 120, 3), (860, 1950, 32, 26, 60, 84, 3),
         (-1010, 1610, 56, 46, 70, 96, 8), (-800, 1730, 50, 42, 20, 103, 7), (-1190, 1790, 52, 45, 120, 110, 3), (2700, 1850, 56, 46, 30, 94, 7), (2925, 1965, 52, 44, 110, 106, 8), (2560, 2055, 44, 38, 60, 100, 6), (210, 1850, 34, 28, 50, 88, 3)]
_H, _B, _S = dict(kind="kopje", least=50, high=(4, 13), long=(24, 70), slim=(.4, .62), turn=None, free=1), dict(kind="cuesta", least=60, high=(5, 13), long=(50, 110), slim=(.26, .4), turn=None, free=1), dict(kind="whaleback", least=60, high=(4, 10), long=(30, 80), slim=(.3, .48), turn=None, free=1)
STANDS = [dict(_S, many=2), dict(_B, many=1)]
BLOCKS = []
# The cliff goes straight down, and only where the land is low there is a strand.
COAST = dict(strand=2, sway=7, cliff=5.5)
ROADS = [
    dict(paved=True, half=2.8, by=[(-1005, -1436), (-960, -1270), (-900, -1080), (-840, -860), (-760, -300), (-420, 180), (300, 420), (900, 640), (1500, 760), (2150, 900), (2700, 300), (2790, -150), (2960, -366), (3080, -380), (3300, -402)]),
    dict(half=2.2, by=[(-420, 180), (-900, 640), (-1200, 860), (-1100, 980), (-700, 960), (-300, 900), (300, 420)]),
    # To the heads from which the bridges go.
    dict(half=2.4, by=[(900, 640), (1010, 880), (1090, 1120), (1135, 1290), (1138, 1368)]),
    dict(half=2.0, by=[(1500, 760), (1590, 1080), (1620, 1400), (1570, 1620), (1470, 1762)]),
    dict(half=2.0, by=[(-1100, 980), (-1010, 1200), (-975, 1400)]),
    dict(half=2.0, by=[(2150, 900), (2430, 1200), (2660, 1400), (2703, 1556)]),
]
COUNTRIES = ['f_southcape']
TINT = dict(chalkdown='#949158', chalkcliff='#a9a176', meadow='#7a8248', beach='#e2d6b4')
ROCK, ROCK_TINT = 'chalkcliff', '#e8e1d0'
FALLEN = 0.35


def grows(g):
    s = g['smooth']; rim = s(120, 40, g['inland']) * s(20, 40, g['h'])
    green = s(30, 6, g['water']) + s(2, 8, g['lie']) * s(60, 40, g['h'])
    wood = s(0.3, 0.42, 0.7 * g['n1'] + 0.5 * g['n2']) * s(220, 420, g['inland']) * s(80, 60, g['h']) * s(36, 18, g['tall'])
    # Short grass on top of the rocks in the sea, too.
    rim = rim * (1 - s(0.7, 0.4, g['steep']) * s(45, 60, g['h']) * (g['inland'] < 0))
    return np.zeros(g['h'].shape, np.uint8), dict(chalkdown=1.0 + 0 * rim, chalkcliff=1.3 * rim, meadow=0.8 * green, broadleaf=0.9 * wood * green)


VIEWS = [('1 cliffs east', -650, 1130, 8, 75, -6), ('2 stacks', -1500, 1150, 7, 130, -6), ('3 gorge', 610, 1000, 4, 0, 2), ('4 beach', 480, 1330, 3, 60, 8), ('5 valley', 1000, 520, 7, 290, -3), ('6 high down', -2100, 1080, 9, 60, -7)]
FRAME = (-3100, 3500, -1800, 2300)
