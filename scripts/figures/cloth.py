"""Cloth, hair and hats: hung on the body and left to fall."""
from armour import *
from human import base
import face
def tights(T, keep, pad, bones=None, fine=1):
    b = base(); P = T.P; f = [[c[0] for c in q] for q in b.group['helper-tights']]; f = [q for q in f if keep(P.v[q].mean(0))]; v, f, _, ids = subset(P.v, f, P.w); w = nearest_weights(T, v, bones); n = vnormals(v, f)
    for _ in range(fine): v, f, w = subdivide(v, f, w)
    v = relax(v, f, 3, .5); n = vnormals(v, f); n *= np.sign((n * (v - v.mean(0))).sum()); p = pad(v) if callable(pad) else np.full(len(v), pad); return v + n * p[:, None], f, w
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
def shirt(T, paint, sleeve=1., low=None, pad=.012, grow=.09, layer='linen', gloss=.12, neck=.0, frames=26, tris=2600, open_=0., name='shirt', stiff=6, bend=.4):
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
        if c[1] > ny - .045 + neck + .35 * abs(c[2] - J['neck'][2]) * (c[2] < 0): return False
        return not (open_ and c[2] > 0 and abs(c[0]) < .016 + .5 * (c[1] - (ny - open_)) * (c[1] > ny - open_) and c[1] > ny - open_)
    v, f, w = tights(T, keep, pad); e = border(v, f); pins = e * 1.0; out = drape(v, f, pins, [body_mesh(T, lambda c: c[1] > low - .25)], frames=frames, grow=grow, stiff=stiff, bend=bend, gap=.004, quality=5)
    v2, f2, w2 = hem(relax(out, f, 1, .3), f, w, .004, .012); w2 = np.concatenate([w, w2[len(w):]]); return T.add(lighten(Piece(v2, f2, w2, paint, layer, gloss, 0., 70, name), tris))
def trousers(T, paint, end=.20, pad=.012, grow=.10, layer='wool', gloss=.12, tris=2000, top=None, frames=26):
    P = T.P; top = P.at[BI['spine']][1] - .02 if top is None else top; keep = lambda c: end < c[1] < top and (abs(c[0]) < .30); v, f, w = tights(T, keep, pad); e = border(v, f); out = drape(v, f, e * 1., [body_mesh(T, lambda c: c[1] < top + .2 and abs(c[0]) < .32)], frames=frames, grow=grow, stiff=8, bend=.6, gap=.004, quality=5)
    return T.add(lighten(Piece(relax(out, f, 1, .3), f, w, paint, layer, gloss, 0., 70, 'trousers'), tris))
def leg_w(T, v, y0, y1, legs=.8, mid=.09, knees=True):
    """How a skirt follows two legs: not at all at the belt, more and more further down."""
    k = sm(v[:, 1], y0, y1) * legs; s = sm(v[:, 0], -mid, mid); w = np.zeros((len(v), len(BONES))); w[:, BI['hips']] = 1 - k; kn = sm(v[:, 1], T.j('l-knee')[1] + .06, T.j('l-knee')[1] - .30) * .55 if knees else np.zeros(len(v))
    for sd, q in (('L', s), ('R', 1 - s)): w[:, BI['leg' + sd]] = k * q * (1 - kn); w[:, BI['shin' + sd]] = k * q * kn
    return w
