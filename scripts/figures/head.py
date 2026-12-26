"""A head modelled for this game: a few volumes joined with soft roundings (skull, face, jaw, chin, brow, cheekbones, nose, mouth), measured from its
middle on a grid; eyes with their own simple balls, lids and lash line; ears; and coats of hair, brows and beard that dive under the skin where
they end. Units: chin to crown is 1, the chin at y = 0, +z forward. Below the jaw it runs into the neck of the body it sits on."""
import numpy as np
from PIL import Image
from wear import *
from armour import Ball, BVHTree, Vector
import face
MAN = dict(brow=.80, jaw=1.14, cheek=1., nose=.84, nosew=1.18, chin=1.10, round=1.15, lips=.95, ex=.140, ey=.448, er=.075, open=.50, tilt=.05, hollow=.12, smile=.7, wide=1., old=0., skull=1., neck=(.192, .204), iris=1.)
WOMAN = {**MAN, **dict(brow=.22, jaw=.62, cheek=.75, nose=.70, nosew=.72, chin=.66, round=1.55, lips=1.12, ex=.138, ey=.438, er=.086, open=.60, tilt=.10, hollow=0., smile=.9, wide=.96, neck=(.150, .165), iris=.92)}

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = (p - np.asarray(c)) / np.asarray(r); k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / np.asarray(r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def rbox(p, c, h, r, rx=0., ry=0., rz=0.):
    q = p - np.asarray(c)
    if rx or ry or rz: q = q @ (turn([1, 0, 0], rx) @ turn([0, 1, 0], ry) @ turn([0, 0, 1], rz))
    d = np.abs(q) - (np.asarray(h) - r); return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - r
def bar(p, a, b, ra, rb): a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)

def sdf(p, o):
    p = p.copy(); x = p[..., 0] = np.abs(p[..., 0]) / o['wide']; y, z = p[..., 1], p[..., 2]; k = o['round']; J = o['jaw']
    d = ell(p, (0, .650, -.070), (.335, .345 * o['skull'], .385))                                                      # skull
    d = smin(d, ell(p, (0, .600, .130), (.270, .260, .225)), .10)                                                     # forehead
    d = smin(d, ell(p, (0, .335, .110), (.262, .290, .235)), .10)                                                     # face
    d = smin(d, rbox(p, (0, .205, .020), (.170 + .062 * J, .100, .190), .070), .075 * k)                               # jaw, broad behind
    d = smin(d, bar(p, (.215 * (.45 + .55 * J), .165, .020), (.055, .070, .262), .062, .056), .070 * k)                                                 # its edge, down to the chin
    d = smin(d, ell(p, (0, .068, .268), (.082 * (.5 + .5 * J), .066, .074 * o['chin'])), .055 * k)
    d = smin(d, ell(p, (.190, .375, .190), np.array([.085, .060, .098]) * (.62 + .38 * o['cheek'])), .070 * k)         # cheekbone
    d = smax(d, -ell(p, (.340 - .085 * o['hollow'], .250, .260), (.080, .110, .080)), .10); d = smin(d, ell(p, (.150, .312, .232), np.array([.082, .070, .074]) * (.90 + .10 * o['smile'])), .070)                                 # the hollow under it
    d = smin(d, ell(p, (0, .195, .262), (.115, .095, .086)), .060 * k)                                                # mouth stands forward
    b = o['brow']; d = smin(d, bar(p, (.050, .535, .292 + .020 * b), (.215, .548, .205 + .016 * b), .034 + .012 * b, .026 + .010 * b), .045 * k)
    d = smax(d, -ell(p, (o['ex'], o['ey'] + .004, .350), (.098, .056, .085)), .050 * k)                               # socket
    # nose: a ridge with sides, a round tip, wings
    n = o['nose']; w = o['nosew']; tip = .318 + .108 * n; t = np.clip((.520 - y) / .185, 0, 1); rz = .285 + (tip - .285) * t ** 1.25 + .010 * np.exp(-((t - .35) / .22) ** 2) * b; hw = (.021 + .010 * t) * w
    d = smin(d, smax(smax((x - hw) * .86 - np.clip(rz - z, 0, .17) * .46, z - rz, .022), smax(smax(.336 - y, y - .555, .02), .16 - z, .02), .024), .030 * k); d = smin(d, ell(p, (0, .345, tip - .030), np.array([.038 * w, .034, .038])), .026); d = smin(d, ell(p, (.044 * w, .336, tip - .072), np.array([.026 * w, .024, .036])), .020)
    # lips: two soft ledges and the line between them
    l = o['lips']; d = smin(d, ell(p, (0, .222, .338), (.066, .0165 * l, .022)), .020); d = smin(d, ell(p, (0, .177, .334), (.052, .0200 * l, .024)), .020)
    d = smax(d, -smax(smax(np.abs(y - .1995 - .30 * o['smile'] * np.maximum(0, x - .035) ** 1.2) - .0030, x - .084, .01), .318 - .5 * x - z, .01), .010)
    d = smax(d, -ell(p, (0, .128, .372), (.060, .020, .034)), .030)
    nk = o['neckr']; d = smin(d, bar(p * [1 / nk[0], 1 / nk[0], 1 / nk[1]], (0, -.60 / nk[0], (nk[2] - .02) / nk[1]), (0, .22 / nk[0], (nk[2] + .050) / nk[1]), 1., .92) * min(nk[0], nk[1]), .050)
    if o['old']: d = smax(d, -bar(p, (.070, .330, .345), (.112, .200, .320), .010 * o['old'], .008 * o['old']), .025)
    return d

