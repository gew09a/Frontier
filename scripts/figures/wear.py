"""What people wear, cut to the body they have: plates laid round a limb with thickness and a rim, cloth that is hung on
them and falls (Blender's cloth), straps, boots. All of it in the pose the body was modelled in, in metres."""
import bpy, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from human import BI, BONES, unit, turn

LAYER = {n: i for i, n in enumerate(('skin', 'linen', 'wool', 'leather', 'steel', 'mail', 'hair', 'wood'))}
def rgb(h):
    if not isinstance(h, str): return np.asarray(h, float)
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def sm(x, a=0., b=1.): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Piece:
    """v, f (tris and quads), w (weights for BONES), a paint, and how it behaves in light"""
    def __init__(s, v, f, w, paint, layer='steel', gloss=.5, metal=0., crease=38, name='', dirt=1., uv=None, scale=1.):
        s.v = np.asarray(v, float); s.f = [list(map(int, x)) for x in f]; s.w = np.asarray(w, float); s.name = name; s.crease = crease; s.dirt = dirt; s.uv = uv; s.scale = scale
        c = np.asarray(rgb(paint) if isinstance(paint, str) else paint, float); s.c = np.tile(c, (len(s.v), 1)) if c.ndim == 1 else c
        s.layer, s.gloss, s.metal = layer, gloss, metal; s.m = None  # m: layer, gloss, metal point by point, where they differ
    def mirror(s):
        w = s.w.copy()
        for n in BONES:
            if n.endswith('L') and n[:-1] + 'R' in BI: a, b = BI[n], BI[n[:-1] + 'R']; w[:, [a, b]] = s.w[:, [b, a]]
        p = Piece(s.v * [-1, 1, 1], [x[::-1] for x in s.f], w, s.c, s.layer, s.gloss, s.metal, s.crease, s.name, s.dirt, s.uv, s.scale); p.m = s.m; return p
    def both(s): return [s, s.mirror()]

def only(n, share=None):
    w = np.zeros(len(BONES))
    for k, x in (n.items() if isinstance(n, dict) else [(n, 1)]): w[BI[k]] = x
    return w / w.sum()

class Dressed:
    """A body and what has been put on it so far."""
    def __init__(s, P):
        s.P = P; s.pieces = []; s.dom = P.w[:, :].argmax(1); s.bodyf = [f if len(f) == 4 else f for f in P.faces]; s._t = {}
    def tree(s, bones, more=()):
        key = (tuple(bones), len(more))
        if key not in s._t:
            ids = {BI[b] for b in bones}; fs = [f for f in s.bodyf if sum(s.dom[i] in ids for i in f) >= 2]
            v = [tuple(x) for x in s.P.v]; f = [tuple(x) for x in fs]
            for p in more: o = len(v); v += [tuple(x) for x in p.v]; f += [tuple(i + o for i in x) for x in p.f]
            s._t[key] = BVHTree.FromPolygons(v, f)
        return s._t[key]
    def add(s, *ps):
        for p in ps: s.pieces += p if isinstance(p, list) else [p]
        return ps[0]

TRUNK = ('hips', 'spine', 'chest'); LIMB = {'arm': ('armL', 'padL'), 'fore': ('foreL', 'twistL'), 'leg': ('legL', 'hips'), 'shin': ('shinL',), 'head': ('head',)}

