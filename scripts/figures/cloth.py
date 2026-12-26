"""Cloth, hair and hats: hung on the body and left to fall."""
from armour import *
from human import base
import face
def hood_down(T, paint, size=1., layer='wool', gloss=.12, seed=4, front=1.9):
    """A hood nobody wears just now: a thick roll of cloth round the neck, heavier behind."""
    J = T.P.J; c = np.array([0, J['neck'][1] + .004, J['neck'][2] - .012]); nu, nv = 46, 11; rng = np.random.default_rng(seed); ph = rng.random(4) * 6; g = np.zeros((nv, nu, 3)); a = np.linspace(-np.pi, np.pi, nu, endpoint=False)
    for j in range(nv):
        t = j / (nv - 1); th = -1.0 + t * 3.9
        bk = sm(np.abs(a), .9, 2.6); r = (.020 + .030 * bk) * size * (1 + .16 * np.sin(a * 5 + ph[0] + t * 3) + .10 * np.sin(a * 9 + ph[1])); R = .088 + .020 * bk; x = R + r * np.cos(th) ; y = r * np.sin(th) - .012 * bk + .016 * np.cos(a) * -1
        g[j] = c + np.c_[np.sin(a) * x, y - .010, np.cos(a) * x * 1.02 - .022 * bk]
    w = only({'chest': .9, 'head': .1}); return T.add(plate(g, w, paint, .004, 0, closed=True, layer=layer, gloss=gloss, metal=0., name='hooddown'))
def headcloth(T, paint, pad=.016, layer='linen', gloss=.12):
    """A kerchief: over the hair, behind the ears, tied in the nape."""
    R = ball(T); w2 = lambda u: abs((u + np.pi) % (2 * np.pi) - np.pi); low = lambda u: np.interp(w2(u), [0, .6, 1.1, 1.5, 2.0, np.pi], [.755, .745, .66, .53, .36, .27]); g = grid(R, (0, 2 * np.pi), (low, .985), 44, 14, lambda u, t, p, q: pad + .010 * sm(w2(u), 1.6, 2.6) * np.sin(q * np.pi) + .0045 * np.sin(u * 3 + q * 5) * sm(q, 0, .3) + .003 * np.sin(u * 11 + q * 3) * (1 - q), closed=True); W = only('head'); k = dict(layer=layer, gloss=gloss, metal=0.); o = [plate(g, W, paint, .004, 0, closed=True, name='headcloth', **k)] + dome_cap(g, W, paint, k)
    kn = R.at(np.array([np.pi]), np.array([.30]), pad + .006)[0]
    for s in (-1, 1): e = np.linspace(0, 1, 6)[:, None]; o.append(ribbon(kn + np.array([s * .030, -.115, -.020]) * e + np.array([0, 0, -.012]) * np.sin(e * 3), .034, [0, .1, -1], W, paint, taper=[.4, .9, 1., .95, .85, .6], **k))
    o.append(tube([kn + [-.016, 0, 0], kn + [0, .003, -.012], kn + [.016, 0, 0]], [.008, .013, .008], W, paint, n=7, up=[0, 1, 0], **k)); return T.add(o)
def brimhat(T, paint, band='#3a2c20', brim=.085, crown=.035, layer='wool', droop=.018, gloss=.1):
    R = ball(T); W = only('head'); k = dict(layer=layer, gloss=gloss, metal=0.); g = grid(R, (0, 2 * np.pi), (.70, .985), 36, 9, lambda u, t, p, q: .014 + crown * sm(q, .35, .9) * (1 - .12 * np.sin(u * 2 + 1) * sm(q, .4, 1)) + .003 * np.sin(u * 3), closed=True); o = [plate(g, W, paint, .003, 0, closed=True, name='hat', **k)] + dome_cap(g, W, paint, k); c = g[0]; d = unit((c - c.mean(0)) * [1, 0, 1]); a = np.arctan2(d[:, 0], d[:, 2]); wob = (droop * (1 + .6 * np.sin(a * 2 + .6) + .35 * np.sin(a * 5)))[:, None]; dn = np.array([0, -1., 0])
    o.append(plate(np.stack([c - d * .004 + [0, .003, 0], c + d * brim * .3 + dn * wob * .12, c + d * brim * .65 + dn * wob * .5, c + d * brim + dn * wob]), W, paint, .004, 0, closed=True, name='brim', **k)); o.append(plate(grid(R, (0, 2 * np.pi), (.703, .745), 36, 1, .0185, closed=True), W, band, .002, 0, closed=True, layer='leather', gloss=.25, metal=0., name='hatband')); return T.add(o)
def tights(T, keep, pad, bones=None, fine=1):
    b = base(); P = T.P; f = [[c[0] for c in q] for q in b.group['helper-tights']]; f = [q for q in f if keep(P.v[q].mean(0))]; v, f, _, ids = subset(P.v, f, P.w); w = nearest_weights(T, v, bones); n = vnormals(v, f)
    for _ in range(fine): v, f, w = subdivide(v, f, w)
    v = even_border(v, f, 26); e = border(v, f) * 1.; v = relax(v, f, 24, .5, e * .85); n = vnormals(v, f); n *= np.sign((n * (v - v.mean(0))).sum()); p = pad(v) if callable(pad) else np.full(len(v), pad); v = v + n * p[:, None]; skin = BVHTree.FromPolygons([tuple(x) for x in P.v], [tuple(q) for q in P.faces])
    for i, x in enumerate(v):
        c, m, _, d = skin.find_nearest(Vector(x))
        if c is not None:
            o = (Vector(x) - c).dot(m)
            if o < p[i] * .7: v[i] = np.array(c + m * p[i] * .7)
    return v, f, w
def body_mesh(T, keep=None):
    f = [q for q in T.P.faces if keep is None or keep(T.P.v[q].mean(0))]; v, f, _, _ = subset(T.P.v, f); return v, f