def skirt(T, paint, y0, y1, flare=1.35, pleats=9, amp=.018, u=(0, 2 * np.pi), layer='wool', gloss=.12, pad=.014, frames=60, tris=2200, grow=.0, legs=.8, more=(), ragged=0., seed=1, stiff=10, bend=1.2, nt=30, nu=110, trim=None, trimw=.03, slit=(), name='skirt', thick=.004, wind=0., mass=.4):
    """A skirt, a tabard, the lower half of a gown: from height y0 down to y1. `u` its part of the round; `slit` angles where it is open."""
    rng = np.random.default_rng(seed); R = Round(T, ('hips', 'spine', 'chest', 'legL', 'legR'), [0, y0, -.005], [0, y0 - .24, -.005], ID, nt=12, far=.34, soft=2, keep=4, more=more); cl = u[1] - u[0] > 6.2; U = np.linspace(u[0], u[1], nu + 1)[:nu if cl else nu + 1]; q = np.linspace(0, 1, nt + 1); ph = rng.random(5) * 6
    Uu, Q = np.meshgrid(U, q); L = y0 - y1; r = np.maximum.accumulate(R.radius(Uu, np.clip(Q * L / .24, 0, 1)) + pad, 0); r = r * (1 + (flare - 1) * Q * L / .8) + amp * sm(Q, 0, .35) * (np.cos(Uu * pleats + ph[0]) + .6 * np.cos(Uu * (pleats * 1.7) + ph[1]))
    v = np.stack([np.sin(Uu) * r, y0 - L * Q, np.cos(Uu) * r - .005], -1).reshape(-1, 3); m = len(U); at = lambda i, j: i * m + j % m; f = [[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] for i in range(nt) for j in range(m if cl else m - 1)]
    pins = (Q.reshape(-1) < .5 / nt) * 1.; bod = body_mesh(T, lambda c: c[1] < y0 + .1 and abs(c[0]) < .32); cols = [bod] + [(p.v, p.f) for p in more]
    out = drape(v, f, pins, cols, frames=frames, grow=grow, stiff=stiff, bend=bend, gap=.006, quality=6, mass=mass)
    if ragged: cut = ragged * (.5 + .5 * face.value_noise(np.c_[np.sin(Uu).ravel() * .3, 0 * v[:, 1], np.cos(Uu).ravel() * .3], 38, seed)) + ragged * .5 * rng.random(m)[np.tile(np.arange(m), nt + 1)]; low = y1 + cut; hid = out[:, 1] - out[:, 1].min() < 0; f = [g for g in f if np.mean([Q.ravel()[i] * L for i in g]) < L - np.mean([cut[i] for i in g])]
    w = leg_w(T, out, y0 - .06, y0 - .46, legs); c = np.tile(rgb(paint), (len(out), 1))
    if trim: b = (1 - Q.ravel()) * L < trimw; c[b] = rgb(trim)
    if not cl and trim: e = np.minimum(Uu - u[0], u[1] - Uu).ravel() * .2 < trimw * .8; c[e] = rgb(trim)
    ids = np.unique([i for g in f for i in g]); mp = {int(a): k for k, a in enumerate(ids)}; out, w, c = out[ids], w[ids], c[ids]; f = [[mp[int(i)] for i in g] for g in f]; n0 = len(out); v2, f2, w2 = hem(out, f, w, thick, .015); P = Piece(v2, f2, w2, '#000000', layer, gloss, 0., 70, name); bd = np.where(border(out, f))[0]; P.c = np.concatenate([c, c[bd], c[bd] * .8]); return T.add(lighten(P, tris))
