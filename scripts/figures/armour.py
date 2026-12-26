"""Pieces of dress, each cut from the body it is for. Left side first; `both` gives the right."""
from wear import *
D2R = np.pi / 180
class Ball:
    """The head seen from its middle: u round it, t from straight down (0) to straight up (1)."""
    def __init__(s, D, c, bones=('head',), nu=72, nt=40, pad=0., soft=3, keep=6, more=(), stretch=(1, 1, 1)):
        s.c = np.asarray(c, float); s.nu, s.nt = nu, nt; tr = D.tree(bones, more); r = np.full((nt + 1, nu), np.nan)
        for i in range(nt + 1):
            for k in range(nu):
                d = s.dir(k / nu * 2 * np.pi, i / nt); h = tr.ray_cast(Vector(s.c + d * .4), Vector(-d), .4)
                if h[0] is not None: r[i, k] = .4 - h[3]
        for k in range(nu): ok = ~np.isnan(r[:, k]); r[:, k] = np.interp(np.arange(nt + 1), np.where(ok)[0], r[ok, k])
        raw = r.copy()
        def soften(q):
            c = np.fft.rfft(q, axis=1); n = np.arange(c.shape[1]); sinp = np.sin(np.linspace(0, np.pi, nt + 1))[:, None]; q = np.fft.irfft(c * np.exp(-(n / np.maximum(keep * sinp, .3)) ** 4), nu, axis=1)
            g = np.exp(-.5 * (np.arange(-3 * soft, 3 * soft + 1) / soft) ** 2); g /= g.sum(); p = np.pad(q, ((3 * soft, 3 * soft), (0, 0)), mode='edge'); return np.stack([np.convolve(p[:, k], g, 'valid') for k in range(nu)], 1)
        for _ in range(5): r = soften(np.maximum(r, raw))
        s.r = r + soften(np.maximum(0, raw - r)) + pad
    def dir(s, u, t): a = np.asarray(t) * np.pi; return np.stack([np.sin(u) * np.sin(a), -np.cos(a) * np.ones_like(u), np.cos(u) * np.sin(a)], -1)
    radius = None
    def at(s, u, t, out=0.):
        u, t = np.broadcast_arrays(np.asarray(u, float), np.asarray(t, float)); U = u % (2 * np.pi) / (2 * np.pi) * s.nu; T = np.clip(t, 0, 1) * s.nt; i = np.minimum(T.astype(int), s.nt - 1); j = U.astype(int) % s.nu; k = (j + 1) % s.nu; fu, ft = U - np.floor(U), T - i
        r = (s.r[i, j] * (1 - fu) + s.r[i, k] * fu) * (1 - ft) + (s.r[i + 1, j] * (1 - fu) + s.r[i + 1, k] * fu) * ft + out; return s.c + s.dir(u, t) * r[..., None]

