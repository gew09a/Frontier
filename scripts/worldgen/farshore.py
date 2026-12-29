"""The first land behind the portal: a drawing, and nothing but a drawing. frontline.py lays it into the map. Metres on the map, x to the east, z to the south.
About 5 km from the black strand in the west to the cliffs in the east and 3.3 km from the mountains to the southern sea. Fields as in frontlands.py; what is
drawn here and not there is told where it stands."""

# Level ground of a place, by its size (PLACE_SIZE in shared/src/frontline/size.ts): lobes that run into each other, so that no place is a circle. Turned for each place.
LOBES = {
    'camp': [(0, 0, 60), (-40, -20, 56), (10, 52, 46), (44, -28, 40)],
    'post': [(0, 0, 50), (34, -14, 42), (-34, 16, 40), (4, 36, 36)],
    'works': [(0, 0, 62), (48, 18, 56), (-50, -14, 54), (-8, 52, 50), (20, -48, 48)],
    'village': [(0, 0, 72), (58, -22, 62), (-60, 20, 60), (14, 64, 56), (-24, -60, 54)],
    'warcamp': [(0, 0, 80), (64, 24, 66), (-66, -20, 64), (-14, 68, 60), (26, -66, 60)],
    'town': [(0, 0, 120), (92, 22, 108), (-94, -26, 104), (18, 108, 96), (30, -106, 92), (-78, 78, 78)],
}


def lobes(size, turn=0):
    from math import cos, radians, sin
    c, s = cos(radians(turn)), sin(radians(turn))
    return [(round(x * c + z * s, 1), round(z * c - x * s, 1), r) for x, z, r in LOBES[size]]


# id, x, z where its roads meet, height, which way its gate looks (0 south, 90 east), level ground. Their order is their number, for ever.
NODES = [
    ('threshold', -2060, 520, 9, 80, lobes('camp')),
    ('gullstair', -1640, -420, 58, -40, lobes('post', 20)),
    ('redmeadow', -1150, 560, 27, -90, lobes('village', 0)),
    ('bellows', -720, -560, 92, -80, lobes('works', 60)),
    ('underbough', 280, 1130, 62, -70, lobes('works', 0)),
    ('longbridge', -260, 260, 30, -80, lobes('village', 75)),
    ('windgate', 760, -480, 160, 250, lobes('post', -30)),
    ('coldlantern', 800, 320, 124, -60, lobes('village', 30)),
    ('highseat', 1700, -300, 200, -90, lobes('town', 0)),
    ('saltteeth', -1560, 1420, 7, -60, lobes('post', 80)),
    ('tanpits', -600, 1240, 9, -30, lobes('works', -40)),
    ('drumfield', 1560, 640, 158, -90, lobes('warcamp', 15)),
    ('stepfield', 1230, 1480, 64, -80, lobes('village', -60)),
    ('deafwater', 110, -960, 134, 200, lobes('post', 0)),
]
SIZE_OF = dict(threshold='camp', gullstair='post', redmeadow='village', bellows='works', underbough='works', longbridge='village', windgate='post', coldlantern='village', highseat='town', saltteeth='post', tanpits='works', drumfield='warcamp', stepfield='village', deafwater='post')
# These have two outer camps, all others three.
TWO_CAMPS = ('gullstair', 'saltteeth', 'deafwater')
LINKS = [
    ('threshold', 'gullstair'), ('threshold', 'redmeadow'), ('threshold', 'saltteeth'), ('gullstair', 'redmeadow'), ('gullstair', 'bellows'), ('redmeadow', 'saltteeth'), ('redmeadow', 'longbridge'), ('redmeadow', 'tanpits'),
    ('saltteeth', 'tanpits'), ('bellows', 'deafwater'), ('bellows', 'longbridge'), ('deafwater', 'windgate'), ('longbridge', 'coldlantern'), ('longbridge', 'tanpits'), ('longbridge', 'underbough'), ('tanpits', 'underbough'),
    ('underbough', 'coldlantern'), ('underbough', 'stepfield'), ('windgate', 'coldlantern'), ('windgate', 'highseat'), ('coldlantern', 'highseat'), ('coldlantern', 'drumfield'), ('stepfield', 'drumfield'), ('drumfield', 'highseat'),
]
VIA = {
    ('threshold', 'gullstair'): [(-2020, 512), (-1815, 75), (-1800, -110)], ('threshold', 'redmeadow'): [(-2020, 512), (-1980, 512), (-1625, 535)], ('threshold', 'saltteeth'): [(-2020, 512), (-1980, 512), (-1950, 580), (-2015, 1042), (-1850, 1190)], ('gullstair', 'redmeadow'): [(-1290, -165)], ('gullstair', 'bellows'): [(-1125, -520)],
    ('redmeadow', 'saltteeth'): [(-1310, 1055)], ('redmeadow', 'longbridge'): [(-640, 515)], ('redmeadow', 'tanpits'): [(-920, 975)], ('saltteeth', 'tanpits'): [(-1240, 1340)], ('bellows', 'deafwater'): [(-298, -760)],
    ('bellows', 'longbridge'): [(-430, -120)], ('deafwater', 'windgate'): [(520, -835)], ('longbridge', 'coldlantern'): [(-108, 330), (200, 262), (470, 330)], ('longbridge', 'tanpits'): [(-450, 900)], ('longbridge', 'underbough'): [(-108, 330), (65, 640)],
    ('tanpits', 'underbough'): [(-240, 1165)], ('underbough', 'coldlantern'): [(615, 680)], ('underbough', 'stepfield'): [(888, 1340)], ('windgate', 'coldlantern'): [(675, -180)], ('windgate', 'highseat'): [(1170, -460), (1520, -330)],
    ('coldlantern', 'highseat'): [(1205, 195), (1470, -10), (1600, -140)], ('coldlantern', 'drumfield'): [(1235, 420)], ('stepfield', 'drumfield'): [(1480, 1200)], ('drumfield', 'highseat'): [(1710, 360), (1800, -40), (1765, -170)], ('highseat', 'cutting'): [(1725, -500), (1760, -770), (1735, -990)],
}
PAVED = {('windgate', 'highseat'), ('coldlantern', 'highseat'), ('drumfield', 'highseat'), ('coldlantern', 'drumfield')}

