import sys, time; sys.path.insert(0, '/tmp/w/figures/scripts/figures')
from human import *; import view
view.clear()
p = Person(tall=1.95, heads=7.5, muscle=.85, weight=.55, height=.55, ideal=.8, age=.62); print({k: round(float(v), 3) for k, v in p.spec.items()})
f = p.faces + p.eyes; view.put('a', p.v, f, (.62,.42,.33)); r = p.to_rest(p.v, p.w); view.put('b', r + [2, 0, 0], f, (.62,.42,.33))
h = p.at[BI['handL']]; h2 = p.rest[BI['handL']] + [2, 0, 0]
view.sheet('/tmp/w-logs/figures/out/t3.jpg', [dict(at=(0, .97, 0), yaw=20, w=420, h=560), dict(at=(2, .97, 0), yaw=20, w=420, h=560), dict(at=h, size=.36, yaw=-40, w=420, h=560), dict(at=h2-[0,.06,0], size=.36, yaw=-60, w=420, h=560), dict(at=h2-[0,.06,0], size=.36, yaw=60, w=420, h=560)])