class Head:
    NU, NT = 240, 170
    def __init__(s, T, kind=MAN, **o):
        P = T.P; s.T = T; s.o = o = {**kind, **o}; s.H = H = P.tall - P.chin; s.base = np.array([0, P.chin, P.J['head'][2] - .02 * H]); s.c = np.array([0, .470, -.02])
        # the neck is the body's own: measured a hand's breadth under the jaw, carried up into the skull, and handed over to it below
        v = P.v[P.body]; q = (v - s.base) / H; q = q[(abs(q[:, 1] + .10) < .03) & (abs(q[:, 0]) < .5) & (P.w[P.body][:, BI['head']] + P.w[P.body][:, BI['chest']] > .6)]; o['neckr'] = (*o['neck'], float(np.median(q[:, 2])) - .01)
        s.u = np.linspace(-np.pi, np.pi, s.NU, endpoint=False); s.t = np.linspace(.135, .997, s.NT); U, Tt = np.meshgrid(s.u, s.t); d = s.dir(U, Tt); r = np.full(U.shape, 1.3)
        for _ in range(70): r = np.maximum(r - sdf(s.c + d * r[..., None], o) * .85, .02)
        b = Ball(T, s.world(s.c), bones=('head', 'chest'), nu=120, nt=100, soft=1, keep=30); m = np.linalg.norm(b.at(U, Tt) - s.world(s.c), axis=-1) / H; ys = s.c[1] + d[..., 1] * r; low = 1 - sm(ys, -.20, -.07); r = r * (1 - low) + np.clip(m, r * .7, r * 1.4) * low
        s.r = r; s.p = s.c + d * r[..., None]; s.n = s.norm(s.p); q = r.copy(); w = q
        for _ in range(8): w = (np.roll(w, 2, 1) + np.roll(w, -2, 1) + np.vstack([w[:2], w[:-2]]) + np.vstack([w[2:], w[-2:]])) / 4
        s.out = np.clip((q - w) / .008, -1, 1); s.tr = None
    def dir(s, u, t): a = np.asarray(t) * np.pi; return np.stack([np.sin(u) * np.sin(a), -np.cos(a) * np.ones_like(u), np.cos(u) * np.sin(a)], -1)
    def world(s, p): return s.base + np.asarray(p) * s.H
    @staticmethod
    def norm(p): a = np.gradient(p, axis=0); b = np.roll(p, -1, 1) - np.roll(p, 1, 1); n = np.cross(b, a); n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12); return n * np.sign((n * (p - p.mean((0, 1)))).sum())
    def pick(s, a, u, t):
        x = (np.asarray(u) + np.pi) / (2 * np.pi) * s.NU; y = np.clip((np.asarray(t) - s.t[0]) / (s.t[-1] - s.t[0]) * (s.NT - 1), 0, s.NT - 1.001); i, j = np.floor(y).astype(int), np.floor(x).astype(int) % s.NU; fy, fx = y - i, x - np.floor(x); k = (j + 1) % s.NU
        if a.ndim == 3: fx, fy = fx[..., None], fy[..., None]
        return (a[i, j] * (1 - fx) + a[i, k] * fx) * (1 - fy) + (a[i + 1, j] * (1 - fx) + a[i + 1, k] * fx) * fy
    @staticmethod
    def around(n, f=.62): x = np.linspace(-np.pi, np.pi, 4001); return np.interp(np.linspace(-np.pi, np.pi, n, endpoint=False), x + f * np.sin(x), x)
    @staticmethod
    def flat(u, f=.62): return .5 + (u + f * np.sin(u)) / (2 * np.pi)
    def weights(s, w):
        k = sm(w[:, 1], s.base[1] - .20 * s.H, s.base[1] + .02 * s.H); near = nearest_weights(s.T, w, ('head', 'chest')); W = np.zeros((len(w), len(BONES))); W[:, BI['head']] = 1; return near * (1 - k[:, None]) + W * k[:, None]
    def skin(s, nu=72, nt=58, tmax=.985):
        t0 = s.t[0]; U = s.around(nu); q = np.linspace(0, 1, 2001); dens = 1 + 1.6 * np.exp(-((q - .42) / .17) ** 2); c = np.cumsum(dens); c = (c - c[0]) / (c[-1] - c[0]); Tt = t0 + (tmax - t0) * np.interp(np.linspace(0, 1, nt), c, q); UU, TT = np.meshgrid(np.r_[U, np.pi], Tt); p = s.world(s.pick(s.p, UU, TT)).reshape(-1, 3); n = unit(s.pick(s.n, UU, TT)).reshape(-1, 3); m = nu + 1; f = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(nt - 1) for j in range(nu)]
        x = f[len(f) // 2]; g = np.cross(p[x[1]] - p[x[0]], p[x[2]] - p[x[0]]); f = f if g @ n[x[0]] > 0 else [y[::-1] for y in f]; P = Piece(p, f, s.weights(p), '#ffffff', 'skin', .16, 0., 180, 'face', dirt=.4, uv=np.c_[s.flat(UU.ravel()), (TT.ravel() - t0) / (1 - t0)]); P.n = n; return P
    def tree(s):
        if s.tr is None: U = s.around(110); Tt = np.linspace(s.t[0], s.t[-1], 100); UU, TT = np.meshgrid(U, Tt); p = s.world(s.pick(s.p, UU, TT)); m = 110; s.tr = BVHTree.FromPolygons([tuple(x) for x in p.reshape(-1, 3)], [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(99) for j in range(m)])
        return s.tr
    def on(s, x, y, lift=0.):
        """the point of the face straight behind (x, y), in head heights"""
        h = s.tree().ray_cast(Vector(s.world((x, y, 1.2))), Vector((0, 0, -1)), 2 * s.H); q = (np.array(h[0]) - s.base) / s.H if h[0] is not None else np.array([x, y, .3]); return q + [0, 0, lift]
    def coat(s, thick, paint, nu=84, nt=60, t0=.13, t1=.995, layer='hair', gloss=.22, name='hair', shade=None, f=.45):
        U = s.around(nu, f); Tt = np.linspace(t0, t1, nt); UU, TT = np.meshgrid(U, Tt); p, n = s.pick(s.p, UU, TT), unit(s.pick(s.n, UU, TT)); h = thick(p[..., 0], p[..., 1], p[..., 2], UU, TT); q = p + n * h[..., None]; v = s.world(q).reshape(-1, 3); m = nu; hh = h.ravel(); F = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(nt - 1) for j in range(m)]; F = [x for x in F if max(hh[i] for i in x) > 0]; nn = s.norm(q).reshape(-1, 3); x = F[len(F) // 2]; g = np.cross(v[x[1]] - v[x[0]], v[x[2]] - v[x[0]]); F = F if g @ nn[x[0]] > 0 else [y[::-1] for y in F]; c = np.tile(rgb(paint), (len(v), 1))
        if shade is not None: c = np.clip(c * shade(q[..., 0], q[..., 1], q[..., 2], UU, TT, h).reshape(-1, 1), 0, 1)
        ids = np.unique([i for x in F for i in x]); mp = {int(a): k for k, a in enumerate(ids)}; P = Piece(v[ids], [[mp[int(i)] for i in x] for x in F], s.weights(v[ids]), c[ids], layer, gloss, 0., 180, name, dirt=.2); P.n = nn[ids]; return P
    # ── eyes ────────────────────────────────────────────────────────────────────
    def eyes(s, iris='#4f86a8', lash='#2a1a14', skin='#d9a084', look=(0., 0.)):
        o = s.o; out = []; R = o['er']; W = only('head')
        for sd in (-1, 1):
            c = np.array([sd * o['ex'] * o['wide'], o['ey'], 0]); front = s.on(sd * o['ex'] * o['wide'], o['ey'])[2]; c[2] = front - R * .80 + .006; yaw = sd * .20; Q = np.c_[[np.cos(yaw), 0, -np.sin(yaw)], [0, 1, 0], [np.sin(yaw), 0, np.cos(yaw)]]      # turned a little outwards, as the face is
            at = lambda a, b, r: c + (Q @ np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)])) * r
            # the opening: a leaf, higher towards the nose above, lower outside below; corners at (+-w, tilt)
            w, up, dn = 1.02, o['open'] * .92, o['open'] * .62
            def edge(q):
                """q 0..1 once round, from the inner corner over the top"""
                if q < .5: x = q * 2; e = np.sin(np.pi * x ** .86) ** .80 * up
                else: x = 2 - q * 2; e = -np.sin(np.pi * x ** 1.18) ** .92 * dn
                a = (-w + 2 * w * x) * sd; return a, e + o['tilt'] * (x * 2 - 1) * 1.0
            # ball: iris and pupil painted on rings, turned to where he looks
            ir, wh = lin(rgb(iris)), lin(rgb('#e4dcd2')); rings = [q * (o['iris'] if q < .55 else 1) for q in (0, .15, .235, .250, .33, .44, .52, .555, .62, .80, 1.10, 1.45)]; cols = [ir * .02, ir * .02, ir * .05, ir * .9, ir * 1.15, ir * .95, ir * .45, ir * .12, wh * .88, wh, wh * .86, wh * .60]; nu = 20; V, F, C = [], [], []; g0 = np.array([look[0] - sd * .0 - yaw * .75, look[1] + .085])
            for ri, (q, k) in enumerate(zip(rings, cols)):
                for j in range(nu):
                    h = j / nu * 2 * np.pi; a, b = g0[0] + q * np.cos(h), g0[1] + q * np.sin(h) * 1.0; V.append(at(a, np.clip(b, -1.5, 1.5), R)); sh = 1 - .42 * sm(b, up * .25, up * 1.0); lit = 1 + (.55 * max(0, -np.sin(h)) - .25 * max(0, np.sin(h))) * (.2 < q < .52); C.append(k * sh * lit)
            for i in range(len(rings) - 1):
                for j in range(nu): F.append([i * nu + j, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu, i * nu + (j + 1) % nu])
            C = np.clip(np.array(C), 0, 1); P = Piece(s.world(np.array(V)), F, np.tile(W, (len(V), 1)), np.where(C <= .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-9) ** (1 / 2.4) - .055), 'skin', .25, 0., 180, 'eyes', dirt=0); P.n = unit(np.array(V) - c); out.append(P)
            # one soft light, always on the same side
            sp = np.array([at(g0[0] - .17 + .075 * np.cos(h), g0[1] + .20 + .085 * np.sin(h), R * 1.012) for h in np.linspace(0, 2 * np.pi, 10, endpoint=False)]); L = Piece(s.world(np.r_[sp, [sp.mean(0)]]), [[i, (i + 1) % 10, 10] for i in range(10)], np.tile(W, (11, 1)), '#fffaf0', 'skin', .1, 0., 180, 'spark', dirt=0); L.n = np.tile(Q[:, 2], (11, 1)); out.append(L)
            # lids: from the edge outwards, a rounded rim, then back under the skin
            m = 40; rows = [(0., .985), (0., 1.055), (.05, 1.100), (.14, 1.115), (.26, 1.085), (.42, 1.01), (.60, .90)]; g = np.zeros((len(rows), m, 3)); nn = np.zeros_like(g); col = np.zeros_like(g); sk = rgb(skin)
            for j in range(m):
                q = j / m; a, b = edge(q); a2, b2 = edge((q + .01) % 1); a1, b1 = edge((q - .01) % 1); tn = np.array([a2 - a1, b2 - b1]); nd = np.array([-tn[1], tn[0]]); nd = nd / max(np.linalg.norm(nd), 1e-9); ctr = np.array([0, o['tilt'] * 0]); nd = nd if nd @ (np.array([a, b]) - ctr) > 0 else -nd
                upper = q < .5; x = q * 2 if upper else 2 - q * 2; fat = 1.25 if upper else .75
                for i, (e, r) in enumerate(rows): k = (a + nd[0] * e * fat, b + nd[1] * e * fat); g[i, j] = at(*k, R * (1 + (r - 1) * (1. if upper else .62) if r > 1 else r)); lk = (i <= 1) * (sm(x, .02, .25) if upper else .35 * sm(x, .35, .8)); col[i, j] = sk * [.93, .84, .82] * (1 - lk) + rgb(lash) * lk
            gw = s.world(g); LID = plate(gw, W, skin, .0004, 0, closed=True, layer='skin', gloss=.16, metal=0., name='lid'); LID.f = [q for q in LID.f if max(q) < len(rows) * m]; LID.v = LID.v[:len(rows) * m]; LID.w = LID.w[:len(rows) * m]; LID.c = col.reshape(-1, 3); N = normals(gw, True); N *= np.sign((N[3] * (gw[3] - s.world(c))).sum()); LID.n = N.reshape(-1, 3); out.append(LID)
            # the lash line: a dark sickle over the ball that runs out past the outer corner
            top = [edge(q) for q in np.linspace(.03, .5, 13)]; end = top[-1]; top += [(end[0] + sd * .13, end[1] + .085)]; k = np.linspace(0, 1, len(top)); wd = (.012 + .050 * np.sin(np.pi * k ** 1.3) ** .7) * (1 if o['lips'] > 1 else .72); wd[-1] = .004; g2 = np.array([[at(a, b + w_, R * 1.108) for (a, b), w_ in zip(top, wd)], [at(a, b - .014, R * 1.075) for a, b in top]]); lp = plate(s.world(g2), W, lash, .0006, 0, layer='skin', gloss=.05, metal=0., name='lash'); out.append(lp)
        return out
    def brows(s, paint, thick=1., lift=0., mean=.05):
        """Two modelled masses, thick towards the nose, pointed outside. `mean`: how far they come down in the middle."""
        o = s.o; out = []; W = only('head'); w = o['wide']
        for sd in (-1, 1):
            e = np.linspace(0, 1, 11); x = (.040 + .215 * e) * w; y = o['ey'] + .092 + lift + .034 * np.sin(np.pi * np.clip(e * 1.05, 0, 1) ** 1.35) - .024 * mean * (1 - e) ** 2 - .020 * e ** 3 + sd * .003; h = (.0195 * (1 - .15 * np.sin(e * np.pi)) * (1 - e ** 2.6) ** .8 + .002) * thick; g = []
            for v, up_ in ((-1., -.010), (-.80, .012), (-.1, .021), (.65, .013), (1., -.010)): g.append([s.world(s.on(sd * a, b + v * c_ - .006 * (v > 0) * (1 - q_), up_ * (.55 + .45 * thick) * (1 - .5 * q_) if up_ > 0 else up_)) for a, b, c_, q_ in zip(x, y, h, e)])
            P = plate(np.array(g), W, paint, .0004, 0, layer='hair', gloss=.2, metal=0., name='brow'); out.append(P)
        return out
    def ears(s, skin, size=1.):
        """A simple shell: the rolled edge runs up from the lobe, over the top and down in front; one hollow inside."""
        out = []; W = only('head')
        for sd in (-1, 1):
            h = s.tree().ray_cast(Vector(s.world((sd * 1.2, .43, -.045))), Vector((-sd, 0, 0)), 2 * s.H); x0 = abs((np.array(h[0]) - s.base)[0] / s.H); m = 18; ang = np.linspace(0, 2 * np.pi, m, endpoint=False); rows = [(1.0, -.030), (1.06, .000), (1.0, .016), (.86, .018), (.72, .004), (.45, -.010), (.15, -.012)]; g = np.zeros((len(rows), m, 3))
            for j, a in enumerate(ang):
                bk, up = np.cos(a), np.sin(a); ry = .098 * size * (1.0 if up > 0 else .92); rx = .054 * size * (1 + .22 * max(up, 0)) * (1 - .30 * max(-up, 0) ** 2)
                for i, (k, lift) in enumerate(rows):
                    q = np.array([bk * rx * k, up * ry * k]); out_ = .020 + .40 * (q[0] + .054 * size); g[i, j] = [sd * (x0 - .006 + (out_ + lift) * (1 if bk > -.55 or i > 1 else .35)), .432 + q[1] - .10 * q[0], -.050 - q[0] * .92 - .16 * q[1]]
            G = s.world(g); P = plate(G, W, skin, .001, 0, closed=True, layer='skin', gloss=.16, metal=0., name='ear'); k = len(rows) * m; P.f = [q for q in P.f if max(q) < k]; P.v, P.w, P.c = P.v[:k], P.w[:k], P.c[:k]; N = np.cross(np.gradient(G, axis=0), np.roll(G, -1, 1) - np.roll(G, 1, 1)); N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9); N *= np.sign((N[2:5, :, 0] * sd).sum()); P.n = N.reshape(-1, 3); f0 = P.f[len(P.f) // 2]; e = np.cross(P.v[f0[1]] - P.v[f0[0]], P.v[f0[2]] - P.v[f0[0]]); P.f = P.f if e @ P.n[f0[0]] > 0 else [q[::-1] for q in P.f]; P.c = P.c * np.repeat([.95, 1., 1.04, 1.02, .86, .74, .70], m)[:, None] * [1., .97, .96]; out.append(P)
        return out
    # ── paint ───────────────────────────────────────────────────────────────────
    def paint(s, path, skin='#d9a084', lips='#b9685c', blush=.5, scalp=None, front=.70, temple=.672, ear=.455, back=.25, shadow=0., shadowc='#6b5a52', size=768, seed=1):
        """Few tones: warm where blood is near, a lip, shade in the sockets, a light brush on brow, nose and cheekbone."""
        U1 = np.interp((np.arange(size) + .5) / size, s.flat(np.linspace(-np.pi, np.pi, 4001)), np.linspace(-np.pi, np.pi, 4001)); T1 = s.t[0] + (1 - s.t[0]) * (np.arange(size) + .5) / size; U, Tt = np.meshgrid(U1, T1); p = s.pick(s.p, U, Tt); n = unit(s.pick(s.n, U, Tt)); ed = s.pick(s.out, U, Tt); o = s.o; x, y, z = abs(p[..., 0]), p[..., 1], p[..., 2]; c = np.tile(lin(rgb(skin)), (size, size, 1)); mul = lambda k, m: c.__imul__(1 + (np.asarray(k) - 1) * np.clip(m, 0, 1)[..., None]); G = lambda cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) * sm(z, .02, .12)
        from face import value_noise
        dab = np.tanh(value_noise(p * [1, .6, 1], 11, seed) * 1.8); c *= (1 + .020 * dab)[..., None]
        mul([1.07, .80, .77], (G(.185, .330, .085, .075) * .75 + G(0, .345, .055, .045) * .8 + G(.33, .43, .06, .10) * .6) * blush); mul([1.03, 1.02, .95], sm(y, .56, .70) * .6)
        mul([.80, .64, .62], G(o['ex'], o['ey'] + .030, .092, .040) * (.35 + .25 * o['brow'])); mul([.90, .78, .76], G(o['ex'], o['ey'] - .062, .070, .020) * .35)
        l = o['lips']; mz = sm(z, .20, .27); ut = .1995 + .031 * l * np.maximum(0, 1 - (x / .080) ** 1.7) - .006 * l * np.exp(-(x / .014) ** 2); lb = .1995 - .036 * l * np.maximum(0, 1 - (x / .070) ** 2.2); up_ = sm(y, ut + .003, ut - .004) * (y > .1995) * (x < .080); lo = sm(y, lb - .003, lb + .005) * (y <= .1995) * (x < .070); m = np.clip(np.maximum(up_, lo), 0, 1) * mz * (.42 + .40 * min(1, max(0, (l - .8) / .35))); c[:] = c * (1 - m[..., None]) + lin(rgb(lips)) * m[..., None]; mul([.42, .27, .26], np.exp(-((y - .1995 - .30 * o['smile'] * np.maximum(0, x - .035) ** 1.2) / .0050) ** 2) * sm(x, .092, .078) * mz * .85); mul([.86, .72, .70], G(0, .132, .055, .016) * .5)
        mul([1.13, 1.12, 1.09], np.clip(ed, 0, 1) * .35 * sm(y, .02, .12)); mul([.80, .66, .64], np.clip(-ed, 0, 1) * .40); mul([1.10, 1.09, 1.06], G(0, .430, .016, .070) * .7 + G(.185, .400, .055, .018) * .45 + G(0, .600, .13, .045) * .35); mul([.84, .74, .73], sm(-n[..., 1], .25, .9) * .5)
        if shadow: b = sm(y, .262 + .17 * sm(x, .19, .29), .232 + .17 * sm(x, .19, .29)) * sm(y, -.10, .02) * sm(z, -.16, -.02) * (1 - up_ * mz) * (1 - lo * mz); b = np.clip(b + sm(y, .240, .252) * sm(y, .305, .285) * sm(x, .100, .075) * mz, 0, 1); c[:] = c * (1 - b[..., None] * shadow) + lin(rgb(shadowc)) * b[..., None] * shadow
        if scalp: hl = face.hairline(U, back=back, front=front, temple=temple, ear=ear); m = sm(Tt, hl - .012, hl + .006); c[:] = c * (1 - m[..., None]) + lin(rgb(scalp)) * .62 * m[..., None]
        c = np.clip(c, 0, 1); q = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype('u1')[::-1]).save(path, optimize=True)