# Bays between heads of rock in the west, a river's mouth and a fen in the south, a cove nobody sees from above, and walls into the sea in the east.
COAST = [
    (-2500, -3000), (-2700, -2300), (-2560, -1750), (-2680, -1300), (-2440, -1010), (-2620, -720), (-2420, -540), (-2330, -340), (-2060, -250), (-2020, -170), (-2170, -60), (-2470, 30), (-2430, 210), (-2250, 330), (-2170, 520), (-2230, 730), (-2420, 850), (-2500, 1000),
    (-2280, 1100), (-2080, 1130), (-1920, 1230), (-1880, 1330), (-1990, 1420), (-2150, 1520), (-2120, 1680), (-1960, 1720), (-1870, 1880), (-1640, 1870), (-1540, 2020), (-1330, 1990), (-1190, 2080), (-1030, 1940), (-860, 1990), (-790, 1800), (-730, 1620), (-600, 1520), (-480, 1560), (-430, 1700), (-420, 1900),
    (-240, 2010), (-40, 2140), (120, 1990), (280, 1870), (430, 1840), (560, 1940), (720, 2140), (960, 2160), (1040, 1960), (1090, 1790), (1200, 1720), (1310, 1770), (1390, 1930), (1560, 2070), (1760, 1980), (1880, 1740), (2090, 1560), (2060, 1300), (2240, 1080), (2180, 820), (2300, 640),
    (2160, 560), (2000, 535), (1955, 480), (2020, 430), (2200, 425), (2370, 340), (2290, 160), (2440, -100), (2380, -420), (2530, -750), (2400, -1100), (2300, -1500), (1700, -1800), (1400, -2950), (0, -3060), (-1500, -2950),
]
# Stacks off the coast: middle, and how large.
ISLES = [(-2650, -480, 34), (-2560, -330, 22), (-2470, -170, 30), (-2600, 110, 26), (-2530, 260, 18), (-2590, 930, 30), (-2560, 1120, 20), (-2230, 1290, 24), (-2060, 1270, 16), (-2330, 1470, 38), (-2290, 1660, 24), (-2080, 1900, 32), (-1760, 2040, 22), (-1660, 2150, 28), (-1420, 2130, 18), (1130, 2060, 26), (1270, 2140, 30), (-690, 1760, 16), (2200, 1420, 34), (2360, 900, 26), (2480, 330, 34), (2560, -300, 28)]

# Height of the ground people walk on, besides the places themselves.
GROUND = [
    (-2300, 480, 3), (-2150, 950, 13), (-2330, 960, 16), (-2330, 90, 40), (-1960, 180, 20), (-1800, -60, 34), (-2200, -480, 60), (-2350, -800, 76), (-1900, -800, 80), (-1500, -900, 92), (-1900, -1150, 100), (-1350, -200, 50), (-1360, -640, 74),
    (-1700, 250, 26), (-1450, 280, 32), (-1750, 720, 13), (-1500, 760, 26), (-1950, 1250, 7), (-1750, 1600, 5), (-1350, 1600, 7), (-1250, 1000, 22), (-1330, 1250, 11), (-1000, 200, 40), (-1000, 900, 22), (-750, 700, 26), (-650, 250, 36), (-480, 480, 25), (-820, -60, 48),
    (-1000, -420, 84), (-1000, -760, 104), (-700, -860, 112), (-450, -900, 116), (-420, -560, 84), (-420, -300, 62), (-480, 0, 40), (-130, -30, 46), (0, -330, 78), (0, -640, 104), (60, -1180, 140), (330, -1040, 146), (450, -840, 150), (200, -800, 128),
    (240, -520, 134), (300, -160, 112), (480, -300, 140), (560, 0, 126), (300, 90, 92), (60, 220, 34), (200, 420, 58), (480, 420, 104), (420, 600, 92), (980, -200, 152), (1000, -640, 172), (900, -950, 184), (1060, 60, 142), (1050, 360, 138), (740, 620, 116),
    (0, 560, 30), (-80, 860, 34), (100, 760, 48), (560, 760, 96), (620, 1000, 84), (0, 1300, 40), (300, 1500, 60), (-60, 1600, 34), (420, 1800, 56), (740, 1300, 88), (760, 1700, 66), (820, 1000, 104), (-150, 1130, 24),
    (-900, 1080, 14), (-1080, 1400, 6), (-900, 1650, 5), (-700, 1500, 6), (-400, 1500, 7), (-250, 1750, 16), (-1100, 1750, 6), (-420, 980, 18),
    (1000, 1370, 92), (1100, 1680, 26), (1200, 1720, 9), (1420, 1330, 98), (1480, 1650, 74), (1700, 1550, 128), (1500, 1100, 142), (1150, 1000, 136), (1300, 800, 146), (1800, 760, 164), (1900, 1100, 150), (1850, 1350, 140), (1280, 500, 144), (2100, 600, 168),
    (1300, -400, 184), (1350, 120, 172), (1560, 180, 180), (1750, 330, 172), (1950, 60, 200), (2150, -200, 204), (2000, -650, 210), (1650, -720, 204), (1400, -700, 206), (1450, -30, 188), (2250, -900, 216),
]

