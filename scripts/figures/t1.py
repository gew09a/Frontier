import sys; sys.path.insert(0, '/tmp/w/figures/scripts/figures')
from human import *
b = base()
print(len(b.v), len(b.vt), {g: len(f) for g, f in b.group.items() if not g.startswith('joint')})
for h in (0.5, 0.7):
    v = shape(muscle=0.75, height=h); j = joints(v)
    body = sorted({c[0] for f in b.group['body'] for c in f}); y = v[body][:, 1]
    print('height', y.min(), y.max()); 
    for k in ('l-shoulder','l-elbow','l-hand','l-upper-leg','l-knee','l-ankle','neck','head','head-2','pelvis','l-clavicle','l-hand-2','l-hand-3','l-finger-3-1','l-eye','mouth','jaw', 'ground', 'l-foot-1','l-foot-2'): print(k, j[k].round(2))
print(len(b.skel['bones']), {n: x['parent'] for n, x in b.skel['bones'].items() if 'finger' not in n and 'toe' not in n})
