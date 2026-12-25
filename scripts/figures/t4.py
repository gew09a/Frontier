import sys, time; sys.path.insert(0, '/tmp/w/figures/scripts/figures')
from human import *; from armour import *; import view
t = time.time(); P = Person(tall=1.95, heads=7.5, muscle=.85, weight=.55, height=.55, ideal=.8, age=.62); T = Tailor(P); st, br = '#8a8f94', '#8d7446'
T.add(T.cuirass(st, br), T.gorget(st, br), T.pauldron(st, br), T.arms(st, br), T.gauntlet(st, br), T.fauld(st, br), T.tassets(st, br), T.legs(st, br), T.shoe(st, layer='steel', metal=1., gloss=.55, lames=4)); print('tris', sum(len(q) - 2 for p in T.pieces for q in p.f), len(T.pieces), time.time() - t)
view.clear(); view.put('a', P.v, P.faces + P.eyes, (.45,.27,.2))
for i, p in enumerate(T.pieces): view.put(f'p{i}', p.v, p.f, lin(p.c), rough=.45, metal=.75 if p.metal else 0, smooth=False)
view.sheet('/tmp/w-logs/figures/out/t4.jpg', [dict(at=(0, .97, 0), yaw=y, w=460, h=600, size=2.05) for y in (0, 35, 120, 180)])
