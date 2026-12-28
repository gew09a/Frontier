"""Parts of the building kit, carved in high detail with numbers only: every point of a finely divided block is moved to where an axe, a chisel
or thirty winters would have left it, and gets its paint at the same time. Axes: x along the grain, y up, z out. Metres."""
import numpy as np

F = np.float32
_G = np.array([[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1],[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]], F)

def noise(p, seed=0):
    """Gradient noise, about -1..1."""
    p = np.asarray(p, F); i = np.floor(p); f = p - i; i = i.astype(np.int64); w = f * f * f * (f * (f * 6 - 15) + 10); out = np.zeros(len(p), F)
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[:, 0] + dx) * 73856093) ^ ((i[:, 1] + dy) * 19349663) ^ ((i[:, 2] + dz) * 83492791) ^ (seed * 2654435761 & 0xffffffff)
                h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff; g = _G[(h ^ (h >> 16)) & 15]
                k = (w[:, 0] if dx else 1 - w[:, 0]) * (w[:, 1] if dy else 1 - w[:, 1]) * (w[:, 2] if dz else 1 - w[:, 2])
                out += k * (g[:, 0] * (f[:, 0] - dx) + g[:, 1] * (f[:, 1] - dy) + g[:, 2] * (f[:, 2] - dz))
    return out * 1.2

def fbm(p, seed=0, n=3):
    s = 0; a = 1
    for k in range(n): s = s + a * noise(p * (2 ** k), seed + k * 17); a *= 0.5
    return s / 1.6

def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[:, None] if np.ndim(t) and np.ndim(a - b) else t)
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], F)
def S(q, x, y, z): return q * np.array([x, y, z], F)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def rounded(q, b, r):
    r = np.minimum(r, np.min(b) * 0.95)[:, None] if np.ndim(r) else r
    c = np.clip(q, -(b - r), b - r); d = q - c; l = np.linalg.norm(d, axis=1, keepdims=True); out = l[:, 0] > 1e-7
    p = q.copy(); p[out] = (c + (r if np.ndim(r) else np.full((len(q), 1), r, F)) * d / np.maximum(l, 1e-7))[out]
    # Points of the faces beside a rounded edge are pushed onto it, not only the edge itself.
    return p

def scoop(p, c, R, soft=0.0):
    """What a round blade with this middle and radius takes away."""
    d = p - c; l = np.linalg.norm(d, axis=1); k = l < R; p[k] = c + d[k] * (R / np.maximum(l[k], 1e-6))[:, None]; return k

# ── wood ────────────────────────────────────────────────────────────────────────────
def grain(q, seed, k=1.0):
    """Height of the fibres: along x, bent round knots."""
    r = np.random.default_rng(seed); y, z = q[:, 1].copy(), q[:, 2].copy(); knot = np.zeros(len(q), F); L = np.abs(q[:, 0]).max()
    for _ in range(int(1 + L * 1.6)):
        x0 = r.uniform(-L, L) * 0.85; s = r.integers(4); b = np.array([np.abs(y).max(), np.abs(z).max()]); a = r.uniform(-0.6, 0.6)
        on = [z > b[1] * 0.4, y > b[0] * 0.4, z < -b[1] * 0.4, y < -b[0] * 0.4][s]; t = y if s % 2 == 0 else z; t0 = a * (b[0] if s % 2 == 0 else b[1]); w = r.uniform(0.018, 0.034)
        d2 = ((q[:, 0] - x0) / (w * 2.6)) ** 2 + ((t - t0) / w) ** 2; push = np.exp(-d2 * 0.35) * w * 1.3 * np.sign(t - t0) * on
        if s % 2 == 0: y -= push
        else: z -= push
        knot = np.maximum(knot, np.exp(-d2 * 1.6) * on)
    c = np.stack([q[:, 0], y, z], 1); wide = noise(S(c, 0.9, 11, 11) * k, seed + 1); fine = noise(S(c, 2.2, 34, 34) * k, seed + 2); hair = noise(S(c, 5, 95, 95) * k, seed + 3)
    split = 1 - st(0.0, 0.075, np.abs(noise(S(c, 0.55, 7.5, 7.5) * k, seed + 5))); split *= st(0.12, 0.42, noise(S(q, 0.8, 2.2, 2.2), seed + 6) + 0.1)
    return wide, fine, hair, split.astype(F), knot

def wood(q, b, seed, edge=0.014, adze=0.0, chips=1.0, crook=0.012, deep=1.0, taper=0.0):
    r = np.random.default_rng(seed + 999); L = b[0]
    p = rounded(q, b, (edge * (1 + 0.9 * noise(S(q, 3.1, 2, 2), seed + 8))).clip(0.003, None)).astype(F)
    if adze:
        for _ in range(int(L * 2 * 34)):
            s = r.integers(4); R = r.uniform(0.22, 0.5); x0 = r.uniform(-L, L); c = np.array([x0, r.uniform(-b[1], b[1]), r.uniform(-b[2], b[2])], F); ax, sg = [(2, 1), (1, 1), (2, -1), (1, -1)][s]; c[ax] = sg * (b[ax] + R - r.uniform(0.002, adze)); scoop(p, c, R)
    for _ in range(int(L * 2 * 7 * chips)):
        sy, sz = r.choice([-1, 1], 2); R = r.uniform(0.03, 0.12); depth = r.uniform(0.006, 0.024) * min(1, min(b[1], b[2]) / 0.09); k = (R - depth) * 0.7071
        c = np.array([r.uniform(-L, L), sy * (b[1] + k), sz * (b[2] + k)], F); d = (p - c) * np.array([r.uniform(0.3, 0.6), 1, 1], F); l = np.linalg.norm(d, axis=1); m = l < R; p[m, 1:] = (c + d * (R / np.maximum(l, 1e-6))[:, None])[m, 1:]
    wide, fine, hair, split, knot = grain(q, seed); n = np.zeros_like(q); m = np.abs(q) / b; n[:, 1] = np.sign(q[:, 1]) * (m[:, 1] > 0.995); n[:, 2] = np.sign(q[:, 2]) * (m[:, 2] > 0.995); n = unit(n)
    h = (0.0030 * wide + 0.0022 * np.abs(fine) + 0.0008 * hair - 0.012 * split - 0.004 * knot + 0.006 * (knot > 0.75) * knot) * deep; ends = m[:, 0] > 0.995
    p += n * h[:, None]; p[ends, 0] += np.sign(q[ends, 0]) * 0.006 * noise(S(q[ends], 0, 30, 30), seed + 4)
    p[:, 1] += crook * noise(S(q, 0.9, 0, 0) + 3.3, seed + 11); p[:, 2] += crook * noise(S(q, 0.9, 0, 0) + 9.1, seed + 12)
    if taper: k = 1 - taper * (q[:, 0] / L * 0.5 + 0.5); p[:, 1] *= k; p[:, 2] *= k
    return p, dict(wide=wide, fine=fine, hair=hair, split=split, knot=knot, ends=ends)

def paint_wood(q, p, n, cv, m, seed, base='#745c48', grey='#968b7c', dark='#3a2c22', red='#81603f'):
    b = rgb(base); c = np.repeat(b[None], len(q), 0)
    c = mix(c, rgb(red), 0.5 * st(-0.1, 0.8, noise(S(q, 0.7, 3, 3), seed + 21))); c = mix(c, rgb(grey), 0.62 * st(-0.25, 0.75, m['wide'] + 0.5 * noise(S(q, 1.3, 5, 5), seed + 22)))
    c = c * (1 + 0.30 * m['wide'] + 0.24 * m['fine'] + 0.10 * m['hair'])[:, None]
    c = mix(c, rgb(dark), 0.55 * st(0.1, 0.6, -m['fine']) * 0.8); c = mix(c, rgb(dark) * 0.6, 0.92 * m['split']); c = mix(c, rgb(dark), 0.72 * st(0.25, 0.8, m['knot'])); c = mix(c, rgb(red) * 1.05, 0.5 * st(0.86, 0.97, m['knot']))
    ring = np.hypot(p[:, 1] + 0.02, p[:, 2] - 0.015); e = m['ends']; c[e] = (mix(np.repeat(rgb('#8a7258')[None], len(q), 0), rgb(dark), 0.62 * st(-0.2, 0.7, np.sin(ring * 420 + 5 * noise(S(p, 0, 22, 22), seed + 25))) + 0.25 * st(0.2, 0.6, noise(S(p, 0, 60, 60), seed + 26))))[e]
    return worn(c, cv, 1.0, '#b5a084')

def worn(c, cv, much, pale):
    """Paler where an edge has been rubbed, darker where dirt stays."""
    c = mix(c, c * 0.6 + rgb(pale) * 0.55, much * 0.8 * st(0.0007, 0.0040, cv[0])); c = c * (1 - 0.55 * st(0.0004, 0.0045, -cv[0]))[:, None]; return c * (1 + 0.16 * np.clip(cv[1] / 0.012, -1, 1))[:, None]

# ── stone ───────────────────────────────────────────────────────────────────────────
def stone(q, b, seed, cuts=26, rough=1.0, r0=0.30):
    r = np.random.default_rng(seed); p = rounded(q, b, float(np.min(b) * r0)).astype(F); face = np.zeros(len(q), np.int32)
    for i in range(cuts):
        ax = r.integers(3); n = r.normal(0, 0.42 if i % 3 else 0.9, 3); n[ax] += r.choice([-1, 1]) * 1.0; n /= np.linalg.norm(n); reach = np.abs(n) @ b; near = np.abs(n).max(); d = reach * (r.uniform(0.88, 0.98) if near > 0.93 else r.uniform(0.72, 0.88))
        o = p @ n.astype(F) - d; k = o > 0; p[k] -= (o[k] * r.uniform(0.86, 1.0))[:, None] * n.astype(F); face[k] = i + 1
    for _ in range(9):
        c = r.normal(0, 1, 3); c = np.sign(c) * b * r.uniform(0.75, 1.1, 3); R = r.uniform(0.03, 0.09); scoop(p, (c * (1 + R * 0.3 / np.min(b))).astype(F), R)
    n = unit(p / b ** 2); big = fbm(p * 7, seed + 3); mid = noise(p * 26, seed + 4); fine = noise(p * 80, seed + 5); pits = st(0.42, 0.7, noise(p * 38, seed + 6))
    p += n * ((0.007 * big + 0.0016 * mid + 0.0006 * fine - 0.002 * pits) * rough)[:, None]
    return p, dict(face=face, big=big, mid=mid, fine=fine, pits=pits)

def paint_stone(q, p, n, cv, m, seed, base='#8a8172'):
    r = np.random.default_rng(seed + 77); b = rgb(base) * r.uniform(0.86, 1.14) * (1 + r.normal(0, 0.012, 3)); shade = r.uniform(-1, 1, 64)
    c = np.repeat(b[None], len(q), 0).astype(F); c = c * (1 + 0.15 * shade[m['face'] % 64] + 0.15 * m['big'] + 0.05 * m['mid'] + 0.02 * m['fine'])[:, None]
    c = mix(c, rgb('#9a8a6c'), 0.34 * st(0.05, 0.75, noise(p * 3.2, seed + 31))); c = mix(c, rgb('#62686a'), 0.40 * st(0.1, 0.7, noise(p * 2.8, seed + 32)))
    c = mix(c, rgb('#5c6140'), 0.42 * st(0.1, 0.6, noise(p * 6, seed + 33) + 0.5 * n[:, 1] - 0.35)); c = mix(c, rgb('#b7b29e'), 0.32 * st(0.5, 0.75, noise(p * 9, seed + 34))); c = c * (1 - 0.22 * m['pits'])[:, None]
    c = worn(c, cv, 1.0, '#cbc1aa'); deep = st(0.15, -0.95, p[:, 2] / np.abs(p[:, 2]).max()); return c * (1 - 0.45 * deep)[:, None]

# ── roof ────────────────────────────────────────────────────────────────────────────
def shingle(q, b, seed):
    r = np.random.default_rng(seed); u = q[:, 0] / b[0] * 0.5 + 0.5; p, m = wood(q, b, seed, edge=0.008, chips=1.6, crook=0.004, deep=0.8); w = q[:, 2] / b[2]
    p[:, 1] *= 0.55 + 0.45 * u; p[:, 1] += 0.010 * r.uniform(-0.3, 1) * w * w * u + 0.016 * r.uniform(0, 1) * u ** 4  # cupped and lifting at the lower end
    end = 0.020 * noise(S(q, 0, 0, 9) + seed, seed + 41) + 0.010 * noise(S(q, 0, 0, 34), seed + 42); side = r.choice([-1, 1]); bite = r.uniform(0, 0.13) if seed % 2 else 0
    p[:, 0] += u ** 3 * (end - bite * st(0.35, 1.0, side * w + 0.12 * noise(S(q, 0, 0, 16), seed + 43))); p[:, 2] *= 1 + 0.03 * noise(S(q, 4, 0, 0), seed + 44) - r.uniform(0, 0.05) * u
    x0 = r.uniform(-0.6, 0.6); cr = np.exp(-((w - x0 - 0.05 * noise(S(q, 7, 0, 0), seed + 45)) / 0.035) ** 2) * st(r.uniform(0.35, 0.7), 1.0, u) * (q[:, 1] > 0); p[:, 1] -= 0.02 * cr; m['split'] = np.maximum(m['split'], cr); m['u'] = u
    return p, m

def paint_shingle(q, p, n, cv, m, seed):
    r = np.random.default_rng(seed + 5); c = paint_wood(q, p, n, cv, m, seed, base='#7d7164', grey='#a09a8e', dark='#2f2925', red='#7b6350') * r.uniform(0.84, 1.14)
    c = c * (0.62 + 0.38 * st(0.25, 0.62, m['u']))[:, None]; c = mix(c, rgb('#5f6440'), 0.40 * st(0.1, 0.8, noise(p * 7, seed + 51))); return mix(c, rgb('#bdb7a6'), 0.45 * st(0.90, 1.0, m['u']) * st(-0.2, 0.4, m['fine']))