def cape(T, paint, length=1.15, width=.62, layer='wool', gloss=.12, frames=80, tris=2200, more=(), ragged=0., seed=2, collar=.10, lining=None, amp=.02, gather=.55, name='cape', back=.05, stiff=8):
    """Hangs from the shoulders and down the back."""
    P = T.P; J = P.J; rng = np.random.default_rng(seed); nu, nt = 60, 44; R = T.round('trunk'); y0 = J['neck'][1] - .015; tr = T.tree(('chest', 'padL', 'padR', 'head', 'armL', 'armR', 'spine', 'hips'), more); s = np.linspace(-1, 1, nu + 1); v = []
    for i in range(nt + 1):
        q = i / nt
        for a in s:
            # the upper edge lies round the neck, then over the shoulders, then falls
            top = np.array([np.sin(a * 1.75) * .115, y0 + .012 - .05 * (abs(a) > .75) * (abs(a) - .75) * 4 * .5, J['neck'][2] - np.cos(a * 1.75) * .105]); d = q * length; hang = np.array([a * (width / 2) * (.75 + .5 * q), y0 - .02 - d, -.20 - back - .05 * q + amp * np.cos(a * 11 + 1.3) * sm(q, .1, .5)]); k = sm(q, 0, .22); p = top * (1 - k) + hang * k
            if k < .98:
                h = tr.ray_cast(Vector((p[0], p[1] + .4, p[2])), Vector((0, -1, 0)), .8); y = h[0][1] + .016 if h[0] is not None and h[0][1] < y0 + .05 else -9
                if y > p[1]: p[1] = y
                h = tr.ray_cast(Vector((p[0], p[1], -.6)), Vector((0, 0, 1)), .8)
                if h[0] is not None and h[0][2] - .014 < p[2]: p[2] = h[0][2] - .014
            v.append(p)
    v = np.array(v); m = nu + 1; f = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(nt) for j in range(nu)]; pins = np.repeat(np.arange(nt + 1) / nt < .5 / nt, m) * 1.; q = np.repeat(np.arange(nt + 1) / nt, m); out = drape(v, f, pins, [body_mesh(T, lambda c: abs(c[0]) < .5)] + [(p.v, p.f) for p in more], frames=frames, grow=.0, stiff=stiff, bend=.9, gap=.008, quality=6, air=1.2)
    if ragged: cut = ragged * (.4 + .6 * rng.random(m)); f = [g for g in f if np.mean([q[i] for i in g]) * length < length - np.mean([cut[i % m] for i in g])]
    # which link of the cloak
    y = out[:, 1]; w = np.zeros((len(out), len(BONES))); cy = P.rest[BI['padL']][1] + .02 - (P.rest[BI['hips'], 1] - P.at[BI['hips'], 1]); link = (P.rest[BI['padL']][1] - .36) / 3; t = np.clip((cy - y) / link, -1, 3); on = sm(t, -.05, .45)
    CW = np.zeros((len(out), 3)); CW[:, 0] = np.clip(1.5 - t, 0, 1); CW[:, 1] = np.clip(np.minimum(t - .5, 2.5 - t), 0, 1); CW[:, 2] = np.clip(t - 1.5, 0, 1); T.cape = True; w[:, BI['chest']] = 1 - on
    for i in range(3): w[:, BI[f'cape{i}']] = CW[:, i] * on
    ids = np.unique([i for g in f for i in g]); mp = {int(a): k for k, a in enumerate(ids)}; out, w = out[ids], w[ids]; f = [[mp[int(i)] for i in g] for g in f]; v2, f2, w2 = hem(out, f, w, .005, .02); return T.add(lighten(Piece(v2, f2, w2, paint, layer, gloss, 0., 70, name), tris))

# ── heads ───────────────────────────────────────────────────────────────────────
def ball(T): return T.round('head')
def tuft(R, u, t, du, dt, L, wd, lift, curl=0., n=4, grav=0., out0=.002):
    """A lock of hair along the skull: from (u, t) in the direction (du, dt), `L` metres long. -> points"""
    p = R.at(np.array([u]), np.array([t]), out0)[0]; pts = [p]; r = .1; q = np.array([u, t], float); step = L / n
    for i in range(n):
        s = max(.25, np.sin(np.pi * q[1])); q = q + np.array([du / s, dt / np.pi]) * step / r; k = (i + 1) / n; pts.append(R.at(np.array([q[0]]), np.array([np.clip(q[1], .02, .985)]), out0 + lift * np.sin(k * np.pi * .8) + curl * k * k)[0] - [0, grav * k * k, 0])
    return np.array(pts)
def lock(pts, c, wd, th, w, paint, tint=1.):
    """A flat, pointed lock with a ridge: five points across a turn, no picture needed."""
    m = len(pts); t = unit(np.gradient(pts, axis=0)); up = unit(pts - c); sd = unit(np.cross(t, up)); nn = unit(np.cross(sd, t)); q = np.linspace(0, 1, m); prof = (.55 + .45 * np.sin(np.clip(q * 1.15 + .12, 0, 1) * np.pi)) * (1 - q ** 3) + .02; v = np.concatenate([pts - sd * (wd * prof)[:, None], pts + nn * (th * prof)[:, None], pts + sd * (wd * prof)[:, None]]); f = [[a * m + i, (a + 1) * m + i, (a + 1) * m + i + 1, a * m + i + 1] for a in range(2) for i in range(m - 1)]
    return v, f, np.concatenate([nn - sd * .55, nn, nn + sd * .55]), np.repeat(rgb(paint)[None] * tint, m * 3, 0) * np.tile(np.linspace(.72, 1.06, m), 3)[:, None]
