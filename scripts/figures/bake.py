"""From pieces to one mesh the game can draw: what nobody sees is left out, every corner knows how much sky it sees, dirt lies where it gathers."""
import json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from human import BONES, BI, unit
from wear import *
from face import value_noise
def sphere(n):
    i = np.arange(n) + .5; a = np.arccos(1 - i / n); b = np.pi * (1 + 5 ** .5) * i; return np.c_[np.cos(b) * np.sin(a), np.sin(b) * np.sin(a), np.cos(a)]
import os
RAYS = sphere(6 if os.environ.get('FAST') else 40)
def corners(p):
    """splits what has an edge: -> v, tris, normals, weights, colours, uv"""
    v, w, c = p.v, p.w, p.c; T = np.array([(q[0], q[i], q[i + 1]) for q in p.f for i in range(1, len(q) - 1)]); 
    fn = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-10; T, fn, ar = T[ok], fn[ok], ar[ok]; un = fn / ar[:, None]; given = getattr(p, 'n', None)
    if given is not None: return v, T, given, w, c, p.uv, p.m
    by = [[] for _ in v]
    for i, t in enumerate(T):
        for a in t: by[a].append(i)
    cut = np.cos(np.radians(p.crease)); key, V, N, W, C, U, out, A = {}, [], [], [], [], [], np.zeros_like(T), []
    for i, t in enumerate(T):
        for k, a in enumerate(t):
            nb = np.array(by[a]); m = un[nb] @ un[i] > cut; n = fn[nb[m]].sum(0); n = n / (np.linalg.norm(n) + 1e-12); q = (int(a), *np.round(n * 24).astype(int).tolist())
            if q not in key: key[q] = len(V); V.append(v[a]); N.append(n); W.append(w[a]); C.append(c[a]); A.append(a); U.append(p.uv[a] if p.uv is not None else (-1, -1))
            out[i, k] = key[q]
    return np.array(V), out, np.array(N), np.array(W), np.array(C), (np.array(U) if p.uv is not None else None), (None if p.m is None else p.m[np.array(A)])

EDGE = {0: .06, 1: .28, 2: .30, 3: .55, 4: .75, 5: .1, 6: .25, 7: .5}
def curve(v, T, n):
    """-1 a hollow, +1 an edge: whether the neighbours lie behind the tangent plane or before it, joined over split corners"""
    from scipy.spatial import cKDTree
    _, at = np.unique(np.round(v * 4000).astype(int), axis=0, return_inverse=True); at = at.ravel(); m = at.max() + 1; N = np.zeros((m, 3)); np.add.at(N, at, n); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); V = np.zeros((m, 3)); V[at] = v; s = np.zeros(m); k = np.zeros(m)
    for a, b in ((0, 1), (1, 2), (2, 0)):
        i, j = at[T[:, a]], at[T[:, b]]; d = V[j] - V[i]; l = np.linalg.norm(d, axis=1) + 1e-6; np.add.at(s, i, -(d * N[i]).sum(1) / l); np.add.at(s, j, (d * N[j]).sum(1) / l); np.add.at(k, i, 1); np.add.at(k, j, 1)
    q = s / np.maximum(k, 1); return np.clip((np.abs(q) - .04) * 2.6, 0, 1)[at] * np.sign(q)[at]