def sheaf(q, b, seed):
    r = np.random.default_rng(seed); u = q[:, 0] / b[0] * 0.5 + 0.5; w = q[:, 2] / b[2]; p = rounded(q, b, 0.045).astype(F); lie = q[:, 2] + 0.035 * noise(S(q, 2.2, 0, 3), seed + 1) * u
    c = np.stack([q[:, 0] * 1.2, q[:, 1] * 30, lie * 30], 1); tuft = noise(S(c, 1, 0.35, 0.42), seed + 2); straw = noise(S(c, 1, 1.4, 2.0), seed + 3); hair = noise(S(c, 2, 3.4, 4.6), seed + 4); gap = 1 - st(0, 0.16, np.abs(noise(S(c, 0.8, 0.8, 1.0), seed + 5)))
    top = q[:, 1] > 0; p[:, 1] *= 1 - 0.34 * np.abs(w) ** 2.4 * top; p[:, 1] *= 0.42 + 0.58 * u ** 0.7; h = 0.010 * tuft + 0.0060 * np.abs(straw) + 0.0035 * hair - 0.005 * gap
    p[:, 1] += h * top; p[:, 2] += np.sign(w) * h * (np.abs(w) > 0.9) * 0.8; e = q[:, 0] > b[0] * 0.999
    long_ = 0.070 * noise(np.stack([q[:, 0] * 0, q[:, 1] * 9, lie * 9], 1), seed + 6) + 0.030 * noise(np.stack([q[:, 0] * 0, q[:, 1] * 60, lie * 60], 1), seed + 7); p[:, 0] += long_ * st(0.6, 1.0, u); p[:, 0] -= 0.03 * (np.abs(w) ** 3) * u; p[:, 2] *= 1 + 0.10 * u ** 3
    return p, dict(tuft=tuft, straw=straw, hair=hair, gap=gap, u=u, e=e)

def paint_sheaf(q, p, n, cv, m, seed):
    r = np.random.default_rng(seed + 5); c = np.repeat((rgb('#a08a5e') * r.uniform(0.9, 1.1))[None], len(q), 0); c = mix(c, rgb('#c2ad7c'), 0.50 * st(0.0, 0.75, m['straw'])); c = mix(c, rgb('#78653f'), 0.5 * st(0.05, 0.7, -m['straw'])); c = mix(c, rgb('#7f7a68'), 0.5 * st(-0.2, 0.7, m['tuft']))
    c = c * (1 + 0.20 * m['hair'])[:, None]; c = mix(c, rgb('#2f2519'), 0.45 * m['gap']); c = c * (0.74 + 0.26 * st(0.2, 0.7, m['u']))[:, None]; c = mix(c, rgb('#d8c796'), 0.22 * st(0.86, 0.99, m['u']) * st(-0.3, 0.4, m['hair'])); c[m['e']] = (mix(c, rgb('#5d4b31'), 0.5 * st(-0.1, 0.4, noise(p * 70, seed + 9))))[m['e']]
    c = mix(c, rgb('#5d6240'), 0.22 * st(0.3, 0.62, noise(p * 6, seed + 51))); return c * (1 + 0.5 * np.clip(cv[1] / 0.012, -0.7, 0.8))[:, None]

# ── wall ────────────────────────────────────────────────────────────────────────────
def plaster(q, LB, seed):
    """Goes round: its left end meets its right. Two places where it has come off the laths."""
    a = q[:, 0] / LB * 2 * np.pi; R = LB / 2 / np.pi; ring = np.stack([np.cos(a) * R, q[:, 1], np.sin(a) * R], 1); r = np.random.default_rng(seed)
    big = fbm(ring * 1.4, seed); trowel = noise(ring * np.array([2.4, 4.2, 2.4], F) + 0.6 * noise(ring * 3, seed + 1)[:, None], seed + 2); mid = noise(ring * 16, seed + 3); fine = noise(ring * 60, seed + 4)
    crack = 1 - st(0, 0.035, np.abs(noise(ring * 2.3 + 0.22 * noise(ring * 9, seed + 5)[:, None], seed + 6))); crack *= st(0.10, 0.4, noise(ring * 1.1, seed + 7))
    off = np.full(len(q), 9.0, F)
    for x0, y0, rx, ry in ((LB * 0.17, 0.45, 0.62, 0.40), (LB * 0.62, 2.02, 0.50, 0.30)):
        dx = (q[:, 0] - x0 + LB / 2) % LB - LB / 2; off = np.minimum(off, np.hypot(dx / rx, (q[:, 1] - y0) / ry))
    off = off + 0.30 * noise(ring * 5, seed + 8) + 0.16 * noise(ring * 17, seed + 9); gone = st(1.0, 0.965, off); lip = np.exp(-((off - 1.03) / 0.05) ** 2)
    row = q[:, 1] / 0.052 + 0.25 * noise(ring * np.array([1.6, 0, 1.6], F) + np.floor(q[:, 1] / 0.052)[:, None] * 3.7, seed + 10); fr = np.abs(row % 1 - 0.5) * 2; lath = st(0.86, 0.60, fr); lg = noise(np.stack([ring[:, 0] * 2.2, q[:, 1] * 60, ring[:, 2] * 2.2], 1), seed + 11)
    h = 0.010 * big + 0.0050 * trowel + 0.0011 * mid + 0.0008 * fine - 0.006 * crack + 0.004 * lip; h = h * (1 - gone) + gone * (-0.034 + 0.016 * lath * np.sqrt(np.clip(1 - fr ** 2, 0, 1)) + 0.002 * lg)
    p = q.copy(); p[:, 2] = h; return p, dict(big=big, trowel=trowel, mid=mid, fine=fine, crack=crack, gone=gone, lip=lip, lath=lath, lg=lg, off=off, ring=ring)

def paint_plaster(q, p, n, cv, m, seed):
    g = m['ring']; c = np.repeat(rgb('#b8ab90')[None], len(q), 0); c = mix(c, rgb('#8f7f63'), 0.55 * st(-0.1, 0.7, noise(g * 1.7, seed + 21))); c = mix(c, rgb('#cfc5ad'), 0.5 * st(0.0, 0.8, m['trowel'])); c = mix(c, rgb('#8d8674'), 0.45 * st(0.05, 0.6, noise(g * np.array([6, 0.9, 6], F), seed + 22)))
    c = c * (1 + 0.045 * m['mid'] + 0.02 * m['fine'] + 0.12 * m['big'])[:, None]; c = mix(c, rgb('#54472f'), 0.75 * m['crack']); c = mix(c, rgb('#6f5f45'), 0.6 * st(1.35, 1.0, m['off'])); c = mix(c, rgb('#ddd4bd'), 0.75 * m['lip'])
    lath = mix(np.repeat(rgb('#241b14')[None], len(q), 0), rgb('#7d654b') * (1 + 0.35 * m['lg'][:, None]), m['lath']); c = mix(c, lath, m['gone']); return c * (1 + 0.22 * np.clip(cv[1] / 0.010, -1, 1))[:, None]

# ── the rest ────────────────────────────────────────────────────────────────────────
def staves(q, b, seed, r0=0.285, out=0.085, n=6):
    """A third of a barrel, x along its axis, with its hoops."""
    x = q[:, 0] / b[0]; a = q[:, 2] / b[2]; k = (a * 0.5 + 0.5) * n; i = np.minimum(np.floor(k), n - 1).astype(int); r = np.random.default_rng(seed); f = np.abs(k - i - 0.5) * 2; wide, fine, hair, split, knot = grain(q, seed)
    R = r0 + out * (1 - np.abs(x) ** 2.1); top = q[:, 1] > 0; lift = r.uniform(-0.004, 0.005, n)[i] + 0.002 * wide + 0.0016 * np.abs(fine) - 0.006 * split - 0.013 * st(0.86, 1.0, f) ; hoop = np.zeros(len(q), F)
    for x0 in (-0.86, -0.42, 0.40, 0.87): hoop = np.maximum(hoop, st(0.062, 0.052, np.abs(x - x0 + 0.006 * np.sin(a * 5 + x0 * 9))))
    rivet = np.zeros(len(q), F)
    for x0 in (-0.86, -0.42, 0.40, 0.87): rivet = np.maximum(rivet, st(0.014, 0.006, np.hypot((x - x0) * b[0], (a - 0.31 * np.sign(x0)) * b[2])))
    lift = np.where(hoop > 0.5, 0.0095 + 0.0014 * noise(q * 30, seed + 7) + 0.006 * rivet, lift) ; rad = R + np.where(top, lift, -0.045); th = a * np.pi / 3
    p = np.stack([q[:, 0] + (r.uniform(-0.006, 0.006, n)[i]) * (np.abs(x) > 0.99), -np.sin(th) * rad, np.cos(th) * rad], 1).astype(F); return p, dict(wide=wide, fine=fine, hair=hair, split=np.maximum(split, st(0.90, 1.0, f)), knot=knot * 0, ends=np.abs(x) > 0.995, hoop=hoop, i=i, shade=r.uniform(0.8, 1.2, n)[i])

def paint_iron(q, p, seed, cv):
    c = np.repeat(rgb('#56534f')[None], len(q), 0) * (1 + 0.24 * noise(p * 24, seed) + 0.12 * noise(p * 90, seed + 1))[:, None]; c = mix(c, rgb('#6b4028'), 0.62 * st(0.05, 0.6, noise(p * 13, seed + 2))); return worn(c, cv, 0.9, '#b4aea2')
def paint_staves(q, p, n, cv, m, seed):
    c = paint_wood(q, p, n, cv, m, seed, base='#7d5f42', grey='#8d7d68') * m['shade'][:, None]; near = np.zeros(len(q), F)
    x = q[:, 0] / np.abs(q[:, 0]).max()
    for x0 in (-0.86, -0.42, 0.40, 0.87): near = np.maximum(near, np.exp(-((np.abs(x - x0) - 0.06) / 0.05).clip(0) ** 2))
    c = c * (1 - 0.42 * near)[:, None]; return mix(c, paint_iron(q, p, seed + 3, cv), (m['hoop'] > 0.5).astype(F))

def lid(q, b, seed):
    a, c = q[:, 0] / b[0], q[:, 2] / b[2]; p = q.copy(); p[:, 0] = a * np.sqrt(1 - c * c / 2) * b[0]; p[:, 2] = c * np.sqrt(1 - a * a / 2) * b[2]; k = (p[:, 2] / b[2] * 0.5 + 0.5) * 4; f = np.abs(k % 1 - 0.5) * 2; wide, fine, hair, split, knot = grain(p, seed)
    p[:, 1] += 0.0025 * wide + 0.002 * fine - 0.006 * split - 0.012 * st(0.90, 1, f) * (k > 0.3) * (k < 3.7); return p.astype(F), dict(wide=wide, fine=fine, hair=hair, split=np.maximum(split, st(0.92, 1, f)), knot=knot, ends=np.zeros(len(q), bool))

def sack(q, b, seed):
    s = np.sign(q); a = np.abs(q / b); k = 3.2; l = (a ** k).sum(1) ** (1 / k); p = q / np.maximum(l, 1e-6)[:, None]; x = p[:, 0] / b[0]; neck = st(0.60, 0.80, x); flare = st(0.84, 1.0, x); w = 1 - 0.72 * neck + 0.34 * flare
    p[:, 1] = p[:, 1] * w - 0.05 * neck; p[:, 2] *= w; p[:, 0] += 0.06 * neck; ang = np.arctan2(p[:, 1], p[:, 2]); fold = np.sin(ang * 9 + 3 * noise(p * 5, seed)) * st(-0.1, 0.75, x) ; n = unit(p / b ** 2)
    big = fbm(p * 5, seed + 1); crease = 1 - st(0, 0.14, np.abs(noise(p * 5 + 0.3 * noise(p * 13, seed + 2)[:, None], seed + 3))); weave = np.sin(p[:, 0] * 900) * np.sin(p[:, 2] * 900 + p[:, 1] * 900)
    crease = crease * st(0.15, 0.5, noise(p * 3, seed + 14) + 0.1) * 0.6; p += n * (0.030 * big + 0.016 * fold - 0.007 * crease * (1 - neck))[:, None]; p[:, 1] = np.maximum(p[:, 1], -b[1] * 0.82); return p.astype(F), dict(big=big, crease=crease, fold=fold, neck=neck, x=x, weave=weave)
def paint_sack(q, p, n, cv, m, seed):
    c = np.repeat(rgb('#8f7a57')[None], len(q), 0); c = mix(c, rgb('#b09b74'), 0.5 * st(0, 0.6, m['big'])); c = mix(c, rgb('#5d4a33'), 0.6 * st(0.0, 0.7, noise(p * 7, seed + 9))); c = c * (1 + 0.10 * noise(p * 60, seed + 10) - 0.18 * m['crease'] + 0.16 * m['fold'] + 0.05 * m['weave'])[:, None]; tie = np.exp(-((m['x'] - 0.80) / 0.035) ** 2); c = mix(c, rgb('#3c2c1d'), 0.8 * tie); return c * (1 + 0.5 * np.clip(cv[1] / 0.012, -0.7, 0.7))[:, None]

def strip(q, b, seed):
    p = rounded(q, b, 0.003).astype(F); top = q[:, 1] > 0; p[:, 1] += top * (0.0016 * noise(S(q, 26, 0, 26), seed) + 0.0007 * noise(q * 90, seed + 1)); p[:, 2] *= 1 + 0.10 * noise(S(q, 6, 0, 0), seed + 2)
    for x0 in np.linspace(-0.9, 0.9, 6) * b[0]: k = st(0.013, 0.004, np.hypot(q[:, 0] - x0, q[:, 2])); p[:, 1] += top * 0.006 * np.sqrt(k)
    return p, {}