def border(v, f):
    cnt = {}
    for q in f:
        for a, b in zip(q, list(q[1:]) + [q[0]]): k = (min(a, b), max(a, b)); cnt[k] = cnt.get(k, 0) + 1
    m = np.zeros(len(v), bool)
    for (a, b), c in cnt.items():
        if c == 1: m[a] = m[b] = True
    return m
def shirt(T, paint, sleeve=1., wide=0., low=None, trim=None, trimr=.010, pad=.012, grow=.09, layer='linen', gloss=.12, neck=.0, frames=26, tris=2600, open_=0., name='shirt', stiff=6, bend=.4):
    """`sleeve` 1 to the wrist, .5 to the elbow; `low` height of its lower edge."""
    P = T.P; J = P.J; low = P.at[BI['hips']][1] - .02 if low is None else low; sh, el, wr = J['l-shoulder'], J['l-elbow'], J['l-hand']; La, Lf = np.linalg.norm(el - sh), np.linalg.norm(wr - el); ny = J['neck'][1]
    def along(c):
        c = c * [np.sign(c[0]) or 1, 1, 1]; d = unit(el - sh); t = (c - sh) @ d
        if t < La: return t / (La + Lf), t
        return (La + (c - el) @ unit(wr - el)) / (La + Lf), t
    def keep(c):
        if c[1] < low: return False
        s, t = along(c)
        if t > .02 and abs(c[0]) > sh[0]: return s < sleeve
        if c[1] > ny + .05 or (c[1] > ny - .06 + neck and np.hypot(c[0], c[2] - J['neck'][2]) < .098 * P.tall / 1.9): return False
        return not (open_ and c[2] > 0 and abs(c[0]) < .016 + .5 * (c[1] - (ny - open_)) * (c[1] > ny - open_) and c[1] > ny - open_)
    P_ = pad
    if wide: d_ = unit(wr - el); pad = lambda v: P_ + wide * sm(((v * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))] - el) @ d_) / Lf, .05, 1.) * (abs(v[:, 0]) > sh[0])
    v, f, w = tights(T, keep, pad); e = border(v, f); v[:, 1] = np.where(e & (abs(v[:, 1] - low) < .05) & (abs(v[:, 0]) < sh[0]), low, v[:, 1])
    if wide:
        # a wide sleeve hangs: its lower side falls away from the arm
        q_ = v * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))]; t_ = sm(((q_ - el) @ d_) / Lf, .0, 1.) * (abs(v[:, 0]) > sh[0]); ax_ = el + ((q_ - el) @ d_)[:, None] * d_; below = np.clip((ax_ - q_)[:, 1] / .06, 0, 1); v = v - np.c_[np.zeros(len(v)), t_ ** 1.5 * below * wide * 2.6, np.zeros(len(v))]
    pins = e * 1.0; out = relax(v, f, 2, .4) if wide or not frames else drape(v, f, pins, [body_mesh(T, lambda c: c[1] > low - .25)], frames=frames, grow=grow, stiff=stiff, bend=bend, gap=.004, quality=5)
    if trim:
        o_ = relax(out, f, 1, .3)
        for l in loops(o_, f):
            c_ = o_[l].mean(0)
            if abs(c_[0]) > sh[0]: p_ = o_[l]; k_ = np.r_[np.arange(0, len(l), max(1, len(l) // 26)), 0]; T.add(tube(p_[k_], trimr, w[l][k_], trim, n=6, cap=False, layer='linen', gloss=.45, name='band'))
    v2, f2, w2 = hem(relax(out, f, 1, .3), f, w, .004, .012); w2 = np.concatenate([w, w2[len(w):]]); return T.add(lighten(Piece(v2, f2, w2, paint, layer, gloss, 0., 70, name), tris))
def band(T, paint, y0, y1, pad=.005, layer='linen', gloss=.10, name='band_', tris=900, arms=False):
    """A plain strip of linen round the trunk."""
    sx = abs(T.P.J['l-shoulder'][0]); v, f, w = tights(T, lambda c: y0 < c[1] < y1 and abs(c[0]) < sx * .92, pad, TRUNK); v, f, w = hem(v, f, w, .004, .01); return T.add(lighten(Piece(v, f, w, paint, layer, gloss, 0., 70, name), tris))
def trousers(T, paint, end=.20, pad=.012, grow=.10, layer='wool', gloss=.12, tris=2000, top=None, frames=26):
    P = T.P; top = P.at[BI['spine']][1] - .02 if top is None else top; keep = lambda c: end < c[1] < top and (abs(c[0]) < .30); v, f, w = tights(T, keep, pad); e = border(v, f); v[:, 1] = np.where(e & (abs(v[:, 1] - end) < .06), end, np.where(e & (abs(v[:, 1] - top) < .06), top, v[:, 1])); out = v if not frames else drape(v, f, e * 1., [body_mesh(T, lambda c: c[1] < top + .2 and abs(c[0]) < .32)], frames=frames, grow=grow, stiff=8, bend=.6, gap=.004, quality=5)
    v2, f2, w2 = hem(relax(out, f, 1, .3), f, w, .004, .01); return T.add(lighten(Piece(v2, f2, w2, paint, layer, gloss, 0., 70, 'trousers'), tris))
def leg_w(T, v, y0, y1, legs=.8, mid=.09, knees=True):
    """How a skirt follows two legs: not at all at the belt, more and more further down."""
    k = sm(v[:, 1], y0, y1) * legs; s = sm(v[:, 0], -mid, mid); w = np.zeros((len(v), len(BONES))); w[:, BI['hips']] = 1 - k; kn = sm(v[:, 1], T.j('l-knee')[1] + .06, T.j('l-knee')[1] - .30) * .55 if knees else np.zeros(len(v))
    for sd, q in (('L', s), ('R', 1 - s)): w[:, BI['leg' + sd]] = k * q * (1 - kn); w[:, BI['shin' + sd]] = k * q * kn
    return w
def bands(T, g, W, paint, closed, hem_rows=0, side=0, thick=.004, layer='linen', gloss=.4, metal=0., top_rows=0):
    """A border sewn on: its own strip along hem and edges, so that its line is clean."""
    n = normals(g, closed); n = n * (1 if (n * (g - g.reshape(-1, 3).mean(0))).sum() > 0 else -1); q = g + n * .0035; k = dict(layer=layer, gloss=gloss, metal=metal, name='band'); o = []
    if hem_rows: o.append(plate(q[-1 - hem_rows:], W[-1 - hem_rows:], paint, thick, 0, closed=closed, **k)); o.append(plate((g - n * (thick + .004))[-1 - hem_rows:], W[-1 - hem_rows:], paint, .001, 0, closed=closed, flip=True, **k))
    if top_rows: o.append(plate(q[:top_rows + 1], W[:top_rows + 1], paint, thick, 0, closed=closed, **k))
    if side and not closed: o += [plate(q[:, :side + 1], W[:, :side + 1], paint, thick, 0, **k), plate(q[:, -1 - side:], W[:, -1 - side:], paint, thick, 0, **k)]
    return T.add(o)
def loops(v, f):
    e = {}
    cnt = {}
    for q in f:
        for a, b in zip(q, list(q[1:]) + [q[0]]): k = (min(a, b), max(a, b)); cnt[k] = cnt.get(k, 0) + 1
    for (a, b), c in cnt.items():
        if c == 1: e.setdefault(a, []).append(b); e.setdefault(b, []).append(a)
    seen, out = set(), []
    for s0 in e:
        if s0 in seen: continue
        l = [s0]; seen.add(s0)
        while True:
            nx = [x for x in e[l[-1]] if x not in seen]
            if not nx: break
            l.append(nx[0]); seen.add(nx[0])
        out.append(np.array(l))
    return out
def tatter(g, much, rng, closed):
    m = g.shape[1]; x = np.arange(m); big = np.interp(x, np.linspace(0, m, 9), np.r_[rng.random(8), .5]); k = np.zeros(m); i = 0
    while i < m: w = rng.integers(2, 6); d = rng.random() ** 1.6; k[i:i + w] = np.maximum(k[i:i + w], d * np.sin(np.linspace(.15, np.pi - .15, w))[:len(k[i:i + w])]); i += w
    c = 1 - much * (.45 * big + .75 * k); nt = g.shape[0] - 1; q = np.arange(nt + 1); o = np.zeros_like(g)
    for j in range(m):
        for e in range(3): o[:, j, e] = np.interp(q * (1 - (1 - c[j]) * (q / nt) ** 1.5), q, g[:, j, e])
    return o
RANK = {n: i for i, ns in enumerate((('shirt', 'trousers', 'glove'), ('mail', 'mailskirt'), ('robe',), ('surcoat', 'skirt', 'jerkin'), ('apron',), ('breast', 'back', 'upper', 'cuisse', 'greave', 'vambrace', 'bracer', 'shaft', 'shoe'), ('gorget', 'pauldron', 'couter', 'cuff', 'poleyn', 'poleyn2', 'fauld', 'belt', 'bootcuff'), ('tasset', 'helmet', 'coif', 'hood'))) for n in ns}
def tuck(T):
    """What is worn over something else lies over it: the under layer is drawn in where it would come through, and left away where nobody can see it."""
    P = T.P; skin = BVHTree.FromPolygons([tuple(x) for x in P.v], [tuple(q) for q in P.faces]); ranked = [p for p in T.pieces if p.name in RANK]
    from bake import sphere
    S = sphere(12); J = P.J; bends = [J[f'{s_}-{n_}'] for s_ in 'lr' for n_ in ('elbow', 'knee', 'shoulder', 'upper-leg')]  # what bends shows what lies under it
    legs = ('cuisse', 'greave', 'shaft', 'shoe', 'poleyn', 'poleyn2', 'bootcuff')
    for r in sorted({RANK[p.name] for p in ranked}, reverse=True):
        over = [p for p in ranked if RANK[p.name] > r]; here = [p for p in ranked if RANK[p.name] == r and p.name in ('shirt', 'trousers', 'mail', 'mailskirt', 'surcoat', 'glove', 'robe', 'jerkin', 'skirt')]
        if not over or not here: continue
        v, f, o = [], [], 0
        for p in over: v += [tuple(x) for x in p.v]; f += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
        high = [p for p in over if p.name not in legs]; v2, f2, o2 = [], [], 0
        for p in high: v2 += [tuple(x) for x in p.v]; f2 += [tuple(i + o2 for i in q) for q in p.f]; o2 += len(p.v)
        whole, above = BVHTree.FromPolygons(v, f), BVHTree.FromPolygons(v2, f2) if f2 else None
        for p in here:
            # a skirt hangs over boots and greaves; a sleeve and a hose lie under everything
            tree = above if p.name in ('skirt', 'robe', 'mailskirt') else whole
            if tree is None: continue
            nn = vnormals(p.v, p.f) if getattr(p, 'n', None) is None else p.n; hid = np.zeros(len(p.v), bool)
            for i, x in enumerate(p.v):
                b, m, _, d = skin.find_nearest(Vector(x))
                if b is None: continue
                n = Vector(x) - b if d > .004 else m; n.normalize(); h = tree.ray_cast(b + n * .001, n, max(.05, d + .02))
                if h[0] is not None and h[3] - .006 < d: p.v[i] = np.array(b + n * max(.0015, h[3] - .007))
                elif h[0] is None:
                    # just past the edge of a plate it already begins to duck under it
                    q, _, _, e = tree.find_nearest(Vector(x), .035)
                    if q is not None: lo = max(.0015, (q - b).dot(n) - .008); k = e / .035; p.v[i] = np.array(b + n * min(d, lo + (d - lo) * k)) if lo < d else p.v[i]
                t = unit(np.cross(np.array(n), [.1, 1, .2])); M = np.c_[t, np.cross(np.array(n), t), np.array(n)]; y = Vector(p.v[i]) + n * .001; hid[i] = not any(np.linalg.norm(p.v[i] - c_) < .15 for c_ in bends) and all(tree.ray_cast(y, Vector(M @ e), .10)[0] is not None for e in S)
            p.f = [q for q in p.f if not all(hid[i] for i in q)]
            if not p.f: T.pieces.remove(p)
def outside(T, v, more, gap):
    """No point of a hanging cloth lies inside a leg, or inside what is worn on it."""
    trees = [T.tree(('hips', 'spine', 'chest', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'))] + [BVHTree.FromPolygons([tuple(x) for x in p.v], [tuple(q) for q in p.f]) for p in more]; v = v.copy()
    for i, x in enumerate(v):
        c = np.array([0, x[1], -.005]); d = x - c; r = np.linalg.norm(d); d = d / max(r, 1e-6)
        for t in trees:
            h = t.ray_cast(Vector(c + d * .6), Vector(-d), .6)
            if h[0] is not None and .6 - h[3] + gap > r: r = .6 - h[3] + gap
        v[i] = c + d * r
    return v
def skirt(T, paint, y0, y1, flare=1.35, pleats=9, amp=.018, u=(0, 2 * np.pi), layer='wool', gloss=.12, pad=.014, frames=0, tris=2200, grow=.0, legs=.8, more=(), ragged=0., seed=1, stiff=10, bend=1.2, nt=30, nu=110, trim=None, trimw=.03, trimgloss=.45, trimmetal=0., slit=(), name='skirt', thick=.004, wind=0., mass=.4):
    """A skirt, a tabard, the lower half of a gown: from height y0 down to y1. `u` its part of the round; `slit` angles where it is open."""
    rng = np.random.default_rng(seed); R = Round(T, ('hips', 'spine', 'chest', 'legL', 'legR'), [0, y0, -.005], [0, y0 - .24, -.005], ID, nt=12, far=.34, soft=2, keep=4, more=more); cl = u[1] - u[0] > 6.2; U = np.linspace(u[0], u[1], nu + 1)[:nu if cl else nu + 1]; q = np.linspace(0, 1, nt + 1); ph = rng.random(5) * 6
    Uu, Q = np.meshgrid(U, q); L = y0 - y1; r = np.maximum.accumulate(R.radius(Uu, np.clip(Q * L / .24, 0, 1)) + pad, 0); ph2 = Uu + .10 * np.sin(Uu * 2 + ph[2]) + .06 * Q * np.sin(Uu * 3 + ph[3]); wave = np.cos(ph2 * pleats + ph[0]) + .55 * np.cos(ph2 * round(pleats * 1.7) + ph[1] + .8 * Q) + .35 * (1 - Q) * np.cos(ph2 * pleats * 3 + ph[4]); r = r * (1 + (flare - 1) * Q * L / .8) + amp * (.35 * sm(Q, 0, .1) + .65 * sm(Q, .1, .9)) * (wave + .35 * np.abs(wave))
    v = np.stack([np.sin(Uu) * r, y0 - L * Q, np.cos(Uu) * r - .005], -1).reshape(-1, 3); m = len(U); at = lambda i, j: i * m + j % m; f = [[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] for i in range(nt) for j in range(m if cl else m - 1)]
    pins = (Q.reshape(-1) < .5 / nt) * 1.; bod = body_mesh(T, lambda c: c[1] < y0 + .1 and abs(c[0]) < .32); cols = [bod] + [(p.v, p.f) for p in more]
    out = outside(T, relax(v, f, 2, .5, pins), more, pad * .6) if not frames else drape(v, f, pins, cols, frames=frames, grow=grow, stiff=stiff, bend=bend, gap=.006, quality=6, mass=mass)
    if ragged: out = tatter(out.reshape(nt + 1, m, 3), ragged / L, rng, cl).reshape(-1, 3)
    w = leg_w(T, out, y0 - .06, y0 - .46, legs); c = np.tile(rgb(paint), (len(out), 1))
    if trim: G = out.reshape(nt + 1, m, 3); bands(T, G, w.reshape(nt + 1, m, -1), trim, cl, max(1, round(trimw / (L / nt))), 0 if cl else max(1, round(trimw / (np.linalg.norm(G[nt // 2, 1] - G[nt // 2, 0]) + 1e-6))), gloss=trimgloss, metal=trimmetal)
    ids = np.unique([i for g in f for i in g]); mp = {int(a): k for k, a in enumerate(ids)}; out, w, c = out[ids], w[ids], c[ids]; f = [[mp[int(i)] for i in g] for g in f]; n0 = len(out); v2, f2, w2 = hem(out, f, w, thick, .015); P = Piece(v2, f2, w2, '#000000', layer, gloss, 0., 70, name); bd = np.where(border(out, f))[0]; P.c = np.concatenate([c, c[bd], c[bd] * .8]); return T.add(lighten(P, tris))
def cape(T, paint, length=1.15, width=.66, layer='wool', gloss=.12, frames=0, tris=2600, more=(), ragged=0., seed=2, name='cape', back=.03, stiff=12, amp=.020, folds=7, flare=1.35, wrap=1.45, open_=0., thick=.005, trim=None, trimw=.03, trimmetal=0.):
    """Gathered round the neck, over the shoulders, and down the back in folds that widen towards the hem."""
    P = T.P; J = P.J; rng = np.random.default_rng(seed); nu, nt = 84, 40; y0 = J['neck'][1] - .012; tr = T.tree(('chest', 'padL', 'padR', 'head', 'armL', 'armR', 'spine', 'hips'), more); s = np.linspace(-1, 1, nu + 1); ph = rng.random(4) * 6; bz = J['neck'][2]; v = []
    def wave(a, q): x = a + .05 * np.sin(a * 5 + ph[0]) + .03 * q * np.sin(a * 9 + ph[1]); return np.cos(x * folds * np.pi + ph[2]) + .5 * np.cos(x * folds * 1.63 * np.pi + ph[3] + q)
    for i in range(nt + 1):
        q = i / nt
        for a in s:
            # out from the collar like a fan, then down
            fan = a * wrap; R = np.interp(q, [0, .05, .10, .16, .22, 1], [.085, .13, .175, .198, .208, .222 + (flare - 1) * .25]); dy = np.interp(q, [0, .05, .10, .16, .22, 1], [0, .012, .045, .10, .16, length * .99]); w = amp * (sm(q, .02, .2) * .35 + .65 * sm(q, .2, .95)) * (wave(a, q)); x = np.sin(fan) * R * (width / .46) * (1 + .12 * q) + .55 * amp * sm(q, .1, .9) * np.sin(a * folds * np.pi + ph[2]); z = bz - .02 - np.cos(fan) * (R * .95) - back * q - w; p = np.array([x, y0 - dy, z])
            h = tr.ray_cast(Vector((p[0], p[1] + .35, p[2])), Vector((0, -1, 0)), .6)
            if h[0] is not None and h[0][1] < y0 + .02 and h[0][1] + .012 > p[1] and q < (.25 if wrap < 2 else 1.1): p[1] = h[0][1] + .012
            if wrap < 2:
                h = tr.ray_cast(Vector((p[0], p[1], -.7)), Vector((0, 0, 1)), .9)
                if h[0] is not None and h[0][2] - .012 < p[2] and h[0][2] < .06: p[2] = h[0][2] - .012 - .25 * abs(w)
            v.append(p)
    g = np.array(v).reshape(nt + 1, nu + 1, 3)
    for _ in range(3): g[1:-1] = g[1:-1] * .5 + (g[:-2] + g[2:]) * .25
    v = list(g.reshape(-1, 3))
    v = np.array(v); m = nu + 1; f = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(nt) for j in range(nu)]; pins = np.repeat(np.arange(nt + 1) / nt < .5 / nt, m) * 1.; q = np.repeat(np.arange(nt + 1) / nt, m); out = relax(v, f, 1, .4, pins) if not frames else drape(v, f, pins, [body_mesh(T, lambda c: abs(c[0]) < .5)] + [(p.v, p.f) for p in more], frames=frames, grow=.0, stiff=stiff, bend=.9, gap=.008, quality=6, air=1.2)
    if ragged: out = tatter(out.reshape(nt + 1, m, 3), ragged / length, rng, False).reshape(-1, 3)
    # which link of the cloak
    y = out[:, 1]; w = np.zeros((len(out), len(BONES))); cy = P.rest[BI['padL']][1] + .02 - (P.rest[BI['hips'], 1] - P.at[BI['hips'], 1]); link = (P.rest[BI['padL']][1] - .36) / 3; t = np.clip((cy - y) / link, -1, 3); on = sm(t, -.05, .45)
    CW = np.zeros((len(out), 3)); CW[:, 0] = np.clip(1.5 - t, 0, 1); CW[:, 1] = np.clip(np.minimum(t - .5, 2.5 - t), 0, 1); CW[:, 2] = np.clip(t - 1.5, 0, 1); T.cape = True; w[:, BI['chest']] = 1 - on
    for i in range(3): w[:, BI[f'cape{i}']] = CW[:, i] * on
    if trim: G = out.reshape(nt + 1, m, 3); bands(T, G, w.reshape(nt + 1, m, -1), trim, False, max(1, round(trimw / (length / nt))), 2, metal=trimmetal)
    ids = np.unique([i for g in f for i in g]); mp = {int(a): k for k, a in enumerate(ids)}; out, w = out[ids], w[ids]; f = [[mp[int(i)] for i in g] for g in f]; v2, f2, w2 = hem(out, f, w, thick, .02); return T.add(lighten(Piece(v2, f2, w2, paint, layer, gloss, 0., 70, name), tris))

# ── heads ───────────────────────────────────────────────────────────────────────
def ball(T): return T.round('head')
def tuft(R, u, t, du, dt, L, wd, lift, curl=0., n=4, grav=0., out0=.002):
    """A lock of hair along the skull: from (u, t) in the direction (du, dt), `L` metres long. -> points"""
    p = R.at(np.array([u]), np.array([t]), out0)[0]; pts = [p]; r = .1; q = np.array([u, t], float); step = L / n
    for i in range(n):
        s = max(.25, np.sin(np.pi * q[1])); q = q + np.array([du / s, dt / np.pi]) * step / r; k = (i + 1) / n; pts.append(R.at(np.array([q[0]]), np.array([np.clip(q[1], .02, .985)]), out0 + lift * np.sin(k * np.pi * .8) + curl * k * k)[0] - [0, grav * k * k, 0])
    return np.array(pts)
def lock(pts, c, wd, th, w, paint, tint=1.):
    """One mass of hair: rounded across, thick in the middle, running out in a point; dark at the root, touched with light towards the end."""
    m = len(pts); t = unit(np.gradient(pts, axis=0)); up = unit(pts - c); sd = unit(np.cross(t, up)); nn = unit(np.cross(sd, t)); q = np.linspace(0, 1, m); prof = (.80 + .20 * np.sin(np.clip(q * 1.05 + .08, 0, 1) * np.pi)) * np.maximum(0, 1 - q ** 2.6) ** .75 + .02; S = np.array([-1, -.42, .42, 1]); v = np.concatenate([pts + sd * (wd * s * prof)[:, None] + nn * (th * (1 - s * s) * (.35 + .65 * prof) - th * .25)[:, None] for s in S]); f = [[a * m + i, (a + 1) * m + i, (a + 1) * m + i + 1, a * m + i + 1] for a in range(3) for i in range(m - 1)]
    return v, f, np.concatenate([nn + sd * s * .75 + up * .35 for s in S]), np.clip(np.repeat(rgb(paint)[None] * tint, m * 4, 0) * np.tile(np.interp(q, [0, .35, .75, 1], [.80, .94, 1.12, 1.02]), 4)[:, None] * np.repeat([.88, 1.04, 1.04, .90], m)[:, None], 0, 1)
def hair(T, paint, style='short', seed=3, hl=None, gloss=.34, thick=1., big=1.):
    """A few dozen modelled masses in rows, from the nape and the brow up to the crown, each row over the ends of the one below... as a carver would lay them."""
    R = ball(T); rng = np.random.default_rng(seed); hl = hl or face.hairline; V, F, N, C, o = [], [], [], [], 0; c = R.c
    def add(pts, wd, th, tint):
        nonlocal o
        v, f, nn, cc = lock(pts, c, wd, th, None, paint, tint); V.append(v); F.extend([[i + o for i in q] for q in f]); N.append(unit(nn)); C.append(cc); o += len(v)
    nu, nt = 44, 9; U = np.linspace(0, 2 * np.pi, nu, endpoint=False); lows = hl(U); g = np.array([[R.at(np.array([u]), np.array([l + .008 + (1 - l - .016) * i / nt]), .0015 + .007 * thick * sm(i / nt, 0, .3) * (style != 'shaved'))[0] for u, l in zip(U, lows)] for i in range(nt + 1)]); V.append(g.reshape(-1, 3)); F.extend([[i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j] for i in range(nt) for j in range(nu)]); N.append(unit(g.reshape(-1, 3) - c)); C.append(np.tile(rgb(paint) * .84, (g.size // 3, 1))); o += g.size // 3
    tone = lambda: .88 + .22 * rng.random()
    if style == 'shaved': rows = []
    else: rows = [(.0, 34), (.13, 32), (.28, 27), (.45, 22), (.62, 16), (.80, 10), (.93, 5)]
    for k, (q, n) in enumerate(rows):
        n = max(4, round(n / big))
        for i in range(n):
            u = (i + .5 * (k % 2) + rng.normal(0, .24)) / n * 2 * np.pi - np.pi; a = abs(u); s = np.sign(u) or 1; l = hl(np.array([u]))[0]; t = l + (1 - l) * q + rng.normal(0, .014); jt = rng.normal(0, .26)
            if style == 'short':
                # brushed forwards from the crown, down at the sides and behind; roots lie high, points low
                L = rng.uniform(.044, .074) * big ** .5; t0 = min(.985, t + L * .70 / (np.pi * .1)); part = .55 * sm(t0, .60, .80); d = ((jt - .35 * np.sin(u) + part) if a < 1.2 else jt * .5 - .12 * s + part * np.cos(u)); add(tuft(R, u - d * .22, t0, d, -1., L * (.80 if q < .1 and a < 1.0 else 1), 0, .007 * thick, n=5, curl=.0005, out0=.0025), rng.uniform(.0085, .0135) * big * (1 if a < 1.3 else 1.25), .0052 * thick * big, tone())
            elif style in ('swept', 'tied', 'long'):
                # combed back from the brow, round the ears, to the nape
                front = a < 2.1; L = rng.uniform(.070, .115); e = {'swept': .30, 'tied': .10, 'long': -.35}[style]; d = (s * 1.0 + jt * .5, (.75 if a < .8 and q < .3 else e)) if front else (jt * .4 - (.2 * s), -.9 if style != 'tied' else (.8 if t < .55 else -.5)); add(tuft(R, u, t, d[0], d[1], L, 0, .009 * thick, n=4, out0=.003), rng.uniform(.0085, .0140) * big, .0056 * thick * big, tone())
    if style == 'long':
        for i in range(30):
            u = (i + .5) / 30 * (2 * np.pi - 2.2) + 1.1 + rng.normal(0, .02); t0 = rng.uniform(.47, .55); p = R.at(np.array([u]), np.array([t0]), .010)[0]; L = rng.uniform(.17, .23); d = unit(p * [1, 0, 1] - c * [1, 0, 1]); q = np.linspace(0, 1, 7)[:, None]; bk = abs((u + np.pi) % (2 * np.pi) - np.pi) > 2.0; pts = p + np.array([0, -1, 0]) * q * L + d * (.012 * np.sin(q * 3.0) - .034 * q * bk) + np.array([.008 * rng.normal(), 0, 0]) * np.sin(q * 5); pts[:, 2] -= .015 * q[:, 0]; add(pts, rng.uniform(.013, .018), .008, tone())
    if style == 'tied':
        kn = R.at(np.array([np.pi]), np.array([.60]), .026)[0]
        for i in range(12): a = i / 12 * 2 * np.pi; e = np.linspace(0, 1, 6)[:, None]; tw = a + e[:, 0] * 2.2; add(kn + np.c_[np.cos(tw) * .030 * np.cos(e[:, 0] * 1.4 - .2), np.sin(tw) * .030 * np.cos(e[:, 0] * 1.4 - .2), -.006 - .030 * np.sin(e[:, 0] * 1.5)], .013, .008, tone())
    P = Piece(np.concatenate(V), F, np.tile(only('head'), (o, 1)), np.clip(np.concatenate(C), 0, 1), 'hair', gloss, 0., 180, 'hair', dirt=.3); P.n = np.concatenate(N); return T.add(P)
def beard(T, paint, length=.02, seed=5, moustache=True, chin_only=False, gloss=.3, n=30):
    """A dense short coat over jaw, chin and lip that thins out into the painted shadow, and single locks where it ends."""
    P = T.P; J = P.J; rng = np.random.default_rng(seed); m_lip = face.region(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr']); V0, NN = P.v, vnormals(P.v, P.faces); my = V0[m_lip > .6][:, 1].mean(); k = abs(J['l-eye'][0]) / .031; hz = J['head'][2]; mz = V0[m_lip > .6][:, 2].max()
    f = [q for q in P.faces if P.w[q, BI['head']].mean() > .35 and abs(V0[q, 0]).max() < .1 * k and V0[q, 1].max() < my + .09 * k and V0[q, 1].min() > J['neck'][1] and V0[q, 2].min() > hz - .03 * k]; v, f, w, ids = subset(V0, f, P.w); nn, lp = NN[ids], m_lip[ids]; v1, f1, _ = subdivide(v, f); lp = subdivide(np.c_[lp, lp, lp], f)[0][:, 0]; nn = unit(subdivide(nn, f)[0]); w = subdivide(v, f, w)[2]; x, y, z = abs(v1[:, 0]), v1[:, 1], v1[:, 2]
    top = my + .002 * k + .012 * k * sm(x, .03 * k, .055 * k) + .058 * k * sm(x, .058 * k, .074 * k); b = sm(y, top + .004 * k, top - .012 * k) * np.where(x > .024 * k, 1, sm(y, my - .004 * k, my - .009 * k)) * (1 - sm(lp, .06, .25)) * sm(z, hz - .012 * k, hz + .012 * k) * sm(y, P.chin - .040 * k, P.chin - .022 * k) * (nn[:, 2] > -.4)
    if moustache: b = np.maximum(b, sm(y, my + .0085 * k, my + .0112 * k) * sm(y, my + .0205 * k, my + .0165 * k) * sm(x, .036 * k, .026 * k) * (1 - sm(lp, .10, .35)) * (z > mz - .03 * k) * .75)
    if chin_only: b *= sm(x, .034 * k, .022 * k)
    fr = sm(x, .07 * k, .02 * k); d = unit(nn * .55 + np.c_[np.zeros(len(x)), -np.ones(len(x)), .35 * fr]); nz = np.tanh(face.value_noise(v1 * [1, .22, 1], 95, seed) * 2.2); L = length * sm(b, .0, .55) * (.55 + .65 * fr * sm(y, my, P.chin)) * (1 + .30 * nz); out = v1 + nn * (.0010 + (.0040 + .0022 * nz) * sm(b, 0, .5))[:, None] + d * (L * .45)[:, None] + nn * (.0012 * nz * b)[:, None]; 
    # the edge of the coat runs where it is a tenth thick, not where the faces end
    thr = .10; nb = {}
    for q in f1:
        for i, j in zip(q, list(q[1:]) + [q[0]]): nb.setdefault(i, set()).add(j); nb.setdefault(j, set()).add(i)
    cut = out.copy()
    for i in np.where((b <= thr))[0]:
        h = [j for j in nb.get(i, ()) if b[j] > thr]
        if h: cut[i] = np.mean([out[i] + (out[j] - out[i]) * (thr - b[i]) / (b[j] - b[i]) for j in h], 0) - nn[i] * .0008
    g = [q for q in f1 if b[q].max() > thr]; g_ids = np.unique([i for q in g for i in q]); gm = {int(a): e for e, a in enumerate(g_ids)}; cut[g_ids] = even_border(cut[g_ids], [[gm[int(i)] for i in q] for q in g], 6); out = cut; v2, g, w2, ids2 = subset(out, g, w); c = np.tile(rgb(paint), (len(v2), 1)) * (.84 + .13 * nz[ids2] + .10 * b[ids2])[:, None]
    q = Piece(v2, g, w2, np.clip(c, 0, 1), 'hair', gloss, 0., 180, 'hair', dirt=.3); nq = vnormals(v2, g); q.n = unit(nq * np.sign((nq * nn[ids2]).sum()) + nn[ids2] * .5); q.most = 1500; o = [q]
    V, F, N, C, m = [], [], [], [], 0; ct = np.array([0, my, hz])
    # masses in rows from the cheek down, the lowest hanging free under the chin
    ok = np.where(b > .35)[0]; ang = np.arctan2(v1[:, 0], v1[:, 2] - hz + .02 * k); ys = np.linspace(my + .045 * k, P.chin + .002 * k, 7)
    for ri, yy in enumerate(ys):
        if ri < 5: continue
        cnt = (4, 6, 12, 14, 14, 13, 11)[ri]
        for c0 in range(cnt):
            a0 = ((c0 + .5 * (ri % 2) + rng.normal(0, .15)) / cnt * 2 - 1) * 1.55; score = abs(ang[ok] - a0) * .07 + abs(y[ok] - yy); i = ok[score.argmin()]
            if score.min() > .012 * k: continue
            e = np.linspace(0, 1, 5)[:, None]; low = ri >= 5; L = length * (rng.uniform(1.15, 1.6) if low else rng.uniform(1.0, 1.35)) * (.75 + .35 * fr[i]); side = np.sign(v1[i, 0]) * (1 - fr[i]); dd = unit(np.array([-side * .45, -1., .20 * fr[i]]) - nn[i] * .10 + rng.normal(0, .05, 3)); dd = dd if low else unit(dd - nn[i] * (dd @ nn[i])); pts = out[i] + nn[i] * .0012 - dd * L * .62 + dd * e * L + nn[i] * .0030 * np.sin(e * np.pi * .75); vv, ff, n2, cc = lock(pts, ct, rng.uniform(.0095, .0130), .0060, None, paint, .86 + .24 * rng.random()); V.append(vv); F += [[q + m for q in t] for t in ff]; N.append(unit(n2)); C.append(cc); m += len(vv)
    if moustache:
        for sd in (-1, 1):
            for u in (.30, .62): e = np.linspace(0, 1, 5)[:, None]; p0 = np.array([sd * (.003 + .012 * u) * k, my + (.0172 - .002 * u) * k, 0]); h = T.tree(('head',)).ray_cast(Vector((p0[0], p0[1], .5)), Vector((0, 0, -1)), 1.); p = np.array(h[0]) if h[0] is not None else p0; pts = p + np.array([sd * .024, -.0045 - .006 * u, -.008 - .006 * u]) * e * k + np.array([0, .001, .0035]) * np.sin(e * np.pi * .8); vv, ff, n2, cc = lock(pts, ct, .0044, .0030, None, paint, .90 + .15 * rng.random()); V.append(vv); F += [[q + m for q in t] for t in ff]; N.append(unit(n2)); C.append(cc); m += len(vv)
    if V: t = Piece(np.concatenate(V), F, np.tile(only('head'), (m, 1)), np.clip(np.concatenate(C), 0, 1), 'hair', gloss, 0., 180, 'hair', dirt=.3); t.n = np.concatenate(N); o.append(t)
    return T.add(o)
def helmet(T, paint, trim=None, kind='sallet', pad=.022, gloss=.55, rim=.007, comb=.016, coif=None, plume=None):
    R = ball(T); W = only('head'); k = dict(layer='steel', gloss=gloss, metal=1.); o = []; w2 = lambda u: abs((u + np.pi) % (2 * np.pi) - np.pi)
    cb = lambda u, t, p, q: pad + comb * np.maximum(np.exp(-(np.sin(u) / .16) ** 2) * sm(t, .55, .8), 0) + .0 * t
    if kind == 'sallet':
        # open in front, long over the neck
        low = lambda u: np.interp(w2(u), [0, .55, .95, 1.25, 1.9, np.pi], [.655, .63, .50, .30, .235, .225]); g = grid(R, (0, 2 * np.pi), (low, .985), 40, 14, lambda u, t, p, q: cb(u, t, p, q) + .020 * (1 - sm(q, 0, .3)) * sm(w2(u), 1.6, 2.8) + .006 * (1 - sm(q, 0, .15)), closed=True); o.append(plate(g, W, paint, .003, rim * 1.4, closed=True, trim=trim, name='helmet', **k)); o += dome_cap(g, W, paint, k)
        for i in range(-4, 5): u = i * .30; o.append(rivet(R.at(np.array([u]), np.array([low(np.array([u]))[0] + .055]), pad + .003)[0], unit(R.dir(np.array([u]), .66)[0]), W, trim or paint, k))
    elif kind == 'barbute':
        # a slit for the eyes, a slot for the breath
        low = lambda u: np.interp(w2(u), [0, .13, .3, 1.2, 2.0, np.pi], [.30, .16, .14, .13, .17, .19]); g1 = grid(R, (lambda t: np.interp(t, [.12, .30, .425, .455, .55, .585, .60, 1], [.16, .12, .10, .56, .62, .50, .06, .0]), lambda t: 2 * np.pi - np.interp(t, [.12, .30, .425, .455, .55, .585, .60, 1], [.16, .12, .10, .56, .62, .50, .06, .0])), (lambda u: low(u), .985), 46, 30, lambda u, t, p, q: cb(u, t, p, q) + .012 * np.exp(-(w2(u) / .35) ** 2) * sm(t, .75, .5) + .006 * (1 - sm(q, 0, .1))); o.append(plate(g1, W, paint, .003, rim, trim=trim, name='helmet', **k)); o += dome_cap(g1, W, paint, k)
    elif kind == 'kettle':
        low = lambda u: np.full_like(u, .60); g = grid(R, (0, 2 * np.pi), (.60, .985), 32, 9, lambda u, t, p, q: cb(u, t, p, q), closed=True); o.append(plate(g, W, paint, .003, 0, closed=True, trim=trim, name='helmet', **k)); o += dome_cap(g, W, paint, k); c = g[0]; m = c.mean(0); d = unit((c - m) * [1, 0, 1]); br = np.stack([c + [0, .004, 0], c + d * .022 + [0, -.006, 0], c + d * .045 + [0, -.022, 0], c + d * .062 + [0, -.036, 0]]); o.append(plate(br, W, paint, .003, rim, closed=True, trim=trim, name='brim', **k))
    if coif:
        low = lambda u: np.interp(w2(u), [0, .4, .75, 1.0, np.pi], [.20, .215, .30, .62, .62]); g = grid(R, (lambda t: np.interp(t, [.18, .245, .30, .5, .66], [.0, .02, .56, .74, .62]), lambda t: 2 * np.pi - np.interp(t, [.18, .245, .30, .5, .66], [.0, .02, .56, .74, .62])), (.16, .66), 34, 12, .008); o.append(plate(g, W, coif, .003, 0, name='coif', layer='mail', gloss=.5, metal=1.))
    return T.add(o)
def dome_cap(g, W, paint, k):
    r = g[-1]; c = r.mean(0) + [0, .002, 0]; v = np.concatenate([r, [c]]); m = len(r); return [Piece(v, [[j, (j + 1) % m, m] for j in range(m)] if np.cross(r[1] - r[0], c - r[0])[1] > 0 else [[(j + 1) % m, j, m] for j in range(m)], np.tile(W, (m + 1, 1)), paint, crease=60, name='cap', **k)]
def rivet(p, n, W, paint, k): t = unit(np.cross(n, [0, 1, .1])); return tube([p, p + n * .0025, p + n * .004], [.005, .0042, .001], W, paint, n=6, up=t, **k)