def smax_(a, b): return np.maximum(a, b)

class Skull:
    """The head as hair and helmets ask for it: outside at an angle round and an angle up."""
    def __init__(s, H): s.H = H; s.c = H.world(H.c)
    def dir(s, u, t): return s.H.dir(np.asarray(u, float), np.asarray(t, float))
    def at(s, u, t, out=0.): u, t = np.broadcast_arrays(np.asarray(u, float), np.asarray(t, float)); return s.H.world(s.H.pick(s.H.p, (u + np.pi) % (2 * np.pi) - np.pi, np.clip(t, s.H.t[0], .996))) + s.dir(u, t) * np.broadcast_to(np.asarray(out, float), u.shape)[..., None]
def put_on(T, H): T._r['head'] = Skull(H); T.head = H
def lock(pts, c, wd, th, paint, tip=1.28, root=.66):
    """A thick lock with one ridge, drawn out to a point. Lighter where it ends."""
    m = len(pts); t = unit(np.gradient(pts, axis=0)); up = unit(pts - c); sd = unit(np.cross(t, up)); nn = unit(np.cross(sd, t)); q = np.linspace(0, 1, m); w = np.interp(q, [0, .12, .45, .75, 1], [.62, .88, 1., .70, .0]) + 1e-3; S = [(-1, -.35), (-.78, .55), (-.12, 1.), (.62, .62), (1, -.35)]; v = np.concatenate([pts + sd * (wd * a * w)[:, None] + nn * (th * b * (.35 + .65 * w) * (1 - .55 * q ** 3))[:, None] for a, b in S]); f = [[a * m + i, (a + 1) * m + i, (a + 1) * m + i + 1, a * m + i + 1] for a in range(4) for i in range(m - 1)]
    k = np.interp(q, [0, .3, .8, 1], [root, .92, 1.10, tip]); col = np.clip(np.concatenate([rgb(paint)[None] * (k * b)[:, None] for b in (.74, .96, 1.12, 1.0, .76)]), 0, 1); nr = np.concatenate([nn - sd * .85, nn - sd * .55, nn, nn + sd * .45, nn + sd * .85]); return v, f, unit(nr), col