def rope(q, b, seed):
    a = np.arctan2(q[:, 1], q[:, 2]); w = np.sin(a * 1.0 * 3 + q[:, 0] * 150); r = b[1] * (0.92 + 0.14 * w); return np.stack([q[:, 0], np.sin(a) * r, np.cos(a) * r], 1).astype(F), dict(w=w)
def paint_rope(q, p, n, cv, m, seed): return mix(np.repeat(rgb('#5a4a34')[None], len(q), 0), rgb('#a59471'), st(-0.6, 0.7, m['w'])) * (1 + 0.15 * noise(S(q, 60, 200, 200), seed))[:, None]
def cap(q, b, seed):
    """The hat of a lantern: flared like a bell."""
    t = q[:, 1] / b[1] * 0.5 + 0.5; k = (1 - t) ** 1.7 * 0.86 + 0.14 + 0.10 * st(0.93, 1.0, t); p = q.copy(); p[:, 0] *= k; p[:, 2] *= k; p += (0.0022 * noise(q * 26, seed))[:, None] * unit(q); p[:, 1] += 0.006 * noise(S(q, 9, 0, 9), seed + 1) * (1 - t); return p.astype(F), {}
def pane(q, b, seed):
    """Small panes set in lead, none of them quite level."""
    x, y = q[:, 0], q[:, 1]; s = 0.118; a = x / s + y / (s * 1.25); c = x / s - y / (s * 1.25); fa, fc = np.abs(a % 1 - 0.5) * 2, np.abs(c % 1 - 0.5) * 2; lead = np.maximum(st(0.84, 0.92, fa), st(0.84, 0.92, fc)); rim = np.maximum(st(b[0] - 0.026, b[0] - 0.018, np.abs(x)), st(b[1] - 0.026, b[1] - 0.018, np.abs(y))); lead = np.maximum(lead, rim)
    cell = np.stack([np.floor(a), np.floor(c), np.zeros_like(a)], 1); t1, t2, t3 = (noise(cell * 0.73 + 0.37, seed + i) for i in (0, 1, 2)); u, v = (a % 1 - 0.5) * s, (c % 1 - 0.5) * s; p = q.copy(); p[:, 2] = 0.010 * lead + 0.012 * rim + (1 - lead) * (0.12 * (t1 * u + t2 * v) + 0.003 * noise(q * 18, seed + 5)); return p, dict(lead=lead, t=t3, t1=t1)
def paint_pane(q, p, n, cv, m, seed):
    g = np.repeat(rgb('#d8c79a')[None], len(q), 0) * (1 + 0.42 * m['t'] + 0.16 * noise(q * 14, seed + 6))[:, None]; g = mix(g, rgb('#9fb08a'), 0.5 * st(0.1, 0.5, m['t1'])); g = g * (1 - 0.40 * np.clip(np.hypot(q[:, 0] / 0.31, q[:, 1] / 0.39) - 0.45, 0, 1))[:, None]; return mix(g, rgb('#26211d') * (1 + 0.4 * noise(q * 40, seed + 7))[:, None], m['lead'])

# ── cut stone ───────────────────────────────────────────────────────────────────────
def ashlar(q, b, seed, boss=0.018):
    """Squared with hammer and chisel: chipped along its edges, now and then a corner gone, its face left rougher than its margin."""
    r = np.random.default_rng(seed); p = rounded(q, b, (0.016 * (1 + 0.9 * noise(q * 6, seed + 8))).clip(0.004, None)).astype(F); face = np.zeros(len(q), np.int32); m = np.abs(q) / b
    for i in range(3 + seed % 3):
        n = np.sign(r.normal(0, 1, 3)) * r.uniform(0.35, 1, 3); n /= np.linalg.norm(n); o = p @ n.astype(F) - (np.abs(n) @ b) * r.uniform(0.86, 0.96) - 0.012 * noise(q * 14, seed + 60 + i); k = o > 0; p[k] -= o[k, None] * n.astype(F); face[k] = i + 1
    for _ in range(int(16 * (b[0] + b[1]) * 2)):
        ax = r.integers(3); s = r.choice([-1, 1], 3).astype(float); c = s * b; c[ax] = r.uniform(-1, 1) * b[ax]; R = r.uniform(0.02, 0.075); d = s.copy(); d[ax] = 0; scoop(p, (c + d / np.linalg.norm(d) * R * r.uniform(0.55, 0.9)).astype(F), R)
    n = np.zeros_like(q); top = m.argmax(1); n[np.arange(len(q)), top] = np.sign(q[np.arange(len(q)), top]); edge = np.min(np.where(np.eye(3, dtype=bool)[top], 9, (1 - m) * b), 1); rough = st(0.028, 0.055, edge)
    big = fbm(p * 5, seed + 3, 2); mid = noise(p * 20, seed + 4); fine = noise(p * 80, seed + 5); pits = 0.6 * st(0.60, 0.85, noise(p * 21, seed + 6)); tool = np.abs(noise(S(np.stack([p[:, 0] + p[:, 1] * 0.8, p[:, 1] - p[:, 0] * 0.8, p[:, 2]], 1), 9, 58, 9), seed + 7))
    p += n * (0.004 * big + 0.0014 * mid + 0.0006 * fine - 0.003 * pits - 0.0024 * tool * (1 - rough) + rough * (boss * (0.55 + 0.6 * big) + 0.006 * mid))[:, None]; return p, dict(face=face, big=big, mid=mid, fine=fine, pits=pits, rough=rough, tool=tool)
def paint_ashlar(q, p, n, cv, m, seed, base='#8f8779'):
    r = np.random.default_rng(seed + 77); b = rgb(base) * r.uniform(0.90, 1.10); c = np.repeat(b[None], len(q), 0).astype(F); c = c * (1 + 0.16 * m['big'] + 0.03 * m['mid'] + 0.012 * m['fine'] - 0.07 * m['tool'] * (1 - m['rough']) + 0.06 * (m['face'] > 0))[:, None]
    c = mix(c, rgb('#a1917a'), 0.42 * st(0.05, 0.7, noise(p * 2.6, seed + 31))); c = mix(c, rgb('#666c6e'), 0.42 * st(0.1, 0.7, noise(p * 2.2, seed + 32))); c = mix(c, rgb('#5c6140'), 0.32 * st(0.15, 0.6, noise(p * 5, seed + 33) + 0.4 * n[:, 1] - 0.3)); c = mix(c, rgb('#bdb8a4'), 0.40 * st(0.42, 0.72, noise(p * 4.5, seed + 34)))
    c = c * (1 - 0.25 * m['pits'])[:, None]; return worn(c, cv, 1.0, '#d2c8b1')
def slate(q, b, seed):
    """Split, not sawn: it flakes in steps, and its lower end has been trimmed by eye."""
    r = np.random.default_rng(seed); u = q[:, 0] / b[0] * 0.5 + 0.5; w = q[:, 2] / b[2]; p = rounded(q, b, 0.004).astype(F); lay = noise(S(q, 4, 0, 6), seed + 1) + 0.4 * noise(S(q, 13, 0, 17), seed + 2); step = np.floor(lay * 4) / 4; top = q[:, 1] > 0
    p[:, 1] += top * (0.010 * step + 0.0015 * noise(q * 40, seed + 3)) + 0.012 * u ** 3 * r.uniform(0.2, 1); end = 0.026 * noise(S(q, 0, 0, 7) + seed, seed + 4) + 0.014 * noise(S(q, 0, 0, 26), seed + 5); k = st(0.55, 1.0, np.abs(w)) * r.uniform(0.02, 0.09); p[:, 0] += u ** 3 * (end - k); p[:, 2] *= 1 + 0.04 * noise(S(q, 6, 0, 0), seed + 6)
    lip = np.abs(lay * 4 - np.round(lay * 4)); return p, dict(u=u, step=step, lip=st(0.10, 0.02, lip) * top, fine=noise(S(q, 9, 9, 60), seed + 7))
def paint_slate(q, p, n, cv, m, seed):
    r = np.random.default_rng(seed + 5); c = np.repeat((rgb('#747b80') * r.uniform(0.86, 1.14))[None], len(q), 0); c = c * (1 + 0.20 * m['step'] + 0.08 * m['fine'])[:, None]; c = mix(c, rgb('#8b7a66'), 0.34 * st(0.1, 0.7, noise(p * 5, seed + 11))); c = mix(c, rgb('#565c62'), 0.4 * st(0.1, 0.7, noise(p * 4, seed + 12)))
    c = mix(c, rgb('#b9bba9'), 0.6 * st(0.45, 0.62, noise(p * 11, seed + 13))); c = mix(c, rgb('#646a45'), 0.40 * st(0.2, 0.7, noise(p * 6, seed + 14))); c = mix(c, rgb('#c3c5c0'), 0.35 * m['lip']); c = c * (0.62 + 0.38 * st(0.28, 0.6, m['u']))[:, None]; return worn(mix(c, rgb('#c9cbc4'), 0.4 * st(0.93, 1.0, m['u'])), cv, 0.7, '#d0d2cc')

def plait(x, y, long, half, strands=3, w=0.30):
    """Bands that go over and under each other, as wide as `half` lets them. Height 0..1 of the band on top, and which it is."""
    best = np.zeros(len(x), F); who = np.zeros(len(x), int); t = x / long * 2 * np.pi
    for s in range(strands):
        a = t + s * 2 * np.pi / strands; yy = np.sin(a) * half * 0.66; slope = np.cos(a) * half * 0.66 * 2 * np.pi / long; d = np.abs(y - yy) / np.sqrt(1 + slope ** 2) / (half * w); h = np.sqrt(np.clip(1 - d * d, 0, 1)); over = 0.62 + 0.38 * np.sin(2 * a + 0.6); h = h * (0.55 + 0.45 * over) * (d < 1); k = h > best; best[k] = h[k]; who[k] = s + 1
    return best, who
def frieze(q, b, seed, wooden=False):
    """A carved band: a plait of three between two rims. It goes on where the next one begins."""
    r = 0.012; p = rounded(q, b, r).astype(F); front = q[:, 2] > b[2] * 0.98; h, who = plait(q[:, 0] + 0.02 * noise(q * 3, seed), q[:, 1], b[0] / 2, b[1] * 0.80); rim = st(0.80, 0.86, np.abs(q[:, 1]) / b[1]); deep = 0.045 if not wooden else 0.030
    groove = np.abs(((h * 3.0) % 1) - 0.5) * 2; lift = np.maximum(np.where(h > 0, 0.25 + 0.75 * h, 0), rim); p[:, 2] += front * (deep * (lift - 1) - 0.003 * (h > 0) * (rim < 0.5) * st(0.75, 1.0, groove))
    w = grain(q, seed) if wooden else (noise(q * 7, seed + 1), noise(q * 30, seed + 2), noise(q * 90, seed + 3), 0.6 * st(0.6, 0.85, noise(q * 16, seed + 4)), 0 * q[:, 0]); p += np.sign(q) * ((np.abs(q) / b > 0.98) * ((0.0016 * w[0] + 0.0012 * w[1] - 0.004 * w[3])[:, None])).astype(F)
    for _ in range(16): g = np.random.default_rng(seed + _); c = np.array([g.uniform(-1, 1) * b[0], g.choice([-1, 1]) * b[1], b[2]]); R = g.uniform(0.02, 0.05); scoop(p, (c * np.array([1, 1 + R * 0.7 / b[1], 1 + R * 0.7 / b[2]])).astype(F), R)
    return p, dict(front=front, lift=lift, wide=w[0], fine=w[1], hair=w[2], split=w[3] * (0.6 if wooden else 1), knot=w[4], ends=np.abs(q[:, 0]) > b[0] * 0.995, big=w[0], mid=w[1], pits=w[3], face=0 * who, rough=0 * w[0], tool=0 * w[0])
def paint_frieze(q, p, n, cv, m, seed, wooden=False):
    c = paint_wood(q, p, n, cv, m, seed, base='#7a5f46', grey='#8f8270') if wooden else paint_ashlar(q, p, n, cv, m, seed); return c * np.where(m['front'], 0.42 + 0.58 * st(0.0, 0.55, m['lift']), 1)[:, None]

def corbel(q, b, seed):
    """A bracket: x out from the wall, y up. Its underside rolls in to a scroll."""
    x = q[:, 0] / b[0] * 0.5 + 0.5; t = q[:, 1] / b[1] * 0.5 + 0.5; p = rounded(q, b, 0.012).astype(F); low = 0.80 * x ** 1.5 * (1 - 0.35 * np.sin(np.pi * x) ** 2) - 0.10 * st(0.72, 0.95, x); p[:, 1] = b[1] - (1 - t) * 2 * b[1] * (1 - low); side = np.abs(q[:, 2]) / b[2]; under = t < 0.02
    vein = np.cos(np.pi * 3 * q[:, 2] / b[2]); p[:, 1] -= under * 0.016 * vein; p[:, 2] *= 1 - 0.10 * x + 0.05 * st(0.85, 1, x); cx, cy = b[0] * 0.70, b[1] * 0.42; d = np.hypot(p[:, 0] - cx, p[:, 1] - cy); a = np.arctan2(p[:, 1] - cy, p[:, 0] - cx); curl = np.cos(a * 1.0 + d * 95) * st(0.16, 0.12, d); flat = side > 0.98; p[:, 2] += np.sign(q[:, 2]) * flat * 0.009 * curl
    big, mid, fine = noise(p * 7, seed), noise(p * 28, seed + 1), noise(p * 85, seed + 2); p += unit(p) * (0.003 * big + 0.0014 * mid)[:, None]; return p, dict(big=big, mid=mid, fine=fine, pits=0.6 * st(0.6, 0.85, noise(p * 21, seed + 4)), face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, k=np.where(flat, curl, np.where(under, vein, 0.4)))