ID = np.eye(3)
class Tailor(Dressed):
    """The rounds are measured once and shared by everything that goes over them."""
    def __init__(s, P, solid=.003): super().__init__(P); s._r = {}; s.solid = solid  # how thick iron and leather are where nobody says
    def j(s, n): return s.P.J[n]
    def b(s, n): return s.P.at[BI[n]]
    def round(s, n):
        if n not in s._r:
            P = s.P; F = lambda b: P.F[BI[b]]; J = P.J
            if n == 'trunk': r = Round(s, TRUNK, [0, P.at[BI['hips'], 1] - .10, -.005], [0, J['l-clavicle'][1] + .02, -.005], ID, nt=44, far=.32, soft=5, keep=3.2)
            elif n == 'waist': r = Round(s, ('hips', 'spine', 'chest', 'legL', 'legR'), [0, P.at[BI['spine'], 1] - .02, -.005], [0, P.at[BI['hips'], 1] - .20, -.005], ID, nt=30, far=.32, soft=4, keep=4)
            elif n == 'neck': c = J['neck']; r = Round(s, ('chest', 'head'), [0, c[1] - .035, c[2] - .005], [0, c[1] + .07, c[2] + .012], ID, nt=16, far=.13, soft=2, keep=4)
            elif n == 'arm': a, e, f = J['l-shoulder'], J['l-elbow'], F('armL'); d = unit(e - a); r = Round(s, ('armL', 'padL'), a - d * .035, e, f, nt=36, far=.2, soft=3, keep=5)
            elif n == 'elbow': e, f = J['l-elbow'], F('armL'); d1, d2 = unit(e - J['l-shoulder']), unit(J['l-hand'] - e); d = unit(d1 + d2); x = f[:, 0]; z = np.cross(x, -d); r = Round(s, ('armL', 'foreL', 'twistL'), e - d * .09, e + d * .09, np.c_[x, -d, unit(z)], nt=20, far=.2, soft=2, keep=4)
            elif n == 'fore': e, w = J['l-elbow'], J['l-hand']; d = unit(w - e); r = Round(s, ('foreL', 'twistL', 'handL'), e + d * .02, w + d * .012, F('foreL'), nt=30, far=.16, soft=2, keep=4)
            elif n == 'leg': h, k = J['l-upper-leg'], J['l-knee']; d = unit(k - h); r = Round(s, ('legL', 'hips'), h - d * .03, k, F('legL'), nt=36, far=.2, soft=3, keep=5)
            elif n == 'knee': k, f = J['l-knee'], F('shinL'); d = unit(unit(k - J['l-upper-leg']) + unit(J['l-ankle'] - k)); z = unit(np.cross(f[:, 0], -d)); r = Round(s, ('legL', 'shinL'), k - d * .11, k + d * .11, np.c_[f[:, 0], -d, z], nt=20, far=.2, soft=2, keep=4)
            elif n == 'shin': k, a = J['l-knee'], J['l-ankle']; d = unit(a - k); r = Round(s, ('shinL', 'footL'), k + d * .02, a - d * .0, F('shinL'), nt=34, far=.16, soft=2, keep=5)
            elif n == 'foot':
                f = F('footL'); a = J['l-ankle']; z = f[:, 2]; v = P.v[P.body][s.dom[P.body] == BI['footL']]; q = (v - a) @ z; lo, hi = q.min(), q.max(); y = .035
                r = Round(s, ('footL', 'shinL'), a * [1, 0, 1] + [0, y, 0] + z * (lo + .012), a * [1, 0, 1] + [0, y, 0] + z * (hi - .004), np.c_[f[:, 0], z, [0, 1, 0]], nt=30, far=.12, soft=2, keep=5)
            elif n == 'head': e = J['l-eye']; r = Ball(s, [0, e[1] + .012, (J['head'][2] + e[2]) / 2 - .012])
            s._r[n] = r
        return s._r[n]

    # ── plate ───────────────────────────────────────────────────────────────────
    def cuirass(s, paint, trim=None, pad=.022, keel=.016, waist=.0, neck=.86, low=.36, rim=.012, thick=.004, nu=22, nt=12, belly=.0, gloss=.55, flutes=0, **k):
        R = s.round('trunk'); W = lambda g: s.torso_w(g); out = []; k = dict(layer='steel', gloss=gloss, metal=1., **k)
        arm = lambda u, w0=.95, w1=1.45: sm(abs((u + np.pi) % (2 * np.pi) - np.pi), w0, w1)
        front = lambda u, t, p, q: pad + keel * np.exp(-(((u + np.pi) % (2 * np.pi) - np.pi) / .16) ** 2) * np.sin(np.clip(q, 0, 1) * np.pi) ** .7 + belly * np.exp(-((q - .25) / .2) ** 2) * np.cos(np.clip(u, -1.5, 1.5)) - waist * (1 - sm(q, 0, .3)) + (.0035 * np.cos(u * flutes) * sm(q, .1, .3) * (1 - sm(q, .75, .95)) if flutes else 0)
        g = grid(R, (-1.52, 1.52), (lambda u: low + .03 * np.cos(u * 1.0) * -1 + .02, lambda u: neck - .06 * np.exp(-(u / .5) ** 2) - .26 * arm(u, .95, 1.5)), nu, nt, front); out.append(plate(g, W(g), paint, thick, rim, trim=trim, name='breast', **k))
        bk = lambda u, t, p, q: pad * .8 - waist * (1 - sm(q, 0, .3)) - .006 * np.exp(-((u - np.pi) / .14) ** 2)
        g = grid(R, (np.pi - 1.55, np.pi + 1.55), (lambda u: low + .02, lambda u: neck + .05 - .26 * arm(u - np.pi, .95, 1.5)), nu - 4, nt - 2, bk); out.append(plate(g, W(g), paint, thick, rim, trim=trim, name='back', **k)); return out
    def torso_w(s, g):
        y = np.asarray(g)[..., 1]; h, sp, c = (s.b(n)[1] for n in ('hips', 'spine', 'chest')); a = sm(y, h + .02, sp + .03); b = sm(y, sp, c + .10); w = np.zeros((*y.shape, len(BONES))); w[..., BI['hips']] = 1 - a; w[..., BI['spine']] = a * (1 - b); w[..., BI['chest']] = a * b; return w
    def straps(s, paint, pad=.02, w=.02, x=.0):
        """Over the shoulders, front to back."""
        R = s.round('trunk'); a = R.at(np.array([.5]), np.array([.84]), pad + .004)[0]; c = R.at(np.array([np.pi - .52]), np.array([.9]), pad + .004)[0]; tr = s.tree(('chest', 'padL', 'padR', 'head')); pts = []
        for q in np.linspace(0, 1, 9):
            p = a + (c - a) * q; o = Vector((p[0], p[1] + .3, p[2])); h = tr.ray_cast(o, Vector((0, -1, 0)), .6); y = h[0][1] + pad * .9 if h[0] is not None else p[1]; pts.append([p[0], max(y, p[1]) if 0 < q < 1 else p[1], p[2]])
        return tube(relax_line(pts), w, only('chest'), paint, n=6, flat=.22, up=[1, 0, 0], layer='leather', gloss=.3).both()
    def gorget(s, paint, trim=None, pad=.010, high=.55, lames=2, rim=.008, gloss=.55, flare=.02, thick=.003):
        R = s.round('neck'); o = []
        for i in range(lames):
            a, b = i * high / lames - .12 * (i == 0), (i + 1) * high / lames + .06; g = grid(R, (0, 2 * np.pi), (a, b), 26, 3, lambda u, t, p, q, i=i: pad + .004 * (lames - i) + (flare * (1 - q) ** 2 if i == 0 else 0) + (.006 * q ** 2 if i == lames - 1 else 0), closed=True)
            o.append(plate(g, only({'chest': 1 - .3 * i, 'head': .3 * i}), paint, thick, rim if i in (0, lames - 1) else .0, closed=True, trim=trim, layer='steel', gloss=gloss, metal=1., name='gorget'))
        return o
    def pauldron(s, paint, trim=None, lames=4, pad=.022, size=1., rim=.009, gloss=.55, spread=1.75, ridge=.0, top=-.02, end=.52, flare=.012, crest=0., thick=.003, rims=False):
        """Lames over the point of the shoulder; the upper ones ride the shoulder, the last ones the arm."""
        R = s.round('arm'); o = []; L = R.len
        for i in range(lames):
            q0, q1 = top + (end - top) * i / lames, top + (end - top) * (i + 1.35) / lames; c = 1.42
            def out(u, t, p, q, i=i): d = (u - c); return pad * size + (lames - i) * max(.0032, thick * 1.15) + flare * q ** 3 + ridge * np.exp(-(d / .2) ** 2) + (-.055 * (1 - q) ** 2 * size if i == 0 else 0) + crest * np.exp(-((u - .55) / .16) ** 2) * (i == 0) * q
            nr = spread * (1 - .1 * i); g = grid(R, (c - nr, c + nr * .92), (q0, q1), 18, 5 if i == 0 else 3, out)
            k = i / max(1, lames - 1); o.append(plate(g, only({'pad' + 'L': (1 - k * .75) * .62, 'armL': k * .5 + .01, 'chest': .55 * (1 - k * .8)}), paint, thick, rim if (i in (0, lames - 1) or lames < 3 or rims) else .0, trim=trim, layer='steel', gloss=gloss, metal=1., name='pauldron').both())
        return sum(o, [])
    def tube_plate(s, where, t0, t1, w, paint, trim=None, pad=.008, rim=.008, u=None, nu=18, nt=7, gloss=.55, extra=None, thick=None, layer='steel', metal=1., name=''):
        R = s.round(where); f = (lambda uu, t, p, q: pad + (extra(uu, t, p, q) if extra else 0)); thick = thick or s.solid; cl = u is None; g = grid(R, (0, 2 * np.pi) if cl else u, (t0, t1), nu, nt, f, closed=cl); ww = w(g) if callable(w) else only(w); return plate(g, ww, paint, thick, rim, closed=cl, trim=trim, layer=layer, gloss=gloss, metal=metal, name=name).both()
    def arms(s, paint, trim=None, pad=.009, wing=.03, gloss=.55, rim=.007, upper=True):
        o = []
        if upper: o += s.tube_plate('arm', .50, .84, 'armL', paint, trim, pad, 0, gloss=gloss, nt=4, name='upper')
        # The cop over the elbow, with a wing that guards the bend.
        el = lambda u, t, p, q: .012 * np.sin(q * np.pi) + .016 * np.exp(-((u - 3.0) / .5) ** 2) * np.sin(q * np.pi) + wing * np.exp(-((u - 1.45) / .42) ** 2) * np.sin(q * np.pi) ** 1.5
        o += s.tube_plate('elbow', .2, .8, {'armL': .55, 'foreL': .45}, paint, trim, pad + .003, rim, u=(.72, 4.0), nu=16, nt=8, gloss=gloss, extra=el, name='couter')
        fw = lambda g: s.fore_w(g); o += s.tube_plate('fore', .2, .86, fw, paint, trim, pad, rim, gloss=gloss, nt=6, extra=lambda u, t, p, q: .004 * np.exp(-((u - 1.6) / .15) ** 2), name='vambrace'); return o
    def fore_w(s, g):
        e, w = s.j('l-elbow'), s.j('l-hand'); d = w - e; L = np.linalg.norm(d); t = (np.asarray(g) - e) @ (d / L) / L; k = sm(t, .25, .95); ww = np.zeros((*t.shape, len(BONES))); ww[..., BI['foreL']] = 1 - k; ww[..., BI['twistL']] = k; return ww
    def gauntlet(s, paint, trim=None, leather='#3a2c22', cuff=.034, gloss=.55, plates=True, rim=.006, up=.62, big=1.):
        o = s.glove(leather)
        if cuff: o += s.tube_plate('fore', up, 1.0, {'twistL': 1}, paint, trim, .014, rim, gloss=gloss, nt=5, extra=lambda u, t, p, q: cuff * (1 - q) ** 1.6, name='cuff')
        if plates:
            # Lames over the back of the hand and the first joints of the fingers.
            P = s.P; i = BI['handL']; F, a = P.F[i], P.at[i]; kn = np.linalg.norm(s.j('l-finger-3-1') - a); d = -F[:, 1]; side = np.sign((s.j('l-finger-3-3') - s.j('l-finger-3-1')) @ F[:, 0]) or 1
            fr = np.c_[F[:, 2], d, -F[:, 0] * side]; R = Round(s, ('handL',), a + d * kn * .12, a + d * kn * 1.08, fr, nt=16, far=.1, soft=2, keep=5)
            for q in range(3): g = grid(R, (-.95, .95), (q * .34 - .02, q * .34 + .4), 8, 2, (.006 + .003 * (2 - q)) * big); o += plate(g, only('handL'), paint, .002 + .003 * (big > 1), 0, layer='steel', gloss=gloss, metal=1., name='hand').both()
            for f in range(2, 6):
                p, q, e = (s.j(f'l-finger-{f}-{n}') for n in (1, 2, 3)); c, m = s.curled(f); x = unit(m - c); up = -F[:, 0] * side; n0 = unit(up - x * (up @ x)); B = np.c_[F[:, 2], x, n0]; o += box((c + m) / 2 + n0 * .009 * big, (.017 * big, np.linalg.norm(m - c) * .96, .012 * big), np.c_[unit(F[:, 2] - x * (F[:, 2] @ x)), x, n0], only('handL'), paint, bev=.35, layer='steel', gloss=gloss, metal=1., name='finger').both()
        return o
    def curled(s, f):
        """Where a finger's first link lies once the hand is closed: read off the bent mesh."""
        from human import base
        P = s.P; W = base().weights; i, w = W[f'finger{f}-1.L']; m = w > .6; a = P.v[i[m]].mean(0); k = s.j(f'l-finger-{f}-1'); return k, k + (a - k) * 2.0
    def glove(s, paint, pad=.0022, layer='leather', gloss=.3, cuff=True):
        P = s.P; b = {BI['handL'], BI['twistL']}; f = [q for q in P.faces if all(P.v[i][0] > 0 for i in q) and sum(P.w[i, BI['handL']] for i in q) / len(q) > .3]; v, f, w, ids = subset(P.v, f, P.w); n = vnormals(v, f); s.gloved = True
        return Piece(v + n * pad, f, w, paint, layer, gloss, 0., name='glove').both()
    def fauld(s, paint, trim=None, lames=4, thick=.003, pad=.02, a=.10, b=.86, rim=.007, gloss=.55, flare=.012, back=True, dip=.05):
        R = s.round('waist'); o = []
        for i in range(lames):
            q0, q1 = a + (b - a) * i / lames, a + (b - a) * (i + 1.3) / lames
            for c, sp in ((0, 1.72),) + (((np.pi, 1.5),) if back else ()):
                g = grid(R, (c - sp, c + sp), (lambda u, q0=q0: q0, lambda u, q1=q1, c=c, i=i: q1 + dip * np.cos((u - c)) * (i + 1) / lames), 20, 2, lambda u, t, p, q, i=i: pad + i * .0045 + flare * q); k = i / max(1, lames - 1) * .22; w = np.zeros((*g.shape[:2], len(BONES))); x = g[..., 0]; sd = sm(x, -.1, .1); w[..., BI['hips']] = 1 - k; w[..., BI['legL']] = k * sd; w[..., BI['legR']] = k * (1 - sd)
                o.append(plate(g, w, paint, thick, rim if i == lames - 1 else 0, trim=trim, layer='steel', gloss=gloss, metal=1., name='fauld'))
        return o
    def tassets(s, paint, trim=None, pad=.03, t0=.02, t1=.42, u=(-.75, 1.25), rim=.009, gloss=.55, point=.05, ridge=.008, legs=.62, lames=1):
        o = []; c = (u[0] + u[1]) / 2
        for i in range(lames):
            q0, q1 = t0 + (t1 - t0) * i / lames, t0 + (t1 - t0) * (i + 1.2 * (lames > 1) + (lames == 1)) / lames; last = i == lames - 1
            o += s.tube_plate('leg', q0, lambda uu, q1=q1, last=last: q1 + point * np.cos((uu - c) * 1.5) * last, {'hips': 1 - legs, 'legL': legs}, paint, trim, pad + .003 * i, rim if last else 0, u=u, nu=12, nt=6 if lames == 1 else 2, gloss=gloss, extra=lambda uu, t, p, q: ridge * np.exp(-((uu - c) / .18) ** 2) + .004 * q, name='tasset')
        return o
    def legs(s, paint, trim=None, pad=.010, gloss=.55, rim=.007, wing=.028, cuisse=True, greave=True, shin_closed=True, keel=.006):
        o = []
        if cuisse: o += s.tube_plate('leg', .40, .88, 'legL', paint, trim, pad, rim, u=(-1.7, 2.2), nu=18, nt=6, gloss=gloss, extra=lambda u, t, p, q: keel * np.exp(-(u / .16) ** 2), name='cuisse')
        kn = lambda u, t, p, q: .010 * np.sin(q * np.pi) + .016 * np.exp(-(u / .55) ** 2) * np.sin(q * np.pi) + keel * np.exp(-(u / .12) ** 2) + wing * np.exp(-((u - 1.5) / .4) ** 2) * np.sin(q * np.pi) ** 1.5
        o += s.tube_plate('knee', .24, .78, {'legL': .5, 'shinL': .5}, paint, trim, pad + .005, rim, u=(-1.45, 2.05), nu=18, nt=8, gloss=gloss, extra=kn, name='poleyn')
        o += s.tube_plate('knee', .7, .93, {'legL': .12, 'shinL': .88}, paint, trim, pad + .003, 0, u=(-1.2, 1.3), nu=12, nt=2, gloss=gloss, name='poleyn2')
        if greave: o += s.tube_plate('shin', .10, .90, 'shinL', paint, trim, pad * .8, rim, u=None if shin_closed else (-1.6, 1.7), nu=20, nt=9, gloss=gloss, extra=lambda u, t, p, q: keel * np.exp(-(((u + np.pi) % (2 * np.pi) - np.pi) / .14) ** 2) + .012 * sm(q, .82, 1), name='greave')
        return o
    # ── on the feet ─────────────────────────────────────────────────────────────
    def shoe(s, paint, sole='#2a211b', solid=.016, wide=1., pad=.006, toe=.004, heel=.012, layer='leather', gloss=.3, metal=0., lames=0, point=0., trim=None):
        R = s.round('foot'); nu, nt = 18, 12; low = .006
        def out(u, t, p, q): return pad + toe * sm(t, .72, 1.) * np.cos(np.clip(u, -1.5, 1.5)) * .5
        g = grid(R, (0, 2 * np.pi), (0.0, 1.0), nu, nt, out, closed=True)
        nt, nu = g.shape[0] - 1, g.shape[1]
        # the arch fills up, the sole is flat, the toe has room
        y = g[..., 1]; m = y < .02; g[..., 1] = np.where(m, np.maximum(.012, y * .25 + .010), y); ax = s.P.F[BI['footL']][:, 2]; qq = np.linspace(0, 1, nt + 1)[:, None]; g[..., 1] = np.where(g[..., 1] > .03, .03 + (g[..., 1] - .03) * (1 - .30 * sm(qq, .70, 1.)), g[..., 1]); tip = g[-1].mean(0) + ax * (.012 + point) * 1.; tip[1] = .03; hl = g[0].mean(0) - ax * .010; hl[1] = .035
        cut = g[:, :, 1].copy(); v = np.concatenate([g.reshape(-1, 3), [tip, hl]]); f = [[i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j] for i in range(nt) for j in range(nu)] + [[nt * nu + j, nt * nu + (j + 1) % nu, (nt + 1) * nu] for j in range(nu)] + [[(j + 1) % nu, j, (nt + 1) * nu + 1] for j in range(nu)]
        w = np.tile(only('footL'), (len(v), 1)); P = knit(Piece(v, f, w, paint, layer, gloss, metal, 40, 'shoe')); 
        n = vnormals(P.v, P.f); P.f = [q[::-1] for q in P.f] if (n * (P.v - P.v.mean(0))).sum() < 0 else P.f; o = P.both()
        # a sole one can see from the side
        rim = []; pr = g[:, :, :]; side = s.P.F[BI['footL']][:, 0]; c = s.P.at[BI['footL']] * [1, 0, 1]; pts = []
        zz = (g.reshape(-1, 3) - c) @ ax; xx = (g.reshape(-1, 3) - c) @ side; lo, hi = zz.min() - .008, (tip - c) @ ax + .004
        L, Rr = [], []
        for q in np.linspace(0, 1, 9): z = lo + (hi - lo) * q; m = abs(zz - z) < .03; a, b = (xx[m].min(), xx[m].max()) if m.any() else (0, 0); e = np.sqrt(max(0, 1 - max(0, (q - .82) / .18) ** 2)) * np.sqrt(max(0, 1 - max(0, (.1 - q) / .1) ** 2)); mid = (a + b) / 2; h = (b - a) / 2 * .93 * wide * max(e, .3); L.append(c + ax * z + side * (mid - h)); Rr.append(c + ax * z + side * (mid + h))
        ring = np.array(L + Rr[::-1]); ring[:, 1] = 0; m = len(ring); up = ring + [0, solid, 0]; ct = ring.mean(0); v = np.concatenate([ring, up]); f = [[j, (j + 1) % m, m + (j + 1) % m, m + j] for j in range(m)] + [list(range(m))[::-1], [m + j for j in range(m)]]; S = knit(Piece(v, f, np.tile(only('footL'), (len(v), 1)), sole, 'leather', .15, 0., 30, 'sole')); n = np.cross(S.v[S.f[0][1]] - S.v[S.f[0][0]], S.v[S.f[0][2]] - S.v[S.f[0][0]]); S.f = [q[::-1] for q in S.f] if n @ (S.v[S.f[0][0]] - ct) < 0 else S.f; o += S.both()
        if lames:
            for i in range(lames): q = .28 + i * .60 / lames; g = grid(R, (-1.75, 1.75), (q, q + .74 / lames), 14, 2, lambda u, t, p, z, i=i: pad + .003 + .0030 * (lames - i) + out(u, t, p, z) - pad); tt = np.linspace(q, q + .74 / lames, g.shape[0])[:, None]; g[..., 1] = np.where(g[..., 1] > .03, .03 + (g[..., 1] - .03) * (1 - .30 * sm(tt, .70, 1.)) + .002, g[..., 1]); g[..., 1] = np.maximum(g[..., 1], .010); o += plate(g, only('footL'), paint, .003, .006 if solid > .02 else 0, trim=trim, layer=layer, gloss=gloss, metal=metal, name='sabaton').both()
        return o
    def shaft(s, paint, top=.12, pad=.010, folds=.004, cuff=0., layer='leather', gloss=.3, cuffpaint=None):
        """The leg of a boot: pushed down a little, so it lies in folds over the ankle."""
        rng = np.random.default_rng(3); ph = rng.random(6) * 6
        def ex(u, t, p, q): return folds * sm(q, .35, .9) * (np.sin(q * 34 + np.sin(u + ph[0]) * 1.4) + .5 * np.sin(q * 53 + 2 * np.sin(u * 2 + ph[1]))) + .010 * sm(q, .85, 1)
        o = s.tube_plate('shin', top, 1.03, lambda g: s.ankle_w(g), paint, None, pad, 0, nu=22, nt=22, extra=ex, thick=.004, layer=layer, gloss=gloss, metal=0., name='shaft')
        if cuff: o += s.tube_plate('shin', top - .01, top + cuff, 'shinL', cuffpaint or paint, None, pad + .006, 0, nu=22, nt=3, extra=lambda u, t, p, q: .008 * q + .003 * np.sin(3 * u), thick=.004, layer=layer, gloss=gloss, metal=0., name='bootcuff')
        return o
    def ankle_w(s, g):
        y = np.asarray(g)[..., 1]; a = s.j('l-ankle')[1]; k = sm(y, a + .07, a - .01); w = np.zeros((*y.shape, len(BONES))); w[..., BI['shinL']] = 1 - k; w[..., BI['footL']] = k; return w
    # ── straps ──────────────────────────────────────────────────────────────────
    def belt(s, paint, y, w=.045, pad=.006, tilt=0., metal='#8d7a52', where='trunk', tail=.16, bones=None, more=(), thick=.004, buckle=1.):
        """`y` metres above the ground."""
        c = np.array([0, y, -.005]); R = Round(s, ('hips', 'spine', 'chest', 'legL', 'legR'), c - [0, w * .5 + .02, 0], c + [0, w * .5 + .02, 0], ID, nt=5, far=.32, soft=1, keep=5, more=more); g = grid(R, (0, 2 * np.pi), (.5 - .5 * w / (w + .04), .5 + .5 * w / (w + .04)), 30, 2, lambda u, t, p, q: pad + thick, closed=True); g[..., 1] += tilt * g[..., 0] / .18
        W = s.torso_w(g) if bones is None else only(bones); o = [plate(g, W, paint, thick, 0, closed=True, layer='leather', gloss=.35, name='belt')]; f = R.at(np.array([0.]), np.array([.5]), pad + thick + .003)[0]; ww = W[0, 0] if np.ndim(W) == 3 else W
        fr = [(-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)]; k = w * .62 * buckle; pts = [f + [a * k * .85, b * k, .004] for a, b in fr]; o.append(tube(pts[:-1] + [pts[0]], .0045 * buckle ** 1.5, ww, metal, n=6, cap=False, layer='steel', gloss=.6, metal=1., name='buckle')); o.append(tube([f + [-k * .8, 0, .008], f + [k * .9, .002, .010]], .003, ww, metal, n=4, layer='steel', gloss=.6, metal=1.))
        if tail: z = f + [k * 1.0, 0, .008]; o.append(ribbon([z, z + [.022, -.004, .003], z + [.036, -.024, .006], z + [.040, -.06, .012], z + [.042, -tail * .7, .012 + tail * .12], z + [.040, -tail, .012 + tail * .2]], w * .72, [0, .2, 1], ww, paint, layer='leather', gloss=.35))
        return o
    def pouch(s, at, size, F, w, paint, flap=None):
        x, y, z = size; o = [box(at, (x, y, z), F, w, paint, bev=.45, layer='leather', gloss=.3, name='pouch'), box(at + F[:, 1] * y * .22 + F[:, 2] * .004, (x * 1.06, y * .56, z * 1.06), F, w, flap or paint, bev=.4, layer='leather', gloss=.3)]; o.append(box(at - F[:, 1] * y * .02 + F[:, 2] * (z * .56), (.012, .02, .006), F, w, '#8d7a52', layer='steel', gloss=.6, metal=1.)); return o
def relax_line(p, n=2):
    p = np.asarray(p, float)
    for _ in range(n): p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25
    return p
def ribbon(path, width, up, w, paint, thick=.004, taper=None, **k):
    """A flat band along a path; `up` = which way its face looks."""
    p = np.asarray(path, float); t = unit(np.gradient(p, axis=0)); up = np.tile(up, (len(p), 1)) if np.ndim(up) == 1 else np.asarray(up); sd = unit(np.cross(up, t)); n = unit(np.cross(t, sd)); wd = np.broadcast_to(width if taper is None else np.asarray(taper) * width, (len(p),))[:, None] / 2; g = np.stack([p - sd * wd, p, p + sd * wd], 1); W = np.asarray(w, float); W = np.tile(W, (len(p), 3, 1)) if W.ndim == 1 else np.repeat(W[:, None], 3, 1); return plate(g + n[:, None] * thick, W, paint, thick, 0, **k)
