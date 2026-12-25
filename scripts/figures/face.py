"""The skin of a head, painted on its own unfolding: brows hair by hair, lips, the shadow of a beard, blood under the skin,
lines where the years are, eyes. Every point of the picture knows where on the head it lies."""
import numpy as np
from PIL import Image
from human import base, target, unit
from wear import rgb, lin, sm, vnormals
S = 1024
def region(names):
    m = np.zeros(len(base().v))
    for n in names:
        for q in ([n.replace('%', 'l'), n.replace('%', 'r')] if '%' in n else [n]): i, d = target(q); k = np.linalg.norm(d, axis=1); m[i] = np.maximum(m[i], k / k.max())
    return m
_boxes = None
def boxes():
    """Where head and eyes lie in the unfolding: [(u0, v0, size)] for each; the head fills the picture, the eyes go into two of its corners."""
    global _boxes
    if _boxes is None:
        b = base(); hw = np.zeros(len(b.v))
        for n, (i, w) in b.weights.items():
            if n in ('neck02', 'neck03', 'head', 'jaw') or n.split('.')[0].rstrip('0123456789') in ('oris', 'levator', 'risorius', 'temporalis', 'oculi', 'orbicularis', 'special'): hw[i] += w
        fs = [f for f in b.group['body'] if sum(hw[c[0]] for c in f) / len(f) > .5]; uv = np.array([b.vt[c[1]] for f in fs for c in f]); _boxes = (hw, fs, uv.min(0), uv.max(0))
    return _boxes