class Round:
    """The outside of a part of the body, seen from an axis inside it: how far out it reaches at every angle and height.
    u = 0 is in front, PI/2 on its left; t runs from `a` to `b`. Smoothed, never inside the flesh."""
    NU = 72
    def __init__(s, D, bones, a, b, F, nt=36, far=.4, soft=4, keep=6, pad=0., more=(), zmin=None):
        s.a, s.b = np.asarray(a, float), np.asarray(b, float); s.F = F; s.nt = nt; tree = D.tree(bones, more); U = np.arange(s.NU) / s.NU * 2 * np.pi; r = np.full((nt, s.NU), np.nan)
        for i in range(nt):
            o = s.a + (s.b - s.a) * i / (nt - 1)
            for k, u in enumerate(U):
                d = F[:, 0] * np.sin(u) + F[:, 2] * np.cos(u); h = tree.ray_cast(Vector(o + d * far), Vector(-d), far)
                if h[0] is not None: r[i, k] = far - h[3]
        for i in range(nt):
            m = np.isnan(r[i])
            if m.any(): r[i, m] = np.interp(U[m], U[~m], r[i, ~m], period=2 * np.pi) if (~m).any() else np.nan
        ok = ~np.isnan(r[:, 0]); r = np.stack([np.interp(np.arange(nt), np.where(ok)[0], r[ok, k]) for k in range(s.NU)], 1); raw = r.copy()
        def low(q): c = np.fft.rfft(q, axis=1); n = np.arange(c.shape[1]); c *= np.exp(-(n / keep) ** 4); return np.fft.irfft(c, s.NU, axis=1)
        def along(q, g):
            if g <= 0: return q
            k = np.exp(-.5 * (np.arange(-3 * g, 3 * g + 1) / g) ** 2); k /= k.sum(); p = np.pad(q, ((3 * g, 3 * g), (0, 0)), mode='edge'); return np.stack([np.convolve(p[:, i], k, 'valid') for i in range(s.NU)], 1)
        for _ in range(4): q = along(low(r), soft); r = np.maximum(q, r * 0 + q + np.maximum(0, raw - q) * 1.0)
        s.r = np.maximum(along(low(r), soft), raw * .995) if soft < 2 else along(low(r), max(1, soft // 2)); gap = np.maximum(0, raw - s.r); s.r += along(low(gap), soft) + pad; s.len = np.linalg.norm(s.b - s.a)
    def radius(s, u, t):
        u = np.asarray(u, float) % (2 * np.pi) / (2 * np.pi) * s.NU; t = np.clip(np.asarray(t, float), 0, 1) * (s.nt - 1); i = np.minimum(t.astype(int), s.nt - 2); j = u.astype(int) % s.NU; fu, ft = u - np.floor(u), t - i; k = (j + 1) % s.NU
        return (s.r[i, j] * (1 - fu) + s.r[i, k] * fu) * (1 - ft) + (s.r[i + 1, j] * (1 - fu) + s.r[i + 1, k] * fu) * ft
    def at(s, u, t, out=0.):
        u, t = np.broadcast_arrays(np.asarray(u, float), np.asarray(t, float)); r = s.radius(u, t) + out
        return s.a + (s.b - s.a) * t[..., None] + (s.F[:, 0] * np.sin(u)[..., None] + s.F[:, 2] * np.cos(u)[..., None]) * r[..., None]

def fn(x): return x if callable(x) else (lambda q: np.full_like(np.asarray(q, float), x))
import os
DENS = float(os.environ.get('DENS', .78))  # how finely plates are divided
def grid(R, u, t, nu, nt, out=.006, closed=False):
    """Points on R: `u` = (from, to), may depend on t; `t` = (from, to), may depend on u; `out(u, t, p, q)` in metres, p and q 0..1 across the patch."""
    nu, nt = (max(4, round(nu * DENS)) if nu > 6 else nu), (max(3, round(nt * DENS)) if nt > 3 else nt); p = np.linspace(0, 1, nu + 1)[:nu if closed else nu + 1]; q = np.linspace(0, 1, nt + 1); Pp, Q = np.meshgrid(p, q); u0, u1 = fn(u[0]), fn(u[1]); t0, t1 = fn(t[0]), fn(t[1]); T = Q.copy(); Uu = Pp * 0
    for _ in range(4): Uu = u0(T) + (u1(T) - u0(T)) * Pp; T = t0(Uu) + (t1(Uu) - t0(Uu)) * Q
    o = out(Uu, T, Pp, Q) if callable(out) else out
    return R.at(Uu, T, o)
def normals(g, closed=False):
    a = np.gradient(g, axis=0); b = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) if closed else np.gradient(g, axis=1); n = np.cross(a, b); L = np.linalg.norm(n, axis=-1, keepdims=True); return n / np.maximum(L, 1e-9)

def plate(g, w, paint, thick=.004, rim=0., high=None, closed=False, trim=None, flip=False, trimmat=None, **k):
    """A sheet with thickness. `rim` = width of a raised border (0: only its edge). `w`: weights for all, or per grid point."""
    nt, nu = g.shape[:2]; n = normals(g, closed); high = rim * .32 if high is None else high; W = np.asarray(w, float); W = np.tile(W, (nt, nu, 1)) if W.ndim == 1 else W
    mid = g.reshape(-1, 3).mean(0); turned = (n * (g - mid)).sum() < 0; turned = (not turned) if flip else turned
    if turned: n = -n
    v, ww, cc, f = [g.reshape(-1, 3)], [W.reshape(-1, len(BONES))], [], []; ups = [n.reshape(-1, 3)]; c = rgb(paint) if isinstance(paint, str) else np.asarray(paint); tc = c * 1.12 if trim is None else rgb(trim) if isinstance(trim, str) else np.asarray(trim)
    at = lambda i, j: i * nu + (j % nu); N = nu if closed else nu - 1
    for i in range(nt - 1):
        for j in range(N): f.append([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] if not turned else [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)])
    cc.append(np.tile(c, (nt * nu, 1))); base = nt * nu
    if closed: loops = [([(0, j) for j in range(nu)], -1), ([(nt - 1, j) for j in range(nu)][::-1], 1)]
    else: loops = [([(0, j) for j in range(nu)] + [(i, nu - 1) for i in range(1, nt)] + [(nt - 1, j) for j in range(nu - 2, -1, -1)] + [(i, 0) for i in range(nt - 2, 0, -1)], 0)]
    for lp, _ in loops:
        I = np.array([a for a, _ in lp]); K = np.array([b for _, b in lp]); p = g[I, K]; no = n[I, K]; m = len(lp); tg = np.roll(p, -1, 0) - np.roll(p, 1, 0); out = np.cross(tg, no); out = out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
        # `out` leads away from the sheet
        inner = g[np.clip(I, 1, nt - 2) if nt > 2 else I, K if closed else np.clip(K, 1, nu - 2) if nu > 2 else K]; s = np.sign(((p - inner) * out).sum(1)); s = np.where(s == 0, 1, s); out *= (1 if s.sum() >= 0 else -1)
        rows = ([(-rim, .0005), (-rim * .80, high), (.0, high * .7)] if rim > 0 else []) + [(0, -thick)] + ([(-max(rim, thick * 3), -thick)])
        prev = None if rim > 0 else np.array([at(a, b) for a, b in lp])
        for r, (o, h) in enumerate(rows):
            v.append(p + out * o + no * h); ups.append(no if rim > 0 and r in (1, 2) else no * 0); ww.append(W[I, K]); cc.append(np.tile(tc if rim > 0 and r < 3 else c * .8, (m, 1))); cur = np.arange(base, base + m); base += m
            if prev is not None:
                for j in range(m): q = (j + 1) % m; f.append([prev[q], prev[j], cur[j], cur[q]])
            prev = cur
    V = np.concatenate(v); up = np.concatenate(ups); P = Piece(V, f, np.concatenate(ww), np.concatenate(cc), **k); knit(P)
    if trimmat and rim > 0: tr = np.concatenate([np.zeros(nt * nu, bool)] + [np.full(len(x), r % len(rows) < 3) for r, x in enumerate(v[1:])]); P.m = np.where(tr[:, None], [LAYER[trimmat[0]], trimmat[1], trimmat[2]], [LAYER[P.layer], P.gloss, P.metal])
    # every connected part is turned so that what lies on top looks up
    return face_up(P, up)

