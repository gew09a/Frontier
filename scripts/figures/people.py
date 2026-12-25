"""The cast. python people.py <name> [<name> ...]   name = <direction>_<who>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armour import *; import face, bake
from human import *
from cloth import *
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../packages/client/src/preview/people')

def hand_frame(P): i = BI['handR']; return P.F[i], P.at[i]
def sword(T, long=.98, wide=.052, blade='#a9adb0', hilt='#8d7a52', grip='#3a2620', guard=.21, taper=.55, fuller=True):
    """In the right hand: lies across the palm, blade forward."""
    P = T.P; F, a = hand_frame(P); x, y, z = F[:, 0], F[:, 1], F[:, 2]; c = a + x * P.palm + y * P.grip[1]; w = only('handR'); o = []
    # diamond section, flat of the blade to the side
    qs = np.r_[np.linspace(0, .86, 9), .93, .975, 1.]; v, f = [], []; n = 8
    for q in qs:
        h = wide / 2 * (1 - (1 - taper) * q) * (1 if q < .86 else np.sqrt(max(0, 1 - ((q - .86) / .14) ** 1.7)) + 1e-3); th = .0042 * (1 - .5 * q) * (1 if q < .93 else (1 - q) / .07 + .02); k = z * (.075 + long * q)
        for s, t in ((1, 0), (.62, .62), (.18, 1 if not fuller or q > .6 else .55), (-.62, .62), (-1, 0), (-.62, -.62), (-.18, -1 if not fuller or q > .6 else -.55), (.62, -.62)): v.append(c + k + y * h * s + x * th * t)
    for i in range(len(qs) - 1): f += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
    b = Piece(v, f, np.tile(w, (len(v), 1)), blade, 'steel', .72, 1., 18, 'blade', dirt=.5); nn = vnormals(b.v, b.f); b.f = [q[::-1] for q in b.f] if (nn * (b.v - (c + z * .5))).sum() < 0 else b.f; o.append(b)
    g = np.array([c + z * .068 + y * s * guard / 2 + z * (.018 * abs(s) ** 2.2) for s in np.linspace(-1, 1, 9)]); o.append(tube(g, [.0085, .0085, .008, .0085, .012, .0085, .008, .0085, .0085], w, hilt, n=6, up=x, layer='steel', gloss=.55, metal=1.)); o.append(tube([c - z * .115, c - z * .06, c, c + z * .062], [.0125, .0135, .0145, .013], w, grip, n=8, up=x, layer='leather', gloss=.25))
    pm = c - z * .135; o.append(tube([pm - x * .013, pm - x * .010, pm + x * .010, pm + x * .013], [.014, .025, .025, .014], w, hilt, n=12, up=z, layer='steel', gloss=.55, metal=1.)); T.add(o)
def shield(T, w=.50, h=.68, face_c='#6d2724', rim_c='#77797b', boss='#8d7a52', device=None, wood='#5b4632'):
    """A heater on the left forearm, curved round it."""
    P = T.P; i = BI['foreL']; F = P.F[i]; e, wr = T.j('l-elbow'), T.j('l-hand'); d = unit(wr - e); out = F[:, 0]; up = np.cross(out, d) * -1; c = e + (wr - e) * .55 + out * .075; nu, nt = 14, 12; g = np.zeros((nt + 1, nu + 1, 3)); W = only({'foreL': .6, 'twistL': .4})
    # upright once the arm is bent: its long side runs across the forearm
    lng, wid = up, d
    for a in range(nt + 1):
        q = a / nt; hw = w / 2 * (1 if q < .34 else np.sqrt(max(0, 1 - ((q - .34) / .66) ** 2.15)) + .004)
        for b in range(nu + 1): s = b / nu * 2 - 1; X = hw * s; g[a, b] = c + lng * (h * (.42 - q) + .018 * (1 - q) * (1 - s * s) * 0) + wid * X - out * (X * X * .95) + out * .04
    n = normals(g); s = np.sign((n * out).sum()); sh = plate(g, W, face_c, .012, .020, high=.005, trim=rim_c, layer='wood', gloss=.28, metal=0., name='shield', flip=s < 0); q = np.linalg.norm(sh.c - rgb(rim_c), axis=1) < .02; o = [sh]
    if device: o += device(g, n * s, W)
    bc = c + out * .043; rs = [(0, .062, .0), (.010, .060, .0), (.026, .048, 0), (.040, .026, 0), (.045, .006, 0)]; o.append(tube([bc + out * a for a, _, _ in rs], [r for _, r, _ in rs], W, boss, n=14, up=lng, layer='steel', gloss=.6, metal=1.))
    T.add(o)
def cloth_from_body(T, bones, keep, pad, sub=True):
    """A cloth cut along the skin: `keep(centre)` says which faces, `pad` how far off it."""
    b = base(); P = T.P; f = [[c[0] for c in q] for q in b.group['helper-tights']]; ce = np.array([P.v[q].mean(0) for q in f]); f = [q for q, c in zip(f, ce) if keep(c)]; v, f, _, ids = subset(P.v, f, P.w); w = nearest_weights(T, v, bones); n = vnormals(v, f); v = v + n * (pad(v) if callable(pad) else pad)[:, None] if callable(pad) else v + n * pad
    if sub: v, f, w = subdivide(v, f, w); v = relax(v, f, 2, .4)
    return v, f, w
def body_col(T): v, f, _, i = subset(T.P.v, T.P.faces); return v, f

def finish(T, name, skin='#c99a7c', hair='#4a3324', eye='#5d6f78', grip='shield', look=None, look2=None, grime=.3, mud=.5, hide=(), brow=1., dust=(.36, .30, .22), **pf):
    P = T.P; t = time.time(); pic, uv, M = face.paint(P, skin=skin, hair=hair, eyes=eye, brows=brow, grime=grime * .55, **pf); Image.fromarray(pic[..., :3]).save(f'{OUT}/{name}.png', optimize=True)
    ev, ef, ec = face.eye_colours(P, eye); e = Piece(ev, ef, np.tile(only('head'), (len(ev), 1)), ec, 'skin', .93, 0., 80, 'eyes', dirt=0); e.c = np.where(e.c <= .0031308, e.c * 12.92, 1.055 * np.maximum(e.c, 1e-9) ** (1 / 2.4) - .055); T.add(e)
    # skin that something covers closely is not drawn
    cover = [p for p in T.pieces if p.name not in ('eyes', 'hair')]; vs, fs, o = [], [], 0
    for p in cover: vs.append(p.v); fs += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    n = vnormals(P.v, P.faces); seen = np.ones(len(P.v), bool)
    if fs:
        tr = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(vs)], fs); R = bake.sphere(14)
        for i in P.body:
            if P.w[i, BI['head']] > .85: continue
            tt = unit(np.cross(n[i], [0, 1, .01])); M3 = np.c_[tt, np.cross(n[i], tt), n[i]]; seen[i] = any(tr.ray_cast(Vector(P.v[i] - n[i] * .012), Vector(d), .11)[0] is None for d in (R @ M3.T))
    hands = P.w[:, BI['handL']] + P.w[:, BI['handR']] > .5
    if getattr(T, 'gloved', False): seen &= ~hands
    F, U = [], []
    from human import base as B
    inner = set(); 
    for q, u in zip(P.faces, P.uvf):
        if any(seen[i] for i in q): F.append(q); U.append(u)
    ok = np.array([all(uv[c][0] >= 0 for c in u) and np.mean([P.w[i, BI['head']] for i in q]) > .5 for q, u in zip(F, U)]) if F else np.zeros(0, bool); uv2 = uv.copy(); uv2[:, 1] = np.where(uv[:, 1] >= 0, uv[:, 1], -1)
    # a corner is either on the head's picture or has none
    U2 = [[c if k else -1 for c in u] for u, k in zip(U, ok)]; uvx = np.concatenate([uv2, [[-1, -1]]]); U2 = [[len(uvx) - 1 if c < 0 else c for c in u] for u in U2]; onhead = np.zeros(len(P.v), bool)
    for q, k in zip(F, ok):
        if k: onhead[q] = True
    cl = np.tile(lin(rgb(skin)), (len(P.v), 1)); cl[onhead] = 1.; T.meta = dict(grip=grip, look=look or [.15, .12, 1, .95], look2=look2 or [1, 1, 1, 0])
    r = bake.bake(T, f'{OUT}/{name}', F, dict(f=U2, uv=uvx), cl, grime=grime, mud=mud, dust=dust); print(name, 'triangles', r[0], 'corners', r[1], 'pieces', len(T.pieces), f'{time.time() - t:.1f}s', flush=True)

CAST = {}
def cast(f): CAST[f.__name__] = f; return f
@cast
def A_warrior(helm=False):
    """Broad, in good plate over quilting, a surcoat of faded red."""
    P = Person(tall=1.95, heads=7.4, muscle=.88, weight=.55, height=.55, ideal=.8, age=.60, more={'chin/chin-width-incr': .5, 'chin/chin-bones-incr': .5, 'nose/nose-hump-incr': .4}); T = Tailor(P); st, br, red = '#8d9195', '#7d6640', '#6b2521'
    shirt(T, '#4a2a24', sleeve=.98, pad=.010, grow=.07, tris=2200); trousers(T, '#3a322b', end=.16, tris=1500)
    T.add(T.cuirass(st, br, neck=.95), T.gorget(st, br), T.pauldron(st, br, pad=.030, spread=1.95), T.arms(st, br), T.gauntlet(st, br), T.fauld(st, br, lames=3, a=.02, b=.52, pad=.016), T.tassets(st, br, t0=.04, t1=.36), T.legs(st, br), T.shoe(st, layer='steel', metal=1., gloss=.55, lames=4)); T.add(T.belt('#3b2a20', P.at[BI['hips']][1] + .10, w=.05, pad=.030))
    skirt(T, red, P.at[BI['hips']][1] + .08, .52, u=(-.42, .42), flare=1.05, pleats=7, amp=.006, nu=30, tris=700, pad=.05, trim='#8b7347', trimw=.02, more=[p for p in T.pieces if p.name in ('fauld', 'tasset', 'cuisse')])
    cape(T, red, length=1.22, more=[p for p in T.pieces if p.name in ('back', 'pauldron')], tris=1600)
    sword(T); shield(T, face_c=red)
    if helm: helmet(T, st, br)
    else: hair(T, '#3c2b20', 'short')
    beard(T, '#3f2d21', length=.026, n=220)
    finish(T, 'A_warrior' + ('_helm' if helm else ''), hair='#3c2b20', skin='#bd8f70', stubble=.8, years=.3, scars=[(-.052, .035, -.030, -.012, .0011)])
if __name__ == '__main__':
    for n in sys.argv[1:]: CAST[n.replace('_helm', '')](**({'helm': True} if n.endswith('_helm') else {}))