def value_noise(p, s, seed):
    """smooth noise in space, -1..1; p in metres, s = cells per metre"""
    q = p * s + seed * 17.13; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = (i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 1274126177 + seed * 7919; h = (h ^ (h >> 13)) * 1103515245 & 0x7fffffff; h = ((h ^ (h >> 16)) & 0xffff) / 32767.5 - 1
                out = out + h * (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
    return out
def rasterise(tris_uv, attrs, size=S):
    A = np.zeros((size, size, attrs.shape[-1]), 'f4'); M = np.zeros((size, size), bool)
    for t, a in zip(tris_uv * size, attrs):
        x0, y0 = np.floor(t.min(0) - 1.5).astype(int); x1, y1 = np.ceil(t.max(0) + 1.5).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(size, x1), min(size, y1)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); (ax, ay), (bx, by), (cx, cy) = t; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; w = 1 - u - v; e = .06; ok = (u > -e) & (v > -e) & (w > -e); fr = ok & ~M[y0:y1, x0:x1] | (ok & (u >= 0) & (v >= 0) & (w >= 0))
        A[y0:y1, x0:x1][fr] = (a[0] * u[..., None] + a[1] * v[..., None] + a[2] * w[..., None])[fr]; M[y0:y1, x0:x1] |= ok
    return A, M

def hairline(u, back=.30, front=.735, temple=.70, ear=.50):
    """Lowest place of the hair round the head, in the measure of armour.Ball."""
    a = abs((u + np.pi) % (2 * np.pi) - np.pi); return np.interp(a, [0, .55, .95, 1.3, 1.52, 1.75, 2.1, np.pi], [front, temple + .01, temple - .04, ear + .06, ear - .04, ear - .10, back + .05, back])
def skull(P):
    e, h = P.J['l-eye'], P.J['head']; return np.array([0, e[1] + .012, (h[2] + e[2]) / 2 - .012])
def polar(p, c): d = p - c; r = np.linalg.norm(d, axis=-1) + 1e-9; return np.arctan2(d[..., 0], d[..., 2]), np.arccos(np.clip(-d[..., 1] / r, -1, 1)) / np.pi

def paint(P, skin='#c99a7c', hair='#4a3324', eyes='#5d6f78', brows=1., stubble=0., years=0., red=1., grime=0., lips=1., line=None, paler=0., shaved=1., planes=1., scars=(), seed=1, size=S):
    """-> picture (size x size x 4: colour, gloss), uv for the body's corners, uv for the eyes' corners. The uv are 0..1 or -1 where the head's picture does not reach."""
    b = base(); hw, fs, lo, hi = boxes(); V, J = P.v, P.J; e = J['l-eye']; ex, ey = abs(e[0]), e[1]; k = ex / .031  # sizes were written for eyes 62 mm apart
    ext = (hi - lo).max() * 1.02; o = (lo + hi) / 2 - ext / 2; N = vnormals(V, P.faces); f = lambda i: (b.vt[i] - o) / ext
    m_lip = region(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr']); m_nose = region(['nose/nose-volume-incr', 'nose/nose-point-width-incr']); m_ear = region(['ears/%-ear-scale-incr']); m_chk = region(['cheek/%-cheek-volume-incr']); m_bag = region(['eyes/%-eye-bag-incr'])
    at = np.c_[V, N, m_lip, m_nose, m_ear, m_chk, m_bag]; tu, ta = [], []
    for q in fs:
        c = [x[0] for x in q]; t = [x[1] for x in q]
        for i in range(1, len(q) - 1): tu.append(f(np.array([t[0], t[i], t[i + 1]]))); ta.append(at[[c[0], c[i], c[i + 1]]])
    A, M = rasterise(np.array(tu), np.array(ta), size); p, n = A[..., :3], A[..., 3:6]; lip, nose, ear, chk, bag = (A[..., i] for i in range(6, 11)); x, y, z = abs(p[..., 0]), p[..., 1], p[..., 2]; my = V[m_lip > .6][:, 1].mean(); mz = V[m_lip > .6][:, 2].max(); rs = np.random.default_rng(seed)
    base_c = lin(rgb(skin)); col = np.tile(base_c, (size, size, 1)); mul = lambda c, m: col.__imul__(1 + (np.asarray(c) - 1) * np.clip(m, 0, 1)[..., None])
    fr = sm(z, e[2] - .055 * k, e[2] - .01 * k)
    big, mid, fine = value_noise(p, 45, seed), value_noise(p, 150, seed + 1), value_noise(p, 420, seed + 2); dab = np.tanh(value_noise(p * [1, .55, 1], 85, seed + 7) * 2.); col *= (1 + .035 * big + .030 * dab)[..., None]
    # blood shows in nose, cheeks, ears; the brow is yellower, the jaw greyer
    mul([1.10, .80, .76], (nose * .75 + ear * .8 + chk * .55 * fr) * red); mul([1.02, 1.0, .88], sm(y, ey + .035 * k, ey + .06 * k) * .6); 
    d_eye = np.sqrt(((x - ex) / 1.45) ** 2 + (y - ey) ** 2 + ((z - e[2]) * .4) ** 2) / k; sock = np.exp(-(d_eye / .017) ** 2); mul([.80, .62, .62], sock * (.62 + .3 * years)); mul([.80, .66, .70], bag * (.25 + .5 * years) * fr)
    # the planes of the face, as a painter sets them: light on brow, bridge, cheekbone and chin; shade at the temple, under the cheekbone, beside the nose, under the lip
    sp = lambda cx, cy, rx, ry: np.exp(-(((x - cx * k) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2)) * fr; ll = sm(abs(n[..., 0]), .45, .92) * sm(z, J['head'][2] - .02 * k, J['head'][2] + .02 * k); mul([.80, .74, .74], ll * .55 * planes)
    for m, q in ((sp(.046, my + .020 * k, .017, .016), .75), (sp(.066, ey + .022 * k, .012, .018), .5), (sp(.017, ey - .012 * k, .006, .018), .45), (sp(0, my - .0165 * k, .014, .0040), .8), (sp(0, my + .0125 * k, .009, .005), .25)): mul([.66, .55, .54], m * q * planes)
    for m, q in ((sp(0, ey + .052 * k, .030, .014), .5), (sp(0, ey - .012 * k, .0050, .022), .7), (sp(.043, ey - .021 * k, .014, .0070), .75), (sp(0, my - .031 * k, .011, .007), .5), (sp(.030, ey + .030 * k, .016, .004), .45)): mul([1.20, 1.18, 1.14], m * q * planes)
    # the lids' edge and lashes
    lid = np.exp(-((d_eye - .0105) / .0032) ** 2) * (abs(n[..., 1]) < .95); mul([.45, .32, .30], lid * .55 * fr)
    lp = sm(lip, .22, .62) * fr; lc = np.array([1.02, .66, .62]) if lips > 0 else np.ones(3); mul(lc, lp * .85 * abs(lips)); seam = np.exp(-((y - my) / (.0016 * k)) ** 2) * sm(x, .030 * k, .022 * k) * fr; mul([.34, .22, .20], seam * .75)
    # lines of the years
    if years > 0:
        fh = sm(y, ey + .036 * k, ey + .05 * k) * sm(y, ey + .085 * k, ey + .07 * k) * sm(x, .05 * k, .03 * k); w = np.sin((y + .0025 * value_noise(p * [1, .2, .2], 60, 5) + .02 * x ** 1.2) / (.0095 * k) * 2 * np.pi); mul([.62, .5, .46], fh * sm(w, .55, 1.) * years * .42)
        crow = sm(x, ex + .016 * k, ex + .026 * k) * sm(x, ex + .048 * k, ex + .034 * k) * sm(abs(y - ey), .018 * k, .008 * k); a = np.arctan2(y - ey, x - ex - .010 * k); mul([.60, .48, .45], crow * sm(np.sin(a * 13 + 1), .55, 1.) * years * .8)
        fl = np.exp(-((x - (.0205 * k + (my + .030 * k - y) * .42)) / (.0022 * k)) ** 2) * sm(y, my - .010 * k, my + .004 * k) * sm(y, my + .036 * k, my + .022 * k) * fr; mul([.52, .40, .38], fl * (.35 + .6 * years)); fw = np.exp(-((x - .0065 * k) / (.0014 * k)) ** 2) * sm(y, ey + .012 * k, ey + .02 * k) * sm(y, ey + .042 * k, ey + .03 * k) * fr; mul([.55, .42, .40], fw * years * .7); spots = sm(value_noise(p, 190, 9), .55, .8); mul([.72, .60, .50], spots * years * .2)
    # brows, hair by hair
    if brows > 0:
        bx = np.array([.0085, .020, .036, .050, .058]) * k; by = ey + np.array([.0165, .0215, .0255, .0225, .0165]) * k; th = np.array([.0050, .0054, .0044, .0028, .0010]) * k * brows; cy, tt = np.interp(x, bx, by), np.interp(x, bx, th); inside = sm(x, .0070 * k, .011 * k) * sm(x, .060 * k, .052 * k); d = (y - cy) / tt; body = np.exp(-(abs(d) / .95) ** 3) * inside * fr
        s = x * 1.4 - (y - cy) * (.9 - x / k * 14); strands = value_noise(np.stack([s, (y - cy) * .3, x * 0], -1), 330 / k, 11 + seed); hc = lin(rgb(hair)) * .60; m = np.clip(body * (.92 + .16 * strands), 0, 1); col[:] = col * (1 - m[..., None]) + hc * m[..., None]
    # beard: a blue-grey shadow, then single hairs
    jaw = sm(y, my + .030 * k, my + .018 * k) * (1 - sm(lip, .15, .5) * .96) * sm(n[..., 1], -1.02, -.80) * sm(z, J['head'][2] - .035 * k, J['head'][2] - .005 * k) * sm(y, J['neck'][1] + .015, J['neck'][1] + .045); line_y = my + .006 * k + .012 * k * sm(x, .03 * k, .055 * k) + .058 * k * sm(x, .056 * k, .074 * k); jaw *= np.where(x > .026 * k, sm(y, line_y + .006 * k, line_y - .008 * k), 1); jaw *= 1 - np.exp(-(((x) / (.010 * k)) ** 2 + ((y - my + .0125 * k) / (.004 * k)) ** 2)) * .6
    if stubble > 0:
        hc = lin(rgb(hair)) * .85; m = np.clip(jaw * .52 * stubble * (1 + .22 * dab), 0, .9); col[:] = col * (1 - m[..., None]) + hc * m[..., None]
    # what the hair stands on
    c = skull(P); u, t = polar(p, c); hl = hairline(u); sc = sm(t, hl - .006, hl + .035 + .012 * mid) * shaved
    if shaved > 0: hc = lin(rgb(hair)) * .55; col[:] = col * (1 - .88 * sc[..., None]) + hc * .88 * sc[..., None]
    if grime > 0:
        g = np.clip(sm(big + .6 * mid, -.1, 1.1) * .8 + sock * .5 + sm(-n[..., 1], .1, .8) * .4, 0, 1); mul([.40, .36, .33], g * grime)
    for (a0, b0, a1, b1, wd) in scars:
        q = np.stack([p[..., 0] / k, (y - ey) / k], -1); A0, B0 = np.array([a0, b0]), np.array([a1, b1]); d = B0 - A0; h = np.clip(((q - A0) @ d) / (d @ d), 0, 1); dist = np.linalg.norm(q - A0 - h[..., None] * d, axis=-1); m = np.exp(-(dist / wd) ** 2) * fr; mul([1.18, .92, .90], m); mul([.6, .42, .42], np.exp(-((dist - wd * 1.2) / (wd * .5)) ** 2) * fr * .4)
    gl = .30 + .10 * nose + .22 * lp + .06 * sm(y, ey + .03 * k, ey + .05 * k) - .1 * grime - .12 * sc; col = np.clip(col, 0, 1)
    # eyes: into a square of the lower corners that the head leaves free
    uvb = f(np.arange(len(b.vt))); inside = (uvb >= 0).all(1) & (uvb <= 1).all(1); uvb = np.where(inside[:, None], uvb, -1)
    pic = np.concatenate([np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055), np.clip(gl, 0, 1)[..., None]], -1); pic[~M, :3] = rgb(skin); pic[~M, 3] = .3
    return (np.clip(pic, 0, 1) * 255 + .5).astype('u1')[::-1], uvb, M
def eye_colours(P, iris, white='#d8cfc6'):
    """The ball of the eye is painted by its corners: a finer ball than the base mesh has. -> v, f, colours"""
    J = P.J; o = []
    for sd, s in (('l', 1), ('r', -1)):
        i = np.unique([c[0] for f in base().group[f'helper-{sd}-eye'] for c in f]); v = P.v[i]; c = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2 * 1.0; o.append((c, r, s))
    V, F, C = [], [], []; rings = [0, .10, .165, .19, .33, .43, .50, .56, .75, 1.05, 1.5]; nu = 14; ir = lin(rgb(iris)); wh = lin(rgb(white)); cols = [ir * .02, ir * .02, ir * .03, ir * 1.35, ir * 1.0, ir * .45, ir * .16, wh * .72, wh * .80, wh * .55 * [1, .82, .78], wh * .4 * [1, .7, .65]]
    for c, r, s in o:
        base_i = len(V); look = unit(np.array([s * .02, -.02, 1.]))
        q = np.c_[unit(np.cross([0, 1, 0], look)), unit(np.cross(look, np.cross([0, 1, 0], look))), look]
        for a, k in zip(rings, cols):
            for j in range(nu): h = j / nu * 2 * np.pi; d = np.array([np.sin(a) * np.cos(h), np.sin(a) * np.sin(h), np.cos(a) + (.10 * max(0, 1 - a / .5) if a < .5 else 0)]); V.append(c + q @ d * r); C.append(k * (1 if a > .5 else (.8 + .4 * (np.sin(h) < .2))))
        for i in range(len(rings) - 1):
            for j in range(nu): F.append([base_i + i * nu + j, base_i + (i + 1) * nu + j, base_i + (i + 1) * nu + (j + 1) % nu, base_i + i * nu + (j + 1) % nu])
    return np.array(V), F, np.clip(np.array(C), 0, 1)