def parts_of(P):
    o = list(range(len(P.v)))
    def r(i):
        while o[i] != i: o[i] = o[o[i]]; i = o[i]
        return i
    for q in P.f:
        for a in q[1:]: o[r(a)] = r(q[0])
    return np.array([r(q[0]) for q in P.f])
def face_up(P, up):
    """`up`: which way is out, per point; zero where a point has no opinion"""
    V = P.v; c = parts_of(P); sc = {}
    for q, k in zip(P.f, c):
        n = np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]]); n = n + (np.cross(V[q[2]] - V[q[0]], V[q[3]] - V[q[0]]) if len(q) > 3 else 0); u = up[q]
        if (abs(u).sum(1) > 0).all(): sc[k] = sc.get(k, 0) + float(n @ u.sum(0))
    P.f = [q[::-1] if sc.get(k, 1) < 0 else q for q, k in zip(P.f, c)]; return P
def knit(P):
    """Neighbouring faces agree on their sides: walked over shared edges from the first face."""
    f = P.f; edge = {}
    for i, q in enumerate(f):
        for a, b in zip(q, q[1:] + q[:1]): edge.setdefault((min(a, b), max(a, b)), []).append((i, a < b))
    flip = [None] * len(f)
    for s in range(len(f)):
        if flip[s] is not None: continue
        flip[s] = False; st = [s]
        while st:
            i = st.pop(); q = f[i]
            for a, b in zip(q, q[1:] + q[:1]):
                for j, d in edge[(min(a, b), max(a, b))]:
                    if j != i and flip[j] is None: flip[j] = flip[i] ^ (d == (a < b)); st.append(j)
    P.f = [q[::-1] if x else q for q, x in zip(f, flip)]; return P