# Off the roads: name: (x, z, metres of room). What a name begins with says what it is.
WILDS = {
    'den_grass': (-780, 440, 18), 'den_shoulder': (980, 40, 18), 'den_cliff': (-2250, -560, 17), 'den_salt': (-1960, 1600, 17), 'den_slag': (-930, -330, 18), 'den_fen': (-960, 1700, 17), 'den_bough': (-60, 900, 18), 'den_hollow': (380, 1640, 20), 'den_falls': (330, -1080, 18),
    'den_drums': (1880, 960, 20), 'den_steps': (1480, 1640, 17), 'den_seat': (2080, -620, 20),
    'cave_sea': (-2280, 210, 12), 'cave_anvil': (-860, 100, 12), 'cave_slag': (-540, -1010, 12), 'cave_falls': (190, -1160, 12), 'cave_roots': (560, 1140, 12), 'cave_gorge': (270, 20, 12), 'cave_steps': (1040, 1700, 12), 'cave_drums': (1180, 860, 12),
    'ruin': (560, 880, 22), 'ruin_strand': (-1960, -780, 22), 'ruin_grass': (-1400, 800, 22), 'ruin_fen': (-1080, 1760, 20), 'ruin_shoulder': (960, -700, 22), 'ruin_drums': (1850, 620, 22),
    'rift_strand': (-1780, 800, 15), 'rift_grass': (-900, 720, 15), 'rift_bough': (0, 1420, 15), 'rift_salt': (-1420, 1230, 15), 'rift_fen': (-290, 1440, 15), 'rift_slag': (-460, -780, 15), 'rift_shoulder': (520, 520, 15), 'rift_steps': (1080, 1330, 15),
    'cache': (-1020, -1010, 20), 'cache_teeth': (-2320, 930, 20), 'cache_anvil': (-1090, 200, 20), 'cache_falls': (200, -640, 20),
}

# Doors of the halls (shared/src/frontline/halls/list.ts): about where.
DOORS = {'tally': (-900, 470), 'hammer': (-930, -470), 'lamp': (1030, 366)}

# Hills off the roads on which some of theirs sit and look: x, z, whose they are.
HILLS = [(-1480, -260, 'gullstair'), (-380, 480, 'longbridge'), (960, 160, 'coldlantern'), (1360, 980, 'drumfield')]

# What one knows a place by from the next one: metres it takes up, how far from where the roads meet, and which way from there (0 south, 90 east; None: wherever it stands highest).
MARKS = {
    'gullstair': (8, 84, 150, 165), 'redmeadow': (14, 132, 210, None), 'bellows': (9, 114, 190, 50), 'underbough': (30, 146, 240, 10), 'longbridge': (7, 124, 200, 70), 'windgate': (13, 92, 170, 150), 'coldlantern': (8, 126, 200, 40), 'highseat': (17, 226, 330, 90),
    'saltteeth': (10, 86, 170, None), 'tanpits': (9, 114, 190, None), 'drumfield': (14, 142, 230, None), 'stepfield': (10, 130, 210, None), 'deafwater': (9, 86, 170, None),
}
# The camp at the portal is laid out by hand (shared/src/frontline/camp.ts), and so is what is built there: east and south of the middle, and which way it looks.
CAMP = dict(banner=(-27.3, 23.7, 2.28), captain=(-57.3, 14.7, 1.82), yard=(-9.3, 8.7, 2.32), barracks=(-33.3, -3.3, 0.22), workshop=(2.7, 29.7, -1.77), palisade=(38.7, 17.7, 1.4), shrine=(14.7, 8.7, -1.23), board=(-6.3, -9.3, -0.57))
HOLLOWS = [(-948, -160, 34), (-595, -943, 24), (-1487, -713, 20), (-560, -1042, 18), (-944, 250, 20), (-974, -223, 20), (-1050, -237, 20), (-985, -238, 14), (-1098, -222, 14), (-1012, -261, 14), (-1001, 18, 14), (1136, 817, 16), (1150, 797, 14), (-2349, -695, 14), (2313, -1188, 22), (-1092, -939, 14)]
# Where the rock goes straight down into deep water, and no strand runs along its foot: x, z, metres. Everywhere under the mountains it does.
SHEER = [(2480, -1050, 260), (2440, -700, 260), (2380, -400, 240), (2400, -100, 240), (2330, 180, 220), (2150, 430, 230), (2300, 640, 120)]