class Locks:
    def __init__(s, H, paint, gloss=.20, name='hair'): s.H, s.paint = H, paint; s.V, s.F, s.N, s.C, s.o = [], [], [], [], 0; s.gloss = gloss; s.name = name; s.c = H.world((0, .50, -.03))
    def add(s, pts, wd, th, tint=1., c=None, **k): v, f, n, cc = lock(pts, s.c if c is None else c, wd * s.H.H, th * s.H.H, rgb(s.paint) * tint, **k); s.V.append(v); s.F += [[i + s.o for i in q] for q in f]; s.N.append(n); s.C.append(cc); s.o += len(v)
    def sweep(s, u, t, axis, a, wd, th, lift=(.01, .035, .012), n=7, drop=0., tint=1., **k):
        """Over the skull: the way one gets by turning the starting point round an axis through the head."""
        d0 = s.H.dir(np.array(u, float), np.array(t, float)); pts = []
        for q in np.linspace(0, 1, n):
            d = turn(axis, a * q) @ d0; uu, tt = np.arctan2(d[0], d[2]), np.arccos(np.clip(-d[1], -1, 1)) / np.pi; p = s.H.pick(s.H.p, np.array(uu), np.array(max(tt, .15))); pts.append(s.H.world(p + d * np.interp(q, [0, .5, 1], lift) - np.array([0, drop * q * q, 0])))
        s.add(np.array(pts), wd, th, tint, **k)
    def piece(s): P = Piece(np.concatenate(s.V), s.F, s.H.weights(np.concatenate(s.V)), np.clip(np.concatenate(s.C), 0, 1), 'hair', s.gloss, 0., 180, s.name, dirt=.15); P.n = np.concatenate(s.N); return P