def tube(path, r, w, paint, n=6, cap=True, flat=1., up=None, **k):
    """A rope, a strap, a horn. `r` may be a list; `flat` squeezes it across."""
    path = np.asarray(path, float); m = len(path); r = np.broadcast_to(np.asarray(r, float), (m,)); t = unit(np.gradient(path, axis=0)); up = np.array([0, 1, 0.]) if up is None else np.asarray(up, float); v = []
    x = np.cross(up, t[0]); x = unit(x) if np.linalg.norm(x) > 1e-3 else np.array([1., 0, 0])
    for i in range(m):
        x = unit(x - t[i] * (x @ t[i])); y = np.cross(t[i], x); a = np.arange(n) / n * 2 * np.pi; v.append(path[i] + (x * np.cos(a)[:, None] + y * np.sin(a)[:, None] * flat) * r[i])
    v = np.concatenate(v); f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n)]
    if cap: f += [list(range(n))[::-1], [(m - 1) * n + j for j in range(n)]]
    W = np.asarray(w, float); W = np.tile(W, (len(v), 1)) if W.ndim == 1 else np.repeat(W, n, 0); return Piece(v, f, W, paint, **k)
def box(at, size, F, w, paint, bev=.2, **k):
    """A small block with its edges taken off."""
    x, y, z = np.asarray(size) / 2; v = []
    for sy in (-1, 1):
        for zz, sc in ((-z, 1), (z * (1 - bev), 1), (z, 1 - bev)):
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                if sy < 0: v.append((a * x * sc, b * y * sc, zz))
    f = [[0, 1, 2, 3][::-1]] + [[r * 4 + i, r * 4 + (i + 1) % 4, r * 4 + 4 + (i + 1) % 4, r * 4 + 4 + i] for r in (0, 1) for i in range(4)] + [[8, 9, 10, 11]]
    v = np.array(v) @ np.asarray(F).T + at; return Piece(v, f, np.tile(w, (len(v), 1)), paint, crease=20, **k)

def nearest_weights(D, v, bones=None, k=6):
    """The skin next to it says how a point of cloth moves."""
    from scipy.spatial import cKDTree
    P = D.P; ids = P.body
    if bones is not None: s = {BI[b] for b in bones}; ids = np.array([i for i in ids if D.dom[i] in s])
    d, i = cKDTree(P.v[ids]).query(v, k=k); h = 1 / np.maximum(d, 1e-4) ** 2; h /= h.sum(1, keepdims=True); return (P.w[ids[i]] * h[..., None]).sum(1)

# ── Cloth ───────────────────────────────────────────────────────────────────────