# Rock: points (x, z, half its width, how high its crest stands over the ground beside it), how steep its walls are, how torn its outline.
# The first of them are the borders of the countries: each runs from the mountains, the sea or another one to the next, and is open only where a road goes through (NARROWS).
BORDERS = [
    # Strand and smoke: the throat between them.
    ([(-1180, -1380, 130, 130), (-1160, -1120, 104, 104), (-1200, -900, 84, 92), (-1175, -740, 60, 68), (-1135, -645, 20, 32)], 2.5, 22),
    ([(-1115, -395, 20, 32), (-1085, -290, 56, 62), (-1010, -170, 64, 72), (-960, -40, 52, 60), (-980, 70, 34, 46), (-975, 170, 32, 44), (-920, 225, 46, 52), (-850, 205, 56, 58), (-770, 190, 54, 56), (-690, 215, 30, 42), (-610, 180, 26, 38), (-530, 110, 26, 38)], 2.7, 17),
    ([(-570, -330, 14, 18), (-605, -210, 38, 46), (-560, -80, 42, 48), (-525, 30, 30, 42), (-500, 105, 16, 28)], 2.6, 16),
    # The strand: its stair in the north, its door in the east, its neck in the south.
    ([(-2500, 40, 44, 26), (-2380, 85, 40, 36), (-2260, 110, 30, 34), (-2130, 110, 26, 32), (-2010, 75, 26, 32), (-1920, 80, 14, 22)], 2.6, 12),
    ([(-1712, 78, 14, 22), (-1640, 60, 28, 38), (-1550, 0, 30, 38), (-1455, -60, 28, 36), (-1385, -100, 14, 22)], 2.6, 13), ([(-1640, 60, 28, 38), (-1675, 190, 28, 36), (-1672, 320, 26, 34), (-1645, 435, 14, 24)], 2.6, 13),
    ([(-1605, 650, 14, 24), (-1640, 760, 26, 34), (-1590, 880, 28, 36), (-1500, 980, 28, 36), (-1420, 1030, 14, 24)], 2.6, 13), ([(-1600, 890, 28, 36), (-1720, 1010, 26, 34), (-1850, 1040, 26, 32), (-1935, 1050, 14, 22)], 2.6, 12), ([(-2172, 1030, 14, 20), (-2260, 1015, 28, 30), (-2400, 990, 38, 28), (-2540, 985, 40, 18)], 2.6, 12),
    # The southern edge of the grass, and the comb in the middle of it.
    ([(-1195, 1072, 14, 24), (-1115, 1045, 26, 34), (-1028, 992, 14, 24)], 2.6, 12), ([(-812, 960, 14, 24), (-720, 935, 28, 36), (-620, 950, 28, 36), (-545, 912, 14, 24)], 2.6, 12),
    ([(-655, 215, 26, 38), (-655, 320, 26, 36), (-640, 398, 14, 22)], 2.6, 12), ([(-640, 640, 14, 22), (-665, 740, 28, 36), (-672, 850, 28, 36), (-690, 940, 28, 36)], 2.6, 12),
    # Salt and fen.
    ([(-1195, 1072, 16, 26), (-1230, 1160, 26, 32), (-1238, 1232, 14, 22)], 2.6, 12), ([(-1250, 1450, 14, 22), (-1262, 1560, 28, 34), (-1232, 1690, 28, 34), (-1250, 1840, 28, 32), (-1255, 1980, 30, 26), (-1250, 2100, 30, 14)], 2.6, 14),
    # Smoke and falling water.
    ([(-330, -1390, 130, 140), (-300, -1130, 96, 120), (-330, -980, 66, 92), (-310, -872, 20, 34)], 2.6, 22), ([(-285, -648, 20, 34), (-245, -540, 56, 76), (-185, -410, 60, 92), (-150, -290, 42, 62), (-165, -200, 14, 22)], 2.6, 20),
    # The foot of the shoulder.
    ([(640, -1390, 120, 150), (650, -1180, 86, 130), (650, -1040, 52, 96), (645, -960, 18, 40)], 2.6, 20), ([(400, -745, 18, 44), (380, -640, 50, 92), (330, -520, 58, 112), (300, -390, 52, 98), (285, -270, 40, 70), (245, -170, 32, 54), (205, -60, 30, 48), (188, 45, 14, 26)], 2.7, 18),
    ([(196, 312, 14, 26), (238, 420, 30, 44), (218, 540, 30, 44), (192, 640, 26, 40), (165, 655, 14, 26)], 2.7, 14),
    # The great forest: its bank above the river, and its upper edge.
    ([(-60, 652, 14, 24), (-130, 640, 26, 34), (-195, 740, 26, 36), (-245, 870, 26, 36), (-222, 990, 24, 34), (-235, 1062, 14, 22)], 2.6, 12), ([(-232, 1275, 14, 22), (-215, 1370, 26, 36), (-180, 1500, 28, 38), (-150, 1640, 28, 38), (-130, 1780, 28, 36), (-110, 1920, 30, 32), (-90, 2080, 40, 22)], 2.6, 14),
    ([(192, 640, 26, 40), (260, 695, 28, 44), (350, 718, 30, 46), (440, 702, 28, 44), (500, 672, 14, 26)], 2.6, 13), ([(730, 680, 17, 30), (815, 720, 34, 56), (880, 800, 42, 72), (872, 900, 46, 82), (862, 1000, 54, 98), (900, 1130, 58, 110), (888, 1240, 20, 50)], 2.7, 18),
    # The valley nobody sees.
    ([(892, 1440, 18, 46), (930, 1550, 52, 92), (920, 1700, 56, 92), (940, 1870, 54, 76), (965, 2030, 50, 50), (970, 2170, 50, 26)], 2.8, 18), ([(890, 1150, 40, 90), (1000, 1190, 32, 54), (1120, 1205, 30, 48), (1260, 1170, 30, 48), (1368, 1188, 14, 28)], 2.7, 13),
    ([(1592, 1235, 16, 30), (1660, 1340, 30, 50), (1682, 1480, 30, 52), (1632, 1640, 30, 48), (1605, 1770, 30, 44), (1620, 1900, 32, 40), (1640, 2060, 40, 26)], 2.7, 13),
    # The broken tooth, across the shoulder.
    ([(290, -262, 34, 60), (400, -232, 30, 56), (490, -205, 28, 48), (560, -190, 14, 28)], 2.7, 14), ([(790, -172, 16, 38), (880, -112, 48, 104), (1000, -66, 50, 114), (1130, -90, 42, 96), (1230, -110, 56, 130)], 2.8, 18),
    # The wall of the high seat: an upper gate, a lower gate, a war gate.
    ([(1150, -1330, 130, 160), (1170, -1040, 92, 146), (1180, -830, 70, 134), (1175, -680, 50, 112), (1165, -578, 18, 52)], 2.8, 22), ([(1175, -348, 18, 52), (1200, -240, 56, 134), (1230, -110, 64, 152), (1205, 20, 50, 134), (1192, 96, 18, 50)], 2.8, 20),
    ([(1232, 300, 18, 50), (1290, 365, 44, 92), (1400, 405, 48, 104), (1520, 390, 40, 84), (1602, 368, 14, 34)], 2.8, 18), ([(1822, 350, 16, 40), (1900, 338, 44, 92), (2060, 345, 50, 104), (2220, 345, 60, 96), (2400, 300, 60, 60)], 2.8, 16),
    ([(1235, 540, 14, 32), (1175, 640, 46, 80), (1110, 770, 54, 92), (1050, 890, 46, 84), (960, 950, 40, 80), (880, 980, 50, 96)], 2.8, 18),
]
MASSES = [
    *BORDERS,
    # The rim of the old crater, open to the south.
    ([(-690, -840, 16, 22), (-610, -930, 34, 44), (-590, -1050, 48, 66), (-690, -1190, 58, 76), (-850, -1220, 60, 76), (-985, -1130, 48, 62), (-1000, -985, 36, 46), (-935, -870, 14, 20)], 2.6, 20),
    # A brother of the Anvil, out in the grass.
    ([(-1410, 390, 14, 16), (-1360, 340, 30, 34), (-1310, 300, 14, 18)], 2.6, 14), ([(-480, 560, 12, 14), (-450, 640, 26, 28), (-440, 720, 12, 14)], 2.6, 12),
    # Heads of rock on the heath.
    ([(-2600, -720, 50, 30), (-2460, -750, 38, 24), (-2330, -700, 22, 16)], 2.4, 10), ([(-1680, -780, 14, 18), (-1600, -720, 34, 40), (-1500, -700, 38, 44), (-1420, -740, 16, 20)], 2.4, 18), ([(-2020, -960, 16, 20), (-1960, -1040, 44, 52), (-1980, -1180, 60, 70), (-1960, -1380, 80, 90)], 2.4, 20),
    ([(1960, -1000, 70, 90), (2040, -880, 60, 90), (2160, -800, 50, 80), (2230, -720, 16, 30)], 2.8, 20), ([(2020, -180, 14, 30), (2090, -100, 40, 64), (2180, -20, 46, 70), (2300, 60, 50, 60)], 2.8, 18), ([(1680, 900, 14, 24), (1740, 980, 40, 60), (1760, 1090, 44, 64), (1720, 1190, 16, 26)], 3.0, 18),
    # In the great forest.
    ([(80, 1370, 14, 16), (140, 1450, 40, 48), (110, 1580, 46, 56), (170, 1710, 38, 42), (165, 1790, 12, 14)], 2.5, 18), ([(560, 1290, 14, 22), (600, 1380, 42, 58), (560, 1500, 50, 64), (620, 1630, 40, 52), (610, 1710, 14, 16)], 2.6, 18),
    ([(30, 780, 12, 16), (70, 840, 30, 38), (90, 930, 14, 18)], 2.5, 14), ([(620, 1060, 12, 18), (690, 1110, 34, 50), (740, 1200, 14, 20)], 2.6, 14),
    # Low backs of rock among the salt.
    ([(-1800, 1500, 10, 10), (-1740, 1570, 26, 24), (-1670, 1610, 10, 12)], 2.6, 12),
]
# Where the borders are open: name, from, to, the two ends of the road that goes through (None: only a river does). Nothing else leads from one country into the next, but the sea.
# As they were meant; the map says where the rock begins (laid.ts).
NARROWS = [
    ('stair', (-1908, 80), (-1722, 78), ('threshold', 'gullstair')), ('door', (-1642, 445), (-1608, 640), ('threshold', 'redmeadow')), ('neck', (-2162, 1032), (-1945, 1050), ('threshold', 'saltteeth')),
    ('heath', (-1375, -105), (-1135, -230), ('gullstair', 'redmeadow')), ('throat', (-1132, -632), (-1116, -408), ('gullstair', 'bellows')), ('bluffs', (-1410, 1032), (-1205, 1070), ('redmeadow', 'saltteeth')), ('comb', (-640, 408), (-640, 630), ('redmeadow', 'longbridge')),
    ('ditch', (-1018, 988), (-822, 962), ('redmeadow', 'tanpits')), ('causeway', (-1240, 1242), (-1250, 1440), ('saltteeth', 'tanpits')), ('slag', (-308, -860), (-287, -660), ('bellows', 'deafwater')), ('rustmouth', (-498, 70), (-172, -192), ('bellows', 'longbridge')),
    ('deafgate', (-158, -208), (188, -20), None), ('pines', (640, -945), (408, -755), ('deafwater', 'windgate')), ('wick', (189, 56), (195, 300), ('longbridge', 'coldlantern')), ('banks', (-535, 912), (-255, 900), ('longbridge', 'tanpits')),
    ('eaves', (-50, 652), (155, 655), ('longbridge', 'underbough')), ('ferry', (-236, 1072), (-233, 1265), ('tanpits', 'underbough')), ('lintel', (510, 672), (725, 682), ('underbough', 'coldlantern')), ('sill', (888, 1250), (892, 1430), ('underbough', 'stepfield')),
    ('tooth', (570, -190), (780, -174), ('windgate', 'coldlantern')), ('uppergate', (1166, -565), (1175, -360), ('windgate', 'highseat')), ('lowergate', (1194, 108), (1230, 288), ('coldlantern', 'highseat')), ('redgate', (1232, 312), (1235, 528), ('coldlantern', 'drumfield')),
    ('stairhead', (1378, 1190), (1582, 1232), ('stepfield', 'drumfield')), ('wargate', (1612, 366), (1812, 350), ('drumfield', 'highseat')),
]
# Blocks on the crest of a border, where one could have stepped over it close by a narrow (frontline_round.py finds such spots): x, z, metres.
TORS = [(-548, 90, 36), (-566, -18, 30), (-1660, 62, 34), (-1640, 90, 26), (-524, 98, 34), (-565, 15, 26), (-1480, 990, 32)]
# Steps in the land: behind such a line it lies higher, in front of it there is a wall, and at both ends it dies out. The high ground is on the left of whoever goes along it.
EDGES = [
    # The stair of the gulls.
    dict(pts=[(-2260, 90), (-2100, 110), (-1990, 60), (-1910, 80)], high=17, ends=(60, 20), back=180), dict(pts=[(-1722, 76), (-1660, 60), (-1590, 10)], high=15, ends=(20, 60), back=160),
    dict(pts=[(-2180, -100), (-2100, -70), (-1960, -100), (-1880, -120)], high=14, ends=(90, 34), back=170), dict(pts=[(-1740, -140), (-1620, -100), (-1500, -170)], high=14, ends=(34, 60), back=170),
    # Red bluffs between the strand and the grass.
    dict(pts=[(-1655, 110), (-1685, 230), (-1670, 340), (-1640, 430)], high=16, ends=(50, 20), back=180), dict(pts=[(-1605, 650), (-1650, 760), (-1590, 890), (-1500, 990), (-1420, 1036)], high=16, ends=(20, 30), back=200),
    dict(pts=[(-1190, 1080), (-1110, 1055), (-1030, 1000)], high=12, ends=(20, 20), back=180), dict(pts=[(-812, 966), (-720, 942), (-620, 958), (-545, 918)], high=11, ends=(20, 20), back=180),
    # The forest stands higher than the river.
    dict(pts=[(-140, 650), (-205, 750), (-255, 880), (-232, 1000), (-240, 1060)], high=14, ends=(30, 20), back=160), dict(pts=[(-236, 1280), (-224, 1380), (-190, 1500), (-160, 1640), (-140, 1780)], high=16, ends=(20, 60), back=170),
    # Down into the valley of the steps, and its terraces.
    dict(pts=[(1010, 1200), (1140, 1215), (1290, 1170), (1370, 1196)], high=24, ends=(60, 20), back=180), dict(pts=[(1590, 1260), (1650, 1350), (1670, 1490), (1620, 1640), (1590, 1760)], high=24, ends=(20, 60), back=180),
    dict(pts=[(1060, 1650), (1160, 1665), (1260, 1650), (1340, 1610)], high=12, ends=(30, 30), back=120),
    # Red tables in the east.
    dict(pts=[(1400, 900), (1500, 940), (1610, 900)], high=14, ends=(50, 50), back=150), dict(pts=[(1960, 760), (1930, 860), (1980, 960)], high=14, ends=(50, 50), back=150),
    # Before the town.
    dict(pts=[(1330, 60), (1440, 90), (1560, 80)], high=14, ends=(50, 40), back=150),
]
# The land goes on to the north, and nobody goes there: the mountains begin three hundred metres this side of the line.
NORTH = [(-2700, -1500), (-2100, -1520), (-1500, -1400), (-1100, -1420), (-700, -1560), (-300, -1520), (100, -1600), (500, -1520), (900, -1420), (1200, -1400), (1600, -1300), (1900, -1300), (2200, -1340), (2600, -1500)]