def paint_corbel(q, p, n, cv, m, seed): return paint_ashlar(q, p, n, cv, m, seed) * (0.72 + 0.28 * st(-0.7, 0.5, m['k']))[:, None]

def turnedround(q, b, prof, seed, square=None):
    """Turned on x: `prof` says how thick it is from 0 to 1. `square`: how much of a square is left, along it."""
    a = np.arctan2(q[:, 1], q[:, 2]); k = np.maximum(np.abs(q[:, 1]) / b[1], np.abs(q[:, 2]) / b[2]); u = q[:, 0] / b[0] * 0.5 + 0.5; r = b[1] * prof(u, a)
    if square is not None: s = square(u); sq = 1 / np.maximum(np.abs(np.sin(a)), np.abs(np.cos(a))); r = r * (1 - s + s * np.minimum(sq, 1.36))
    r = r * k; return np.stack([q[:, 0], np.sin(a) * r, np.cos(a) * r], 1).astype(F), u, a, k
def drum(q, b, seed):
    p, u, a, k = turnedround(q, b, lambda u, a: 1 - 0.05 * (np.abs(u * 2 - 1) > 0.94) - 0.0 * a, seed); r = np.random.default_rng(seed); n = np.stack([0 * a, np.sin(a), np.cos(a)], 1) * (k > 0.99)[:, None]
    for _ in range(16): t = r.uniform(0, 6.28); c = np.array([r.choice([-1, 1]) * b[0], np.sin(t) * b[1], np.cos(t) * b[1]]); R = r.uniform(0.03, 0.10); scoop(p, (c * (1 + R * 0.5 / b[1])).astype(F), R)
    big, mid, fine, pits = fbm(p * 5, seed), noise(p * 24, seed + 1), noise(p * 80, seed + 2), 0.6 * st(0.6, 0.85, noise(p * 19, seed + 3)); tool = np.abs(noise(np.stack([p[:, 0] * 8, a * 14, 0 * a], 1), seed + 5)); p += n * (0.006 * big + 0.0015 * mid - 0.003 * pits - 0.002 * tool)[:, None]; return p.astype(F), dict(big=big, mid=mid, fine=fine, pits=pits, face=np.zeros(len(q), int), rough=0 * big, tool=tool)
def capital(q, b, seed):
    """x up: round below, square above, with two rows of leaves that curl outwards."""
    leaf = lambda u, a: np.maximum(np.cos(a * 4) * st(0.12, 0.42, u) * (1 - st(0.44, 0.50, u)), np.cos(a * 4 + np.pi) * st(0.42, 0.72, u) * (1 - st(0.74, 0.80, u))).clip(0, 1)
    p, u, a, k = turnedround(q, b, lambda u, a: 0.66 + 0.05 * (u < 0.09) + 0.20 * st(0.1, 0.82, u) ** 1.6 + 0.12 * leaf(u, a) * (0.5 + st(0.2, 0.75, u)), seed, lambda u: st(0.62, 0.84, u)); l = leaf(u, a); vein = np.abs(np.sin(a * 16)); p[:, 1:] *= (1 - 0.018 * (vein < 0.35) * (l > 0.1) * (k > 0.99))[:, None]
    big, mid, fine = noise(p * 6, seed), noise(p * 26, seed + 1), noise(p * 80, seed + 2); p += unit(p) * (0.004 * big + 0.0014 * mid)[:, None]; return p.astype(F), dict(big=big, mid=mid, fine=fine, pits=0.6 * st(0.6, 0.85, noise(p * 21, seed + 4)), face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, k=np.maximum(l, st(0.80, 0.84, u) + (u < 0.1)))
def stele(q, b, seed):
    """An upright slab, round at the head: a wheel of spirals, and rows of signs nobody reads any more. x across, y up."""
    p = rounded(q, b, (0.022 * (1 + 0.8 * noise(q * 5, seed))).clip(0.006, None)).astype(F); x = q[:, 0] / b[0]; y = q[:, 1] / b[1]; head = b[1] * 0.30 * (1 - np.sqrt(np.clip(1 - 0.96 * x * x, 0, 1))); p[:, 1] -= head * st(0.0, 1.0, y); front = np.abs(q[:, 2]) > b[2] * 0.98
    r = np.random.default_rng(seed); cy = b[1] * 0.56; d = np.hypot(p[:, 0], p[:, 1] - cy); a = np.arctan2(p[:, 1] - cy, p[:, 0]); R = b[0] * 0.68; wheel = (np.cos(a * 3 + np.sin(d / R * np.pi) * 5.0) > 0.25) * st(R * 0.93, R * 0.86, d) * st(R * 0.16, R * 0.24, d); ring = st(0.016, 0.008, np.abs(d - R)); cut = np.maximum(wheel * 0.9, ring)
    for row in range(5):
        y0 = b[1] * (0.02 - row * 0.21); xs = -b[0] * 0.72
        while xs < b[0] * 0.72:
            w = r.uniform(0.05, 0.085)
            for _ in range(r.integers(1, 4)): ax, ay, bx, by = xs + r.choice([0, w * 0.5, w]), y0 + r.choice([-0.045, 0, 0.045]), xs + r.choice([0, w * 0.5, w]), y0 + r.choice([-0.045, 0.045]); L2 = (bx - ax) ** 2 + (by - ay) ** 2 + 1e-9; t = np.clip(((p[:, 0] - ax) * (bx - ax) + (p[:, 1] - ay) * (by - ay)) / L2, 0, 1); cut = np.maximum(cut, st(0.011, 0.004, np.hypot(p[:, 0] - ax - t * (bx - ax), p[:, 1] - ay - t * (by - ay))))
            xs += w + 0.035
    cut = cut * front * st(-0.75, -0.2, 0.5 - noise(p * 3, seed + 9)); big, mid, fine, pits = fbm(p * 4, seed + 1), noise(p * 24, seed + 2), noise(p * 80, seed + 3), 0.7 * st(0.55, 0.85, noise(p * 14, seed + 4)); p[:, 2] += np.sign(q[:, 2]) * front * (0.008 * big + 0.002 * mid - 0.004 * pits - 0.014 * cut)
    for _ in range(18): c = np.array([r.choice([-1, 1]) * b[0], r.uniform(-1, 0.6) * b[1], r.choice([-1, 1]) * b[2]]); k = r.uniform(0.03, 0.08); scoop(p, (c * np.array([1 + k * 0.6 / b[0], 1, 1 + k * 0.6 / b[2]])).astype(F), k)
    return p.astype(F), dict(big=big, mid=mid, fine=fine, pits=pits, face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, cut=cut)
def paint_stele(q, p, n, cv, m, seed): c = paint_ashlar(q, p, n, cv, m, seed, base='#868276') * (1 - 0.50 * m['cut'])[:, None]; return mix(c, rgb('#5a6040'), 0.45 * st(0.1, 0.8, noise(p * 3.4, seed + 40) - 0.5 * p[:, 1]))

# ── more wood, straw and iron ───────────────────────────────────────────────────────
def pole(q, b, seed):
    """A young tree without its bark: round, a little bent, with the stumps of its twigs."""
    a = np.arctan2(q[:, 1], q[:, 2]); k = np.maximum(np.abs(q[:, 1]) / b[1], np.abs(q[:, 2]) / b[2]); w = np.stack([q[:, 0], np.sin(a) * b[1], np.cos(a) * b[1]], 1); wide, fine, hair, split = noise(S(w, 0.9, 11, 11), seed + 1), noise(S(w, 2, 38, 38), seed + 2), noise(S(w, 5, 110, 110), seed + 3), (1 - st(0, 0.08, np.abs(noise(S(w, 0.5, 9, 9), seed + 5)))) * st(0.1, 0.4, noise(S(w, 0.8, 3, 3), seed + 6)); knot = np.zeros(len(q), F); r = np.random.default_rng(seed)
    for _ in range(int(b[0] * 5)): t = r.uniform(-3, 3); x0 = r.uniform(-0.9, 0.9) * b[0]; d = np.hypot((q[:, 0] - x0) / 1.5, (np.mod(a - t + np.pi, 2 * np.pi) - np.pi) * b[1]); knot = np.maximum(knot, np.exp(-(d / 0.020) ** 2))
    R = b[1] * k * (1 + 0.04 * noise(S(q, 1.7, 0, 0), seed + 7)) + (k > 0.99) * (0.004 * wide + 0.0018 * fine - 0.008 * split + 0.012 * knot); p = np.stack([q[:, 0], np.sin(a) * R, np.cos(a) * R], 1); p[:, 1] += 0.012 * noise(S(q, 0.8, 0, 0) + 3.3, seed + 11); p[:, 2] += 0.012 * noise(S(q, 0.8, 0, 0) + 9.1, seed + 12); return p.astype(F), dict(wide=wide, fine=fine, hair=hair, split=split, knot=knot, ends=np.abs(q[:, 0]) > b[0] * 0.995)
def straw(q, b, seed):
    """A mat of long straw, thickest in its middle and frayed out to nothing: laid over each other they are one coat."""
    r = np.random.default_rng(seed); u = q[:, 0] / b[0] * 0.5 + 0.5; w = q[:, 2] / b[2]; top = q[:, 1] > 0; lie = q[:, 2] * (1 + 0.10 * (u - 0.5)) + 0.030 * noise(S(q, 1.6, 0, 2.2), seed + 1); c = np.stack([q[:, 0], 0 * u, lie * 30], 1); tuft = noise(S(c, 0.8, 0, 0.30), seed + 2); stalk = noise(S(c, 0.9, 0, 1.9), seed + 3); hair = noise(S(c, 1.6, 0, 4.4), seed + 4); gap = 1 - st(0, 0.13, np.abs(noise(S(c, 0.7, 0, 0.9), seed + 5)))
    ends = 0.10 * noise(np.stack([0 * u, 0 * u, lie * 11], 1), seed + 6) + 0.09 * noise(np.stack([0 * u, 0 * u, lie * 52], 1), seed + 7); p = q.copy(); thick = (0.35 + 0.65 * st(0, 0.45, u)) * (1 - 0.80 * st(0.62, 1.0, u - ends * 0.8)) * (1 - 0.25 * np.abs(w) ** 3); p[:, 1] = -b[1] + (q[:, 1] + b[1]) * thick; p[:, 1] += top * (0.010 * tuft + 0.0050 * np.abs(stalk) + 0.0024 * hair - 0.004 * gap) * (0.4 + 0.6 * thick)
    p[:, 0] += ends * st(0.7, 1.0, u) - 0.05 * np.abs(w) ** 3 * u; return p.astype(F), dict(tuft=tuft, straw=stalk, hair=hair, gap=gap, u=u, e=ends)
def paint_straw(q, p, n, cv, m, seed):
    r = np.random.default_rng(seed + 5); c = np.repeat((rgb('#a8905f') * r.uniform(0.95, 1.05))[None], len(q), 0); c = mix(c, rgb('#ccb67f'), 0.62 * st(0.0, 0.6, m['straw'])); c = mix(c, rgb('#77633c'), 0.58 * st(0.05, 0.6, -m['straw'])); c = mix(c, rgb('#8b8468'), 0.42 * st(-0.2, 0.7, m['tuft'])); c = c * (1 + 0.30 * m['hair'])[:, None]; c = mix(c, rgb('#3a2e1d'), 0.50 * m['gap'])
    c = c * (0.94 + 0.06 * st(0.25, 0.6, m['u']))[:, None]; c = mix(c, rgb('#d8c690'), 0.12 * st(0.80, 0.98, m['u'] - m['e'] * 0.6) * st(-0.3, 0.4, m['hair'])); return mix(c, rgb('#666a45'), 0.20 * st(0.3, 0.62, noise(p * 4, seed + 51)))
def wattle(q, b, seed):
    """Hazel rods woven round stakes."""
    rows = 11; y = q[:, 1] / b[1] * 0.5 + 0.5; r = np.random.default_rng(seed); k = y * rows + 0.18 * noise(S(q, 1.3, 0, 0) + np.floor(y * rows)[:, None] * 5.1, seed + 1); i = np.clip(np.floor(k), 0, rows - 1).astype(int); f = (k - i - 0.5) * 2; rod = np.sqrt(np.clip(1 - f * f, 0, 1)); s = q[:, 0] / 0.29 * np.pi; way = np.sin(s + np.pi * i); front = np.sign(q[:, 2]); stake = np.sqrt(np.clip(1 - ((np.mod(q[:, 0] + 0.145, 0.29) - 0.145) / 0.024) ** 2, 0, 1))
    z = np.maximum(0.030 * way * front + 0.020 * rod, (stake > 0) * (0.020 * stake - 0.004)); hair = noise(np.stack([q[:, 0] * 4, k * 9, i * 3.3], 1), seed + 2); p = q.copy(); p[:, 2] = np.where(np.abs(q[:, 2]) > b[2] * 0.98, front * (z + 0.002 * hair), q[:, 2]); p[:, 0] += (np.abs(q[:, 0]) > b[0] * 0.99) * r.uniform(-0.05, 0.04, rows)[i]; return p.astype(F), dict(i=i, rod=rod, hair=hair, z=z, shade=r.uniform(0.72, 1.25, rows)[i], bark=r.uniform(0, 1, rows)[i])