def bl(name, v, f):
    me = bpy.data.meshes.new(name); v = np.asarray(v, float); me.from_pydata(np.c_[v[:, 0], -v[:, 2], v[:, 1]].tolist(), [], [list(map(int, x)) for x in f]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def back(o, dep=True):
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if dep else o.data; a = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', a); a = a.reshape(-1, 3); return np.c_[a[:, 0], a[:, 2], -a[:, 1]], [list(p.vertices) for p in m.polygons]

def drape(v, f, pins, colliders, frames=50, grow=0., stiff=8., bend=.6, mass=.35, gap=.006, quality=6, smooth=0, air=1.5, selfc=False, gravity=1., pull=None):
    """Lets a cloth hang. `pins`: weight per point, 1 stays where it is; `grow`: how much longer its threads are than drawn (folds!); colliders: [(v, f)]."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; o = bl('cloth', v, f); sc.gravity = (0, 0, -9.81 * gravity)
    g = o.vertex_groups.new(name='pin')
    for i, p in enumerate(pins):
        if p > 0: g.add([i], float(p), 'REPLACE')
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass; s.air_damping = air; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1
    s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.shrink_min = -grow
    c = m.collision_settings; c.use_collision = True; c.distance_min = gap; c.collision_quality = 3; c.use_self_collision = selfc; c.self_distance_min = .004
    for i, (cv, cf) in enumerate(colliders):
        k = bl(f'col{i}', cv, cf); k.modifiers.new('x', 'COLLISION'); k.collision.thickness_outer = gap * .6; k.collision.thickness_inner = .03; k.collision.cloth_friction = 12; k.collision.damping = .6
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    import os
    for t in range(1, (3 if os.environ.get('FAST') else frames) + 1): sc.frame_set(t)
    out, _ = back(o)
    return relax(out, f, smooth) if smooth else out
def relax(v, f, n=1, k=.5, keep=None):
    e = {(min(a, b), max(a, b)) for q in f for a, b in zip(q, list(q[1:]) + [q[0]])}; e = np.array(list(e)); d = np.bincount(e.ravel(), minlength=len(v))
    for _ in range(n):
        s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); np.add.at(s, e[:, 1], v[e[:, 0]]); m = s / np.maximum(d, 1)[:, None]; q = np.full(len(v), k) if keep is None else k * (1 - keep); v = v + (m - v) * q[:, None]
    return v

def even_border(v, f, n=10):
    """A cut edge runs smoothly, whatever faces it was cut along."""
    cnt = {}
    for q in f:
        for a, b in zip(q, list(q[1:]) + [q[0]]): k = (min(a, b), max(a, b)); cnt[k] = cnt.get(k, 0) + 1
    e = np.array([k for k, c in cnt.items() if c == 1]); ids = np.unique(e); v = v.copy(); d = np.bincount(e.ravel(), minlength=len(v))
    for _ in range(n):
        s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); np.add.at(s, e[:, 1], v[e[:, 0]]); v[ids] = v[ids] * .4 + s[ids] / d[ids][:, None] * .6
    return v
def subset(v, f, w=None, extra=None):
    ids = np.unique([i for q in f for i in q]); m = {int(a): b for b, a in enumerate(ids)}; return v[ids], [[m[int(i)] for i in q] for q in f], (w[ids] if w is not None else None), ids
def subdivide(v, f, w=None):
    """Each quad into four, once, straight."""
    e = {}; V = [v]; n = len(v); mids = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in e: e[k] = n + len(mids); mids.append((k[0], k[1]))
        return e[k]
    F, cent = [], []
    for q in f:
        cent.append(q)
    E = [[mid(a, b) for a, b in zip(q, list(q[1:]) + [q[0]])] for q in f]; base = n + len(mids); M = np.array(mids)
    for i, q in enumerate(f):
        for k in range(len(q)): F.append([q[k], E[i][k], base + i, E[i][k - 1]])
    nv = np.concatenate([v, (v[M[:, 0]] + v[M[:, 1]]) / 2, np.array([v[q].mean(0) for q in f])]); nw = None if w is None else np.concatenate([w, (w[M[:, 0]] + w[M[:, 1]]) / 2, np.array([w[q].mean(0) for q in f])]); return nv, F, nw
def lighten(P, faces):
    """Fewer triangles, the same shape; the smooth light of the fine one stays (as normals)."""
    bpy.ops.wm.read_factory_settings(use_empty=True); o = bl('d', P.v, P.f); n0 = sum(len(q) - 2 for q in P.f)
    if n0 <= faces: return P
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = faces / n0; m.use_collapse_triangulate = True; v, f = back(o)
    from scipy.spatial import cKDTree
    N = vnormals(P.v, P.f) if getattr(P, 'n', None) is None else P.n; d, i = cKDTree(P.v).query(v, k=4); h = 1 / np.maximum(d, 1e-5) ** 2; h /= h.sum(1, keepdims=True); mix = lambda a: (a[i] * h[..., None]).sum(1)
    q = Piece(v, f, mix(P.w), P.c[i[:, 0]], P.layer, P.gloss, P.metal, P.crease, P.name, P.dirt, None if P.uv is None else mix(P.uv), P.scale); q.n = unit(mix(N)); q.m = None if P.m is None else P.m[i[:, 0]]; return q
def vnormals(v, f):
    n = np.zeros_like(v); q3 = [(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)]; t = np.array(q3); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def hem(v, f, w, thick=.004, turn_in=.02):
    """Gives a cloth an edge one can see: its open borders fold back inside."""
    cnt = {}
    for q in f:
        for a, b in zip(q, list(q[1:]) + [q[0]]): k = (min(a, b), max(a, b)); cnt[k] = cnt.get(k, 0) + 1
    n = vnormals(v, f); b = [(x, y) for q in f for x, y in zip(q, list(q[1:]) + [q[0]]) if cnt[(min(x, y), max(x, y))] == 1]; ids = sorted({i for e in b for i in e}); m = {i: k for k, i in enumerate(ids)}; ids = np.array(ids)
    ed = np.zeros((len(v), 3))
    # inwards along the cloth: towards the neighbours that are not on the border
    nb = {}
    for q in f:
        for x, y in zip(q, list(q[1:]) + [q[0]]): nb.setdefault(x, set()).add(y); nb.setdefault(y, set()).add(x)
    s = set(ids.tolist()); ins = np.array([unit(np.mean([v[k] for k in nb[i] if k not in s] or [v[i] + [0, 1e-3, 0]], 0) - v[i] + 1e-9) for i in ids])
    a = v[ids] - n[ids] * thick; c = a + ins * turn_in; o = len(v); V = np.concatenate([v, a, c]); L = len(ids); F = list(f)
    for x, y in b: F += [[y, x, o + m[x], o + m[y]], [o + m[y], o + m[x], o + L + m[x], o + L + m[y]]]
    return V, F, np.concatenate([w, w[ids], w[ids]])
