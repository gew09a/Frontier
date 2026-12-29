"""The lands behind the first one: drawings, and nothing but drawings. frontline.py lays them into the map, one after the other; none of them moves anything
in the lands before it. A new one is one more dict at the end of LATER (docs/FRONTLINE.md, "How to add a land"). Metres on the map, x to the east, z to the south.

id       its name in the code, the same as in shared/src/frontline/lands/
at       everything of it is moved by so much, x and z (tens of metres): so a drawing stays as it is when the land before it grows
nodes    id, x, z where its roads meet, height, which way its gate looks (0 south, 90 east), level ground as lobes (dx, dz, radius). Their order is their number, for ever
roads    pairs of ids; the first one is the gate: from a node of a land that is there. 350 to 900 m each, the gate up to 1100. Two lead to every node
via      where a road has to pass, if it would go another way by itself; paved: which of them are
begin    from here to there the ground of the land before goes over into this one's
passes   lines of (x, z, half the width) cut through the mountains; open: outline of the country itself, may reach over the coast
coast    outlines that are land besides what is land already
ground   (x, z, height): what the ground goes by, besides the nodes
masses   rock: points (x, z, half its width, height over the ground), how steep, how torn; edges, rivers: as in frontline.py; hollows: what frontline_feet.py finds
borders  rock like `masses`, between two countries or places: closed all along, open only where a road goes through; narrows: those openings, (name, from, to, the road's two ends or
         None). A land that has them gets pickets on its roads. tors, hills, doors, lakes, ramps, stands: as in farshore.py. All of these may be left out
wilds    off the roads: name: (x, z, metres of room)
marks    what one knows a node by: metres it takes, from and to how far off, which way (None: wherever it is highest)
country  its id; hearts: where it lies; grows: (biome, how much, by), rock: the biome of its walls. `by`: patches=(lo, hi) of a noise, low=(from, to) metres of height
         between which it comes in, wet: only in dips, sway: how much a noise changes it"""