def paint_wattle(q, p, n, cv, m, seed): c = mix(np.repeat(rgb('#7d6549')[None], len(q), 0), rgb('#5a4a3c'), st(0.35, 0.6, m['bark'])) * m['shade'][:, None]; c = mix(c, rgb('#9a9080'), 0.4 * st(0, 0.6, noise(S(p, 1.5, 9, 9), seed + 9))); c = c * (1 + 0.25 * m['hair'])[:, None]; return worn(c * (0.34 + 0.66 * st(-0.012, 0.040, m['z']))[:, None], cv, 0.6, '#b8a78c')
def plate(q, b, seed):
    """Sheet iron, beaten flat more or less, with a border and rivets."""
    p = rounded(q, b, 0.004).astype(F); x, y = np.abs(q[:, 0]) / b[0], np.abs(q[:, 1]) / b[1]; front = q[:, 2] > 0; e = np.minimum((1 - x) * b[0], (1 - y) * b[1]); rim = st(0.085, 0.078, e); h = 0.007 * rim + 0.007 * noise(q * 5, seed) + 0.004 * noise(q * 13, seed + 1); s = 0.13
    for t, o, bt, bo in ((q[:, 0], q[:, 1], b[0], b[1]), (q[:, 1], q[:, 0], b[1], b[0])): d = np.hypot(np.mod(t + s / 2, s) - s / 2, np.abs(o) - (bo - 0.042)); h = np.maximum(h, h + 0.013 * np.sqrt(np.clip(1 - (d / 0.018) ** 2, 0, 1)))
    p[:, 2] += front * h; return p.astype(F), {}
def spike(q, b, seed):
    """Forged to a point along x."""
    u = q[:, 0] / b[0] * 0.5 + 0.5; k = (1 - u) ** 0.85 * 0.96 + 0.04; p = rounded(q, b, 0.012).astype(F); p[:, 1] *= k; p[:, 2] *= k; n = unit(np.stack([0 * u, p[:, 1], p[:, 2]], 1)); p += n * (0.006 * noise(S(q, 11, 7, 7), seed) + 0.0015 * noise(q * 50, seed + 1))[:, None]; p[:, 1] += 0.02 * noise(S(q, 1.5, 0, 0), seed + 3) * u; return p.astype(F), {}

# ── sheets that go round: masonry, field stones, a shingled and a thatched roof ─────
def _ring(q, LB): a = q[:, 0] / LB * 2 * np.pi; R = LB / 2 / np.pi; return np.stack([np.cos(a) * R, q[:, 1], np.sin(a) * R], 1).astype(F)
def _cells(q, LB, rows, high, wide, r):
    """Rows of pieces of uneven width: which one a point lies in, and how far it is from its middle and its edges."""
    y = np.clip(q[:, 1] / high * rows, -0.49, rows - 0.51 + 1); j = np.floor(np.mod(y, rows)).astype(int); x = np.mod(q[:, 0], LB); idx = np.zeros(len(q), int); mid = np.zeros(len(q), F); hw = np.zeros(len(q), F); base = 0
    for k in range(rows):
        w = r.uniform(*wide, int(LB / np.mean(wide))); w = w / w.sum() * LB; e = np.concatenate([[0], np.cumsum(w)]); s = r.uniform(0, LB); on = j == k; t = np.mod(x[on] - s, LB); i = np.clip(np.searchsorted(e, t, 'right') - 1, 0, len(w) - 1); idx[on] = base + i; mid[on] = t - (e[i] + e[i + 1]) / 2; hw[on] = w[i] / 2; base += len(w)
    return j, y - np.floor(y), idx, mid, hw, base
def masonry(q, LB, seed, high=2.4, rows=6):
    r = np.random.default_rng(seed); g = _ring(q, LB); wob = 0.012 * noise(g * 2.2, seed + 1); j, t, idx, dx, hw, n = _cells(q + np.stack([0 * wob, wob, 0 * wob], 1), LB, rows, high, (0.50, 1.05), r); hh = high / rows / 2; dy = (t - 0.5) * 2 * hh; e = np.minimum(hw - np.abs(dx), hh - np.abs(dy)) - 0.006 + 0.010 * noise(g * 15, seed + 2) + 0.006 * noise(g * 40, seed + 3); corner = np.hypot(np.maximum(0, np.abs(dx) - hw + 0.05), np.maximum(0, np.abs(dy) - hh + 0.05)); e = e - 0.35 * corner * r.uniform(0, 1, n)[idx]
    big, mid, fine = fbm(g * 6 + idx[:, None] * 1.7, seed + 4), noise(g * 24, seed + 5), noise(g * 75, seed + 6); pits = 0.6 * st(0.58, 0.82, noise(g * 19, seed + 7)); out = r.uniform(-0.014, 0.022, n)[idx]; tilt = r.normal(0, 0.035, n)[idx] * dx + r.normal(0, 0.05, n)[idx] * dy; k = st(0.0, 0.026, e); h = -0.050 * (1 - k) + k * (out + tilt + 0.010 * st(0.03, 0.09, e) * (0.6 + big) + 0.004 * mid - 0.004 * pits + 0.0012 * fine) + (1 - k) * 0.006 * noise(g * 34, seed + 8)
    p = q.copy(); p[:, 2] = h; return p, dict(g=g, k=k, big=big, mid=mid, fine=fine, pits=pits, tone=r.normal(1, 0.10, n)[idx], hue=r.uniform(-1, 1, n)[idx], y=q[:, 1])
def rubblework(q, LB, seed, high=2.4):
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); g = _ring(q, LB); sx, sy = 0.40, 0.27; nx, ny = round(LB / sx), 10; X, Y = np.meshgrid(np.arange(nx), np.arange(-1, ny + 1), indexing='ij'); P = np.stack([(X + 0.5 * (Y % 2) + r.uniform(-0.34, 0.34, X.shape)) * LB / nx, (Y + 0.5 + r.uniform(-0.30, 0.30, X.shape)) * high / ny], -1).reshape(-1, 2); n = len(P); all_ = np.concatenate([P + [o, 0] for o in (-LB, 0, LB)]); sc = np.array([0.72, 1.0]); w = q[:, :2] + 0.020 * np.stack([noise(g * 7, seed + 1), noise(g * 7, seed + 2)], 1); d, i = cKDTree(all_ * sc).query(w * sc, k=2); idx = i[:, 0] % n; sep = np.linalg.norm((all_[i[:, 0]] - all_[i[:, 1]]) * sc, axis=1); e = (d[:, 1] ** 2 - d[:, 0] ** 2) / 2 / np.maximum(sep, 1e-3) + 0.006 * noise(g * 28, seed + 3)
    big, mid, fine = fbm(g * 6 + idx[:, None] * 1.3, seed + 4), noise(g * 24, seed + 5), noise(g * 75, seed + 6); pits = 0.6 * st(0.58, 0.82, noise(g * 19, seed + 7)); k = st(0.004, 0.032, e); h = -0.060 * (1 - k) + k * (r.uniform(-0.016, 0.030, n)[idx] + 0.030 * st(0.01, 0.11, e) + 0.012 * big + 0.003 * mid - 0.003 * pits); p = q.copy(); p[:, 2] = h; return p.astype(F), dict(g=g, k=k.astype(F), big=big, mid=mid, fine=fine, pits=pits, tone=r.normal(1, 0.13, n)[idx], hue=r.uniform(-1, 1, n)[idx], y=q[:, 1])
def paint_masonry(q, p, n, cv, m, seed, base='#8c8475'):
    g = m['g']; c = np.repeat(rgb(base)[None], len(q), 0) * m['tone'][:, None]; c = mix(c, rgb('#a08f72'), 0.5 * st(0.2, 1, m['hue'])); c = mix(c, rgb('#6c7375'), 0.5 * st(0.2, 1, -m['hue'])); c = c * (1 + 0.16 * m['big'] + 0.03 * m['mid'] + 0.012 * m['fine'] - 0.15 * m['pits'])[:, None]; c = mix(c, rgb('#b9b4a0'), 0.35 * st(0.45, 0.7, noise(g * 5, seed + 34))); c = mix(c, rgb('#5c6140'), 0.30 * st(0.15, 0.6, noise(g * 2.2, seed + 33)))
    c = c * (1 - 0.22 * st(0.05, 0.6, noise(g * np.array([5, 0.5, 5], F), seed + 35)))[:, None]; return worn(mix(rgb('#4a4336') * (1 + 0.3 * m['mid'][:, None]), c, m['k']), cv, 0.9, '#cfc5ae')
def shingled(q, LB, seed, high=2.76, rows=8):
    """A roof from far off, y up its slope."""
    r = np.random.default_rng(seed); g = _ring(q, LB); wob = 0.020 * noise(g * 3, seed + 1) + 0.016 * noise(g * 12, seed + 2); j, t, idx, dx, hw, n = _cells(q + np.stack([0 * wob, wob, 0 * wob], 1), LB, rows, high, (0.24, 0.44), r); u = 1 - t; k = st(0, 0.018, hw - np.abs(dx)); h = 0.055 * u * k + r.uniform(-0.006, 0.012, n)[idx] * k + 0.003 * noise(g * 30, seed + 3); p = q.copy(); p[:, 2] = h; return p.astype(F), dict(g=g, u=u, k=k, tone=r.uniform(0.74, 1.24, n)[idx], hue=r.uniform(-1, 1, n)[idx], fine=noise(np.stack([q[:, 0] * 60, q[:, 1] * 3, 0 * u], 1), seed + 4))
def paint_shingled(q, p, n, cv, m, seed): c = np.repeat(rgb('#7f786d')[None], len(q), 0) * m['tone'][:, None]; c = mix(c, rgb('#8d7a63'), 0.4 * st(0, 1, m['hue'])); c = c * (1 + 0.16 * m['fine'])[:, None]; c = mix(c, rgb('#5f6440'), 0.35 * st(0.1, 0.6, noise(m['g'] * 2.5, seed + 9))); c = c * (0.50 + 0.50 * st(0.0, 0.30, m['u']))[:, None]; c = mix(c, rgb('#c4bdac'), 0.4 * st(0.90, 0.98, m['u'])); return mix(rgb('#241f1a')[None], c, m['k'])
def thatchwork(q, LB, seed, high=2.4):
    g = _ring(q, LB); c = np.stack([q[:, 0] * 30, q[:, 1] * 1.4, 0 * q[:, 0]], 1); wrap = lambda s, k: np.where(q[:, 0] > LB - 0.6, 0, 0) + noise(np.stack([g[:, 0] * k, q[:, 1] * 1.4, g[:, 2] * k], 1), s); tuft, stalk, hair = wrap(seed, 9), wrap(seed + 1, 34), wrap(seed + 2, 80); row = np.mod(q[:, 1] / 0.4 + 0.30 * wrap(seed + 3, 3) + 0.16 * wrap(seed + 4, 20), 1); h = 0.020 * tuft + 0.010 * stalk + 0.004 * hair + 0.020 * (1 - row); p = q.copy(); p[:, 2] = h; return p.astype(F), dict(g=g, tuft=tuft, straw=stalk, hair=hair, row=row)
def paint_thatchwork(q, p, n, cv, m, seed): c = np.repeat(rgb('#a28b5b')[None], len(q), 0); c = mix(c, rgb('#c8b27c'), 0.6 * st(0, 0.6, m['straw'])); c = mix(c, rgb('#70603b'), 0.6 * st(0.05, 0.6, -m['straw'])); c = mix(c, rgb('#857f66'), 0.4 * st(-0.2, 0.7, m['tuft'])); c = c * (1 + 0.25 * m['hair'])[:, None]; c = c * (0.76 + 0.24 * st(1.0, 0.80, m['row']))[:, None]; return mix(c, rgb('#666a45'), 0.22 * st(0.2, 0.6, noise(m['g'] * 2, seed + 9)))

