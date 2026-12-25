"""The cast. python people.py <name> [<name> ...]   name = <direction>_<who>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armour import *; import face, bake
from human import *
from cloth import *
from PIL import Image
OUT = os.environ.get("FIG_OUT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../packages/client/src/preview/people")

def hand_frame(P): i = BI['handR']; return P.F[i], P.at[i]
def sword(T, long=.98, wide=.052, blade='#a9adb0', hilt='#8d7a52', grip='#3a2620', guard=.21, taper=.55, fuller=True, thick=1.):
    """In the right hand: lies across the palm, blade forward."""
    P = T.P; F, a = hand_frame(P); x, y, z = F[:, 0], F[:, 1], F[:, 2]; c = a + x * P.palm + y * P.grip[1]; w = only('handR'); o = []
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
def shield(T, w=.50, h=.68, face_c='#6d2724', rim_c='#77797b', boss='#8d7a52', device=None, wood='#5b4632', rim=.020, thick=.012):
    """A heater on the left forearm, curved round it."""
    P = T.P; i = BI['foreL']; F = P.F[i]; e, wr = T.j('l-elbow'), T.j('l-hand'); d = unit(wr - e); out = F[:, 0]; up = np.cross(out, d) * -1; c = e + (wr - e) * .55 + out * .075; nu, nt = 14, 12; g = np.zeros((nt + 1, nu + 1, 3)); W = only({'foreL': .6, 'twistL': .4})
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

def finish(T, name, folk=None, skin='#c99a7c', hair='#4a3324', eye='#5d6f78', grip='shield', look=None, look2=None, grime=.3, mud=.5, hide=(), brow=1., dust=(.36, .30, .22), **pf):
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

CAST = {}
def cast(f): CAST[f.__name__] = f; return f
RED, STEEL, BRASS, LEATHER = '#a02820', '#98a1ab', '#bd8f3a', '#6e4527'
def strong(**k):
    """Heroic, but a body: what the anatomy has, more of it."""
    m = {'armslegs/%-lowerarm-muscle-incr': .8, 'armslegs/%-lowerarm-scale-horiz-incr': .5, 'armslegs/%-lowerarm-scale-depth-incr': .5, 'armslegs/%-upperarm-muscle-incr': .5, 'armslegs/%-upperarm-shoulder-muscle-incr': .5, 'torso/torso-muscle-dorsi-incr': .5, 'neck/neck-scale-horiz-incr': .5, 'neck/neck-scale-depth-incr': .4, 'chin/chin-width-incr': .6, 'chin/chin-bones-incr': .6, 'chin/chin-prominent-incr': .4, 'head/head-square': .4, 'armslegs/%-lowerleg-muscle-incr': .5, 'armslegs/%-foot-scale-incr': .5}; m.update(k); return m
@cast
def A_warrior(helm=False):
    """Red and steel: broad plate with brass rims, a heavy cloak, a tabard between the thighs."""
    P = Person(tall=1.98, heads=6.95, hands=1.20, broad=.045, deep=.12, muscle=.95, weight=.58, height=.5, ideal=.8, age=.60, more=strong()); T = Tailor(P, solid=.007); h = P.at[BI['hips']][1]; st, br, red = STEEL, BRASS, RED
    shirt(T, '#4a2622', sleeve=.70, pad=.012, grow=.07, tris=1800); trousers(T, '#41322b', end=.22, tris=1500, pad=.014)
    m = shirt(T, '#7f858c', sleeve=.44, pad=.024, grow=.02, layer='mail', gloss=.5, tris=1500, name='mail'); m.metal = .85
    m = skirt(T, '#7f858c', h + .10, h - .26, flare=1.10, pleats=7, amp=.004, layer='mail', gloss=.5, tris=900, pad=.026, name='mailskirt'); m.metal = .85
    T.add(T.cuirass(st, br, neck=.95, pad=.036, keel=.022, waist=.006, rim=.018, thick=.008), T.gorget(st, br, pad=.020, lames=2, high=.50, rim=.012, flare=.034, thick=.006), T.pauldron(st, br, lames=3, pad=.056, size=1.25, rim=.018, spread=1.9, top=-.06, end=.62, flare=.018, ridge=.012, thick=.007, rims=True))
    T.add(T.tube_plate('elbow', .18, .82, {'armL': .55, 'foreL': .45}, st, br, .022, .012, u=(.72, 4.0), nu=16, nt=8, extra=lambda u, t, p, q: .016 * np.sin(q * np.pi) + .022 * np.exp(-((u - 3.0) / .5) ** 2) * np.sin(q * np.pi) + .030 * np.exp(-((u - 1.45) / .42) ** 2) * np.sin(q * np.pi) ** 1.5, name='couter'))
    T.add(T.gauntlet(st, br, cuff=.044, up=.26, big=1.35, rim=.013)); T.add(T.fauld(st, br, lames=2, a=-.02, b=.40, pad=.030, thick=.006, rim=.013, flare=.022, dip=.03)); T.add(T.tassets(st, br, t0=.06, t1=.40, u=(.05, 1.75), pad=.052, rim=.015, ridge=.016, point=.06))
    T.add(T.tube_plate('leg', .42, .86, 'legL', st, br, .022, .013, u=(-1.35, 2.1), nu=18, nt=6, extra=lambda u, t, p, q: .008 * np.exp(-(u / .16) ** 2), name='cuisse'))
    T.add(T.tube_plate('knee', .16, .84, {'legL': .5, 'shinL': .5}, st, br, .024, .013, u=(-1.5, 1.9), nu=18, nt=9, extra=lambda u, t, p, q: .018 * np.sin(q * np.pi) + .020 * np.exp(-(u / .5) ** 2) * np.sin(q * np.pi) + .008 * np.exp(-(u / .13) ** 2) + .026 * np.exp(-((u - 1.4) / .4) ** 2) * np.sin(q * np.pi) ** 1.5, name='poleyn'))
    T.add(T.tube_plate('shin', .12, .86, 'shinL', st, br, .020, .014, nu=20, nt=9, extra=lambda u, t, p, q: .012 * np.exp(-(((u + np.pi) % (2 * np.pi) - np.pi) / .15) ** 2) + .014 * sm(q, .3, 0) + .010 * sm(q, .7, 1), name='greave')); T.add(T.shoe(st, pad=.014, toe=.010, solid=.028, wide=1.06, layer='steel', metal=1., gloss=.55, lames=3))
    skirt(T, red, h + .08, .44, u=(-.44, .44), flare=1.05, pleats=6, amp=.010, nu=30, nt=16, tris=4000, pad=.066, trim=br, trimw=.030, more=by(T, 'fauld', 'mailskirt'), thick=.007, name='tabard')
    T.add(T.belt(LEATHER, h + .105, w=.078, pad=.046, thick=.009, metal=br, tail=0, buckle=1.15)); cape(T, red, length=1.36, width=.70, folds=4.2, amp=.055, flare=1.45, more=by(T, 'back', 'pauldron', 'gorget'), thick=.009, back=.05, tris=2800)
    for sx in (-1, 1): p = T.round('trunk').at(np.array([sx * .62]), np.array([.93]), .050)[0]; T.add(tube([p, p + [0, .002, .010], p + [0, .003, .016]], [.030, .030, .012], only('chest'), br, n=12, up=[0, 1, 0], layer='steel', gloss=.6, metal=1.))
    sword(T, long=1.02, wide=.074, blade='#b4bcc4', hilt=br, grip='#4a2a1c', guard=.25, thick=1.5); shield(T, w=.60, h=.80, face_c=red, rim_c=st, boss=br, device=pale('#d8c79a'), rim=.034, thick=.020)
    if helm: helmet(T, st, br, pad=.030, rim=.014, comb=.026)
    else: hair(T, '#5a3420', 'short', big=1.45, thick=1.35)
    if not helm: beard(T, '#5a3420', length=.016)
    finish(T, 'A_warrior' + ('_helm' if helm else ''), hair='#4f2e1d', skin='#c98f6b', eye='#4f7390', stubble=.7, years=.35, look=[.45, .30, 1., 1.06], look2=[1.05, .9, 1.1, 0], grime=.20, mud=.35, scars=[(-.052, .035, -.030, -.012, .0013)])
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
    finish(T, 'B_warrior' + ('_helm' if helm else ''), hair='#55442f', skin='#b98a6b', eye='#5a6a5e', stubble=.9, years=.7, look=[.30, .10, 1., 1.], look2=[1., .9, 1., 0], grime=.38, mud=.75)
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
    finish(T, 'C_warrior' + ('_helm' if helm else ''), hair='#241d1b', skin='#a98975', eye='#7d8c92', stubble=.75, years=.75, look=[.5, .12, 1.1, .72], look2=[1.12, 1.2, .8, 0], grime=.62, mud=.8, red=.6, lips=.6, scars=[(.012, .050, .034, -.034, .0013)], dust=(.20, .15, .11))
if __name__ == '__main__':
    for n in sys.argv[1:]: CAST[n.replace('_helm', '')](**({'helm': True} if n.endswith('_helm') else {}))
