"""The cast. python people.py <name> [<name> ...]   name = <direction>_<who>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armour import *; import face, bake
from human import *
from cloth import *
from PIL import Image
OUT = os.environ.get("FIG_OUT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../packages/client/src/preview/people")

def hand_frame(P): i = BI['handR']; return P.F[i], P.at[i]
def sword(T, long=.98, wide=.052, blade='#a9adb0', hilt='#8d7a52', grip='#3a2620', guard=.21, taper=.55, fuller=True, thick=1., roll=0.):
    """In the right hand: lies across the palm, blade forward."""
    P = T.P; F, a = hand_frame(P); x, y, z = F[:, 0], F[:, 1], F[:, 2]; c = a + x * P.palm + y * P.grip[1]; x, y = x * np.cos(roll) + y * np.sin(roll), y * np.cos(roll) - x * np.sin(roll); w = only('handR'); o = []
    # diamond section, flat of the blade to the side
    qs = np.r_[np.linspace(0, .86, 9), .93, .975, 1.]; v, f = [], []; n = 8
    for q in qs:
        h = wide / 2 * (1 - (1 - taper) * q) * (1 if q < .86 else np.sqrt(max(0, 1 - ((q - .86) / .14) ** 1.7)) + 1e-3); th = .0042 * thick * (1 - .5 * q) * (1 if q < .93 else (1 - q) / .07 + .02); k = z * (.075 + long * q)
        for s, t in ((1, 0), (.62, .62), (.18, 1 if not fuller or q > .6 else .55), (-.62, .62), (-1, 0), (-.62, -.62), (-.18, -1 if not fuller or q > .6 else -.55), (.62, -.62)): v.append(c + k + y * h * s + x * th * t)
    for i in range(len(qs) - 1): f += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
    b = Piece(v, f, np.tile(w, (len(v), 1)), blade, 'steel', .72, 1., 18, 'blade', dirt=.5); nn = vnormals(b.v, b.f); b.f = [q[::-1] for q in b.f] if (nn * (b.v - (c + z * .5))).sum() < 0 else b.f; o.append(b)
    g = np.array([c + z * .068 + y * s * guard / 2 + z * (.018 * abs(s) ** 2.2) for s in np.linspace(-1, 1, 9)]); o.append(tube(g, np.array([.0095, .0085, .008, .0085, .012, .0085, .008, .0085, .0095]) * thick, w, hilt, n=6, up=x, layer='steel', gloss=.55, metal=1.)); o.append(tube([c - z * .115, c - z * .06, c, c + z * .062], [.0125, .0135, .0145, .013], w, grip, n=8, up=x, layer='leather', gloss=.25))
    pm = c - z * .135; o.append(tube([pm - x * .013, pm - x * .010, pm + x * .010, pm + x * .013], np.array([.014, .025, .025, .014]) * (1 + .4 * (thick - 1)), w, hilt, n=12, up=z, layer='steel', gloss=.55, metal=1.)); T.add(o)
def pale(tint):
    """One upright band of paint down the middle of a shield."""
    def on(g, n, W):
        k = g.shape[1] // 2; q = g[1:-1, k - 2:k + 3] + n[1:-1, k - 2:k + 3] * .0022; o = plate(q, W, tint, .001, 0, layer='linen', gloss=.3, name='pale'); return [o]
    return on
def shield(T, w=.50, h=.68, face_c='#6d2724', rim_c='#77797b', boss='#8d7a52', device=None, wood='#5b4632', rim=.020, thick=.012, gap=.080):
    """A heater on the left forearm, curved round it."""
    P = T.P; i = BI['foreL']; F = P.F[i]; e, wr = T.j('l-elbow'), T.j('l-hand'); d = unit(wr - e); out = F[:, 0]; up = np.cross(out, d) * -1; c = e + (wr - e) * .55 + out * gap; nu, nt = 14, 12; g = np.zeros((nt + 1, nu + 1, 3)); W = only({'foreL': .6, 'twistL': .4})
    # upright once the arm is bent: its long side runs across the forearm
    lng, wid = up, d
    for a in range(nt + 1):
        q = a / nt; hw = w / 2 * (1 if q < .34 else np.sqrt(max(0, 1 - ((q - .34) / .66) ** 2.15)) + .004)
        for b in range(nu + 1): s = b / nu * 2 - 1; X = hw * s; g[a, b] = c + lng * (h * (.42 - q) + .018 * (1 - q) * (1 - s * s) * 0) + wid * X - out * (X * X * .95) + out * .04
    n = normals(g); s = np.sign((n * out).sum()); sh = plate(g, W, face_c, thick, rim, high=rim * .28, trim=rim_c, trimmat=('steel', .45, 1.), layer='linen', gloss=.3, metal=0., name='shield'); inner = plate((g - n * s * (thick + .0015))[:, ::-1], W, wood, .001, 0, layer='wood', gloss=.15, metal=0., name='shieldback', flip=True); q = np.linalg.norm(sh.c - rgb(rim_c), axis=1) < .02; o = [sh, inner]
    if device: o += device(g, n * s, W)
    bc = c + out * .043; bk = w / .50; rs = [(a * bk, b * bk, 0) for a, b in ((0, .070), (.008, .070), (.010, .056), (.026, .046), (.040, .025), (.045, .006))]; o.append(tube([bc + out * a for a, _, _ in rs], [r for _, r, _ in rs], W, boss, n=14, up=lng, layer='steel', gloss=.6, metal=1.))
    T.add(o)
def cloth_from_body(T, bones, keep, pad, sub=True):
    """A cloth cut along the skin: `keep(centre)` says which faces, `pad` how far off it."""
    b = base(); P = T.P; f = [[c[0] for c in q] for q in b.group['helper-tights']]; ce = np.array([P.v[q].mean(0) for q in f]); f = [q for q, c in zip(f, ce) if keep(c)]; v, f, _, ids = subset(P.v, f, P.w); w = nearest_weights(T, v, bones); n = vnormals(v, f); v = v + n * (pad(v) if callable(pad) else pad)[:, None] if callable(pad) else v + n * pad
    if sub: v, f, w = subdivide(v, f, w); v = relax(v, f, 2, .4)
    return v, f, w
def body_col(T): v, f, _, i = subset(T.P.v, T.P.faces); return v, f

def finish(T, name, folk=None, skin='#dba188', near_skin=6500, grip='shield', look=None, look2=None, grime=.2, mud=.3, dust=(.36, .30, .22), **pf):
    """With a modelled head (T.head): the body gives its neck and what is bare; everything else comes as pieces."""
    P, H = T.P, T.head; t = time.time(); H.paint(f'{OUT}/{name}.png', skin=skin, **pf); from cloth import tuck; tuck(T); T.add(H.skin(), H.ears(skin)); cover = [p for p in T.pieces if p.name not in ('eyes', 'hair', 'beard', 'face', 'ear')]; vs, fs, o = [], [], 0
    for p in cover: vs.append(p.v); fs += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    n = vnormals(P.v, P.faces); seen = np.ones(len(P.v), bool)
    if fs:
        tr = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(vs)], fs); R = bake.sphere(14)
        for i in P.body: tt = unit(np.cross(n[i], [.02, 1, .01])); M3 = np.c_[tt, np.cross(n[i], tt), n[i]]; seen[i] = any(tr.ray_cast(Vector(P.v[i] - n[i] * .012), Vector(d), .11)[0] is None for d in (R @ M3.T))
    if getattr(T, 'gloved', False): seen &= ~(P.w[:, BI['handL']] + P.w[:, BI['handR']] > .5)
    _, tt = face.polar(P.v, H.world(H.c)); hd = P.w[:, BI['head']] > .3; F = [q for q in P.faces if any(seen[i] for i in q) and not (hd[q].all() and tt[q].min() > H.t[0] + .030)]
    # blood shows where bone or a joint lies near the skin
    c = np.tile(lin(rgb(skin)), (len(P.v), 1)); J = P.J; red = np.zeros(len(P.v))
    for j, wd in (('elbow', .055), ('knee', .070), ('finger-3-1', .050), ('finger-3-3', .045), ('foot-2', .070), ('ankle', .05)):
        for s_ in 'lr': red = np.maximum(red, np.exp(-(np.linalg.norm(P.v - J[f'{s_}-{j}'], axis=1) / wd) ** 2))
    c *= 1 + (np.array([1.04, .82, .80]) - 1) * (red * .8)[:, None]; T.meta = dict(grip=grip, look=look or [.22, 0, 1., 1.], look2=look2 or [1.02, .8, 0., 1.], **(dict(folk=folk) if folk is not None else {}))
    r = bake.bake(T, f'{OUT}/{name}', F, dict(f=[[0] * len(q) for q in F], uv=np.array([[-1., -1.]])), c, grime=grime, mud=mud, dust=dust, near_skin=near_skin); print(name, 'triangles', r[0], 'corners', r[1], 'pieces', len(T.pieces), f'{time.time() - t:.1f}s', flush=True)
def finish_old(T, name, folk=None, skin='#c99a7c', hair='#4a3324', eye='#5d6f78', grip='shield', look=None, look2=None, grime=.3, mud=.5, hide=(), brow=1., dust=(.36, .30, .22), **pf):
    P = T.P; t = time.time(); tuck(T); pic, uv, M = face.paint(P, skin=skin, hair=hair, eyes=eye, brows=brow, grime=grime * .55, **pf); Image.fromarray(pic[..., :3]).save(f'{OUT}/{name}.png', optimize=True)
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
    u_, t_ = face.polar(P.v, face.skull(P)); haired = any(p.name in ('hair', 'helmet', 'headcloth', 'hat') for p in T.pieces); hd = P.w[:, BI['head']] > .85
    # what the hair covers, and what lies inside the mouth, is nobody's to see
    if haired: seen &= ~(hd & (t_ > face.hairline(u_) + .07))
    own = BVHTree.FromPolygons([tuple(x) for x in P.v], [tuple(q) for q in P.faces]); Rr = bake.sphere(10)
    for i in P.body:
        if hd[i] and seen[i]: tt = unit(np.cross(n[i], [.1, 1, .2])); M3 = np.c_[tt, np.cross(n[i], tt), n[i]]; seen[i] = any(own.ray_cast(Vector(P.v[i] + n[i] * .0008), Vector(d), .05)[0] is None for d in (Rr @ M3.T))
    F, U = [], []
    from human import base as B
    inner = set(); 
    for q, u in zip(P.faces, P.uvf):
        if any(seen[i] for i in q): F.append(q); U.append(u)
    ok = np.array([all(uv[c][0] >= 0 for c in u) and np.mean([P.w[i, BI['head']] for i in q]) > .5 for q, u in zip(F, U)]) if F else np.zeros(0, bool); uv2 = uv.copy(); uv2[:, 1] = np.where(uv[:, 1] >= 0, uv[:, 1], -1)
    # a corner is either on the head's picture or has none
    U2 = [[c if k else -1 for c in u] for u, k in zip(U, ok)]; uvx = np.concatenate([uv2, [[-1, -1]]]); U2 = [[len(uvx) - 1 if c < 0 else c for c in u] for u in U2]; cl = lin(rgb(skin)) * np.array([1.02, .95, .92])
    T.meta = dict(grip=grip, look=look or [.15, .12, 1, .95], look2=look2 or [1, 1, 1, 0], **(dict(folk=folk) if folk is not None else {}))
    r = bake.bake(T, f'{OUT}/{name}', F, dict(f=U2, uv=uvx), cl, grime=grime, mud=mud, dust=dust); print(name, 'triangles', r[0], 'corners', r[1], 'pieces', len(T.pieces), f'{time.time() - t:.1f}s', flush=True)

from head import *
CAST = {}
def cast(f): CAST[f.__name__] = f; return f
RED, STEEL, BRASS, LEATHER = '#7d1f1e', '#838a93', '#86683a', '#5e3d20'
def strong(**k):
    """Heroic, but a body: what the anatomy has, more of it."""
    m = {'armslegs/%-lowerarm-muscle-incr': .8, 'armslegs/%-lowerarm-scale-horiz-incr': .5, 'armslegs/%-lowerarm-scale-depth-incr': .5, 'armslegs/%-upperarm-muscle-incr': .5, 'armslegs/%-upperarm-shoulder-muscle-incr': .5, 'torso/torso-muscle-dorsi-incr': .5, 'neck/neck-scale-horiz-incr': 1., 'neck/neck-scale-depth-incr': .8, 'measure/measure-neck-circ-incr': .5, 'chin/chin-width-incr': .6, 'chin/chin-bones-incr': .6, 'chin/chin-prominent-incr': .4, 'head/head-square': .4, 'armslegs/%-lowerleg-muscle-incr': .5, 'armslegs/%-foot-scale-incr': .5}; m.update(k); return m
@cast
def A_warrior(helm=False):
    """Red and steel: broad plate with brass rims, a heavy cloak, a tabard between the thighs."""
    P = Person(tall=1.98, heads=6.62, hands=1.20, broad=.045, deep=.12, muscle=.95, weight=.58, height=.5, ideal=.8, age=.60, more=strong()); T = Tailor(P, solid=.007); h = P.at[BI['hips']][1]; st, br, red = STEEL, BRASS, RED
    shirt(T, '#4a2622', sleeve=.70, pad=.012, grow=.07, tris=1800); trousers(T, '#41322b', end=.22, tris=1500, pad=.014)
    m = shirt(T, '#7f858c', sleeve=.44, pad=.024, grow=.02, layer='mail', gloss=.5, tris=1500, name='mail'); m.metal = .85
    m = skirt(T, '#7f858c', h + .10, h - .26, flare=1.10, pleats=7, amp=.004, layer='mail', gloss=.5, tris=900, pad=.026, name='mailskirt'); m.metal = .85
    T.add(T.cuirass(st, br, neck=1.0, pad=.036, keel=.022, waist=.006, rim=.018, thick=.008), T.gorget(st, br, pad=.034, lames=2, high=.50, rim=.012, flare=.040, thick=.006), T.pauldron(st, br, lames=3, pad=.056, size=1.25, rim=.018, spread=1.9, top=-.06, end=.62, flare=.018, ridge=.012, thick=.007, rims=True))
    T.add(T.tube_plate('elbow', .18, .82, {'armL': .55, 'foreL': .45}, st, br, .022, .012, u=(.72, 4.0), nu=16, nt=8, extra=lambda u, t, p, q: .016 * np.sin(q * np.pi) + .022 * np.exp(-((u - 3.0) / .5) ** 2) * np.sin(q * np.pi) + .030 * np.exp(-((u - 1.45) / .42) ** 2) * np.sin(q * np.pi) ** 1.5, name='couter'))
    T.add(T.gauntlet(st, br, cuff=.044, up=.26, big=1.35, rim=.013)); T.add(T.fauld(st, br, lames=2, a=-.02, b=.40, pad=.030, thick=.006, rim=.013, flare=.022, dip=.03)); T.add(T.tassets(st, br, t0=.06, t1=.40, u=(.05, 1.75), pad=.052, rim=.015, ridge=.016, point=.06))
    T.add(T.tube_plate('leg', .42, .86, 'legL', st, br, .022, .013, u=(-1.35, 2.1), nu=18, nt=6, extra=lambda u, t, p, q: .008 * np.exp(-(u / .16) ** 2), name='cuisse'))
    T.add(T.tube_plate('knee', .16, .84, {'legL': .5, 'shinL': .5}, st, br, .024, .013, u=(-1.5, 1.9), nu=18, nt=9, extra=lambda u, t, p, q: .018 * np.sin(q * np.pi) + .020 * np.exp(-(u / .5) ** 2) * np.sin(q * np.pi) + .008 * np.exp(-(u / .13) ** 2) + .026 * np.exp(-((u - 1.4) / .4) ** 2) * np.sin(q * np.pi) ** 1.5, name='poleyn'))
    T.add(T.tube_plate('shin', .12, .86, 'shinL', st, br, .020, .014, nu=20, nt=9, extra=lambda u, t, p, q: .012 * np.exp(-(((u + np.pi) % (2 * np.pi) - np.pi) / .15) ** 2) + .014 * sm(q, .3, 0) + .010 * sm(q, .7, 1), name='greave')); T.add(T.shoe(st, pad=.014, toe=.010, solid=.028, wide=1.06, layer='steel', metal=1., gloss=.55, lames=3))
    skirt(T, red, h + .08, .44, u=(-.44, .44), flare=1.05, pleats=6, amp=.010, nu=30, nt=16, tris=4000, pad=.066, trim=br, trimw=.030, more=by(T, 'fauld', 'mailskirt'), thick=.007, name='tabard')
    T.add(T.belt(LEATHER, h + .105, w=.078, pad=.046, thick=.009, metal=br, tail=0, buckle=1.15)); cape(T, red, length=1.36, width=.60, folds=4.2, amp=.052, flare=1.62, wrap=1.25, more=by(T, 'back', 'gorget'), thick=.009, back=.05, tris=2800)
    for sx in (-1, 1): p = T.round('trunk').at(np.array([sx * .62]), np.array([.93]), .050)[0]; T.add(tube([p, p + [0, .002, .010], p + [0, .003, .016]], [.030, .030, .012], only('chest'), br, n=12, up=[0, 1, 0], layer='steel', gloss=.6, metal=1.))
    sword(T, long=1.02, wide=.082, blade='#9ea6ae', hilt=br, grip='#4a2a1c', guard=.25, thick=2.1, roll=.55); shield(T, w=.60, h=.80, face_c=red, rim_c=st, boss=br, device=pale('#c2ae80'), rim=.034, thick=.020, gap=.150)
    if helm: helmet(T, st, br, pad=.030, rim=.014, comb=.026)
    else: hair(T, '#5a3420', 'short', big=1.45, thick=1.35)
    if not helm: beard(T, '#5a3420', length=.016)
    finish_old(T, 'A_warrior' + ('_helm' if helm else ''), hair='#4f2e1d', skin='#c98f6b', eye='#4f7390', stubble=.7, years=.35, look=[.45, .30, 1., 1.06], look2=[1.05, .9, 1.1, 0], grime=.50, mud=.45, scars=[(-.052, .035, -.030, -.012, .0013)])
def by(T, *names): return [p for p in T.pieces if p.name in names]
@cast
def B_warrior(helm=False):
    """A soldier of forty: mail over quilted linen, a wool surcoat gone brown, little plate, boots that have walked."""
    P = Person(tall=1.92, heads=7.35, muscle=.80, weight=.52, height=.5, ideal=.75, age=.66, hands=1.10, more={'head/head-square': .4, 'nose/nose-hump-incr': .6, 'nose/nose-scale-horiz-incr': .3, 'eyes/%-eye-bag-incr': .4}); T = Tailor(P); h = P.at[BI['hips']][1]; st = '#7f8386'
    shirt(T, '#8a7a5e', sleeve=.97, pad=.010, grow=.10, tris=2400); trousers(T, '#4b4336', end=.26, tris=1700, grow=.12)
    m = shirt(T, '#74777a', sleeve=.47, pad=.018, grow=.03, layer='mail', gloss=.5, tris=1700, name='mail'); m.metal = .85
    m = skirt(T, '#74777a', h + .10, .74, flare=1.10, pleats=8, amp=.004, layer='mail', gloss=.5, tris=1000, pad=.022, name='mailskirt', mass=.8); m.metal = .85
    shirt(T, '#7d3a29', sleeve=.13, pad=.028, grow=.07, layer='wool', tris=1700, name='surcoat', open_=.06)
    skirt(T, '#7d3a29', h + .11, .60, flare=1.22, pleats=10, amp=.014, tris=2000, pad=.034, more=by(T, 'mailskirt'), trim='#5a2a1f', trimw=.02)
    T.add(T.belt('#33251b', h + .105, w=.046, pad=.050, tail=.24)); T.add(T.gorget(st, None, pad=.014, lames=2, rim=.004, gloss=.5)); T.add(T.pauldron(st, None, lames=3, pad=.036, spread=1.45, rim=.005, end=.40, flare=.006, size=.9, gloss=.5))
    T.add(T.tube_plate('fore', .20, .88, lambda g: T.fore_w(g), '#4a3425', None, .016, 0, layer='leather', gloss=.35, metal=0., name='bracer')); T.add(T.glove('#4b3829'))
    T.add(T.shoe('#3d2d21', pad=.008), T.shaft('#3d2d21', top=.14, cuff=.09, cuffpaint='#4d3a2a'))
    P0 = P.F[BI['hips']]; T.add(T.pouch([-.150, h + .02, .125], (.09, .10, .04), np.c_[unit(np.array([.8, 0, .6])), [0, 1, 0], unit(np.array([-.6, 0, .8]))], only({'hips': .8, 'legR': .2}), '#5a422d'))
    cape(T, '#4d4a3f', length=1.05, more=by(T, 'surcoat', 'pauldron'), width=.60)
    sword(T, blade='#9a9d9f', hilt='#6d6a62', grip='#3f3024', long=.90); shield(T, face_c='#7a3324', rim_c='#6a6965', boss='#8a8880', w=.48, h=.64, device=pale('#b9a77e'))
    if helm: helmet(T, st, None, kind='kettle', coif='#74777a', comb=.008)
    else: hair(T, '#5b4a38', 'short'); 
    beard(T, '#5a4836', length=.016)
    finish_old(T, 'B_warrior' + ('_helm' if helm else ''), hair='#55442f', skin='#b98a6b', eye='#5a6a5e', stubble=.9, years=.7, look=[.30, .10, 1., 1.], look2=[1., .9, 1., 0], grime=.38, mud=.75)
@cast
def C_warrior(helm=False):
    """Long, lean and used up: blackened plate with rust in it, rags, a face with nothing to spare."""
    P = Person(tall=1.98, heads=8.2, muscle=.62, weight=.14, height=.6, ideal=.7, age=.70, more={'cheek/%-cheek-volume-decr': 1., 'cheek/%-cheek-bones-incr': .8, 'cheek/%-cheek-inner-decr': .6, 'chin/chin-height-incr': .5, 'head/head-fat-decr': .8, 'eyes/%-eye-push1-in': .6, 'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .3}); T = Tailor(P); h = P.at[BI['hips']][1]; st, br, rag = '#54534f', '#4c3a2b', '#2f2a29'
    shirt(T, '#2b2624', sleeve=.98, pad=.008, grow=.08, tris=1800); trousers(T, '#29251f', end=.18, tris=1400)
    T.add(T.cuirass(st, br, neck=.96, pad=.018, keel=.030, waist=.006, flutes=9, rim=.008), T.gorget(st, br, high=.85, lames=3, pad=.012, flare=.030, rim=.006), T.pauldron(st, br, lames=5, pad=.026, spread=1.75, ridge=.022, end=.62, flare=.020, rim=.005, crest=.030), T.arms(st, br, wing=.045, rim=.005), T.gauntlet(st, br, cuff=.050), T.fauld(st, br, lames=4, a=.02, b=.60, pad=.012, rim=.005, dip=.09, flare=.018), T.tassets(st, br, t0=.05, t1=.46, u=(-.5, 1.1), point=.10, ridge=.016, rim=.005), T.legs(st, br, keel=.013, wing=.040, rim=.005), T.shoe(st, layer='steel', metal=1., gloss=.4, lames=5, point=.035))
    for p in T.pieces:
        if p.layer == 'steel': p.gloss = .42; r = np.clip(face.value_noise(p.v, 26, 4) * .8 + face.value_noise(p.v, 90, 6) * .5 - .05, 0, 1)[:, None]; p.c = p.c * (1 - r * .75) + rgb('#6a3d22') * r * .75
    T.add(T.belt('#2a1f18', h + .09, w=.04, pad=.030, metal='#5a4c38', tilt=-.02)); skirt(T, rag, h + .08, .22, flare=1.25, pleats=9, amp=.012, tris=2000, pad=.030, ragged=.26, more=by(T, 'cuisse'), u=(1.25, 2 * np.pi - 1.25), nu=80); skirt(T, '#4a2320', h + .08, .40, u=(-.34, .34), flare=1.0, amp=.005, nu=26, tris=600, name='tabard', pad=.055, ragged=.14, more=by(T, 'fauld', 'tasset'))
    cape(T, rag, length=1.42, ragged=.34, more=by(T, 'back', 'pauldron'), width=.62)
    sword(T, blade='#77787a', hilt='#4b4238', grip='#241a16', long=1.04, wide=.046, guard=.25); shield(T, face_c='#3a2422', rim_c='#4b4a47', boss='#54524e', w=.44, h=.78)
    if helm: helmet(T, st, br, kind='barbute', comb=.024, rim=.005, gloss=.42)
    else: hair(T, '#241d1b', 'long')
    finish_old(T, 'C_warrior' + ('_helm' if helm else ''), hair='#241d1b', skin='#a98975', eye='#7d8c92', stubble=.75, years=.75, look=[.5, .12, 1.1, .72], look2=[1.12, 1.2, .8, 0], grime=.62, mud=.8, red=.6, lips=.6, scars=[(.012, .050, .034, -.034, .0013)], dust=(.20, .15, .11))
def grip_at(T, side='R'):
    """Middle of what a hand holds, and its axes: x across the palm, y up the arm, z along the shaft."""
    P = T.P; i = BI['hand' + side]; F, a = P.F[i], P.at[i]; return a + F[:, 0] * P.palm * (1 if side == 'R' else -1) + F[:, 1] * P.grip[1], F
def on(c, F, pts): return np.asarray(c) + np.asarray(pts, float) @ F.T
def staff(T, wood='#6b4a30', gold=BRASS, gem='#5fb4e8', low=.80, high=.92):
    c, F = grip_at(T); w = only('handR'); z = np.linspace(-low, high, 12); wob = .010; T.add(tube(on(c, F, [[wob * np.sin(q * 5), wob * np.cos(q * 4) - wob, q] for q in z]), np.interp(z, [-low, 0, high], [.015, .019, .021]), w, wood, n=8, up=F[:, 0], layer='wood', gloss=.3))
    k = dict(layer='steel', gloss=.6, metal=1.); T.add(tube(on(c, F, [[0, 0, -low - .03], [0, 0, -low + .07]]), .021, w, gold, n=8, up=F[:, 0], **k)); T.add(tube(on(c, F, [[0, 0, high - .10], [0, 0, high - .06], [0, 0, high - .02], [0, 0, high + .02]]), [.024, .032, .026, .036], w, gold, n=10, up=F[:, 0], **k))
    # four arms hold a cut stone
    for q in range(4): a = q * np.pi / 2 + .4; d = np.array([np.cos(a), np.sin(a), 0]); T.add(tube(on(c, F, [d * r + [0, 0, high + h] for r, h in ((.024, .0), (.060, .05), (.074, .12), (.058, .19), (.030, .235), (.052, .275))]), [.012, .012, .0105, .009, .0075, .002], w, gold, n=6, up=d @ F.T, flat=.7, **k))
    v = [[0, 0, high + .035]] + [[.036 * np.cos(q), .036 * np.sin(q), high + .10] for q in np.arange(6) * np.pi / 3] + [[.036 * np.cos(q), .036 * np.sin(q), high + .15] for q in np.arange(6) * np.pi / 3] + [[0, 0, high + .215]]; f = [[0, 1 + (i + 1) % 6, 1 + i] for i in range(6)] + [[1 + i, 1 + (i + 1) % 6, 7 + (i + 1) % 6, 7 + i] for i in range(6)] + [[7 + i, 7 + (i + 1) % 6, 13] for i in range(6)]
    g = Piece(on(c, F, v), f, np.tile(w, (14, 1)), gem, 'skin', .95, 0., 20, 'gem', dirt=0); n = vnormals(g.v, g.f); g.f = [q[::-1] for q in g.f] if (n * (g.v - g.v.mean(0))).sum() < 0 else g.f; T.add(g)
def bow(T, wood='#7a5230', wrap=LEATHER):
    c, F = grip_at(T, 'L'); w = only('handL'); path = [[0, -.015, .0], [0, -.045, .16], [0, -.062, .34], [0, -.020, .56], [0, .075, .75], [0, .150, .88], [0, .135, .96], [0, .100, 1.0]]; r = [.019, .021, .020, .017, .0135, .011, .010, .005]
    for s_ in (-1, 1): T.add(tube(on(c, F, [[x, y, z * s_] for x, y, z in path]), r, w, wood, n=8, up=F[:, 0], flat=.72, layer='wood', gloss=.35)); T.add(tube(on(c, F, [[0, .128, s_ * .92], [0, .150, s_ * .885]]), .016, w, wrap, n=7, up=F[:, 0], layer='leather', gloss=.3))
    T.add(tube(on(c, F, [[0, -.02, -.085], [0, -.012, 0], [0, -.02, .085]]), [.022, .025, .022], w, wrap, n=8, up=F[:, 0], layer='leather', gloss=.3)); T.add(tube(on(c, F, [[0, .128, -.925], [0, .128, .925]]), .0022, w, '#cdbf9e', n=4, up=F[:, 0], layer='linen'))
def baldric(T, paint, high=0., pad=.02, w=.05, metal=BRASS, more=()):
    """A strap from one shoulder to the other hip."""
    R = T.round('trunk'); u = np.linspace(0, 2 * np.pi, 41); t = .57 + .38 * np.cos(u - high); p = R.at(u, t, pad); p = relax_line(p, 3); n = unit(p - np.array([0, 1, 0]) * p[:, 1:2] - [0, 0, -.005]); W = T.torso_w(p); return T.add(ribbon(p, w, n, W, paint, thick=.006, layer='leather', gloss=.35, name='strap'))
def quiver(T, paint=LEATHER, feather='#c9c0a8'):
    P = T.P; c = P.at[BI['chest']]; W = only('chest'); a = np.array([-.17, P.J['l-shoulder'][1] + .06, -.235]); b = np.array([.13, P.at[BI['spine']][1] - .06, -.225]); d = unit(b - a); T.add(tube([a, a + (b - a) * .08, a + (b - a) * .5, b, b + d * .02], [.056, .053, .050, .044, .030], W, paint, n=10, up=[0, 0, 1], flat=.8, layer='leather', gloss=.35)); T.add(tube([a + d * .015, a + d * .055], [.0595, .0585], W, BRASS, n=10, up=[0, 0, 1], flat=.8, layer='steel', gloss=.55, metal=1.))
    rng = np.random.default_rng(2); s_ = unit(np.cross(d, [0, 0, 1.])); q = np.cross(s_, d)
    for i in range(8): o = s_ * rng.uniform(-.034, .034) + q * rng.uniform(-.024, .024); e = a + o - d * rng.uniform(.10, .17); T.add(tube([a + o, e], .0032, W, '#a5814f', n=5, up=[0, 0, 1], layer='wood')); [T.add(ribbon([e + d * .005, e + d * .035, e + d * .075], .030, np.cos(k) * s_ + np.sin(k) * q, W, feather if i % 3 else RED, thick=.0015, taper=[.3, 1., .5], layer='linen')) for k in (0, 1.57)]
def book(T, at, F, w, cover='#5a2030'):
    T.add(box(at, (.105, .145, .040), F, w, cover, bev=.15, layer='leather', gloss=.4)); T.add(box(at + F[:, 0] * .006, (.108, .130, .028), F, w, '#d6c8a2', bev=.05, layer='linen')); [T.add(box(at + F[:, 1] * y + F[:, 2] * .0, (.112, .012, .044), F, w, BRASS, bev=.2, layer='steel', gloss=.55, metal=1.)) for y in (-.045, .045)]
def potlid(T, paint):
    """A cooking pot upside down, a little crooked: straight sides, flat bottom, a lip, one ear left."""
    B = T.round('head'); c = B.c + [0, .058, -.012]; W = only('head'); k = dict(layer='steel', gloss=.38, metal=1.); nu = 30; a = np.linspace(0, 2 * np.pi, nu, endpoint=False); dent = 1 + .035 * np.sin(a * 2 + .4) + .02 * np.sin(a * 5); tilt = turn([1, 0, .4], -.10); rows = [(.150, -.020), (.146, -.012), (.134, -.006), (.136, .05), (.133, .095), (.118, .122), (.090, .131)]; g = np.array([[c + tilt @ np.array([np.sin(q) * r * d_ * .93, y, np.cos(q) * r * d_]) for q, d_ in zip(a, dent)] for r, y in rows]); T.add(plate(g, W, paint, .006, .010, closed=True, name='helmet', **k), dome_cap(g, W, paint, k))
    e = np.linspace(0, np.pi, 7); T.add(tube([c + tilt @ np.array([.134 + .030 * np.sin(q), .045 + .030 * np.cos(q), 0]) for q in e], .008, W, paint, n=6, up=[0, 0, 1], **k)); [T.add(rivet(c + tilt @ np.array([np.sin(q) * .131, .012, np.cos(q) * .139]), np.array([np.sin(q), 0, np.cos(q)]), W, paint, k)) for q in np.arange(8) * np.pi / 4]
def hipF(a): return np.c_[[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]

BLUE, GOLD, GREEN = '#24386b', '#93723a', '#38512f'
@cast
def A_mage():
    """Deep blue and gold: a long coat open over a pale gown, a stiff mantle, wide sleeves, a book, a staff with a cut stone."""
    P = Person(tall=1.93, heads=7.0, hands=1.12, broad=.018, muscle=.55, weight=.48, height=.5, ideal=.7, age=.78, more={'neck/neck-scale-horiz-incr': .2, 'chin/chin-prominent-incr': .4, 'nose/nose-hump-incr': .5, 'cheek/%-cheek-bones-incr': .5, 'chin/chin-height-incr': .3}); T = Tailor(P, solid=.005); h = P.at[BI['hips']][1]
    shirt(T, '#c9bfa6', sleeve=.99, pad=.010, grow=.06, tris=1600); shirt(T, BLUE, sleeve=.90, wide=.052, pad=.024, frames=0, layer='wool', tris=2600, name='surcoat', trim=GOLD, trimr=.011)
    skirt(T, '#b9b096', h + .10, .055, flare=1.45, pleats=9, amp=.014, pad=.020, tris=1500, layer='linen', legs=.85, name='robe'); skirt(T, BLUE, h + .11, .085, u=(.30, 2 * np.pi - .30), flare=1.62, pleats=7, amp=.026, pad=.038, tris=2400, legs=.85, trim=GOLD, trimw=.055, thick=.007, name='skirt', nu=100, nt=26)
    T.add(T.shoe('#4a3324', pad=.010, solid=.020)); T.add(T.belt(LEATHER, h + .105, w=.070, pad=.056, thick=.008, metal=GOLD, tail=0, buckle=1.1)); skirt(T, '#8f2f2a', h + .07, .50, u=(-.17, .17), flare=1.0, pleats=4, amp=.004, nu=10, nt=14, tris=4000, pad=.072, trim=GOLD, trimw=.022, thick=.005, name='tabard')
    cape(T, BLUE, length=.36, width=.60, wrap=2.62, folds=7, amp=.010, flare=1.25, thick=.008, trim=GOLD, trimw=.030, more=by(T, 'surcoat'), tris=2200, name='mantle'); T.add(T.gorget(GOLD, None, pad=.020, lames=1, high=.42, rim=.010, flare=.030, thick=.006)); hood_down(T, '#1f3368', size=1.05)
    F = hipF(1.15); book(T, np.array([.262, h - .06, .085]), F, only({'hips': .6, 'legL': .4})); T.add(T.pouch(np.array([-.235, h - .01, .11]), (.10, .12, .055), hipF(-1.0), only({'hips': .7, 'legR': .3}), LEATHER, '#7f5533'))
    staff(T); hair(T, '#8d8a86', 'swept', big=1.35, thick=1.3); beard(T, '#96938e', length=.040); finish_old(T, 'A_mage', grip='staff', hair='#85827d', skin='#c4906f', eye='#4f86ad', stubble=.6, years=.8, look=[.45, .30, 1., 1.06], look2=[1.05, .9, 1.1, 0], grime=.14, mud=.30)
@cast
def A_ranger():
    """Forest green and brown: hooded short cloak, leather over wool, high boots, quiver and a long bow. A woman of thirty, strong in the shoulders."""
    P = Person(tall=1.86, heads=6.95, hands=1.14, broad=.018, sex=0, muscle=.80, weight=.44, height=.5, ideal=.85, age=.55, more={'armslegs/%-lowerarm-muscle-incr': .5, 'armslegs/%-lowerleg-muscle-incr': .4, 'chin/chin-width-incr': .3, 'cheek/%-cheek-bones-incr': .6, 'neck/neck-scale-horiz-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3}); T = Tailor(P, solid=.006); h = P.at[BI['hips']][1]; hide = '#74492a'
    shirt(T, GREEN, sleeve=.80, pad=.014, grow=.09, layer='wool', tris=2200); trousers(T, '#574534', end=.42, tris=1500, pad=.010, grow=.06)
    T.add(T.cuirass(hide, '#54331d', neck=.88, pad=.022, keel=.006, rim=.014, thick=.007, gloss=.35)); [setattr(p, 'layer', 'leather') or setattr(p, 'metal', 0.) for p in by(T, 'breast', 'back')]
    skirt(T, hide, h + .10, h - .20, flare=1.25, pleats=6, amp=.006, pad=.030, layer='leather', gloss=.35, tris=1200, trim='#54331d', trimw=.022, thick=.007, name='skirt'); skirt(T, GREEN, h + .09, h - .30, flare=1.30, pleats=8, amp=.012, pad=.016, tris=1200, name='robe', thick=.006)
    T.add(T.belt('#4d2f1b', h + .115, w=.062, pad=.046, thick=.008, metal=BRASS, tail=.20, buckle=1.0)); T.add(T.tube_plate('fore', .16, .92, lambda g: T.fore_w(g), hide, '#54331d', .014, .012, layer='leather', gloss=.4, metal=0., name='bracer')); [T.add(T.tube_plate('fore', q, q + .10, lambda g: T.fore_w(g), '#4d2f1b', None, .022, 0, nt=1, layer='leather', gloss=.4, metal=0., name='strap')) for q in (.30, .62)]
    T.add(T.glove('#5e3d25')); T.add(T.pauldron(hide, '#54331d', lames=2, pad=.034, size=1., rim=.012, spread=1.6, end=.44, thick=.007, rims=True, gloss=.35)); [setattr(p, 'layer', 'leather') or setattr(p, 'metal', 0.) for p in by(T, 'pauldron')]
    T.add(T.shoe('#5a3a22', pad=.012, solid=.022), T.shaft('#5a3a22', top=.02, pad=.014, folds=.005)); T.add(T.tube_plate('knee', .10, .52, {'legL': .6, 'shinL': .4}, '#6d4729', None, .020, 0, nu=22, nt=4, extra=lambda u, t, p, q: .012 * (1 - q), layer='leather', gloss=.3, metal=0., name='bootcuff'))
    baldric(T, '#4d2f1b', high=-.75, pad=.030); cape(T, '#35502d', length=.92, width=.56, folds=4.5, amp=.036, flare=1.4, thick=.008, back=.045, more=by(T, 'back', 'pauldron'), tris=2200); hood_down(T, '#35502d', size=1.25); quiver(T); bow(T)
    T.add(T.pouch(np.array([-.205, h + .0, .11]), (.10, .11, .055), hipF(-1.0), only({'hips': .7, 'legR': .3}), hide, '#8a5c37'))
    hair(T, '#7a3f22', 'tied', big=1.3, thick=1.2); finish_old(T, 'A_ranger', grip='bow', hair='#6a361e', skin='#cf9873', eye='#5b7a4c', brow=.75, years=.12, lips=1., look=[.45, .30, 1., 1.06], look2=[1.05, .9, 1.1, 0], grime=.18, mud=.35)
@cast
def A_townswoman():
    """Kirtle, rolled sleeves, apron, a kerchief: forty, used to carrying."""
    P = Person(tall=1.76, heads=6.85, hands=1.12, broad=.010, sex=0, muscle=.62, weight=.62, height=.45, ideal=.55, age=.66, more={'neck/neck-scale-horiz-incr': .2, 'armslegs/%-lowerarm-muscle-incr': .3}); T = Tailor(P, solid=.005); h = P.at[BI['hips']][1]; W1 = '#7c3f45'
    shirt(T, '#d9ceb4', sleeve=.60, pad=.018, grow=.12, tris=1900); shirt(T, W1, sleeve=.20, pad=.024, grow=.05, layer='wool', tris=1600, name='surcoat', open_=.075); skirt(T, W1, h + .13, .075, flare=1.62, pleats=8, amp=.026, pad=.026, tris=2300, legs=.85, thick=.007, name='skirt', trim='#5c2c33', trimw=.05)
    skirt(T, '#d3c8ac', h + .12, .34, u=(-.92, .92), flare=1.35, pleats=5, amp=.012, pad=.050, nu=40, nt=20, tris=4000, legs=.85, layer='linen', thick=.005, name='apron'); T.add(T.belt('#d3c8ac', h + .125, w=.040, pad=.052, thick=.005, metal='#d3c8ac', tail=0, buckle=.01)); T.add(T.belt(LEATHER, h + .095, w=.030, pad=.058, thick=.006, metal=BRASS, tail=.16, buckle=1.))
    cape(T, '#55606a', length=.30, width=.50, wrap=2.35, folds=6, amp=.010, flare=1.15, thick=.007, more=by(T, 'surcoat'), tris=1600, name='shawl'); T.add(T.shoe('#4a3324', pad=.010, solid=.018)); T.add(T.pouch(np.array([.215, h - .03, .10]), (.09, .10, .05), hipF(1.0), only({'hips': .6, 'legL': .4}), LEATHER, '#7f5533'))
    hair(T, '#6b4a30', 'short', big=1.3); headcloth(T, '#d9ceb4', pad=.024); finish_old(T, 'A_townswoman', folk=dict(relax=dict(rx=-.20, ry=-.02, rz=.30, rp=-.2, rh=.9, re=.25, lx=.20, ly=-.02, lz=.32, lh=-.9, lp=-.2, le=.25, spRx=.03)), hair='#5d3f28', skin='#cd9774', eye='#6d5a3e', brow=.8, years=.42, look=[.45, .30, 1., 1.02], look2=[1.05, .9, 1., 0], grime=.16, mud=.3)
@cast
def A_farmer():
    """Seventy, bent, with hands that have held a spade all his life."""
    P = Person(tall=1.80, heads=6.8, hands=1.26, broad=.022, muscle=.50, weight=.46, height=.45, ideal=.35, age=.96, more={'armslegs/%-lowerarm-muscle-incr': .6, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-volume-incr': .4, 'ears/%-ear-scale-incr': .5}); T = Tailor(P, solid=.005); h = P.at[BI['hips']][1]
    shirt(T, '#c4b48f', sleeve=.72, pad=.020, grow=.13, tris=2200); trousers(T, '#5b5142', end=.26, tris=1700, pad=.020, grow=.14); shirt(T, '#74583a', sleeve=.10, pad=.032, grow=.05, layer='leather', gloss=.25, tris=1500, name='surcoat', open_=.13); skirt(T, '#74583a', h + .10, h - .20, u=(.16, 2 * np.pi - .16), flare=1.28, pleats=5, amp=.010, pad=.032, layer='leather', gloss=.25, tris=1200, thick=.007, name='skirt'); skirt(T, '#c4b48f', h + .10, h - .26, flare=1.25, pleats=9, amp=.012, pad=.020, layer='linen', tris=1100, name='robe')
    T.add(T.belt('#4d3421', h + .105, w=.052, pad=.046, thick=.007, metal='#8a8478', tail=.20)); T.add(T.shoe('#4d3726', pad=.014, solid=.024), T.shaft('#4d3726', top=.42, pad=.016, folds=.006)); T.add(T.tube_plate('shin', .40, .52, 'shinL', '#6a4e36', None, .024, 0, nu=20, nt=2, layer='leather', gloss=.3, metal=0., name='bootcuff'))
    cape(T, '#6d6a54', length=.26, width=.52, wrap=2.5, folds=6, amp=.008, flare=1.15, thick=.007, more=by(T, 'surcoat'), tris=1400, name='shawl')
    c, F = grip_at(T); z = np.linspace(-.80, .86, 9); T.add(tube(on(c, F, [[.004 * np.sin(q * 6), .006 * np.cos(q * 3), q] for q in z]), .0165, only('handR'), '#8a6a44', n=8, up=F[:, 0], layer='wood', gloss=.2)); k = dict(layer='steel', gloss=.45, metal=1.); T.add(tube(on(c, F, [[0, 0, .80], [0, 0, .875]]), .022, only('handR'), '#6b6a68', n=8, up=F[:, 0], **k)); T.add(tube(on(c, F, [[0, 0, .86], [0, -.03, .885], [0, -.06, .87]]), .010, only('handR'), '#6b6a68', n=6, up=F[:, 0], **k)); T.add(box(on(c, F, [[0, -.075, .80]])[0], (.15, .010, .15), F, only('handR'), '#7b7975', bev=.2, **k))
    brimhat(T, '#8f7c4e', brim=.100, crown=.018, droop=.034); hair(T, '#b9b4aa', 'short', big=1.3); beard(T, '#c2beb5', length=.032); finish_old(T, 'A_farmer', folk=dict(relax=dict(hipY=-.05, spRx=.24, chRx=.18, hdRx=-.30, rx=-.30, ry=.02, rz=.36, rp=-1.55, lx=.24, ly=-.12, lz=.22, lh=-.5, le=.2), gait=dict(stride=.8, lean=.12)), hair='#aaa59b', skin='#bf8562', eye='#64707a', stubble=.4, years=1., red=1.5, look=[.45, .30, 1., 1.02], look2=[1.05, .9, 1., 0], grime=.26, mud=.5)
@cast
def A_host():
    """One of the Host: a quilted coat the colour of cold ash, a white hand on the front, a mask of fired clay, a pot for a helmet."""
    P = Person(tall=1.98, heads=7.1, hands=1.22, broad=.050, deep=.10, muscle=.85, weight=.40, height=.6, ideal=.6, age=.6, more=strong()); T = Tailor(P, solid=.007); h = P.at[BI['hips']][1]; ash, dark, iron = '#8b8880', '#4b4844', '#5b5a5a'
    shirt(T, ash, sleeve=.86, pad=.030, grow=.10, tris=2300); trousers(T, '#4a443c', end=.22, tris=1500, pad=.018); skirt(T, ash, h + .11, .40, u=(.10, 2 * np.pi - .10), flare=1.30, pleats=6, amp=.014, pad=.032, ragged=.06, tris=1900, thick=.012, name='skirt', legs=.85)
    for q in range(5): T.add(T.tube_plate('arm', .12 + q * .16, .14 + q * .16, 'armL', dark, None, .040, 0, nt=1, nu=22, thick=.004, layer='leather', gloss=.2, metal=0., name='strap'))
    T.add(T.cuirass(iron, None, neck=.80, low=.42, pad=.046, keel=.010, rim=.012, thick=.008, gloss=.4)); skirt(T, '#3b3a3c', h + .52, .52, u=(-.40, .40), flare=1.02, pleats=4, amp=.006, pad=.075, nu=18, nt=24, tris=4000, ragged=.10, thick=.006, name='tabard', more=by(T, 'breast')); by(T, 'tabard')[-1].w = np.array([T.torso_w(p[None])[0] if p[1] > h else x for p, x in zip(by(T, 'tabard')[-1].v, by(T, 'tabard')[-1].w)])
    # the hand: a palm and five fingers, dragged on with paint
    R = T.round('trunk'); cy = h + .33; 
    def dab(pts, wd): q = np.array(pts, float); g = []; tr = BVHTree.FromPolygons([tuple(x) for x in by(T, 'tabard')[-1].v], [tuple(f) for f in by(T, 'tabard')[-1].f]); z = [(lambda k: k[0][2] + .0035 if k[0] is not None else .2)(tr.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), .8)) for x, y in q]; p = np.c_[q, z]; T.add(ribbon(p, 1., [0, 0, 1], T.torso_w(p), '#d8d3c6', thick=.0015, taper=wd, layer='linen', gloss=.1, name='sign'))
    dab([(0, cy - .085), (0, cy - .05), (0, cy), (0, cy + .025)], [.05, .088, .100, .092]); [dab([(x, cy + .015), (x * 1.15, cy + .055), (x * 1.3, cy + .055 + l * .6), (x * 1.38, cy + .055 + l)], [.020, .021, .019, .008]) for x, l in ((-.036, .055), (-.012, .078), (.013, .074), (.037, .050))]; dab([(.040, cy - .045), (.070, cy - .020), (.092, cy + .012), (.098, cy + .034)], [.022, .024, .021, .009])
    T.add(T.pauldron(iron, None, lames=2, pad=.056, size=1.15, rim=.014, spread=1.7, end=.46, thick=.008, rims=True, gloss=.4)); T.add(T.gauntlet(iron, None, cuff=.034, up=.30, big=1.3, rim=.011, gloss=.4)); T.add(T.belt('#3d3129', h + .11, w=.080, pad=.066, thick=.010, metal=iron, tail=.22, buckle=1.15)); T.add(T.shoe('#3f342b', pad=.014, solid=.028, wide=1.05), T.shaft('#3f342b', top=.10, pad=.020, folds=.005)); [T.add(T.tube_plate('shin', q, q + .07, 'shinL', '#5d4a38', None, .032, 0, nt=1, nu=20, thick=.004, layer='leather', gloss=.2, metal=0., name='strap')) for q in (.22, .45, .68)]
    # the mask, pressed in a mould; two holes and a line
    B = T.round('head'); ey = P.J['l-eye'][1]; clay = '#a9583a'; g = grid(B, (-1.02, 1.02), (lambda u: .235 + .02 * np.cos(u * 3), lambda u: .69 - .05 * (u / 1.02) ** 2), 26, 24, lambda u, t, p, q: .020 + .026 * np.exp(-(u / .16) ** 2) * sm(t, .36, .46) * (1 - sm(t, .52, .60)) - .009 * np.exp(-((np.abs(u) - .36) / .16) ** 2 - ((t - .555) / .035) ** 2) + .006 * np.exp(-((t - .625) / .025) ** 2) + .008 * np.exp(-(u / .30) ** 2 - ((t - .30) / .05) ** 2)); T.add(plate(g, only('head'), clay, .007, .010, trim='#8a4630', layer='linen', gloss=.25, metal=0., name='mask'))
    for s_ in (-1, 1): e = np.linspace(-1, 1, 7); T.add(plate(np.stack([B.at(s_ * .36 + e * .19, .553 + .026 * np.sqrt(np.maximum(0, 1 - e ** 2)) * k - .010 * e * s_, .0215 + .0) for k in (-.8, 1.)]), only('head'), '#0d0b0b', .001, 0, layer='skin', gloss=.1, metal=0., name='hole'))
    e = np.linspace(-1, 1, 9); T.add(plate(np.stack([B.at(e * .30, .372 + .010 * e ** 2 + .0055 * k, .0275) for k in (-1, 1)]), only('head'), '#1a1210', .001, 0, layer='skin', gloss=.1, metal=0., name='hole'))
    potlid(T, iron); hood_down(T, '#5d5a54', size=1.35, layer='wool'); shirt(T, '#5d5a54', sleeve=0., low=P.J['neck'][1] - .10, pad=.02, frames=0, tris=400, name='hood') if False else None
    c, F = grip_at(T); k = dict(layer='steel', gloss=.45, metal=1.); T.add(tube(on(c, F, [[0, 0, -.30], [0, .006, 0], [0, 0, .62]]), [.017, .019, .018], only('handR'), '#5a4231', n=8, up=F[:, 0], layer='wood', gloss=.2)); T.add(tube(on(c, F, [[0, 0, .44], [0, 0, .60]]), .028, only('handR'), iron, n=8, up=F[:, 0], **k))
    ax = np.array([[.02, .47], [-.02, .57], [-.12, .62], [-.19, .66], [-.215, .53], [-.20, .39], [-.12, .43], [-.03, .46]]); v = np.concatenate([[[x_, y, z] for y, z in ax] for x_ in (-.010, .010)]); v[[3, 4, 5, 11, 12, 13], 0] *= .12; n_ = len(ax); f = [list(range(n_)), [n_ + i for i in range(n_)][::-1]] + [[i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i][::-1] for i in range(n_)]; b_ = knit(Piece(on(c, F, v), f, np.tile(only('handR'), (len(v), 1)), '#6d6c6b', 'steel', .5, 1., 25, 'axe')); T.add(b_)
    finish_old(T, 'A_host', grip='one', hair='#2a2624', skin='#8f8379', eye='#40464c', stubble=.4, years=.4, look=[.45, .30, 1., .96], look2=[1.05, 1., 1., 0], grime=.42, mud=.55, dust=(.26, .24, .22))
MANLY = {'armslegs/%-lowerarm-muscle-incr': .9, 'armslegs/%-lowerarm-scale-horiz-incr': .5, 'armslegs/%-lowerarm-scale-depth-incr': .5, 'armslegs/%-upperarm-muscle-incr': .1, 'armslegs/%-upperarm-shoulder-muscle-incr': .2, 'neck/neck-scale-vert-incr': .7, 'measure/measure-waist-circ-incr': .5, 'torso/torso-muscle-pectoral-incr': .2, 'armslegs/%-lowerleg-muscle-incr': .8, 'armslegs/%-upperleg-muscle-incr': .4, 'measure/measure-wrist-circ-decr': .3, 'measure/measure-knee-circ-decr': .3, 'measure/measure-ankle-circ-decr': .3, 'armslegs/%-foot-scale-incr': 1., 'stomach/stomach-tone-incr': .8, 'measure/measure-upperarm-length-decr': .7, 'measure/measure-lowerarm-length-decr': .7}
def man(curl=.72, **k): P = Person(**{**dict(tall=1.93, heads=6.2, hands=1.24, broad=.018, deep=.08, muscle=.86, weight=.46, height=.5, ideal=.9, age=.5, curl=curl, more=MANLY), **k}); P.carve(1.6); return P
def woman(curl=.66, **k): P = Person(**{**dict(tall=1.80, heads=6.3, sex=0., hands=1.16, broad=-.012, muscle=.66, weight=.42, height=.5, ideal=.95, age=.5, curl=curl, more={'armslegs/%-lowerleg-muscle-incr': .4, 'armslegs/%-lowerarm-muscle-incr': .3, 'armslegs/%-foot-scale-incr': .5, 'measure/measure-ankle-circ-decr': .2, 'stomach/stomach-tone-incr': .5, 'measure/measure-upperarm-length-decr': .6, 'measure/measure-lowerarm-length-decr': .6}), **k}); P.carve(1.1); return P
LINEN = '#b3b0a2'
@cast
def S_man():
    P = man(); T = Tailor(P); H = Head(T, MAN); put_on(T, H); h = P.at[BI['hips']][1]; sk = '#d49a7f'; T.add(*H.eyes(iris='#4a7fa3', skin=sk), *H.brows('#5a3220')); hair_man(T, H, '#6b3b22'); beard_man(T, H, '#74412a')
    trousers(T, LINEN, end=h - .22, top=h + .13, pad=.016, frames=0, layer='linen', tris=1400); finish(T, 'S_man', skin=sk, scalp='#6b3b22', near_skin=9000, grip='fists', grime=.1, mud=0., lips='#b9705e', shadow=.35, shadowc='#8a6455')
@cast
def S_woman():
    P = woman(); T = Tailor(P); H = Head(T, WOMAN); put_on(T, H); h = P.at[BI['hips']][1]; sk = '#d8a186'; T.add(*H.eyes(iris='#6f8f4a', skin=sk), *H.brows('#6b3f28', thick=.70, mean=-.45, lift=.006)); hair_woman(T, H, '#7a4a2c'); b = P.J['l-shoulder'][1]
    trousers(T, LINEN, end=h - .12, top=h + .12, pad=.015, frames=0, layer='linen', tris=1300); shirt(T, LINEN, sleeve=.05, low=b - .33, pad=.013, frames=0, tris=1300, neck=-.03, open_=.09); finish(T, 'S_woman', skin=sk, near_skin=9000, grip='fists', grime=.1, mud=0., lips='#cc7a6c', blush=.6, scalp='#7a4a2c', front=.725, temple=.685, ear=.53, back=.24)
def heads(T, kind=MAN, skin='#d49a7f', iris='#4a7fa3', hair_='#6b3b22', beard_=None, brow=None, **o):
    H = Head(T, kind, **o); put_on(T, H); T.add(*H.eyes(iris=iris, skin=skin), *H.brows(brow or hair_, **(dict(thick=.70, mean=-.45, lift=.006) if kind is WOMAN else {}))); return H
@cast
def S_warrior():
    """Red and steel on the broad man: few, large, thick pieces with rims one can count from nine metres."""
    P = man(curl=1., hands=1.30); T = Tailor(P, solid=.009); H = heads(T, hair_='#6b3b22', brow='#5a3220'); hair_man(T, H, '#6b3b22'); beard_man(T, H, '#74412a'); h = P.at[BI['hips']][1]; st, br, red = '#7f8893', '#8f6f3c', '#84211f'; quilt = '#5a3a2c'
    shirt(T, quilt, sleeve=.72, pad=.016, frames=0, tris=1300); trousers(T, '#453630', end=.20, tris=1000, pad=.016, frames=0); m = shirt(T, '#6d737b', sleeve=.42, pad=.028, frames=0, layer='mail', gloss=.3, tris=1000, name='mail'); m.metal = .8; m = skirt(T, '#6d737b', h + .10, h - .24, flare=1.16, pleats=5, amp=.005, layer='mail', gloss=.3, tris=700, pad=.034, name='mailskirt'); m.metal = .8
    T.add(T.cuirass(st, br, neck=1.0, pad=.044, keel=.026, waist=.004, rim=.024, thick=.012, nu=18, nt=9)); T.add(T.gorget(st, br, pad=.040, lames=1, high=.40, rim=.018, flare=.050, thick=.010))
    T.add(T.pauldron(st, br, lames=2, pad=.066, size=1.45, rim=.024, spread=2.0, top=-.10, end=.62, flare=.024, ridge=.016, thick=.011, rims=True))
    T.add(T.tube_plate('elbow', .16, .84, {'armL': .55, 'foreL': .45}, st, br, .026, .016, u=(.72, 4.0), nu=14, nt=7, extra=lambda u, t, p, q: .018 * np.sin(q * np.pi) + .026 * np.exp(-((u - 3.0) / .5) ** 2) * np.sin(q * np.pi) + .026 * np.exp(-((u - 1.45) / .42) ** 2) * np.sin(q * np.pi) ** 1.5, name='couter'))
    T.add(T.gauntlet(st, br, cuff=.058, up=.22, big=1.6, rim=.018, leather='#4d3324')); T.add(T.fauld(st, br, lames=1, a=-.02, b=.30, pad=.040, thick=.010, rim=.018, flare=.030, dip=.03)); T.add(T.tassets(st, br, t0=.06, t1=.42, u=(.05, 1.75), pad=.064, rim=.020, ridge=.018, point=.07, legs=.55))
    T.add(T.tube_plate('knee', .12, .88, {'legL': .5, 'shinL': .5}, st, br, .030, .017, u=(-1.55, 1.95), nu=16, nt=8, extra=lambda u, t, p, q: .022 * np.sin(q * np.pi) + .024 * np.exp(-(u / .5) ** 2) * np.sin(q * np.pi) + .022 * np.exp(-((u - 1.4) / .4) ** 2) * np.sin(q * np.pi) ** 1.5, name='poleyn'))
    T.add(T.tube_plate('shin', .14, .88, 'shinL', st, br, .028, .018, nu=16, nt=7, extra=lambda u, t, p, q: .014 * np.exp(-(((u + np.pi) % (2 * np.pi) - np.pi) / .18) ** 2) + .022 * sm(q, .3, 0) + .016 * sm(q, .7, 1), name='greave')); T.add(T.shoe(st, pad=.020, toe=.014, solid=.034, wide=1.08, layer='steel', metal=1., gloss=.4, lames=2, trim=br))
    skirt(T, red, h + .08, .46, u=(-.46, .46), flare=1.10, pleats=4, amp=.012, nu=24, nt=12, tris=4000, pad=.080, trim=br, trimw=.045, more=by(T, 'fauld', 'mailskirt'), thick=.010, name='tabard'); T.add(T.belt('#5a3a20', h + .105, w=.092, pad=.056, thick=.013, metal=br, tail=0, buckle=1.2))
    cape(T, red, length=1.24, width=.62, folds=3.1, amp=.066, flare=1.62, wrap=1.25, more=by(T, 'back', 'gorget'), thick=.013, back=.06, tris=1500)
    for sx in (-1, 1): p = T.round('trunk').at(np.array([sx * .60]), np.array([.93]), .062)[0]; T.add(tube([p, p + [0, .002, .012], p + [0, .003, .019]], [.036, .036, .016], only('chest'), br, n=10, up=[0, 1, 0], layer='steel', gloss=.4, metal=1.))
    sword(T, long=1.04, wide=.104, blade='#98a1ab', hilt=br, grip='#4a2a1c', guard=.30, thick=2.6, roll=.55); shield(T, w=.66, h=.86, face_c=red, rim_c=st, boss=br, device=pale('#c4b184'), rim=.044, thick=.028, gap=.165)
    finish(T, 'S_warrior', skin='#d49a7f', scalp='#6b3b22', lips='#b9705e', shadow=.35, shadowc='#8a6455', grime=.42, mud=.40, near_skin=3500)
def leathern(T, *names):
    for p in by(T, *names): p.layer, p.metal = 'leather', 0.
@cast
def S_ranger():
    """Forest green and brown on the woman: a jerkin of thick leather, one deep hood lying on the shoulders, big bracers and boots, a long bow."""
    P = woman(curl=1., hands=1.22); T = Tailor(P, solid=.008); sk = '#d8a186'; H = heads(T, WOMAN, skin=sk, iris='#6f8f4a', hair_='#7a4a2c', brow='#6b3f28'); hair_woman(T, H, '#7a4a2c'); h = P.at[BI['hips']][1]; hide, dark, green = '#7a5030', '#54351f', '#46623a'
    shirt(T, green, sleeve=.80, pad=.020, frames=0, layer='wool', tris=1300); trousers(T, '#5d4b38', end=.40, tris=900, pad=.014, frames=0); T.add(T.cuirass(hide, dark, neck=.90, pad=.030, keel=.008, rim=.020, thick=.011, gloss=.3, nu=18, nt=9)); leathern(T, 'breast', 'back')
    skirt(T, green, h + .09, h - .30, flare=1.42, pleats=5, amp=.016, pad=.022, tris=700, name='robe', thick=.009); skirt(T, hide, h + .10, h - .19, flare=1.36, pleats=4, amp=.008, pad=.042, layer='leather', gloss=.3, tris=700, trim=dark, trimw=.030, thick=.010, name='skirt'); T.add(T.belt(dark, h + .115, w=.076, pad=.060, thick=.011, metal='#8f6f3c', tail=.18, buckle=1.1))
    T.add(T.tube_plate('fore', .10, .94, lambda g: T.fore_w(g), hide, dark, .022, .016, nu=14, nt=5, layer='leather', gloss=.3, metal=0., name='bracer')); [T.add(T.tube_plate('fore', q, q + .12, lambda g: T.fore_w(g), dark, None, .034, 0, nt=1, nu=14, layer='leather', gloss=.3, metal=0., name='strap')) for q in (.32, .62)]; T.add(T.glove('#6a4529', pad=.005))
    T.add(T.pauldron(hide, dark, lames=2, pad=.046, size=1.15, rim=.018, spread=1.75, end=.46, top=-.06, thick=.010, rims=True, gloss=.3)); leathern(T, 'pauldron'); T.add(T.shoe('#5e3f27', pad=.018, solid=.028, wide=1.05), T.shaft('#5e3f27', top=.04, pad=.022, folds=.005)); T.add(T.tube_plate('shin', .02, .20, 'shinL', '#7a5030', None, .036, 0, nu=16, nt=3, extra=lambda u, t, p, q: .018 * (1 - q), thick=.010, layer='leather', gloss=.3, metal=0., name='bootcuff'))
    cape(T, '#3a5532', length=.92, width=.54, folds=3.2, amp=.050, flare=1.60, thick=.012, back=.05, more=by(T, 'back'), tris=1200); hood_down(T, '#3a5532', size=1.75); baldric(T, dark, high=-.75, pad=.040, w=.062); quiver(T, paint=hide); bow(T, wood='#7d5531', wrap=dark); T.add(T.pouch(np.array([-.215, h + .0, .125]), (.12, .13, .07), hipF(-1.0), only({'hips': .7, 'legR': .3}), hide, '#8f633d'))
    finish(T, 'S_ranger', skin=sk, grip='bow', lips='#cc7a6c', blush=.6, scalp='#7a4a2c', front=.725, temple=.685, ear=.53, back=.24, grime=.30, mud=.35, near_skin=2500)
BLUES = '#2a4076'
@cast
def S_mage():
    """Deep blue and old gold on an older man: a heavy coat over a pale gown, wide sleeves, a high collar, a book, a staff with a cut stone."""
    P = man(curl=1., tall=1.90, broad=.0, deep=.02, muscle=.55, weight=.45, age=.6); T = Tailor(P, solid=.007); sk = '#cf977c'; grey = '#a3a09b'; H = heads(T, MAN, skin=sk, iris='#4a86ad', hair_=grey, brow='#8d8984', jaw=.95, nose=1.0, old=.6); hair_man(T, H, grey, seed=5); beard_man(T, H, grey, length=.20, seed=7); h = P.at[BI['hips']][1]; gold = '#94733c'
    shirt(T, '#c6bca4', sleeve=.99, pad=.014, frames=0, tris=900); shirt(T, BLUES, sleeve=.88, wide=.070, pad=.030, frames=0, layer='wool', tris=1800, name='surcoat', trim=gold, trimr=.016); skirt(T, '#c0b69c', h + .10, .055, flare=1.40, pleats=6, amp=.016, pad=.024, tris=900, layer='linen', legs=.85, name='robe'); skirt(T, BLUES, h + .11, .085, u=(.34, 2 * np.pi - .34), flare=1.66, pleats=4, amp=.034, pad=.046, tris=1500, legs=.85, trim=gold, trimw=.075, thick=.011, name='skirt', nu=60, nt=18)
    T.add(T.shoe('#4a3324', pad=.016, solid=.026)); T.add(T.belt('#6a4526', h + .105, w=.086, pad=.068, thick=.012, metal=gold, tail=0, buckle=1.2)); cape(T, BLUES, length=.38, width=.62, wrap=2.62, folds=4, amp=.012, flare=1.3, thick=.012, trim=gold, trimw=.045, more=by(T, 'surcoat'), tris=1300, name='mantle'); T.add(T.gorget(gold, None, pad=.034, lames=1, high=.62, rim=.014, flare=.044, thick=.010)); leathern(T, 'gorget')
    book(T, np.array([.285, h - .06, .09]), hipF(1.15), only({'hips': .6, 'legL': .4})); T.add(T.pouch(np.array([-.255, h - .01, .12]), (.12, .14, .07), hipF(-1.0), only({'hips': .7, 'legR': .3}), '#7a5030', '#8f633d')); staff(T, gold=gold)
    finish(T, 'S_mage', skin=sk, grip='staff', lips='#b9705e', scalp=grey, shadow=.3, shadowc='#8a7468', blush=.6, grime=.24, mud=.30, near_skin=2500)
if __name__ == '__main__':
    for n in sys.argv[1:]: CAST[n.replace('_helm', '')](**({'helm': True} if n.endswith('_helm') else {}))