def hair(T, paint, style='short', n=260, seed=3, hl=None, gloss=.42):
    R = ball(T); rng = np.random.default_rng(seed); hl = hl or face.hairline; V, F, N, C, o = [], [], [], [], 0; c = R.c
    def add(pts, wd, th, tint):
        nonlocal o
        v, f, nn, cc = lock(pts, c, wd, th, None, paint, tint); V.append(v); F.extend([[i + o for i in q] for q in f]); N.append(unit(nn)); C.append(cc); o += len(v)
    # a cap under the locks, so that no skin shines through
    nu, nt = 44, 9; U = np.linspace(0, 2 * np.pi, nu, endpoint=False); g = np.array([[R.at(np.array([u]), np.array([hl(np.array([u]))[0] + .012 + (1 - hl(np.array([u]))[0] - .02) * i / nt]), .0035 + .006 * sm(i / nt, 0, .4) * (style != 'shaved'))[0] for u in U] for i in range(nt + 1)]); k = o; V.append(g.reshape(-1, 3)); F.extend([[k + i * nu + j, k + i * nu + (j + 1) % nu, k + (i + 1) * nu + (j + 1) % nu, k + (i + 1) * nu + j] for i in range(nt) for j in range(nu)]); N.append(unit(g.reshape(-1, 3) - c)); C.append(np.tile(rgb(paint) * .62, (len(g.reshape(-1, 3)), 1))); o += g.size // 3
    if style != 'shaved':
        for i in range(n):
            u = rng.random() * 2 * np.pi - np.pi; h = hl(np.array([u]))[0]; t = 1 - (1 - h) * np.sqrt(rng.random()) * .98; a = abs(u); jt = rng.normal(0, .18); tint = .82 + .34 * rng.random(); s = np.sign(u) or 1
            if style == 'short':
                # grows from the crown: forwards on top, down at the sides and behind
                front = a < 1.0; L = rng.uniform(.030, .052) * (1.15 if t > .75 else .8); add(tuft(R, u, t, (jt - .25 * np.sin(u)) if front else jt * .5, -1. , L, 0, .006 + .006 * rng.random(), n=3, curl=.003), rng.uniform(.0065, .0105), .0035, tint)
            elif style == 'swept':
                L = rng.uniform(.06, .10); add(tuft(R, u, t, s * (.9 if a < 2.4 else .1) + jt, .55 if a < 1.2 and t < .86 else -.55, L, 0, .010 + .01 * rng.random(), n=4), rng.uniform(.008, .013), .0045, tint)
            elif style in ('long', 'tied'):
                back = style == 'tied'; L = rng.uniform(.09, .14); add(tuft(R, u, t, s * (.75 if a < 1.9 else .15) + jt * .6, (-.35 if not back else -.10) if a < 1.9 else (-.9 if not back else (.35 if t < .5 else -.5)), L, 0, .010, n=5), rng.uniform(.010, .015), .005, tint)
        if style == 'long':
            for i in range(90):
                u = rng.uniform(1.15, 2 * np.pi - 1.15); t0 = rng.uniform(.42, .56); p = R.at(np.array([u]), np.array([t0]), .010)[0]; L = rng.uniform(.18, .27); d = unit(p * [1, 0, 1] - c * [1, 0, 1]); m = 6; q = np.linspace(0, 1, m)[:, None]; pts = p + np.array([0, -1, 0]) * q * L + d * (.012 * np.sin(q * 3.0) - .030 * q * (abs((u + np.pi) % (2 * np.pi) - np.pi) > 2.2)) + rng.normal(0, .006, (1, 3)) * q; pts[:, 2] -= .02 * q[:, 0]; add(pts, rng.uniform(.010, .017), .005, .75 + .4 * rng.random())
        if style == 'tied':
            kn = R.at(np.array([np.pi]), np.array([.60]), .028)[0]
            for i in range(46): a = rng.random() * 2 * np.pi; b = rng.random() * np.pi; q0 = kn + np.array([np.cos(a) * .030, np.sin(a) * .030, -.008]); e = np.linspace(0, 1, 5)[:, None]; tw = a + e[:, 0] * 2.4; pts = kn + np.c_[np.cos(tw) * .032 * np.cos(e[:, 0] * 1.4 - .2), np.sin(tw) * .032 * np.cos(e[:, 0] * 1.4 - .2), -.004 - .030 * np.sin(e[:, 0] * 1.5)]; vv = add(pts, .010, .006, .8 + .35 * rng.random())
    P = Piece(np.concatenate(V), F, np.tile(only('head'), (o, 1)), np.clip(np.concatenate(C), 0, 1), 'hair', gloss, 0., 180, 'hair', dirt=.3); P.n = np.concatenate(N); return T.add(P)