LATER = [
    # Behind the High Seat: through a pass, and down into a green country by an eastern sea.
    dict(
        id='larder', at=(960, -300),
        nodes=[
            ('cutting', 750, -1080, 192, 0, [(0, 0, 38), (6, 34, 34), (-14, -34, 32)]), ('sourmill', 320, -1570, 108, 120, [(0, 0, 42), (34, -18, 38), (-30, -20, 32)]), ('tallowgreen', 935, -1535, 86, 250, [(0, 0, 42), (-10, 36, 38), (34, 10, 34)]),
            ('eelweir', 985, -1985, 25, -70, [(0, 0, 40), (32, -20, 38), (-14, -36, 32)]), ('longtable', 325, -2140, 77, 60, [(0, 0, 46), (-44, -14, 50), (-8, -48, 42), (10, 44, 40)]),
        ],
        roads=[('highseat', 'cutting'), ('cutting', 'sourmill'), ('cutting', 'tallowgreen'), ('sourmill', 'tallowgreen'), ('sourmill', 'longtable'), ('tallowgreen', 'eelweir'), ('eelweir', 'longtable')],
        via={('highseat', 'cutting'): [(685, -197), (800, -470), (775, -690)], ('cutting', 'sourmill'): [(700, -1230)], ('cutting', 'tallowgreen'): [(585, -1303), (700, -1420)], ('sourmill', 'longtable'): [(330, -1840)], ('tallowgreen', 'eelweir'): [(1040, -1760)], ('eelweir', 'longtable'): [(680, -2020)]},
        begin=((800, -420), (800, -640)),
        passes=[[(800, -500, 62), (770, -700, 54), (790, -860, 60), (766, -1000, 82), (740, -1130, 84), (690, -1240, 74), (640, -1340, 90)]],
        open=[(760, -1270), (560, -1300), (400, -1350), (150, -1390), (-60, -1480), (-190, -1700), (-150, -2000), (0, -2240), (270, -2390), (700, -2370), (1050, -2430), (1500, -2440), (1800, -1900), (1700, -1350), (1250, -1330), (1000, -1310)],
        coast=[[(1130, -900), (1230, -1180), (1400, -1420), (1330, -1640), (1480, -1860), (1390, -2120), (1240, -2300), (1050, -2560), (600, -2560), (600, -1100), (1000, -900)]],
        ground=[(800, -480, 184), (770, -640, 204), (786, -790, 212), (770, -950, 203), (750, -1080, 192), (700, -1220, 168), (640, -1330, 146), (560, -1420, 128), (400, -1400, 126), (60, -1500, 128), (320, -1570, 108), (-90, -1760, 118), (-60, -2020, 108), (60, -2200, 92), (325, -2140, 77), (520, -2280, 70), (330, -1830, 92), (560, -1560, 102), (820, -1420, 108), (935, -1535, 86), (640, -1840, 60),
                (1060, -1760, 44), (985, -1985, 25), (680, -2020, 48), (900, -2230, 34), (1180, -2200, 14), (1250, -1540, 46), (1200, -1700, 32), (1330, -1960, 10), (1160, -1380, 84), (840, -1660, 72)],
        masses=[
            ([(560, -1660, 12, 12), (640, -1650, 36, 40), (730, -1700, 40, 46), (790, -1770, 16, 16)], 2.4, 18),
            ([(660, -2440, 60, 80), (672, -2300, 50, 64), (640, -2180, 34, 40), (650, -2100, 12, 12)], 2.4, 20),
            ([(-60, -1760, 60, 70), (60, -1800, 46, 48), (150, -1860, 14, 14)], 2.4, 18),
            ([(1120, -1300, 60, 70), (1190, -1400, 44, 46), (1210, -1470, 14, 14)], 2.4, 18),
            ([(1240, -2060, 14, 12), (1290, -2130, 34, 30), (1390, -2200, 30, 26)], 2.6, 14),
        ],
        rivers=[
            dict(name='The Buttery', pts=[(-140, -1640), (-20, -1660), (90, -1700), (250, -1735), (400, -1790), (560, -1850), (720, -1870), (900, -1880), (1060, -1890), (1240, -1930), (1420, -1990), (1540, -2010)], levels=[(0, 112), (180, 101), (420, 88), (640, 68), (820, 52), (1010, 37), (1180, 24), (1370, 9), (1540, 2), (1650, 0), (1720, 0)], half=(2.2, 7.5), falls=3),
        ],
        hollows=[(1202, -1197, 26), (1077, -2464, 14), (631, -1168, 14)],
        wilds={'den_reeds': (760, -1880, 17), 'barrow': (560, -2260, 22), 'loft': (60, -1470, 20), 'rift_fields': (820, -1500, 13)},
        marks={'cutting': (9, 56, 120, 180), 'sourmill': (9, 60, 120, None), 'tallowgreen': (14, 62, 120, None), 'eelweir': (8, 60, 120, None), 'longtable': (13, 78, 130, None)},
        country='f_larder', hearts=[(250, -1600), (1000, -1520), (1010, -1980), (300, -2150), (680, -1500), (660, -1900), (700, -2250), (1300, -1700)],
        # Fat grass, reeds where it is low and wet, dark woods along the foot of the mountains.
        grows=[('meadow', 1.0, dict(sway=0.5)), ('marsh', 1.5, dict(wet=True, low=(70, 30))), ('conifer', 1.6, dict(patches=(0.02, 0.3), low=(60, 100)))], rock='scree',
    ),
]


def moved(L):
    """The drawing where it lies on the map."""
    ax, az = L.get('at', (0, 0))
    p = lambda q: (q[0] + ax, q[1] + az, *q[2:])
    ps = lambda l: [p(q) for q in l]
    out = dict(L, nodes=[(n[0], n[1] + ax, n[2] + az, *n[3:]) for n in L['nodes']], via={k: ps(v) for k, v in L.get('via', {}).items()}, begin=tuple(ps(L['begin'])), passes=[ps(l) for l in L['passes']], open=ps(L['open']), coast=[ps(l) for l in L.get('coast', [])],
               ground=ps(L['ground']), masses=[(ps(m[0]), *m[1:]) for m in L.get('masses', [])], borders=[(ps(m[0]), *m[1:]) for m in L.get('borders', [])], narrows=[(n[0], p(n[1]), p(n[2]), n[3]) for n in L.get('narrows', [])], tors=ps(L.get('tors', [])), hills=ps(L.get('hills', [])), doors={k: p(v) for k, v in L.get('doors', {}).items()},
               lakes=[(*l[:3], l[3] + ax, l[4] + az, *l[5:]) for l in L.get('lakes', [])], ramps=[(ps(r[0]), r[1]) for r in L.get('ramps', [])], edges=[dict(e, pts=ps(e['pts'])) for e in L.get('edges', [])], rivers=[dict(r, pts=ps(r['pts'])) for r in L.get('rivers', [])], hollows=ps(L.get('hollows', [])),
               wilds={k: p(v) for k, v in L['wilds'].items()}, hearts=ps(L['hearts']))
    return out


LATER = [moved(L) for L in LATER]