# ── figures ─────────────────────────────────────────────────────────────────────────
def figure(q, b, seed):
    """One in a hood and a long robe, both hands on the pommel of a sword. x across, y up; a front and a back that meet at the sides."""
    v = q[:, 1] / b[1] * 0.5 + 0.5; u = q[:, 0] / b[0]; s = np.sign(q[:, 2]); s[s == 0] = 1; at = lambda t: np.interp(v, *zip(*t)).astype(F)
    w = at([(0, .47), (.03, .46), (.25, .36), (.45, .31), (.55, .29), (.66, .35), (.75, .385), (.795, .30), (.825, .165), (.86, .175), (.90, .19), (.95, .165), (.98, .10), (1, .02)]); d = at([(0, .36), (.25, .30), (.45, .25), (.55, .22), (.68, .25), (.76, .22), (.81, .16), (.86, .19), (.91, .215), (.96, .17), (1, .02)])
    x = u * w; k = np.sqrt(np.clip(1 - np.abs(u) ** 2.3, 0, 1)); z = d * k; y = v * 2 * b[1]; H = 2 * b[1]; front = s > 0
    def seg(ax, ay, bx, by, r): L2 = (bx - ax) ** 2 + (by - ay) ** 2; t = np.clip(((np.abs(x) - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1); return np.sqrt(np.clip(1 - (np.hypot(np.abs(x) - ax - t * (bx - ax), y - ay - t * (by - ay)) / r) ** 2, 0, 1))
    fold = np.cos(u * 13 + 2.2 * noise(np.stack([u * 2, v * 3, 0 * u], 1), seed) + s) * st(0.62, 0.10, v) * 0.028; cape = np.cos(u * 8 + 1.5 * noise(np.stack([u * 2, v * 2.5, 0 * u], 1), seed + 1)) * 0.030 * st(0.80, 0.3, v)
    arm = np.maximum(seg(.33, .735 * H, .345, .60 * H, .085), seg(.345, .60 * H, .06, .565 * H, .075)); hand = seg(.0, .565 * H, .065, .565 * H, .060); blade = st(.036, .026, np.abs(x)) * st(.03, .05, v) * st(.525, .515, v); guard = st(.020, .012, np.abs(v - .515)) * st(.19, .17, np.abs(x)); belt = st(.016, .010, np.abs(v - .585)); hole = st(.105, .06, np.hypot(x, (y - .888 * H) * .80)); brim = np.exp(-((np.hypot(x, (y - .888 * H) * .80) - .125) / .022) ** 2); hem = st(.022, .014, np.abs(v - .035))
    rel = np.where(front, fold + .10 * arm + .07 * hand * (arm < .99) + .045 * blade + .055 * guard + .012 * belt - .13 * hole + .020 * brim, cape + .02 * st(.03, 0, np.abs(np.abs(u) - .5)) * 0) + .012 * hem; big, mid, fine = fbm(np.stack([x, y, z * s], 1) * 5, seed + 2), noise(np.stack([x, y, z * s], 1) * 24, seed + 3), noise(np.stack([x, y, z * s], 1) * 80, seed + 4); pits = .7 * st(.55, .85, noise(np.stack([x, y, z * s], 1) * 14, seed + 5)); z = z + (rel + .006 * big + .002 * mid - .004 * pits) * np.maximum(k, .25)
    p = np.stack([x * (1 + .03 * noise(np.stack([0 * v, v * 7, s], 1), seed + 6)), y - b[1], s * np.maximum(z, .004)], 1).astype(F); return p, dict(big=big, mid=mid, fine=fine, pits=pits, face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, deep=np.where(front, hole + .5 * (1 - np.maximum(arm, hand)) * st(.10, .04, np.abs(x)) * 0 + .35 * st(-.4, -1, np.cos(u * 13)) * st(.6, .2, v), .35 * st(-.4, -1, np.cos(u * 8)) * st(.8, .3, v)))
def paint_figure(q, p, n, cv, m, seed): c = paint_ashlar(q, p, n, cv, m, seed, base='#8d877a') * (1 - .72 * np.clip(m['deep'], 0, 1))[:, None]; c = c * (1 - .30 * st(.0, .5, noise(p * np.array([9, .8, 9], F), seed + 41)))[:, None]; return mix(c, rgb('#5c6342'), .45 * st(.1, .7, noise(p * 3, seed + 40) - .35 * p[:, 1] / np.abs(p[:, 1]).max()))
def wing(q, b, seed):
    """A folded wing: x out from the shoulder, y up."""
    u = q[:, 0] / b[0] * .5 + .5; v = q[:, 1] / b[1] * .5 + .5; s = np.sign(q[:, 2]); hi = .62 + .36 * np.sin(u * 2.6 + .35) - .75 * np.clip(u - .72, 0, 1) ** 1.3; lo = .42 - .42 * np.sin(np.clip(u * 2.2, 0, 1.57)) + 1.25 * np.clip(u - .55, 0, 1) ** 2; y = (lo + (hi - lo) * v) * 2 * b[1] - b[1]; x = q[:, 0]; row = np.where(v > .72, 0, np.where(v > .42, 1, 2)); f = np.abs(np.mod(u * [7, 9, 8][0] * (1 + row * .18) + row * .5, 1) - .5) * 2; lap = np.where(v > .72, st(1, .72, v) * .3 + .7, np.where(v > .42, st(.72, .42, v) * .5 + .3, st(.42, 0, v) * .4)); h = .030 * (1 - .45 * v) + .012 * lap + .010 * np.sqrt(np.clip(1 - f ** 4, 0, 1))
    big, mid, fine = fbm(q * 5, seed), noise(q * 22, seed + 1), noise(q * 80, seed + 2); p = np.stack([x, y, s * (h + .003 * big + .0015 * mid)], 1).astype(F); return p, dict(big=big, mid=mid, fine=fine, pits=.5 * st(.6, .85, noise(q * 15, seed + 4)), face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, k=1 - 1.6 * st(.82, 1, f))

# ── a row of tiles in one piece ─────────────────────────────────────────────────────
def tilerow(q, b, seed, kind='shingle'):
    """x along the ridge, z down the slope: seven or eight tiles side by side, no two alike, each with its own end."""
    r = np.random.default_rng(seed); n = {'shingle': 6, 'slate': 7, 'scale': 7}[kind]; w = r.uniform(0.7, 1.3, n) if kind != 'scale' else r.uniform(0.94, 1.06, n); e = np.concatenate([[0], np.cumsum(w / w.sum())]) * 2 * b[0] - b[0]; i = np.clip(np.searchsorted(e, q[:, 0], 'right') - 1, 0, n - 1); mid, hw = (e[i] + e[i + 1]) / 2, (e[i + 1] - e[i]) / 2; dx = (q[:, 0] - mid) / hw; u = q[:, 2] / b[2] * .5 + .5; top = q[:, 1] > 0
    p = rounded(q, b, .006).astype(F); lie = q[:, 0] - mid; c = np.stack([q[:, 2], lie + i * 3.7, 0 * u], 1); wide, fine, hair = noise(S(c, .9, 11, 0), seed + 1), noise(S(c, 2.2, 34, 0), seed + 2), noise(S(c, 5, 95, 0), seed + 3); gap = st(1 - .017 / hw, 1 - .004 / hw, np.abs(dx)); lift = r.uniform(-.010, .018, n)[i]; tilt = r.normal(0, .060, n)[i] * dx * hw
    end = r.uniform(-.075, .035, n)[i] + .012 * noise(np.stack([dx * 3 + i * 9.1, 0 * u, 0 * u], 1), seed + 4) + r.normal(0, .05, n)[i] * dx * hw - (.055 * np.abs(dx) ** 4 if kind == 'slate' else .16 * dx ** 2 if kind == 'scale' else 0)
    if kind == 'slate': lay = noise(S(c, 5, 6, 0), seed + 5); step = np.floor(lay * 4) / 4; h = .008 * step + .0014 * noise(q * 40, seed + 6)
    else: step = 0 * u; h = .0028 * wide + .0020 * np.abs(fine) + .0007 * hair
    crack = np.exp(-((dx - r.uniform(-.5, .5, n)[i] - .05 * noise(S(c, 6, 0, 0), seed + 7)) / .05) ** 2) * st(.55, 1, u) * (r.uniform(0, 1, n)[i] < .35) * (kind == 'shingle'); dome = .016 * (1 - dx ** 2) if kind == 'scale' else 0; body = st(1.0 + (end / (2 * b[2])) + .012, 1.0 + (end / (2 * b[2])) - .012, u)
    p[:, 1] = np.where(top, (p[:, 1] + lift + tilt + h + dome - .016 * crack) * 1.0 - .030 * gap * u - .050 * (1 - body), p[:, 1]); p[:, 1] *= .5 + .5 * u ** .5; return p, dict(u=u, i=i, dx=dx, gap=gap, step=step, wide=wide, fine=fine, hair=hair, crack=crack, body=body, tone=r.uniform(.60, 1.34, n)[i], hue=r.uniform(-1, 1, n)[i], end=end)
def paint_tilerow(q, p, n, cv, m, seed, kind='shingle'):
    base = dict(shingle='#7d7164', slate='#747b80', scale='#7c6f68')[kind]; c = np.repeat(rgb(base)[None], len(q), 0) * m['tone'][:, None]; c = mix(c, rgb('#8d7a64'), .35 * st(0, 1, m['hue'])); c = mix(c, rgb('#6a6f70'), .35 * st(0, 1, -m['hue'])); c = c * (1 + (.22 * m['wide'] + .20 * m['fine'] + .08 * m['hair'] if kind != 'slate' else .22 * m['step'] + .06 * m['fine']))[:, None]
    c = mix(c, rgb('#5f6440'), .36 * st(.1, .8, noise(p * 6, seed + 51))); c = mix(c, rgb('#b9bba9'), .5 * st(.45, .65, noise(p * 9, seed + 52))) if kind != 'shingle' else c; c = c * (.58 + .42 * st(.25, .6, m['u']) + .10 * np.sign(m['dx']) * st(.55, .95, np.abs(m['dx'])))[:, None]; e = m['u'] - m['end'] / (2 * np.abs(q[:, 2]).max()); c = mix(c, rgb('#c6c0b0'), .45 * st(.90, .985, e)); c = mix(c, rgb('#241f1b'), .85 * np.maximum(np.maximum(m['gap'], m['crack'] * .8), 1 - m['body'])); return c

def turf(q, b, seed):
    """A sod with its grass, combed downwards. x down the slope."""
    u = q[:, 0] / b[0] * .5 + .5; w = q[:, 2] / b[2]; top = q[:, 1] > 0; lie = q[:, 2] + .06 * noise(S(q, 2.5, 0, 3), seed + 1); c = np.stack([q[:, 0] * 2.2, 0 * u, lie * 22], 1); tuft, blade, hair = fbm(np.stack([q[:, 0] * 5, 0 * u, q[:, 2] * 5], 1), seed + 2), noise(S(c, 1.6, 0, 1.5), seed + 3), noise(S(c, 2.4, 0, 3.6), seed + 4); ends = .10 * noise(np.stack([0 * u, 0 * u, lie * 14], 1), seed + 6) + .07 * noise(np.stack([0 * u, 0 * u, lie * 48], 1), seed + 7); thick = (.4 + .6 * st(0, .4, u)) * (1 - .8 * st(.7, 1.0, u - ends)) * (1 - .4 * np.abs(w) ** 3)
    p = q.copy(); p[:, 1] = -b[1] + (q[:, 1] + b[1]) * thick; p[:, 1] += top * (.040 * tuft + .012 * np.abs(blade) + .004 * hair) * (.4 + .6 * thick); p[:, 0] += ends * st(.7, 1, u); return p.astype(F), dict(tuft=tuft, blade=blade, hair=hair, u=u)
def paint_turf(q, p, n, cv, m, seed): c = np.repeat(rgb('#6f7a44')[None], len(q), 0); c = mix(c, rgb('#9a9a58'), .6 * st(0, .6, m['blade'])); c = mix(c, rgb('#46532c'), .65 * st(.05, .6, -m['blade'])); c = mix(c, rgb('#8c7d4a'), .45 * st(.1, .6, noise(p * 3, seed + 9))); c = c * (1 + .25 * m['hair'] + .25 * m['tuft'])[:, None]; f = st(.62, .72, noise(p * 21, seed + 10)); return mix(c, rgb('#d9d3b4'), .55 * f * st(.3, .5, noise(p * 2, seed + 11)))
def seam(q, b, seed):
    """A sheet of copper, its edges folded up against the next one. x down the slope."""
    p = rounded(q, b, .003).astype(F); w = np.abs(q[:, 2]) / b[2]; top = q[:, 1] > 0; fold = st(.93, .955, w); weld = np.exp(-((q[:, 0] - .12 * b[0]) / .012) ** 2); p[:, 1] += top * (.030 * fold + .006 * noise(q * 4, seed) + .003 * noise(q * 11, seed + 1) + .005 * weld); return p, dict(fold=fold * top, weld=weld)
def paint_seam(q, p, n, cv, m, seed): run = noise(S(q, 1.1, 0, 15), seed + 3); c = np.repeat(rgb('#6f9484')[None], len(q), 0); c = mix(c, rgb('#8fb4a0'), .55 * st(0, .6, run)); c = mix(c, rgb('#6d5138'), .55 * st(.15, .6, -run)); c = mix(c, rgb('#4d6a60'), .5 * st(0, .6, noise(p * 6, seed + 4))); c = c * (1 + .1 * noise(p * 40, seed + 5) - .35 * m['weld'])[:, None]; return worn(c, cv, 1, '#b9d6c4')

# ── beasts' heads, horn, bone ───────────────────────────────────────────────────────
def beast(q, b, seed, kind='dragon'):
    """Sawn from a plank as thick as a hand and carved from both sides: x runs up the neck to the muzzle, y is its back."""
    t = q[:, 0] / b[0] * .5 + .5; v = q[:, 1] / b[1]; s = np.sign(q[:, 2]); at = lambda pts: np.interp(t, [k[0] for k in pts], [k[1] for k in pts]); smooth = lambda f: (f(t - .03) + 2 * f(t) + f(t + .03)) / 4
    if kind == 'dragon': K = [(0, 0, 0), (.18, .16, .17), (.36, .24, .42), (.52, .20, .68), (.64, .30, .88), (.74, .47, .94), (.87, .70, .86), (1, .90, .76)]; T = [(0, .16), (.3, .13), (.55, .12), (.68, .15), (.76, .15), (.86, .10), (.94, .085), (1, .03)]; B = [(0, .16), (.3, .13), (.55, .10), (.68, .12), (.76, .12), (.88, .085), (1, .035)]
    else: K = [(0, 0, 0), (.2, .13, .20), (.4, .20, .44), (.58, .26, .68), (.70, .40, .80), (.84, .60, .70), (1, .76, .50)]; T = [(0, .22), (.35, .18), (.58, .14), (.68, .15), (.8, .10), (.92, .085), (1, .05)]; B = [(0, .20), (.35, .16), (.58, .12), (.68, .14), (.8, .10), (.92, .075), (1, .05)]
    k = np.array(K); px = lambda t: np.interp(t, k[:, 0], k[:, 1]); py = lambda t: np.interp(t, k[:, 0], k[:, 2]); X, Y = smooth(px), smooth(py); dX, dY = smooth(lambda t: px(t + .02) - px(t - .02)), smooth(lambda t: py(t + .02) - py(t - .02)); L = np.hypot(dX, dY) + 1e-6; nx, ny = -dY / L, dX / L
    mane = (np.maximum(0, np.mod(t * 11, 1) - .15) * .075 * st(.02, .1, t) * st(.66, .60, t) if kind == 'dragon' else .035 * np.abs(np.sin(t * 26)) * st(.02, .1, t) * st(.70, .62, t)) + (.16 * np.exp(-((t - .665) / .022) ** 2) if kind == 'dragon' else .11 * np.exp(-((t - .645) / .020) ** 2)); w = np.where(v > 0, v * (at(T) + mane), v * at(B)); x, y = X + nx * w, Y + ny * w
    eye = np.exp(-(((t - .735) / .026) ** 2 + ((v - .30) / .22) ** 2)); lid = np.exp(-((np.hypot((t - .735) / .026, (v - .30) / .22) - 1.5) / .35) ** 2); mouth = np.exp(-((v + .12 + .25 * np.sin((t - .82) * 26) * .4) / .085) ** 2) * st(.80, .835, t); teeth = (np.abs(np.mod(t * 60, 1) - .5) < .28) * st(.36, .22, np.abs(v + .12)) * st(.83, .85, t); nos = np.exp(-(((t - .955) / .014) ** 2 + ((v - .35) / .2) ** 2)); curl = np.cos((v * 3.2 - t * 40) + 1.5 * np.sin(t * 20)) * st(.68, .58, t) * st(.0, .15, v + 1)
    d = .062 * np.sqrt(np.clip(1 - .72 * v * v, 0, 1)) * (.8 + .5 * np.exp(-((t - .73) / .09) ** 2)); rel = .016 * eye + .012 * lid - .024 * mouth + .010 * teeth * (1 - eye) - .014 * nos + .0075 * curl; wide, fine, hair, split, knot = grain(np.stack([x, y, 0 * x], 1), seed); z = s * np.maximum(d + rel + .002 * wide + .0014 * np.abs(fine) - .005 * split, .004)
    return np.stack([x - .45, y - .5, z], 1).astype(F), dict(wide=wide, fine=fine, hair=hair, split=split * .7, knot=knot, ends=np.zeros(len(q), bool), cut=np.clip(mouth + nos + .5 * st(-.2, -.9, curl) * st(.68, .58, t), 0, 1), eye=eye, teeth=teeth * (mouth > .1))
def paint_beast(q, p, n, cv, m, seed): c = paint_wood(q, p, n, cv, m, seed, base='#7d6147', grey='#94866f') * (1 - .62 * m['cut'])[:, None]; c = mix(c, rgb('#d9c9a0'), .6 * m['teeth']); return mix(c, rgb('#d8a93c'), .8 * st(.45, .8, m['eye']))
def tusk(q, b, seed):
    """A horn, from its root to its point along x, bent upwards."""
    p, u, a, k = turnedround(q, b, lambda u, a: (1 - u) ** .62 * (1 + .05 * np.sin(u * 60) * st(.6, 0, u)) * .96 + .03, seed); ring = noise(np.stack([q[:, 0] * 30, 0 * a, 0 * a], 1), seed); line = noise(np.stack([q[:, 0] * 3, a * 6, 0 * a], 1), seed + 1); p[:, 1:] *= (1 + .03 * line * (k > .99))[:, None]; p[:, 1] += .30 * u ** 1.9 * b[0] - .10 * b[0]; return p.astype(F), dict(u=u, ring=ring, line=line)
def paint_tusk(q, p, n, cv, m, seed): c = mix(np.repeat(rgb('#8a7552')[None], len(q), 0), rgb('#ded0ac'), st(.02, .5, m['u'])); c = mix(c, rgb('#5c4a35'), .6 * st(.85, 1, m['u'])); c = c * (1 + .12 * m['ring'] + .16 * m['line'])[:, None]; return mix(c, rgb('#6b5a40'), .55 * st(.30, .5, np.abs(noise(np.stack([q[:, 0] * 2, m['line'] * 5, 0 * m['u']], 1), seed + 5))))
def bone(q, b, seed): p, u, a, k = turnedround(q, b, lambda u, a: .46 + .10 * np.abs(u * 2 - 1) + (.40 + .16 * np.abs(np.cos(a))) * (np.exp(-((u - .05) / .07) ** 2) + np.exp(-((u - .95) / .07) ** 2)), seed); line = noise(np.stack([q[:, 0] * 4, a * 5, 0 * a], 1), seed + 1); return p, dict(u=u, ring=noise(p * 20, seed + 2), line=line)
def paint_bone(q, p, n, cv, m, seed): c = np.repeat(rgb('#cfc2a0')[None], len(q), 0) * (1 + .14 * m['line'] + .08 * m['ring'])[:, None]; return worn(mix(c, rgb('#7d6b4c'), .5 * st(.1, .6, noise(p * 9, seed + 3))), cv, .8, '#ece2c6')
def cane(q, b, seed):
    p, u, a, k = turnedround(q, b, lambda u, a: .90 + .10 * np.exp(-((np.mod(u * 6, 1) - .5) / .045) ** 2) - .05 * np.exp(-((np.mod(u * 6, 1) - .57) / .03) ** 2), seed); f = np.mod(u * 6, 1); i = np.floor(u * 6); line = noise(np.stack([q[:, 0] * 1.5, a * 8, i], 1), seed); return p, dict(f=f, line=line, i=i, ends=np.abs(q[:, 0]) > b[0] * .995)
def paint_cane(q, p, n, cv, m, seed): c = mix(np.repeat(rgb('#a8945a')[None], len(q), 0), rgb('#7f8148'), .7 * st(-.2, .5, noise(np.stack([m['i'] * 1.7, 0 * m['f'], 0 * m['f']], 1), seed + 3))); c = c * (1 + .18 * m['line'])[:, None]; c = mix(c, rgb('#4f4428'), .7 * np.exp(-((m['f'] - .56) / .025) ** 2)); c = mix(c, rgb('#d6c896'), .5 * np.exp(-((m['f'] - .5) / .03) ** 2)); c[m['ends']] *= .5; return c
def hide(q, b, seed):
    """Skins sewn to each other with thong."""
    x = q[:, 0] + .05 * noise(S(q, 0, 3, 0), seed); y = q[:, 1] + .04 * noise(S(q, 3, 0, 0), seed + 1); w, h = b[0] * .92, b[1] * .92; cx = np.mod(x / w + .5, 1) - .5; cy = np.mod(y / h + .27 * np.floor(x / w + .5) + .5, 1) - .5; dx, dy = (.5 - np.abs(cx)) * w, (.5 - np.abs(cy)) * h; e = np.minimum(dx, dy); along = np.where(dx < dy, q[:, 1], q[:, 0]); st1 = (np.abs(np.mod(along / .07, 1) - .5) < .20) * st(.040, .030, e); big, fine = fbm(q * 3.4, seed + 2), noise(q * 60, seed + 3); front = np.sign(q[:, 2]); p = q.copy(); p[:, 2] += front * (.018 * big + .001 * fine - .012 * st(.014, .0, e) + .008 * st1); p[:, 0] += (np.abs(q[:, 0]) > b[0] * .99) * .04 * noise(S(q, 0, 7, 0), seed + 5); p[:, 1] += (np.abs(q[:, 1]) > b[1] * .99) * .05 * noise(S(q, 7, 0, 0), seed + 6); return p.astype(F), dict(big=big, fine=fine, e=e, st=st1, i=np.floor(x / w + .5) * 3 + np.floor(y / h + .27 * np.floor(x / w + .5) + .5))
def paint_hide(q, p, n, cv, m, seed): r = np.random.default_rng(seed); t = r.uniform(.78, 1.2, 64)[(m['i'].astype(int)) % 64]; c = np.repeat(rgb('#85694b')[None], len(q), 0) * t[:, None]; c = mix(c, rgb('#a98d68'), .5 * st(0, .6, m['big'])); c = mix(c, rgb('#54402d'), .55 * st(.05, .6, noise(p * 4, seed + 8))); c = c * (1 + .10 * m['fine'] - .5 * st(.016, .0, m['e']))[:, None]; return mix(c, rgb('#d3bd92'), .75 * m['st'])
def shard(q, b, seed):
    """Volcanic glass along x: broken, not cut; its edges could shave."""
    r = np.random.default_rng(seed); u = q[:, 0] / b[0] * .5 + .5; p = q.copy(); k = np.interp(u, [0, .25, .72, 1], [.86, 1, .62, .03]); p[:, 1] *= k; p[:, 2] *= k; a0 = np.arctan2(p[:, 1], p[:, 2]); R = np.hypot(p[:, 1], p[:, 2]); face = np.zeros(len(q), int); best = np.full(len(q), 9., F)
    for i in range(6): a = i * np.pi / 3 + r.uniform(-.35, .35); d = b[1] * r.uniform(.72, .92) * k * (1 + .18 * np.sin(u * 9 + i * 2)); c = np.cos(a0 - a); m_ = np.where(c > .15, d / np.maximum(c, .15), 9); on = m_ < best; best[on] = m_[on]; face[on] = i + 1
    f = np.minimum(1, best / np.maximum(R, 1e-6)); side = np.maximum(np.abs(q[:, 1]) / b[1], np.abs(q[:, 2]) / b[2]) > .99; rip = np.sin(np.hypot(p[:, 0] - b[0] * .3, p[:, 1]) * 70 + face * 2) * .0022; p[:, 1] *= f; p[:, 2] *= f; n = unit(np.stack([0 * u, p[:, 1], p[:, 2]], 1)); p += n * (side * (rip + .004 * noise(p * 6, seed)))[:, None]; p[:, 1] += .10 * b[0] * u ** 2 * r.uniform(-1, 1); return p.astype(F), dict(face=face, rip=rip, u=u)
def paint_shard(q, p, n, cv, m, seed): r = np.random.default_rng(seed); t = r.uniform(.62, 1.5, 8)[m['face'] % 8]; c = np.repeat(rgb('#5d5a66')[None], len(q), 0) * t[:, None]; c = mix(c, rgb('#8d8aa0'), .35 * st(.0, .7, noise(p * 3, seed + 1))); c = c * (1 + 40 * m['rip'])[:, None]; return worn(c, cv, 1.3, '#e6e3f0')

# ── carved wood, and what stands in rooms ───────────────────────────────────────────
def panel(q, b, seed):
    """A board with a wreath of three bands round a flower, in a frame."""
    p = rounded(q, b, .006).astype(F); R = np.hypot(q[:, 0], q[:, 1]); a = np.arctan2(q[:, 1], q[:, 0]); R0 = b[0] * .60; h, who = plait(a * R0, R - R0, 2 * np.pi * R0 / 8, b[0] * .22); e = np.minimum(b[0] - np.abs(q[:, 0]), b[1] - np.abs(q[:, 1])); rim = st(.062, .052, e); petal = np.clip(np.cos(a * 4) * .5 + .5, 0, 1) ** .6 * b[0] * .30; flower = np.sqrt(np.clip(1 - (R / np.maximum(petal, .02)) ** 2, 0, 1)) * (R < petal); hub = np.sqrt(np.clip(1 - (R / (b[0] * .09)) ** 2, 0, 1)); corner = np.sqrt(np.clip(1 - (np.hypot(np.abs(q[:, 0]) - b[0] * .76, np.abs(q[:, 1]) - b[1] * .76) / (b[0] * .11)) ** 2, 0, 1)); lift = np.maximum(np.maximum(np.where(h > 0, .25 + .75 * h, 0), rim), np.maximum(np.maximum(flower * .8, hub), corner * .8)); wide, fine, hair, split, knot = grain(q, seed); front = np.sign(q[:, 2]); p[:, 2] += front * (.026 * (lift - 1) + .0016 * wide + .001 * fine - .003 * split); return p, dict(lift=lift, wide=wide, fine=fine, hair=hair, split=split * .6, knot=knot * 0, ends=np.zeros(len(q), bool))
def paint_panel(q, p, n, cv, m, seed): return paint_wood(q, p, n, cv, m, seed, base='#7d5f45', grey='#8d7b66') * (.40 + .60 * st(0, .55, m['lift']))[:, None]
def turned(q, b, seed):
    prof = lambda u, a: np.interp(u, [0, .10, .13, .16, .19, .24, .30, .42, .56, .66, .72, .76, .80, .84, .87, 1], [.96, .96, .70, .92, .60, .62, .86, 1.0, .72, .50, .55, .86, .55, .92, .96, .96]); p, u, a, k = turnedround(q, b, prof, seed, lambda u: np.maximum(st(.12, .10, u), st(.86, .88, u))); wide, fine, hair = noise(np.stack([q[:, 0], np.sin(a) * .5, np.cos(a) * .5], 1) * np.array([1, 14, 14], F), seed + 1), noise(np.stack([q[:, 0] * 3, a * 6, 0 * a], 1), seed + 2), noise(np.stack([q[:, 0] * 90, a, 0 * a], 1), seed + 3); return p, dict(wide=wide, fine=fine, hair=hair, split=0 * u, knot=0 * u, ends=np.abs(q[:, 0]) > b[0] * .995)
def pot(q, b, seed): p, u, a, k = turnedround(q, b, lambda u, a: np.interp(u, [0, .04, .30, .52, .72, .80, .86, .93, 1], [.52, .56, .86, 1.0, .82, .58, .56, .70, .72]) * (1 + .012 * np.sin(u * 90)), seed); return p, dict(u=u, a=a, k=k, n=noise(p * 6, seed), f=noise(p * 40, seed + 1), hole=(q[:, 0] > b[0] * .99) * st(.82, .76, k))
def paint_pot(q, p, n, cv, m, seed): c = np.repeat(rgb('#9a6a48')[None], len(q), 0) * (1 + .20 * m['n'] + .06 * m['f'])[:, None]; band = st(.05, .035, np.abs(m['u'] - .60)); zig = np.abs(np.mod(m['a'] / np.pi * 9, 1) - .5) * .09 + .575; c = mix(c, rgb('#d8c39a'), .8 * band * st(.016, .008, np.abs(m['u'] - zig))); c = mix(c, rgb('#5d3b28'), .55 * band * (np.abs(m['u'] - zig) > .012)); c = mix(c, rgb('#4f3a2c'), .5 * st(.35, .0, m['u'])); return mix(worn(c, cv, .8, '#c79a72'), rgb('#1d1511'), m['hole'])
def books(q, b, seed):
    """Nine backs in a row, x along the shelf."""
    r = np.random.default_rng(seed); n = 9; w = r.uniform(.6, 1.5, n); e = np.concatenate([[0], np.cumsum(w / w.sum())]) * 2 * b[0] - b[0]; i = np.clip(np.searchsorted(e, q[:, 0], 'right') - 1, 0, n - 1); dx = (q[:, 0] - (e[i] + e[i + 1]) / 2) / ((e[i + 1] - e[i]) / 2); v = q[:, 1] / b[1] * .5 + .5; hi = r.uniform(.74, 1.0, n)[i]; p = q.copy(); p[:, 1] = -b[1] + (q[:, 1] + b[1]) * hi; gap = st(.90, 1, np.abs(dx)); front = q[:, 2] > b[2] * .98; band = np.maximum(st(.025, .015, np.abs(v - .22)), np.maximum(st(.025, .015, np.abs(v - .5)), st(.025, .015, np.abs(v - .80)))); p[:, 2] += front * (.016 * (1 - dx ** 2) + .006 * band - .03 * gap - r.uniform(0, .03, n)[i]); p[:, 1] += (q[:, 1] > b[1] * .98) * -.02 * (np.abs(dx) < .8); return p.astype(F), dict(i=i, gap=gap, band=band * front, v=v, front=front, page=(q[:, 1] > b[1] * .98) * (np.abs(dx) < .8), f=noise(q * 30, seed + 1))
def paint_books(q, p, n, cv, m, seed): r = np.random.default_rng(seed + 3); pal = np.array([rgb(h) for h in ('#7a3a30', '#3f5a52', '#8a6a3a', '#4a4660', '#6a4a34', '#85402f', '#50603c', '#9a7f54', '#3a4a5c')], F)[r.permutation(9)]; c = pal[m['i']] * (1 + .18 * m['f'])[:, None]; c = mix(c, rgb('#c9a24a'), .7 * m['band'] * st(-.2, .3, m['f'])); c = mix(c, rgb('#d8c9a4') * (1 + .2 * np.sin(q[:, 0] * 900))[:, None], m['page']); return mix(c, rgb('#17110d'), .8 * m['gap'])
def cushion(q, b, seed): s = np.sign(q); a = np.abs(q / b); l = (a ** 4).sum(1) ** (1 / 4); p = q / np.maximum(l, 1e-6)[:, None]; e = np.maximum(np.abs(p[:, 0]) / b[0], np.abs(p[:, 2]) / b[2]); p[:, 1] *= .35 + .65 * np.sqrt(np.clip(1 - e ** 3, 0, 1)); big = fbm(p * 5, seed); pipe = st(.10, .04, np.abs(p[:, 1]) / b[1]) * st(.9, .97, e); p += unit(p) * (.012 * big + .010 * pipe)[:, None]; return p.astype(F), dict(big=big, pipe=pipe, w=np.sin(p[:, 0] * 420) * np.sin(p[:, 2] * 420))
def paint_cushion(q, p, n, cv, m, seed): c = np.repeat(rgb('#9a8f80')[None], len(q), 0) * (1 + .14 * m['big'] + .06 * m['w'])[:, None]; band = (np.abs(np.mod(p[:, 0] / .16, 1) - .5) < .14); c = mix(c, rgb('#c9bfa8'), .45 * band); return mix(c, rgb('#5e5548'), .6 * m['pipe'])
def blanket(q, b, seed):
    """Cloth thrown over something flat: folds, a border and a fringe. x and z lie flat, y up."""
    a = q[:, 0] / b[0]; w = q[:, 2] / b[2]; fold = noise(S(q, 1.4, 0, 6.5) + .5 * noise(S(q, 3, 0, 3), seed)[:, None], seed + 1); fine = noise(S(q, 4, 0, 22), seed + 2); p = q.copy(); top = q[:, 1] > 0; p[:, 1] += (.034 * fold + .008 * fine); p[:, 0] += .03 * noise(S(q, 0, 0, 5), seed + 3) * np.abs(a); p[:, 2] += .03 * noise(S(q, 5, 0, 0), seed + 4) * np.abs(w); return p.astype(F), dict(a=a, w=w, fold=fold, fine=fine, weave=np.sin(q[:, 0] * 500) * np.sin(q[:, 2] * 500))
def paint_blanket(q, p, n, cv, m, seed): c = np.repeat(rgb('#a0978a')[None], len(q), 0) * (1 + .22 * m['fold'] + .08 * m['fine'] + .05 * m['weave'])[:, None]; e = 1 - np.maximum(np.abs(m['a']), np.abs(m['w'])); c = mix(c, rgb('#d2c8b4'), .7 * ((e > .10) & (e < .17))); zig = np.abs(np.mod(q[:, 0] / .11 + q[:, 2] / .11, 1) - .5); c = mix(c, rgb('#5f574c'), .55 * ((e > .20) & (e < .30) & (zig < .22))); fr = (np.abs(m['a']) > .95) & (np.abs(np.mod(q[:, 2] / .03, 1) - .5) < .22); return mix(c, rgb('#4d453b'), .7 * fr)
def bowl(q, b, seed): p, u, a, k = turnedround(q, b, lambda u, a: np.interp(u, [0, .08, .12, .5, .95, 1], [.42, .44, .40, .80, 1.0, .98]), seed); inside = (q[:, 0] > b[0] * .99) * st(.94, .88, k); p[:, 0] -= inside * b[0] * 1.55 * np.sqrt(np.clip(1 - (k / .94) ** 2, 0, 1)); return p.astype(F), dict(wide=noise(np.stack([a * 2, q[:, 0] * 9, 0 * a], 1), seed), fine=noise(np.stack([k * 40, a, 0 * a], 1), seed + 1), hair=0 * a, split=0 * a, knot=0 * a, ends=np.zeros(len(q), bool), inside=inside)
def paint_bowl(q, p, n, cv, m, seed): return paint_wood(q, p, n, cv, m, seed, base='#8a6a49', grey='#9a8566') * (1 - .35 * m['inside'])[:, None]
def feltwork(q, LB, seed, high=2.4):
    g = _ring(q, LB); big = fbm(g * 1.6, seed); x, y = np.mod(q[:, 0], LB), q[:, 1]; n = 12; cx = np.abs(np.mod(x / LB * n + y / high * 0, 1) - .5) * 2; rope1 = np.sqrt(np.clip(1 - ((y - high * .36 + .02 * np.sin(x * 2 * np.pi / LB * 9)) / .035) ** 2, 0, 1)) + np.sqrt(np.clip(1 - ((y - high * .80 + .02 * np.cos(x * 2 * np.pi / LB * 7)) / .035) ** 2, 0, 1)); seam_ = st(.95, .99, cx); fold = noise(np.stack([g[:, 0] * 5, y * .5, g[:, 2] * 5], 1), seed + 1); h = .030 * big + .022 * fold - .02 * seam_ + .045 * rope1; p = q.copy(); p[:, 2] = h; return p.astype(F), dict(g=g, big=big, fold=fold, rope=np.minimum(rope1, 1), seam=seam_, x=x, y=y, f=noise(g * 50, seed + 2))
def paint_feltwork(q, p, n, cv, m, seed): c = np.repeat(rgb('#b0a68f')[None], len(q), 0) * (1 + .14 * m['big'] + .16 * m['fold'] + .05 * m['f'])[:, None]; c = mix(c, rgb('#7d725c'), .5 * st(.1, .7, noise(m['g'] * np.array([3, .7, 3], F), seed + 3))); k = m['x'] / 9.6 * 24; t = np.abs(np.mod(k, 1) - .5) * 2; orn = np.abs(m['y'] - 2.4 * .60) - .12 * t; c = mix(c, rgb('#6a5c48'), .6 * st(.03, .015, np.abs(orn))); c = mix(c, rgb('#4f4433'), .55 * m['seam']); return mix(c, rgb('#8b7a55') * (.75 + .35 * np.sin(m['x'] * 90 + m['y'] * 60))[:, None], m['rope'])

# ── the founder ─────────────────────────────────────────────────────────────────────
def founder(q, b, seed):
    """Bareheaded, with a beard and a fur over his shoulders, a book held to his breast; his right arm is another part, because it reaches up."""
    v = q[:, 1] / b[1] * .5 + .5; u = q[:, 0] / b[0]; s = np.sign(q[:, 2]); s[s == 0] = 1; at = lambda t: np.interp(v, *zip(*t)).astype(F)
    w = at([(0, .46), (.03, .45), (.25, .36), (.45, .31), (.56, .29), (.66, .35), (.745, .40), (.785, .36), (.815, .20), (.840, .098), (.865, .118), (.905, .126), (.9375, .124), (1, .078)]); d = at([(0, .36), (.25, .30), (.45, .25), (.56, .23), (.68, .26), (.76, .25), (.80, .19), (.840, .105), (.870, .135), (.910, .150), (.9375, .145), (1, .085)])
    x = u * w; k = np.sqrt(np.clip(1 - np.abs(u) ** 2.2, 0, 1)); y = v * 2 * b[1]; H = 2 * b[1]; front = s > 0; g = np.stack([x, y, d * k * s], 1)
    def seg(ax, ay, bx, by, r): L2 = (bx - ax) ** 2 + (by - ay) ** 2; t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1); return np.sqrt(np.clip(1 - (np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) / r) ** 2, 0, 1))
    fold = np.cos(u * 12 + 2.4 * noise(np.stack([u * 2, v * 3, 0 * u], 1), seed) + s) * st(.60, .10, v) * .030; cape = np.cos(u * 8 + 1.5 * noise(np.stack([u * 2, v * 2.5, 0 * u], 1), seed + 1)) * .032 * st(.76, .3, v)
    arm = np.maximum(seg(.34, .73 * H, .36, .60 * H, .088), seg(.36, .60 * H, .10, .615 * H, .078)); hand = seg(.09, .615 * H, .03, .625 * H, .055); book = st(.125, .115, np.abs(x + .045)) * st(.155, .145, np.abs(y - .645 * H)); belt = st(.016, .010, np.abs(v - .575)); hang = st(.030, .022, np.abs(x + .08 + .02 * np.sin(v * 30))) * st(.40, .42, v) * st(.575, .57, v); fur = st(.735, .755, v) * st(.830, .812, v); tuft = noise(np.stack([x * 14, y * 9, s], 1), seed + 7); head = st(.835, .85, v)
    nose = np.exp(-(x / .016) ** 2) * st(.884, .892, v) * st(.925, .905, v); sock = np.exp(-(((np.abs(x) - .046) / .024) ** 2 + ((y - .912 * H) / .026) ** 2)); brow = np.exp(-((y - .926 * H) / .014) ** 2) * st(.10, .07, np.abs(x)); beard = st(.105, .06, np.abs(x)) * st(.795, .82, v) * st(.893, .880, v); strand = np.cos(x * 130 + 6 * noise(g * 9, seed + 8)); hair = np.maximum(st(.070, .095, np.abs(x)), st(.945, .960, v)) * head; mouth = np.exp(-((y - .8765 * H) / .006) ** 2) * st(.045, .03, np.abs(x)); hem = st(.022, .014, np.abs(v - .035))
    rel = np.where(front, fold + .10 * arm + .075 * hand + .060 * book * (hand < .2) + .014 * belt + .016 * hang + .034 * nose - .026 * sock + .014 * brow + beard * (.040 + .008 * strand) - .014 * mouth * (1 - beard * .3) + hair * (.010 + .006 * strand), cape + head * (.012 + .007 * strand)) + fur * (.034 + .020 * tuft) + .012 * hem
    big, mid, fine = fbm(g * 5, seed + 2), noise(g * 24, seed + 3), noise(g * 80, seed + 4); pits = .6 * st(.6, .85, noise(g * 14, seed + 5)); z = d * k + (rel + (.005 * big + .0016 * mid - .003 * pits) * (1 - .6 * head)) * np.maximum(k, .25)
    top = v > .999; z = np.where(top, z * np.abs(q[:, 2]) / b[2], z); y = y - .030 * u * u * st(.95, 1, v) + .016 * top * (1 - np.abs(q[:, 2]) / b[2])
    p = np.stack([x * (1 + .05 * fur * tuft), y - b[1], s * np.maximum(z, .004)], 1).astype(F); return p, dict(big=big, mid=mid, fine=fine, pits=pits, face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, deep=np.where(front, .8 * sock + .7 * mouth + .4 * st(-.4, -1, np.cos(u * 12)) * st(.58, .2, v) + .30 * (beard + hair) * st(.0, -.9, strand), .35 * st(-.4, -1, np.cos(u * 8)) * st(.74, .3, v)) + .35 * fur * st(.0, -.6, tuft))
