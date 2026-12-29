"""All drawings of the second world as one: the Far Shore (farshore.py) and the lands behind it (frontlands.py), in the order in which one comes to them. What is laid
for a later land moves nothing in those before it."""
import farshore as S
from frontlands import LATER

ALL = [dict(id='shore', nodes=S.NODES, roads=S.LINKS, via=S.VIA, paved=S.PAVED, wilds=S.WILDS, marks=S.MARKS, masses=S.MASSES, edges=S.EDGES, rivers=S.RIVERS, hollows=S.HOLLOWS), *LATER]
NODES, LINKS, VIA, PAVED, MARKS, MASSES, EDGES, RIVERS, HOLLOWS, LANDS, WILDS_OF = [], [], {}, set(), {}, [], [], [], [], {}, {}
for L in ALL:
    NODES += L['nodes']
    LINKS += L['roads']
    LANDS[L['id']], WILDS_OF[L['id']] = [n[0] for n in L['nodes']], L['wilds']
    VIA.update(L.get('via', {}))
    PAVED |= set(L.get('paved', []))
    MARKS.update(L['marks'])
    MASSES += L.get('masses', [])
    EDGES += L.get('edges', [])
    RIVERS += L.get('rivers', [])
    HOLLOWS += L.get('hollows', [])
FIRST = len(S.NODES)
COUNTRIES = [*S.COUNTRIES, *(L['country'] for L in LATER)]
HEARTS = [*S.HEARTS, *((L['country'], x, z) for L in LATER for x, z in L['hearts'])]
GROWS = {**S.GROWS, **{L['country']: L['grows'] for L in LATER}}
ROCKS = {**S.ROCKS, **{L['country']: L['rock'] for L in LATER}}
PLACE, LAND_OF = {n[0]: n for n in NODES}, {id_: l for l, ids in LANDS.items() for id_ in ids}
GATES = [l for l in LINKS if LAND_OF[l[0]] != LAND_OF[l[1]]]
ALL_WILDS = {k: v for l in WILDS_OF.values() for k, v in l.items()}
HOME = NODES[0]
# How far out the level ground of a place reaches.
ROOM = {n[0]: max((l[0] ** 2 + l[1] ** 2) ** 0.5 + l[2] for l in n[5]) for n in NODES}
# Of each place so many outer camps.
CAMPS = {n[0]: 0 if n is HOME else 2 if LAND_OF[n[0]] == 'shore' and S.SIZE_OF[n[0]] == 'post' or n[0] in [b for _a, b in GATES] else 3 for n in NODES}
assert set(PLACE) == set(MARKS) | {HOME[0]}