def bake(D, path, body_faces=None, body_uv=None, body_col=None, grime=.25, dust=(.36, .30, .22), mud=.5, extra=None, budget=None, seed=1, solid=.0):
    """body_faces: the faces of the skin that are drawn. Writes <path>.bin; returns what it weighs."""
    P = D.P; ps = list(D.pieces)
    # everything together casts the shade
    vs, fs = [P.v], [tuple(f) for f in P.faces]; o = len(P.v)
    for p in ps: vs.append(p.v); fs += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    tree = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(vs)], fs)
    def sky(v, n):
        ao = np.zeros(len(v)); t = unit(np.cross(n, np.where(abs(n[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]))); b = np.cross(n, t)
        for i in range(len(v)):
            q = v[i] + n[i] * .0035; q = Vector(q); s = 0.; M = np.c_[t[i], b[i], n[i]]
            for d in RAYS @ M.T:
                h = tree.ray_cast(q, Vector(d), .30); s += 1. if h[0] is None else min(1., (h[3] / .30) ** .6) * .55
            ao[i] = s / len(RAYS)
        return ao
    chunks = []
    if body_faces is not None and len(body_faces):
        ids = np.unique([i for q in body_faces for i in q]); v = P.v; n = vnormals(v, P.faces); m = {int(a): k for k, a in enumerate(ids)}
        if body_uv is not None:
            key, V, out = {}, [], []
            for q, t in body_faces.items() if isinstance(body_faces, dict) else zip(body_faces, body_uv['f']):
                r = []
                for a, c in zip(q, t):
                    if (a, c) not in key: key[(a, c)] = len(V); V.append((a, c))
                    r.append(key[(a, c)])
                out.append(r)
            a = np.array([x[0] for x in V]); uv = body_uv['uv'][[x[1] for x in V]]; T = np.array([(q[0], q[i], q[i + 1]) for q in out for i in range(1, len(q) - 1)]); chunks.append((v[a], T, n[a], P.w[a], np.where(uv[:, :1] >= 0, 1., np.asarray(body_col)[None]), uv, LAYER['skin'], .32, 0., 1., 1.))
    for p in ps + (extra or []): v, T, n, w, c, uv, m = corners(p); L_, G_, M_ = (LAYER[p.layer], p.gloss, p.metal) if m is None else m.T; chunks.append((v, T, n, w, lin(c), uv, L_, G_, M_, p.dirt, p.scale))
    pos, nor, col, mat, uvs, wei, idx, o, prt = [], [], [], [], [], [], [], 0, []
    for v, T, n, w, c, uv, ly, gl, me, di, sc in chunks:
        ao = sky(v, n); big = value_noise(v, 9, seed), value_noise(v, 38, seed + 3); c = c * (1 + .07 * big[0] + .06 * big[1])[:, None]
        cv = curve(v, T, n); lift = n[:, 1] * .13; c = c * (1 + lift)[:, None] * (1 + np.outer(n[:, 1], [-.035, 0., .045])); c = c * (1 + EDGE.get(int(np.median(ly)), .35) * np.clip(cv, 0, 1) - .38 * np.clip(-cv, 0, 1))[:, None]
        # dirt gathers where little sky is seen; mud climbs up from the ground
        g = np.clip((.62 - ao) * 1.5 + .22 * big[1] + .10 * big[0], 0, 1) * grime * di; up = np.clip((.34 + .10 * big[0] - v[:, 1]) / .34, 0, 1) ** 1.5 * mud * di; dc = np.array(dust); c = c * (1 - .72 * g[:, None]); c = c * (1 - up[:, None] * .75) + dc * .42 * up[:, None] * .75
        k = (np.zeros(len(v)) + gl) * (1 - .55 * np.clip(g + up, 0, 1)); pos.append(v); nor.append(n); col.append(c); mat.append(np.c_[np.zeros(len(v)) + ly, np.clip(k, 0, 1), (np.zeros(len(v)) + me) * (1 - .5 * np.clip(g + up, 0, 1)), ao]); uvs.append(uv if uv is not None else np.full((len(v), 2), -1.)); wei.append(w); idx.append(T + o); o += len(v); prt.append(len(T))
    pos, nor, col, mat, uvs, wei, idx = (np.concatenate(x) for x in (pos, nor, col, mat, uvs, wei, idx))
    # four joints each
    top = np.argsort(-wei, 1)[:, :4]; tw = np.take_along_axis(wei, top, 1); tw[tw < .02] = 0; tw /= tw.sum(1, keepdims=True)
    head = dict(n=len(pos), t=len(idx), bones=BONES, at=np.round(P.at, 5).tolist(), F=np.round(P.F.reshape(-1, 9), 6).tolist(), spec={k: float(np.round(v, 5)) for k, v in P.spec.items()}, palm=[float(P.palm), float(-P.grip[1])], tall=float(P.tall), parts=prt)
    if hasattr(D, 'meta'): head |= D.meta
    j = json.dumps(head).encode(); j += b' ' * (-len(j) % 4)
    with open(path + '.bin', 'wb') as f:
        f.write(struct.pack('<I', len(j))); f.write(j)
        for a, t in ((pos, '<f4'), (nor, '<f4'), (col, '<f4'), (mat, '<f4'), (uvs, '<f4'), (tw, '<f4'), (top, '<u2'), (idx, '<u4')): f.write(np.ascontiguousarray(a, t).tobytes())
    return len(idx), len(pos)
