import sys, time; sys.path.insert(0, '/tmp/w/figures/scripts/figures')
from human import *; import view
b = base(); t = time.time()
R = [dict(muscle=.8, weight=.55, height=.55, ideal=.8, age=.62), dict(sex=0, muscle=.4, weight=.5, height=.5, ideal=.6, age=.55), dict(muscle=.35, weight=.4, height=.45, age=.95, ideal=.3)]
view.clear(); x = 0
for k, r in enumerate(R):
    v = shape(**r); used = [f for g in ('body','helper-l-eye','helper-r-eye') for f in b.group[g]]
    y0 = v[[c[0] for f in b.group['body'] for c in f]][:,1].min(); v = (v - [0, y0, 0]) * 0.1; print(v[[c[0] for f in b.group['body'] for c in f]][:,1].max())
    view.put(f'b{k}', v + [x, 0, 0], [[c[0] for c in f] for f in used], (.62,.42,.33)); x += 1.7
view.sheet('/tmp/w-logs/figures/out/t2.jpg', [dict(at=(1.7*k, .9, 0), size=2.1, yaw=25, w=360, h=560) for k in range(3)] + [dict(at=(1.7*k, h, .05), size=.36, yaw=30, w=360, h=400+160) for k, h in ((0,1.72),(1,1.6),(2,1.58))], 6)
print(time.time() - t)