def arm(q, b, seed):
    """A sleeve that has slid down to the elbow, and a fist. x from the shoulder to the hand."""
    fold = lambda u, a: 1 + (.06 * np.sin(u * 44 + 2 * np.sin(a)) + .05 * np.sin(a * 5 + u * 9)) * st(.70, .60, u); p, u, a, k = turnedround(q, b, lambda u, a: np.interp(u, [0, .12, .35, .56, .665, .672, .70, .84, .88, .93, .975, 1], [.60, .72, .70, .86, .99, .96, .46, .36, .36, .56, .54, .30]) * fold(u, a), seed); p[:, 1] -= .10 * np.exp(-((u - .62) / .10) ** 2) * (np.sin(a) < 0) * b[1] * 3; fing = np.abs(np.sin(a * 4)) * st(.90, .92, u); big, mid, fine = noise(p * 6, seed), noise(p * 24, seed + 1), noise(p * 80, seed + 2); p[:, 1:] *= (1 - .10 * (fing < .3) * st(.90, .92, u) * (k > .99))[:, None]; return p.astype(F), dict(big=big, mid=mid, fine=fine, pits=0 * u, face=np.zeros(len(q), int), rough=0 * big, tool=0 * big, k=np.where((u > .672) & (u < .72), -.8, .1 + .30 * noise(np.stack([u * 9, a * 1.2, 0 * a], 1), seed + 5)))