def relax_pts(p):
    q = p.copy(); q[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25; return q
def hair_man(T, H, paint, seed=2):
    """Brushed back from the brow and a little to one side; cropped round the ears."""
    rng = np.random.default_rng(seed); hl = lambda u: face.hairline(u, back=.25, front=.700, temple=.672, ear=.455); L = Locks(H, paint); X = np.array([-1., 0, 0]); tone = lambda: rng.uniform(.90, 1.08)
    T.add(H.coat(lambda x, y, z, u, t: np.where(t > hl(u) - .02, -.012 + .050 * sm(t, hl(u) - .012, hl(u) + .10) * (.55 + .45 * sm(t, .55, .78)), -.02), paint, nu=76, nt=54, shade=lambda x, y, z, u, t, h: .74 + .10 * np.sin(u * 11 + np.sin(t * 9))))
    for row, (th0, n, w, a) in enumerate(((.0, 5, .092, 1.45), (.36, 5, .100, 1.45), (.86, 4, .108, 1.25))):
        for i in range(n):
            u = (i / (n - 1) * 2 - 1) * (.92 - .06 * row) + rng.normal(0, .06) + .10 * (row == 1); t0 = hl(np.array([u]))[0] + .012; ax = unit(X + np.array([0, .30 + .16 * u + rng.normal(0, .07), .30 * u])); d = turn(ax, th0 * .8) @ H.dir(np.array(u), np.array(t0)); L.sweep(np.arctan2(d[0], d[2]), np.arccos(-d[1]) / np.pi, ax, a * rng.uniform(.85, 1.1), w * rng.uniform(.80, 1.18), .050, lift=(-.012 if row == 0 else .015, (.125 - .045 * abs(u) if row == 0 else .085) * rng.uniform(.85, 1.15), .060 + .03 * rng.random()), n=9, drop=.02, tint=tone())
    for u, a, w, l in ((.42, .62, .078, .05), (.08, .50, .070, .03), (-.30, .40, .060, .02)): L.sweep(u, hl(np.array([u]))[0] + .115, unit(np.array([1., 0, .55 + .5 * u])), a, w, .044, lift=(.05, .105, .050), n=8, tint=tone())
    for sd in (-1, 1):
        for u, t, a, w in ((1.10, .665, 1.0, .066), (1.22, .590, .80, .056), (1.60, .60, .80, .064), (1.85, .515, .62, .056)): L.sweep(sd * u, t, unit(np.array([-.35, sd * 1., 0])), a * rng.uniform(.9, 1.1), w, .028, lift=(-.010, .034, .016), n=6, tint=tone())
    for r_, (t, n, a) in enumerate(((.80, 5, .85), (.62, 6, .75), (.46, 6, .62))):
        for i in range(n): u = np.pi + (i + .5 * (r_ % 2) - (n - 1) / 2) / n * 2.7; d = np.array([np.cos(u), 0, -np.sin(u)]); L.sweep(u, t, d, -a * rng.uniform(.85, 1.1), .080 * rng.uniform(.82, 1.15), .040, lift=(.012, .046, .010), n=6, tint=tone())
    return T.add(L.piece())
def beard_man(T, H, paint, seed=4, length=.13):
    """Full and short: masses that run down from the cheeks and meet in points under the chin; a moustache in two halves."""
    rng = np.random.default_rng(seed); L = Locks(H, paint, name='beard'); ct = H.world((0, .30, .05)); tone = lambda: rng.uniform(.90, 1.08)
    top = lambda x: .232 + .010 * sm(x, .05, .16) + .200 * sm(x, .205, .285)
    def thick(x, y, z, u, t): ax = abs(x); m = sm(y, top(ax) + .012, top(ax) - .030) * sm(z, -.115, -.05) * sm(y, -.10, -.03) * np.where(ax < .085, sm(y, .172, .150), 1); return -.012 + .062 * m * (.45 + .55 * sm(z, .0, .2)) * (.55 + .45 * sm(y, .24, .08))
    T.add(H.coat(thick, paint, nu=72, nt=54, t1=.62, name='beard', shade=lambda x, y, z, u, t, h: .78 + .12 * np.sin(u * 15)))
    for (y, n, w, l, wide) in ((.215, 6, .050, .80, 1.18), (.140, 7, .066, .95, 1.10), (.065, 7, .066, 1.10, .92)):
        for i in range(n):
            a = ((i + .5) / n * 2 - 1) * wide
            if y > .2 and abs(a) < .62: continue
            d = np.array([np.sin(a), 0, np.cos(a)]); h = H.tree().ray_cast(Vector(H.world((d[0] * 1.2, y, d[2] * 1.2 + .02))), Vector(-d), 2 * H.H)
            if h[0] is None: continue
            p = np.array(h[0]); fr = np.cos(a); go = unit(np.array([-np.sin(a) * .42, -1., .16 + .10 * fr])); q = np.linspace(0, 1, 7)[:, None]; LL = length * H.H * l * (.62 + .55 * fr ** 2) * rng.uniform(.88, 1.12); pts = p + d * .030 * H.H - go * LL * .30 + go * q * LL * 1.3 + d * (.030 * H.H * np.sin(q * np.pi * .75)) - np.array([np.sin(a), 0, 0]) * .02 * H.H * q ** 2; L.add(pts, w * rng.uniform(.88, 1.12), .024, tone(), c=ct)
    for sd in (-1, 1):
        for x, y, dx, dy, w in ((.012, .262, .105, -.052, .026), (.040, .250, .112, -.070, .022)): pts = np.array([H.world(H.on(sd * (x + dx * e), y + dy * e ** 1.3 + .014 * np.sin(e * np.pi), .016 + .016 * np.sin(e * np.pi * .8))) for e in np.linspace(0, 1, 8)]); L.add(pts, w, .022, 1.04, c=ct)
    return T.add(L.piece())
def hair_woman(T, H, paint, seed=6):
    """Parted at one side, falling to the jaw in broad locks, tucked behind one ear."""
    rng = np.random.default_rng(seed); hl = lambda u: face.hairline(u, back=.24, front=.725, temple=.685, ear=.53); L = Locks(H, paint); tone = lambda: rng.uniform(.92, 1.07)
    T.add(H.coat(lambda x, y, z, u, t: np.where(t > hl(u) - .02, -.012 + .068 * sm(t, hl(u) - .012, hl(u) + .10) - .020 * np.exp(-((x - .085) / .022) ** 2) * sm(t, .74, .86) * (z > -.12), -.02), paint, nu=64, nt=46, shade=lambda x, y, z, u, t, h: .76 + .09 * np.sin(u * 9)))
    for sd, n in ((1, 7), (-1, 9)):
        for i in range(n):
            q = i / (n - 1); z0 = .230 - .52 * q; s0 = np.array([.085 + sd * .004, .955 - .32 * max(0, z0 - .02) - .10 * max(0, -z0 - .08), z0]); a = np.interp(q, [0, .35, .7, 1], [1.02, 1.40, 1.90, 2.50]) * sd; e = np.array([np.sin(a), 0, np.cos(a)]); tuck = sd > 0 and .1 < q < .5; pts = []
            for k in np.linspace(0, 1, 9):
                if k < .5: d = unit(unit(s0 - H.c) * (1 - k * 2) + unit(e * .93 + np.array([0, .30, 0])) * k * 2); uu, tt = np.arctan2(d[0], d[2]), np.arccos(-d[1]) / np.pi; p = H.pick(H.p, np.array(uu), np.array(tt)) + d * (.030 + .055 * np.sin(k * np.pi))
                else: y = np.interp(k, [.5, 1], [.60, .10 + .07 * np.sin(i * 2.1)]); w_ = np.interp(y, [.0, .3, .6], [.300, .345, .345]); p = np.array([e[0] * w_ * (1.02 if not tuck else .96), y, e[2] * w_ * 1.06 - .03 - (.095 if tuck else 0) * np.sin((k - .5) * np.pi)]) - e * .055 * max(0, k - .78) * 4
                pts.append(H.world(p))
            L.add(relax_pts(np.array(pts)), .078 * rng.uniform(.9, 1.12), .046, tone())
    for i in range(6): a = np.pi + (i - 2.5) * .36; e = np.array([np.sin(a), 0, np.cos(a)]); L.add(np.array([H.world(np.array([e[0] * w, y, e[2] * w * 1.12 - .02])) for y, w in ((.78, .30), (.62, .375), (.44, .385), (.28, .350), (.13, .300), (.04 + .03 * (i % 2), .235))]), .082, .046, tone())
    for sd, x, w in ((-1, .215, .028), (1, .262, .022)): L.add(relax_pts(np.array([H.world(np.array(p)) for p in ((.075, .925, .215), (sd * x * .9, .80, .300), (sd * (x + .085), .64, .300), (sd * (x + .115 if sd < 0 else x + .06), .46, .255), (sd * (x + .110 if sd < 0 else x + .055), .30, .235), (sd * (x + .070 if sd < 0 else x + .035), .17, .240))])), w * 1.5, .026, 1.05)
    return T.add(L.piece())