def beard(T, paint, length=.05, n=170, seed=5, moustache=True, chin_only=False, gloss=.35):
    """Roots along jaw, chin and lip; each lock falls and leans to the chin."""
    P = T.P; J = P.J; rng = np.random.default_rng(seed); b = base(); m_lip = face.region(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr']); ids = P.body; V0, NN = P.v, vnormals(P.v, P.faces); my = V0[m_lip > .6][:, 1].mean(); k = abs(J['l-eye'][0]) / .031; x = abs(V0[ids, 0]); y = V0[ids, 1]; z = V0[ids, 2]; hz = J['head'][2]
    top = np.where(x > .026 * k, my + .012 * k + .055 * k * sm(x, .040 * k, .075 * k), my - .012 * k); ok = (P.w[ids, BI['head']] > .6) & (y < top) & (y > P.chin - .012) & (z > hz - .012 * k) & (m_lip[ids] < .12) & (NN[ids, 1] < .75); 
    if chin_only: ok &= x < .028 * k
    R0 = ids[ok]; V, F, N, C, o = [], [], [], [], 0; c = np.array([0, my, hz])
    def add(pts, wd, th, tint):
        nonlocal o
        v, f, nn, cc = lock(pts, c, wd, th, None, paint, tint); V.append(v); F.extend([[i + o for i in q] for q in f]); N.append(unit(nn)); C.append(cc); o += len(v)
    for i in rng.choice(R0, min(n, len(R0) * 3)):
        p = V0[i] + rng.normal(0, .002, 3); nn = NN[i]; f = sm(abs(p[0]), .075 * k, .02 * k); L = length * (.45 + .75 * f) * rng.uniform(.75, 1.2); d = unit(np.array([-np.sign(p[0]) * .22 * (1 - f), -1., .30 * f]) + nn * .35 + rng.normal(0, .08, 3)); q = np.linspace(0, 1, 5)[:, None]; pts = p - nn * .002 + d * q * L + nn * (.008 * np.sin(q * np.pi * .8)) + np.array([0, 0, -.012]) * q * q; add(pts, rng.uniform(.0065, .011), .0045, .78 + .4 * rng.random())
    if moustache:
        for i in range(38): s = rng.choice([-1, 1]); u = rng.random(); a = np.array([s * (.004 + .022 * u) * k, my + (.0135 - .004 * u) * k, 0]); j = R0 if False else ids[(P.w[ids, BI['head']] > .6)]; h = T.tree(('head',)).ray_cast(Vector((a[0], a[1], a[2] + .5)), Vector((0, 0, -1)), 1.); p = np.array(h[0]) if h[0] is not None else a; q = np.linspace(0, 1, 4)[:, None]; pts = p + np.array([s * .016, -.013, -.004 * u]) * q * k + np.array([0, 0, .004]) * np.sin(q * np.pi * .7) + [0, 0, .001]; add(pts, .0042, .003, .8 + .35 * rng.random())
    q = Piece(np.concatenate(V), F, np.tile(only('head'), (o, 1)), np.clip(np.concatenate(C), 0, 1), 'hair', gloss, 0., 180, 'hair', dirt=.3); q.n = np.concatenate(N); return T.add(q)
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
