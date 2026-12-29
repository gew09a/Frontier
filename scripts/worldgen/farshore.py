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
LINKS = [
    ('threshold', 'gullstair'), ('threshold', 'redmeadow'), ('threshold', 'saltteeth'), ('gullstair', 'redmeadow'), ('gullstair', 'bellows'), ('redmeadow', 'saltteeth'), ('redmeadow', 'longbridge'), ('redmeadow', 'tanpits'),
    ('saltteeth', 'tanpits'), ('bellows', 'deafwater'), ('bellows', 'longbridge'), ('deafwater', 'windgate'), ('longbridge', 'coldlantern'), ('longbridge', 'tanpits'), ('longbridge', 'underbough'), ('tanpits', 'underbough'),
    ('underbough', 'coldlantern'), ('underbough', 'stepfield'), ('windgate', 'coldlantern'), ('windgate', 'highseat'), ('coldlantern', 'highseat'), ('coldlantern', 'drumfield'), ('stepfield', 'drumfield'), ('drumfield', 'highseat'),
]
VIA = {
    ('threshold', 'gullstair'): [(-1820, 60), (-1800, -110)], ('threshold', 'redmeadow'): [(-1590, 490)], ('threshold', 'saltteeth'): [(-2100, 1000)], ('gullstair', 'redmeadow'): [(-1380, 60)], ('gullstair', 'bellows'): [(-1125, -515)],
    ('redmeadow', 'saltteeth'): [(-1330, 1080)], ('redmeadow', 'longbridge'): [(-640, 480)], ('redmeadow', 'tanpits'): [(-900, 940)], ('saltteeth', 'tanpits'): [(-1050, 1290)], ('bellows', 'deafwater'): [(-300, -770)],
    ('bellows', 'longbridge'): [(-430, -120)], ('deafwater', 'windgate'): [(460, -860)], ('longbridge', 'coldlantern'): [(200, 260), (470, 330)], ('longbridge', 'tanpits'): [(-480, 760)], ('longbridge', 'underbough'): [(20, 560)],
    ('tanpits', 'underbough'): [(-120, 1130)], ('underbough', 'coldlantern'): [(580, 760)], ('underbough', 'stepfield'): [(880, 1340)], ('windgate', 'coldlantern'): [(560, 0)], ('windgate', 'highseat'): [(1170, -455)],
    ('coldlantern', 'highseat'): [(1205, 185)], ('coldlantern', 'drumfield'): [(1240, 480)], ('stepfield', 'drumfield'): [(1490, 1180)], ('drumfield', 'highseat'): [(1720, 360)],
}
PAVED = {('windgate', 'highseat'), ('coldlantern', 'highseat'), ('drumfield', 'highseat'), ('coldlantern', 'drumfield')}