# name, points (x, z), level at the head and at the mouth, half its width there and here.
RIVERS = [
    dict(name='The Long Water', pts=[(70, -1340), (75, -1240), (50, -1130), (-30, -1020), (-55, -900), (-40, -760), (0, -620), (-20, -470), (10, -330), (-30, -190), (-20, -60), (-80, 60), (-110, 180), (-105, 300), (-130, 430), (-230, 540), (-270, 680), (-340, 820), (-310, 960), (-370, 1080), (-340, 1200), (-400, 1330), (-380, 1450), (-450, 1540), (-560, 1610), (-610, 1720), (-620, 1900)],
         levels=[(0, 232), (90, 224), (130, 134), (330, 127), (480, 123), (640, 112), (800, 94), (980, 72), (1150, 52), (1330, 32), (1480, 21), (1800, 16), (2200, 10), (2700, 4.5), (3150, 1.2), (3300, 0)], half=(3.4, 13), falls=9, calm=[(-50, -870), (-107, 325), (-360, 1130)], gorge=[(-10, -470, 230), (-20, -650, 160)]),
    dict(name='The Rust', pts=[(-500, -930), (-520, -800), (-560, -680), (-555, -540), (-510, -400), (-440, -270), (-390, -160), (-340, -40), (-250, 30), (-160, 70), (-88, 70)], levels=[(0, 122), (200, 102), (380, 80), (560, 60), (760, 42), (900, 32), (1100, 27)], half=(1.7, 3.8), falls=6),
    dict(name='Doorwater', pts=[(-1160, 130), (-1300, 190), (-1450, 300), (-1560, 420), (-1680, 520), (-1800, 650), (-1950, 710), (-2090, 740), (-2300, 770)], levels=[(0, 42), (160, 34), (420, 26), (620, 15), (800, 8), (1000, 3), (1200, 0)], half=(1.4, 3.2), falls=0),
    dict(name='The Wick', pts=[(470, 150), (360, 200), (250, 190), (150, 160), (40, 190), (-50, 240), (-106, 270)], levels=[(0, 111), (120, 98), (240, 70), (350, 44), (470, 28), (620, 20)], half=(2.2, 3.3), falls=7, gorge=[(200, 180, 150)]),
    dict(name='The Slow Ditch', pts=[(-1130, 1130), (-1050, 1190), (-960, 1230), (-880, 1290), (-850, 1400), (-910, 1520), (-960, 1640), (-920, 1790), (-960, 1990)], levels=[(0, 11), (160, 7), (360, 4.4), (600, 2.5), (800, 0.8), (930, 0)], half=(1.6, 4.2), falls=0),
    dict(name='Rootwater', pts=[(790, 1230), (660, 1230), (500, 1290), (350, 1300), (200, 1290), (40, 1240), (-130, 1230), (-240, 1190), (-342, 1200)], levels=[(0, 92), (160, 74), (320, 56), (480, 44), (640, 30), (820, 17), (1160, 9)], half=(1.5, 3.2), falls=4, calm=[(688, 1227)]),
    dict(name='Basket Burn', pts=[(1590, 1320), (1510, 1350), (1440, 1410), (1420, 1530), (1390, 1630), (1310, 1690), (1230, 1740), (1210, 1880)], levels=[(0, 116), (100, 94), (200, 74), (340, 56), (480, 24), (580, 3), (640, 0)], half=(1.6, 3.0), falls=8),
]
# Standing water: name, kind, level, middle, half its length and its width, which way it lies (degrees).
LAKES = [
    ('The Lamp', 'lake', 111, 560, 130, 122, 74, 100), ('Plunge', 'lake', 127, 50, -1120, 58, 44, 20), ('High Tarn', 'lake', 164, 930, -780, 70, 44, 60), ('Blind Eye', 'lava', 104, -800, -1020, 92, 70, 80), ('Little Eye', 'lava', 88, -960, -640, 30, 22, 20),
    ('Heron Pool', 'swamp', 4.0, -1110, 1560, 96, 50, 75), ('Long Pool', 'swamp', 3.6, -770, 1480, 70, 40, 30), ('Black Pool', 'swamp', 7.0, -930, 1130, 56, 38, 60), ('Lost Pool', 'swamp', 4.2, -300, 1700, 70, 38, 100), ('Weed Pool', 'swamp', 5.0, -1090, 1350, 60, 38, 10),
    ('Sink', 'lake', 50, 268, 1610, 60, 42, 20), ('Salt Pan', 'lake', 2.0, -1720, 1310, 64, 40, 130),
]
# Ways up on foot where there is no road: from, by, to; half their width. What they climb is made even between their ends.
RAMPS = [([(-1040, 330), (-930, 310), (-850, 205)], 7)]

