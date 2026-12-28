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

def paint_wood(q, p, n, cv, m, seed, base='#6b5442', grey='#8d8375', dark='#2c211a', red='#7a553a'):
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
    top = q[:, 1] > 0; p[:, 1] *= 1 - 0.34 * np.abs(w) ** 2.4 * top; p[:, 1] *= 0.42 + 0.58 * u ** 0.7; h = 0.014 * tuft + 0.0075 * np.abs(straw) + 0.004 * hair - 0.009 * gap
    p[:, 1] += h * top; p[:, 2] += np.sign(w) * h * (np.abs(w) > 0.9) * 0.8; e = q[:, 0] > b[0] * 0.999
    long_ = 0.070 * noise(np.stack([q[:, 0] * 0, q[:, 1] * 9, lie * 9], 1), seed + 6) + 0.030 * noise(np.stack([q[:, 0] * 0, q[:, 1] * 60, lie * 60], 1), seed + 7); p[:, 0] += long_ * st(0.6, 1.0, u); p[:, 0] -= 0.03 * (np.abs(w) ** 3) * u; p[:, 2] *= 1 + 0.10 * u ** 3
    return p, dict(tuft=tuft, straw=straw, hair=hair, gap=gap, u=u, e=e)

def paint_sheaf(q, p, n, cv, m, seed):
    r = np.random.default_rng(seed + 5); c = np.repeat((rgb('#a08a5e') * r.uniform(0.9, 1.1))[None], len(q), 0); c = mix(c, rgb('#c9b482'), 0.65 * st(0.0, 0.75, m['straw'])); c = mix(c, rgb('#6d5a3c'), 0.6 * st(0.05, 0.7, -m['straw'])); c = mix(c, rgb('#7f7a68'), 0.5 * st(-0.2, 0.7, m['tuft']))
    c = c * (1 + 0.20 * m['hair'])[:, None]; c = mix(c, rgb('#2f2519'), 0.62 * m['gap']); c = c * (0.74 + 0.26 * st(0.2, 0.7, m['u']))[:, None]; c = mix(c, rgb('#d8c796'), 0.22 * st(0.86, 0.99, m['u']) * st(-0.3, 0.4, m['hair'])); c[m['e']] = (mix(c, rgb('#5d4b31'), 0.5 * st(-0.1, 0.4, noise(p * 70, seed + 9))))[m['e']]
    c = mix(c, rgb('#5d6240'), 0.45 * st(0.3, 0.62, noise(p * 6, seed + 51))); return c * (1 + 0.5 * np.clip(cv[1] / 0.012, -0.7, 0.8))[:, None]

# ── wall ────────────────────────────────────────────────────────────────────────────
def plaster(q, LB, seed):
    """Goes round: its left end meets its right. Two places where it has come off the laths."""
    a = q[:, 0] / LB * 2 * np.pi; R = LB / 2 / np.pi; ring = np.stack([np.cos(a) * R, q[:, 1], np.sin(a) * R], 1); r = np.random.default_rng(seed)
    big = fbm(ring * 1.4, seed); trowel = noise(ring * np.array([2.4, 4.2, 2.4], F) + 0.6 * noise(ring * 3, seed + 1)[:, None], seed + 2); mid = noise(ring * 16, seed + 3); fine = noise(ring * 60, seed + 4)
    crack = 1 - st(0, 0.035, np.abs(noise(ring * 2.3 + 0.22 * noise(ring * 9, seed + 5)[:, None], seed + 6))); crack *= st(0.10, 0.4, noise(ring * 1.1, seed + 7))
    off = np.full(len(q), 9.0, F)
    for x0, y0, rx, ry in ((LB * 0.17, 0.45, 0.62, 0.40), (LB * 0.62, 2.02, 0.50, 0.30), (LB * 0.86, 0.22, 0.34, 0.22), (LB * 0.40, 1.15, 0.20, 0.16)):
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