# Bays between heads of rock in the west, a river's mouth and a fen in the south, a cove nobody sees from above, and walls into the sea in the east.
COAST = [
    (-2500, -3000), (-2700, -2300), (-2560, -1750), (-2660, -1300), (-2480, -1000), (-2590, -720), (-2400, -560), (-2330, -340), (-2130, -240), (-2170, -70), (-2430, 40), (-2410, 220), (-2240, 330), (-2180, 520), (-2230, 730), (-2400, 850), (-2440, 1010),
    (-2210, 1090), (-2050, 1230), (-1990, 1400), (-2090, 1560), (-1960, 1740), (-1720, 1790), (-1540, 1900), (-1310, 1820), (-1180, 1950), (-980, 1870), (-840, 1960), (-770, 1790), (-640, 1700), (-500, 1790), (-400, 1960), (-180, 2050), (60, 1960), (260, 2070),
    (520, 1980), (760, 2090), (980, 1990), (1070, 1830), (1190, 1760), (1330, 1850), (1480, 2010), (1720, 1960), (1900, 1760), (2070, 1500), (2040, 1260), (2210, 1020), (2170, 760), (2340, 480), (2280, 180), (2430, -100), (2380, -420), (2510, -750), (2400, -1100), (2300, -1500),
    (1700, -1800), (1400, -2950), (0, -3060), (-1500, -2950),
]
# Stacks off the coast: middle, and how large.
ISLES = [(-2650, -480, 34), (-2560, -330, 22), (-2470, -170, 30), (-2600, 110, 26), (-2530, 260, 18), (-2590, 930, 30), (-2560, 1120, 20), (-2300, 1310, 26), (-2240, 1480, 40), (-2200, 1650, 24), (-2060, 1900, 32), (-1830, 1960, 20), (-1640, 2060, 28), (1000, 2160, 24), (1420, 2140, 30), (2200, 1420, 34), (2360, 900, 26), (2480, 330, 34), (2560, -300, 28)]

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
    'den_grass': (-760, 420, 18), 'den_shoulder': (1000, -150, 18), 'den_cliff': (-2250, -560, 17), 'den_salt': (-1960, 1560, 17), 'den_slag': (-930, -330, 18), 'den_fen': (-880, 1530, 17), 'den_bough': (-60, 900, 18), 'den_hollow': (380, 1640, 20), 'den_falls': (330, -1080, 18),
    'den_drums': (1880, 960, 20), 'den_steps': (1480, 1620, 17), 'den_seat': (2080, -620, 20),
    'cave_sea': (-2280, 210, 12), 'cave_anvil': (-860, 100, 12), 'cave_slag': (-540, -1010, 12), 'cave_falls': (190, -1160, 12), 'cave_roots': (560, 1140, 12), 'cave_gorge': (360, 40, 12), 'cave_steps': (1040, 1700, 12), 'cave_drums': (1180, 860, 12),
    'ruin': (520, 880, 22), 'ruin_strand': (-1960, -780, 22), 'ruin_grass': (-1400, 800, 22), 'ruin_fen': (-1180, 1620, 20), 'ruin_shoulder': (960, -700, 22), 'ruin_drums': (1900, 560, 22),
    'rift_strand': (-1780, 780, 15), 'rift_grass': (-900, 720, 15), 'rift_bough': (0, 1420, 15), 'rift_salt': (-1420, 1230, 15), 'rift_fen': (-280, 1560, 15), 'rift_slag': (-460, -780, 15), 'rift_shoulder': (520, 560, 15), 'rift_steps': (1080, 1400, 15),
    'cache': (-1020, -1010, 10), 'cache_teeth': (-2320, 980, 10), 'cache_anvil': (-1060, 160, 10), 'cache_falls': (420, -640, 10),
}

# Hills off the roads on which some of theirs sit and look: x, z, whose they are.
HILLS = [(-1420, -260, 'gullstair'), (-760, 40, 'longbridge'), (960, 60, 'coldlantern'), (1360, 980, 'drumfield')]

# What one knows a place by from the next one: metres it takes up, how far from where the roads meet, and which way from there (0 south, 90 east; None: wherever it stands highest).
MARKS = {
    'gullstair': (8, 84, 150, 165), 'redmeadow': (14, 132, 210, None), 'bellows': (9, 114, 190, 50), 'underbough': (30, 146, 240, 10), 'longbridge': (7, 124, 200, 70), 'windgate': (13, 92, 170, 150), 'coldlantern': (8, 126, 200, 40), 'highseat': (17, 226, 330, 90),
    'saltteeth': (10, 86, 170, None), 'tanpits': (9, 114, 190, None), 'drumfield': (14, 142, 230, None), 'stepfield': (10, 130, 210, None), 'deafwater': (9, 86, 170, None),
}
HOLLOWS = []