# Where each country has its heart; the nearest one has the ground, by a ragged border.
CALLED = dict(f_strand='The Black Strand', f_longgrass='The Long Grass', f_bellows='The Bellows', f_underbough='Underbough', f_shoulder='The Shoulder', f_seat='The High Seat', f_teeth='The Teeth', f_fen='The Low Water', f_falls='The Deaf Valley', f_drums='Drum Country', f_steps='The Baskets', f_larder='The Larder')
COUNTRIES = ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat', 'f_teeth', 'f_fen', 'f_falls', 'f_drums', 'f_steps']
HEARTS = [
    ('f_strand', -2060, 500), ('f_strand', -1750, -350), ('f_strand', -2200, -800), ('f_strand', -1700, -900), ('f_strand', -1850, 100), ('f_strand', -1450, -400), ('f_strand', -2000, 850),
    ('f_longgrass', -1150, 500), ('f_longgrass', -1350, 100), ('f_longgrass', -700, 400), ('f_longgrass', -260, 260), ('f_longgrass', -1250, 850), ('f_longgrass', -500, 760), ('f_longgrass', -700, 60),
    ('f_bellows', -750, -560), ('f_bellows', -800, -1000), ('f_bellows', -480, -350), ('f_bellows', -420, -850), ('f_bellows', -900, -250),
    ('f_falls', 110, -960), ('f_falls', 0, -620), ('f_falls', 420, -900), ('f_falls', -20, -300),
    ('f_shoulder', 760, -480), ('f_shoulder', 800, 320), ('f_shoulder', 500, -150), ('f_shoulder', 1000, -800), ('f_shoulder', 420, 400), ('f_shoulder', 1000, 0), ('f_shoulder', 720, 600),
    ('f_underbough', 280, 1130), ('f_underbough', 0, 800), ('f_underbough', 600, 900), ('f_underbough', 200, 1600), ('f_underbough', 650, 1500), ('f_underbough', 500, 1850), ('f_underbough', 60, 1300),
    ('f_seat', 1700, -300), ('f_seat', 1400, -700), ('f_seat', 2100, -600), ('f_seat', 1450, 100), ('f_seat', 2000, 150),
    ('f_teeth', -1560, 1420), ('f_teeth', -2000, 1300), ('f_teeth', -1750, 1700), ('f_teeth', -2350, 1000),
    ('f_fen', -600, 1300), ('f_fen', -1000, 1450), ('f_fen', -350, 1550), ('f_fen', -1000, 1100), ('f_fen', -800, 1800),
    ('f_drums', 1560, 640), ('f_drums', 1300, 850), ('f_drums', 1900, 900), ('f_drums', 1600, 1050), ('f_drums', 1900, 1350),
    ('f_steps', 1230, 1480), ('f_steps', 1400, 1700), ('f_steps', 1100, 1750), ('f_steps', 1050, 1330),
]
# How much of what grows in each: biome, how much, by (as in frontlands.py; inland=(from, to): only so far from the sea). And the biome of its walls.
GROWS = dict(
    # Where everybody begins: a dark wood of firs under the mountains, with clearings of heath in it. It gives timber and leather, its rock gives ore.
    f_strand=[('conifer', 0.8, dict(sway=0.7)), ('heath', 0.68, dict(sway=-1.1)), ('steppe', 1.0, dict(patches=(0.04, 0.26))), ('seacliff', 1.5, dict(shore=(85, 25), low=(12, 26)))],
    # The plains, where the flax grows, and groves in them.
    f_longgrass=[('savanna', 0.75, dict(sway=1.1)), ('steppe', 0.35, dict(sway=-2.3)), ('broadleaf', 0.95, dict(patches=(0.06, 0.3))), ('meadow', 0.9, dict(wet=True, patches=(-0.2, 0.3)))],
    f_bellows=[('badlands', 0.6, dict(fine=1.5)), ('ashland', 0.66, dict(fine=-1.5))],
    f_underbough=[('oldgrowth', 1.3, {}), ('meadow', 0.5, dict(spots=(0.15, 0.4)))],
    f_shoulder=[('alpine', 0.8, dict(sway=0.9)), ('tundra', 0.7, dict(low=(110, 150), sway=-0.9)), ('conifer', 1.1, dict(patches=(0.05, 0.3)))],
    f_seat=[('steppe', 0.55, dict(sway=1.5)), ('stormrock', 0.45, dict(sway=-1.5, fine=0.9)), ('blight', 0.9, dict(patches=(0.12, 0.34)))],
    f_teeth=[('seacliff', 0.7, dict(sway=1.0)), ('heath', 0.6, dict(sway=-1.0)), ('beach', 0.8, dict(patches=(0.1, 0.3)))],
    f_fen=[('marsh', 1.2, {}), ('meadow', 0.7, dict(low=(6, 14)))],
    f_falls=[('conifer', 1.0, dict(sway=0.9)), ('alpine', 0.75, dict(sway=-1.0)), ('oldgrowth', 0.8, dict(patches=(0.15, 0.35), low=(110, 60)))],
    f_drums=[('savanna', 0.6, dict(sway=1.2)), ('badlands', 0.6, dict(sway=-1.2)), ('steppe', 0.5, dict(patches=(0.0, 0.3)))],
    f_steps=[('meadow', 1.0, dict(sway=0.5)), ('oldgrowth', 1.2, dict(patches=(0.05, 0.25))), ('savanna', 0.4, dict(sway=-1.0))],
)
ROCKS = dict(f_strand='seacliff', f_longgrass='badlands', f_bellows='badlands', f_underbough='seacliff', f_shoulder='scree', f_seat='stormrock', f_teeth='seacliff', f_fen='seacliff', f_falls='scree', f_drums='badlands', f_steps='seacliff')