# Rock: points (x, z, half its width, how high its crest stands over the ground beside it), how steep its walls are, how torn its outline.
MASSES = [
    # Between the heath and the smoking ground, with one throat in it.
    ([(-1180, -1380, 130, 130), (-1160, -1120, 104, 104), (-1200, -900, 84, 92), (-1175, -710, 60, 68), (-1130, -620, 22, 32)], 2.4, 24),
    ([(-1115, -415, 22, 30), (-1085, -300, 58, 62), (-1010, -180, 66, 72), (-960, -40, 50, 50), (-990, 60, 18, 20)], 2.4, 22),
    # The rim of the old crater, open to the south.
    ([(-690, -840, 16, 22), (-610, -930, 34, 44), (-590, -1050, 48, 66), (-690, -1190, 58, 76), (-850, -1220, 60, 76), (-985, -1130, 48, 62), (-1000, -985, 36, 46), (-935, -870, 14, 20)], 2.6, 20),
    # Between the smoke and the valley of the falls.
    ([(-330, -1390, 130, 140), (-300, -1130, 96, 120), (-330, -970, 66, 92), (-310, -855, 20, 34)], 2.6, 24),
    ([(-285, -690, 20, 32), (-245, -560, 56, 76), (-185, -420, 60, 92), (-150, -290, 42, 62), (-165, -200, 14, 20)], 2.6, 22),
    # The canyon of the Rust.
    ([(-570, -330, 14, 18), (-605, -210, 38, 46), (-560, -80, 42, 48), (-520, 30, 28, 32), (-500, 100, 12, 14)], 2.5, 18),
    # The Anvil in the grass, and its two small brothers.
    ([(-960, 230, 40, 40), (-880, 210, 58, 56), (-790, 190, 60, 58), (-710, 230, 34, 40)], 2.8, 16),
    ([(-1370, 380, 14, 16), (-1320, 330, 30, 34), (-1270, 290, 14, 18)], 2.6, 14), ([(-560, 620, 12, 14), (-600, 700, 32, 36), (-650, 780, 14, 16)], 2.6, 14),
    # Heads of rock at the western sea.
    ([(-2480, 40, 50, 30), (-2360, 90, 44, 36), (-2260, 130, 22, 24)], 2.6, 16), ([(-2460, 980, 46, 26), (-2330, 1010, 34, 28), (-2230, 1020, 16, 16)], 2.6, 14),
    ([(-2600, -720, 50, 40), (-2440, -760, 44, 48), (-2300, -700, 24, 30)], 2.4, 16), ([(-1680, -780, 14, 18), (-1600, -720, 34, 40), (-1500, -700, 38, 44), (-1420, -740, 16, 20)], 2.4, 18), ([(-2020, -960, 16, 20), (-1960, -1040, 44, 52), (-1980, -1180, 60, 70), (-1960, -1380, 80, 90)], 2.4, 20),
    # Between the deaf valley and the shoulder.
    ([(400, -745, 18, 40), (380, -640, 50, 92), (330, -520, 58, 112), (300, -390, 50, 98), (330, -290, 16, 40)], 2.6, 22),
    ([(640, -1390, 120, 150), (660, -1160, 90, 130), (690, -1000, 56, 100), (700, -900, 18, 40)], 2.6, 22),
    # The broken tooth between the two places of the shoulder.
    ([(640, -210, 18, 40), (710, -120, 54, 112), (820, -50, 60, 124), (880, 40, 40, 84), (890, 110, 14, 28)], 2.8, 22),
    ([(520, 520, 12, 18), (600, 590, 34, 48), (700, 640, 36, 50), (780, 600, 14, 20)], 2.6, 16), ([(1020, 470, 14, 24), (960, 560, 38, 60), (930, 680, 44, 72), (960, 800, 44, 76), (930, 890, 16, 28)], 2.6, 18),
    # The wall of the high seat: an upper gate, a lower gate, a war gate.
    ([(1150, -1330, 130, 160), (1170, -1040, 92, 146), (1180, -830, 70, 134), (1175, -660, 50, 112), (1165, -565, 18, 52)], 2.8, 24),
    ([(1175, -350, 18, 52), (1200, -240, 56, 134), (1230, -110, 64, 152), (1205, 20, 52, 134), (1190, 105, 18, 52)], 2.8, 22),
    ([(1225, 262, 18, 48), (1290, 350, 44, 92), (1400, 400, 48, 104), (1540, 385, 40, 84), (1645, 365, 14, 32)], 2.8, 20), ([(1800, 350, 16, 38), (1900, 335, 46, 92), (2060, 350, 56, 104), (2290, 300, 70, 96)], 2.8, 20),
    ([(1960, -1000, 70, 90), (2040, -880, 60, 90), (2160, -800, 50, 80), (2230, -720, 16, 30)], 2.8, 20), ([(2020, -180, 14, 30), (2090, -100, 40, 64), (2180, -20, 46, 70), (2300, 60, 50, 60)], 2.8, 18),
    # The rim of the drum country.
    ([(1235, 580, 14, 30), (1175, 660, 46, 80), (1110, 770, 54, 92), (1050, 890, 46, 82), (1030, 970, 16, 32)], 2.8, 20), ([(1680, 900, 14, 24), (1740, 980, 40, 60), (1760, 1090, 44, 64), (1720, 1190, 16, 26)], 3.0, 18),
    # In the great forest.
    ([(400, 640, 14, 24), (450, 720, 38, 60), (420, 830, 34, 56), (450, 900, 12, 16)], 2.6, 16), ([(80, 1370, 14, 16), (140, 1450, 40, 48), (110, 1580, 46, 56), (170, 1710, 38, 42), (165, 1790, 12, 14)], 2.5, 18),
    ([(560, 1290, 14, 22), (600, 1380, 42, 58), (560, 1500, 50, 64), (620, 1630, 40, 52), (610, 1710, 14, 16)], 2.6, 18), ([(-40, 640, 12, 16), (30, 700, 32, 40), (60, 800, 14, 18)], 2.5, 14), ([(620, 1060, 12, 18), (690, 1110, 34, 50), (740, 1200, 14, 20)], 2.6, 14),
    # Round the valley of the steps, which nobody sees from outside.
    ([(790, 910, 18, 42), (865, 1030, 58, 102), (900, 1160, 62, 114), (880, 1275, 20, 54)], 2.8, 20), ([(885, 1415, 18, 46), (930, 1540, 54, 92), (920, 1700, 58, 92), (940, 1870, 56, 76), (960, 2030, 50, 56)], 2.8, 20),
    # Low backs of rock in the fen and among the salt.
    ([(-1800, 1240, 12, 12), (-1740, 1200, 28, 24), (-1660, 1210, 12, 12)], 2.6, 12), ([(-1760, 1500, 10, 10), (-1720, 1560, 24, 22), (-1660, 1600, 10, 12)], 2.6, 12), ([(-240, 1360, 12, 12), (-190, 1430, 28, 28), (-170, 1520, 12, 12)], 2.5, 12),
]
# Steps in the land: behind such a line it lies higher, in front of it there is a wall, and at both ends it dies out. The high ground is on the left of whoever goes along it.
EDGES = [
    # The stair of the gulls.
    dict(pts=[(-2260, 90), (-2100, 110), (-1980, 50), (-1870, 80)], high=17, ends=(60, 34), back=180), dict(pts=[(-1770, 70), (-1670, 40), (-1590, -40)], high=15, ends=(30, 60), back=160),
    dict(pts=[(-2220, -110), (-2080, -80), (-1960, -140), (-1850, -110)], high=16, ends=(60, 34), back=170), dict(pts=[(-1750, -120), (-1620, -90), (-1480, -170)], high=14, ends=(34, 60), back=170),
    # Red bluffs between the strand and the grass.
    dict(pts=[(-1640, 110), (-1670, 230), (-1650, 340), (-1610, 430)], high=16, ends=(50, 26), back=180), dict(pts=[(-1590, 560), (-1630, 700), (-1560, 850), (-1450, 960), (-1380, 1010)], high=16, ends=(26, 40), back=200),
    dict(pts=[(-1270, 1060), (-1150, 1050), (-1040, 990), (-960, 970)], high=12, ends=(40, 40), back=180), dict(pts=[(-830, 960), (-720, 930), (-600, 960), (-520, 900)], high=11, ends=(40, 40), back=180),
    # The foot of the shoulder.
    dict(pts=[(120, -420), (100, -300), (150, -180), (130, -60), (170, 90)], high=26, ends=(50, 40), back=200), dict(pts=[(220, 360), (250, 470), (200, 600), (240, 700)], high=22, ends=(40, 60), back=200),
    # Down into the valley of the steps, and its terraces.
    dict(pts=[(1010, 1190), (1150, 1210), (1300, 1160), (1430, 1200)], high=34, ends=(60, 30), back=180), dict(pts=[(1560, 1250), (1650, 1350), (1660, 1490), (1600, 1640), (1570, 1760)], high=34, ends=(40, 60), back=180),
    dict(pts=[(1060, 1640), (1160, 1660), (1260, 1640), (1330, 1600)], high=13, ends=(30, 30), back=120),
    # Red tables in the east.
    dict(pts=[(1380, 860), (1500, 900), (1610, 860)], high=14, ends=(50, 50), back=150), dict(pts=[(1960, 700), (1930, 820), (1980, 930)], high=14, ends=(50, 50), back=150),
    # Before the town.
    dict(pts=[(1330, 60), (1440, 90), (1560, 80)], high=14, ends=(50, 40), back=150),
]
# The land goes on to the north, and nobody goes there: the mountains begin three hundred metres this side of the line.
NORTH = [(-2700, -1500), (-2100, -1520), (-1500, -1400), (-1100, -1420), (-700, -1560), (-300, -1520), (100, -1600), (500, -1520), (900, -1420), (1200, -1400), (1600, -1300), (1900, -1300), (2200, -1340), (2600, -1500)]

# name, points (x, z), level at the head and at the mouth, half its width there and here.
RIVERS = [
    dict(name='The Long Water', pts=[(70, -1340), (75, -1240), (50, -1130), (-30, -1020), (-55, -900), (-40, -760), (0, -620), (-20, -470), (10, -330), (-30, -190), (-20, -60), (-80, 60), (-110, 180), (-105, 300), (-130, 430), (-230, 540), (-270, 680), (-340, 820), (-310, 960), (-370, 1080), (-340, 1200), (-400, 1330), (-380, 1450), (-470, 1560), (-600, 1630), (-690, 1750), (-770, 1890), (-800, 2060)],
         levels=[(0, 232), (90, 224), (130, 134), (330, 127), (480, 123), (640, 112), (800, 94), (980, 72), (1150, 52), (1330, 32), (1480, 21), (1800, 16), (2200, 10), (2700, 4.5), (3200, 1.5), (3500, 0)], half=(3.4, 13), falls=9),
    dict(name='The Rust', pts=[(-500, -930), (-520, -800), (-560, -680), (-555, -540), (-510, -400), (-440, -270), (-390, -160), (-340, -40), (-250, 30), (-160, 70), (-88, 70)], levels=[(0, 122), (200, 102), (380, 80), (560, 60), (760, 42), (900, 32), (1100, 27)], half=(1.7, 3.8), falls=6),
    dict(name='Doorwater', pts=[(-1160, 130), (-1300, 190), (-1450, 300), (-1560, 420), (-1680, 520), (-1800, 650), (-1950, 710), (-2090, 740), (-2300, 770)], levels=[(0, 42), (160, 34), (420, 26), (620, 15), (800, 8), (1000, 3), (1200, 0)], half=(1.4, 3.2), falls=0),
    dict(name='The Wick', pts=[(470, 150), (360, 200), (250, 190), (150, 160), (40, 190), (-50, 240), (-106, 270)], levels=[(0, 111), (120, 98), (240, 70), (350, 44), (470, 28), (620, 20)], half=(2.2, 3.3), falls=7),
    dict(name='The Slow Ditch', pts=[(-1190, 960), (-1110, 1100), (-1000, 1190), (-880, 1260), (-850, 1390), (-930, 1500), (-1010, 1640), (-1000, 1780), (-1060, 1960)], levels=[(0, 18), (200, 9), (420, 5), (700, 2.5), (950, 0.8), (1100, 0)], half=(1.6, 4.2), falls=0),
    dict(name='Rootwater', pts=[(790, 1230), (660, 1230), (500, 1290), (350, 1300), (200, 1290), (40, 1240), (-130, 1230), (-240, 1190), (-342, 1200)], levels=[(0, 92), (160, 74), (320, 56), (480, 44), (640, 30), (820, 17), (1160, 9)], half=(1.5, 3.2), falls=4),
    dict(name='Basket Burn', pts=[(1640, 1210), (1540, 1290), (1450, 1390), (1420, 1520), (1390, 1640), (1300, 1710), (1230, 1780), (1220, 1900)], levels=[(0, 136), (120, 100), (240, 74), (400, 56), (560, 24), (700, 3), (760, 0)], half=(1.6, 3.0), falls=8),
]
# Standing water: name, kind, level, middle, half its length and its width, which way it lies (degrees).
LAKES = [
    ('The Lamp', 'lake', 111, 560, 130, 122, 74, 100), ('Plunge', 'lake', 127, 50, -1120, 58, 44, 20), ('High Tarn', 'lake', 164, 930, -780, 70, 44, 60), ('Blind Eye', 'lava', 104, -800, -1020, 92, 70, 80), ('Little Eye', 'lava', 88, -960, -640, 30, 22, 20),
    ('Heron Pool', 'swamp', 4.0, -1180, 1500, 110, 56, 75), ('Long Pool', 'swamp', 3.6, -740, 1500, 96, 46, 30), ('Black Pool', 'swamp', 7.0, -900, 1130, 62, 40, 60), ('Lost Pool', 'swamp', 4.2, -330, 1650, 80, 44, 100), ('Weed Pool', 'swamp', 5.0, -1250, 1330, 60, 38, 10),
    ('Sink', 'lake', 48, 330, 1500, 60, 42, 40), ('Salt Pan', 'lake', 2.0, -1780, 1400, 70, 46, 150),
]
# Ways up on foot where there is no road: from, by, to; half their width. What they climb is made even between their ends.
RAMPS = [([(-1090, 250), (-1000, 270), (-930, 215)], 7), ([(1390, 780), (1430, 880), (1500, 950)], 8), ([(-2140, 60), (-2170, -20), (-2150, -150)], 6)]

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
    f_strand=[('heath', 0.55, dict(sway=1.6)), ('steppe', 0.45, dict(sway=-1.5)), ('seacliff', 1.5, dict(shore=(85, 25), low=(12, 26)))],
    f_longgrass=[('savanna', 0.75, dict(sway=1.1)), ('steppe', 0.35, dict(sway=-2.3)), ('meadow', 0.9, dict(wet=True, patches=(-0.2, 0.3)))],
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