# What stands about on open ground, strewn by rule (forms.py says what the kinds are): how many to the square kilometre, metres to anything else, height, length.
STANDS = dict(
    f_strand=[dict(free=1, kind='whaleback', many=11, least=52, high=(5, 14), long=(36, 90), slim=(0.34, 0.5), turn=None)],
    f_longgrass=[dict(kind='kopje', many=9, least=50, high=(9, 24), long=(24, 70), slim=(0.42, 0.72), turn=None), dict(kind='cuesta', many=4, least=70, high=(7, 13), long=(70, 150), slim=(0.26, 0.38), turn=(4, 40)), dict(free=1, kind='dell', many=4, least=70, high=(5, 9), long=(46, 90), slim=(0.36, 0.55), turn=None)],
    f_bellows=[dict(kind='kopje', many=10, least=46, high=(10, 26), long=(24, 64), slim=(0.42, 0.72), turn=None), dict(free=1, kind='dell', many=4, least=60, high=(5, 9), long=(40, 80), slim=(0.3, 0.5), turn=None)],
    f_underbough=[dict(kind='whaleback', many=10, least=46, high=(6, 13), long=(34, 76), slim=(0.36, 0.55), turn=None), dict(kind='dell', many=6, least=56, high=(6, 11), long=(44, 84), slim=(0.36, 0.5), turn=None)],
    f_shoulder=[dict(free=1, kind='whaleback', many=12, least=48, high=(7, 18), long=(40, 95), slim=(0.34, 0.5), turn=None), dict(free=1, kind='dell', many=4, least=64, high=(6, 11), long=(50, 96), slim=(0.36, 0.55), turn=None)],
    f_seat=[dict(free=1, kind='butte', many=5, least=64, high=(14, 34), long=(40, 84), slim=(0.42, 0.68), turn=(20, 60))],
    f_teeth=[dict(free=1, kind='tower', many=16, least=34, high=(8, 26), long=(12, 34), slim=(0.42, 0.8), turn=None)],
    f_fen=[dict(free=1, kind='whaleback', many=8, least=44, high=(3, 7), long=(26, 60), slim=(0.36, 0.55), turn=None)],
    f_falls=[dict(free=1, kind='whaleback', many=12, least=42, high=(7, 17), long=(34, 80), slim=(0.34, 0.5), turn=None)],
    f_drums=[dict(free=1, kind='butte', many=8, least=62, high=(16, 40), long=(40, 96), slim=(0.42, 0.68), turn=(20, 60)), dict(free=1, kind='dell', many=4, least=64, high=(6, 11), long=(50, 110), slim=(0.16, 0.3), turn=(70, 40))],
    f_steps=[dict(kind='cuesta', many=8, least=50, high=(6, 11), long=(50, 110), slim=(0.26, 0.38), turn=(4, 50))],
)
