"""The seven stone giants of the Western Moors, buried to the waist, each another bearing (shared/src/frontline/near/sights/moors.ts says where they sit). python3 sitters.py [name …] [--look file]"""
import json
import os
import struct
import sys

import numpy as np
from scipy import ndimage

from clay import Noise, ball, block, cracks, cut, join, limb, look, packed, slab, turn

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../../packages/client/src/render/frontline/near/blocks')
STEP = 1.0
BIG = 1.24  # the head: larger than a man's would be, as on any figure one is to see from far off
V = lambda *a: np.array(a, np.float32)

# Of each: how the back is bent, the head, both arms (elbow, wrist, tips of the fingers; `high`: in the air), the stones it wears, what is broken off. Left is where x grows.
SEVEN = {
    'watcher': dict(seed=3, back=(4, 0), head=dict(yaw=-10, pitch=4), left=dict(e=(46, 19, 4), w=(37, 5.5, 31), t=(33, 1.5, 52)), right=dict(e=(-47, 20, -2), w=(-42, 5.5, 28), t=(-45, 1.5, 49)), crown=(6, 19, 27), cuts=[((-30, 55, -3), (7, 6, 9))]),
    'bowed': dict(seed=5, back=(33, -4), head=dict(yaw=6, pitch=34, out=3), left=dict(e=(45, 12, 22), w=(24, 4.5, 50), t=(8, 2, 61)), right=dict(e=(-46, 13, 16), w=(-31, 4.5, 46), t=(-17, 2, 63)), crown=(6, 15, 22), beard=1, cuts=[((27, 52, 10), (8, 7, 7))]),
    'reacher': dict(seed=8, back=(-3, 3), head=dict(yaw=20, pitch=-17), left=dict(e=(50, 71, 7), w=(41, 99, 14), t=(38, 117, 18), high=1, lost=2), right=dict(e=(-46, 19, 9), w=(-36, 5.5, 33), t=(-27, 1.5, 53)), crown=(6, 13, 22), cuts=[((26, 30, 12), (7, 9, 6))]),
    'headless': dict(seed=13, back=(8, 5), head=None, left=dict(e=(46, 20, 7), w=(41, 5, 33), t=(47, 1.5, 53)), right=dict(e=(-43, 24, 8), w=None, t=None), crown=(0, 0, 0), fallen=dict(at=(-22, 9.5, 62), yaw=35, pitch=-18, roll=72), cuts=[((-5, 59, -2), (15, 8, 13)), ((-33, 47, 5), (9, 12, 9))]),
    'leaner': dict(seed=21, back=(-24, -6), head=dict(yaw=-22, pitch=-26), left=dict(e=(50, 23, -22), w=(56, 5, 6), t=(60, 1.5, 25)), right=dict(e=(-51, 20, -24), w=(-55, 5, 3), t=(-52, 1.5, 24)), crown=(6, 17, 26), beard=1, cuts=[((26, 33, 9), (8, 9, 6))]),
    'listener': dict(seed=34, back=(14, 15), head=dict(yaw=26, pitch=12, roll=24), left=dict(e=(50, 13, 19), w=(33, 42, 27), t=(22, 57, 20), high=1, cup=1), right=dict(e=(-41, 23, 14), w=(-44, 5.5, 41), t=(-34, 1.5, 60)), crown=(6, 16, 23), cuts=[((-29, 52, 0), (8, 6, 10))]),
    'sunken': dict(seed=55, back=(10, -27), down=17, head=dict(yaw=-16, pitch=-6, roll=-9), left=dict(e=(44, 36, 4), w=(52, 12, 25), t=(56, 2.5, 44)), right=dict(e=(-50, 4, 14), w=(-45, -2, 38), t=(-40, 0, 56), lost=1), crown=(6, 19, 27), cuts=[((21, 60, 2), (7, 5, 8))]),
}


def face(q, n, rng, beard):
    """The head by itself, chin to skull 30 m: q in its own axes, the middle of the skull at nought."""
    d = ball(q, (0, 2, -1), (11.2, 14, 12.4)); d = join(d, slab(q, (0, -8, 2.6), (8.2, 7.2, 8.2), 3.6), 4); d = cut(d, 10.9 - q[..., 2] - 0.05 * q[..., 1], 1.6)
    for s in (-1, 1):
        d = cut(d, ball(q, (s * 4.7, 0.4, 12.6), (4.1, 3.1, 6.2)), 0.7); d = join(d, ball(q, (s * 4.5, -0.1, 8.5), (2.9, 1.9, 1.9)), 0.5); d = join(d, ball(q, (s * 6.9, -3.3, 8.2), (3.3, 2.7, 3.2)), 2.2)
        d = join(d, limb(q, (0.9 * s, 3.6, 11.3), (s * 9.3, 4.9, 9.2), 2.5, 2.0), 0.9); d = join(d, slab(q, (s * 11.3, -1.5, -0.5), (1.3, 6.2, 2.9), 0.9), 1.0); d = cut(d, limb(q, (s * 3.4, -4.2, 13.2), (s * 5.6, -9.6, 12.2), 0.7, 0.5), 1.2)
    d = join(d, limb(q, (0, 3.6, 11.0), (0, -3.8, 13.9), 1.6, 2.5), 1.0); d = join(d, limb(q, (-2, -4.3, 12.2), (2, -4.3, 12.2), 1.7, 1.7), 0.8)
    d = cut(d, slab(q, (0, -8.6, 13), (4.9, 0.55, 3.2), 0.4), 0.6); d = join(d, ball(q, (0, -7.2, 10.7), (4.4, 1.2, 1.9)), 0.5); d = join(d, ball(q, (0, -10.1, 10.6), (3.9, 1.3, 1.9)), 0.5); d = join(d, ball(q, (0, -13.2, 9.2), (4.6, 2.8, 3.3)), 1.6)
    if beard:
        for i in range(7):
            x = (i - 3) * 2.5; d = join(d, limb(q, (x * 0.95, -10.5, 9.6 - 0.22 * x * x), (x * 0.62 + 0.8 * np.sin(i * 2.1), -25 + abs(x) * 0.7, 9.4 + 0.6 * np.cos(i * 1.7)), 1.9, 1.0), 0.7)
    return d


def hand(p, w, t, lost, high, cup, n):
    w, t = V(*w), V(*t); a = t - w; l = np.linalg.norm(a); a /= l; side = np.cross(a, V(0, 1, 0)) if not high else np.cross(a, V(0, 0, 1)); side /= np.linalg.norm(side); up = np.cross(side, a)
    m = w + a * l * 0.27; M = np.stack([side, up, a]); d = slab(p, m, (8.8, 3.4, 8.2), 2.8, M)
    for i in range(4):
        if i < lost: reach = 0.16
        else: reach = (0.50, 0.62, 0.60, 0.48)[i]
        o = (i - 1.5) * 4.6; k = m + side * o + a * 5.4 + up * 0.4; mid = k + a * l * reach * 0.5 + side * o * 0.10 + up * (1.8 if not high else -0.5 - 2.6 * cup); tip = k + a * l * reach + side * o * 0.20 + up * (-0.6 if not high else -1.5 - 7.0 * cup)
        d = join(d, limb(p, k, mid, 2.7, 2.5), 0.7); d = join(d, limb(p, mid, tip, 2.5, 1.9), 0.5)
    th = m - a * 2.5 + side * (7.4 if (w[0] < 0) != bool(high) else -7.4); d = join(d, limb(p, th, th + a * l * 0.30 + (th - m) * 0.75 + up * 0.5, 3.0, 2.1), 1.2)
    return d


def sitter(g):
    n, rng = Noise(g['seed']), np.random.default_rng(g['seed']); B = turn(0, *g['back']); low = V(0, -g.get('down', 0), 0); W = lambda *q: V(*q) @ B + low  # out of the body's axes into the world's
    sh = {s: W(s * 28.5, 43, -1) for s in (-1, 1)}; stones = []
    if g['head']:
        h = g['head']; H = turn(h.get('yaw', 0), h.get('pitch', 0) + g['back'][0] * 0.35, h.get('roll', 0) + g['back'][1] * 0.35); neck = W(0, 48, 1); hm = neck + V(0, 13.5 * BIG, 2.6 + h.get('out', 0)) @ H
        many, least, most = g['crown']; a = np.linspace(-118, 118, many) + rng.uniform(-9, 9, many) if many else []
        for i, w in enumerate(np.radians(a)):  # They stand as somebody set them, not as a smith would: broad and narrow, one broken, one leaning out, and open at the back.
            tall = rng.uniform(least, most) / BIG * (0.40 if i == many - 2 else rng.choice([0.72, 0.9, 1.1])); base = V(np.sin(w) * 8.6, 9.5, np.cos(w) * 9.2 - 1.2); stones.append((base, (rng.uniform(2.7, 4.5), tall / 2 + 2, rng.uniform(1.7, 2.3)), turn(np.degrees(w) + rng.uniform(-16, 16), rng.uniform(-4, 5), rng.uniform(-5, 5)), rng.uniform(-0.7, 0.7)))

    def sdf(p):
        p = p + 1.5 * np.stack([n.at(p, 19, j) for j in range(3)], -1); q = (p - low) @ B.T
        d = ball(q * V(1, 1, 1), (0, 29, -1), (27.5, 21, 18)); d = join(d, slab(q, (0, 4, 0), (20.5, 24, 14), 9), 9); d = join(d, limb(q, (-20, 44, -2), (20, 44, -2), 10, 10), 7); d = join(d, limb(q, (0, 44, -1), (0, 54, 2), 11.5, 8.5), 5)
        for s in (-1, 1): d = join(d, ball(q, (s * 12, 33, 12), (12.5, 8.5, 6)), 2.5); d = join(d, limb(q, (s * 5, 46, 12), (s * 25, 47, 6), 2.4, 2.6), 1.6)  # chest, collar bones
        d = cut(d, limb(q, (0, 42, 19.5), (0, 4, 17.5), 2.0, 1.2), 3.0)
        d = join(d, limb(q, (-14, 48.5, 9), (14, 48.5, 9), 2.0, 2.0) if g['head'] else d + 9, 1.0)
        for s, arm in ((1, g['left']), (-1, g['right'])):
            S, E = sh[s], V(*arm['e']); d = join(d, ball(p, S, (12.5, 12, 12)), 5); up = limb(p, S, E, 10.5, 8.4); m = S + (E - S) * 0.56; e = (E - S) / np.linalg.norm(E - S); t = (p - m) @ e; up = np.minimum(up, np.maximum(up - 1.1, np.abs(t) - 2.2))  # a ring of stone round the arm
            if arm['w'] is None: d = join(d, np.maximum(up, t - 3.0 - 2.5 * n.at(p, 7, 9)), 4); continue
            w = V(*arm['w']); d = join(d, up, 4); d = join(d, limb(p, E, w, 9.0, 5.8), 3.2); d = join(d, hand(p, arm['w'], arm['t'], arm.get('lost', 0), arm.get('high', 0), arm.get('cup', 0), n), 2.2)
        soft = np.ones(p.shape[:-1], np.float32)
        if g['head']:
            f = (p - hm) @ H.T / BIG; fd = BIG * face(f, n, rng, g.get('beard')); d = join(d, fd, 2.0); soft = np.clip((fd + 1.0) / 6, 0.28, 1)
            for at, half, M, slant in stones: u = (f - at) @ M.T; u = u * V(1, 0, 1) * (1 + 0.012 * np.clip(u[..., 1:2], 0, 30)) + u * V(0, 1, 0); sd = BIG * np.maximum(slab(u, (0, half[1] * 0.82, 0), half, 0.3), (u[..., 1] - half[1] * 1.62 - slant * u[..., 0]) * 0.75) + 0.5 * n.at(p, 4.5, 19); d = join(d, sd, 0.5); soft = np.minimum(soft, np.clip((sd + 0.5) / 4, 0.28, 1))
        if 'fallen' in g:
            k = g['fallen']; F = turn(k['yaw'], k['pitch'], k['roll']); f = (p - V(*k['at'])) @ F.T; fd = np.maximum(face(f, n, rng, 1), -(f[..., 1] + 17 + 2 * n.at(p, 8, 3))); d = np.minimum(d, fd); soft = np.minimum(soft, np.clip((fd + 1.0) / 5, 0.30, 1))
        for c, r in g['cuts']: d = cut(d, ball(p, c, r) + 2.4 * n.at(p, 6, 8), 0.8)
        # What frost, rain and two thousand winters have done: joints, courses of the rock, hollows, grit; less of it where a face has to stay one.
        j = cracks(p, n, 17.0, (1.3, 0.85, 1.1), np.random.default_rng(g['seed'] + 1)); d = d + soft * 1.7 * np.exp(-(j / 0.55) ** 2) * np.clip(0.55 + 1.3 * n.at(p, 21, 30), 0, 1)
        y = p[..., 1] * 0.95 + p[..., 0] * 0.10 + p[..., 2] * 0.07 + 2.6 * n.at(p, 27, 3); c = y / 5.3; i = np.floor(c); c = c - i; hard = np.sin(i * 12.9898) * 43758.5453; hard = hard - np.floor(hard)  # some courses are harder than others and stand out
        d = d + soft * (1.15 * np.exp(-(np.minimum(c, 1 - c) / 0.075) ** 2) + 1.1 * (0.5 - hard)); rain = np.abs(n.at(p * V(1, 0.16, 1), 5.5, 33)); d = d + soft * 1.1 * np.clip(0.24 - rain, 0, 1) / 0.24 * 0.7
        d = d - soft * (1.5 * n.fbm(p, 11, 3, 11)) - 0.55 * soft * n.fbm(p, 3.4, 2, 15)
        # Earth blown against it, and what has fallen off it, at its foot.
        heap = ball(p, low * 0 + V(0, -14, 0), (39, 19, 31)) + 2.5 * n.fbm(p, 13, 2, 21); d = join(d, heap, 3.0)
        for i in range(7): w = rng0[i]; d = np.minimum(d, slab(p, (w[0], w[2] * 0.3, w[1]), (w[2], w[2] * 0.72, w[2] * 0.85), 0.6, turn(w[3] * 360, w[4] * 40 - 20, w[3] * 50 - 25)) + 0.5 * n.at(p, 3.2, 4))
        return d
    r = np.random.default_rng(g['seed'] + 7); rng0 = [(np.sin(a) * o, np.cos(a) * o * 0.9 + 6, s, b, c) for a, o, s, b, c in zip(r.uniform(-2.6, 2.6, 7), r.uniform(33, 52, 7), r.uniform(1.8, 5.2, 7), r.random(7), r.random(7))]
    return sdf


def make(name, step=STEP):
    g = SEVEN[name]; f = sitter(g); tips = [a['t'] for a in (g['left'], g['right']) if a['t']]; top = max([118 if t[1] > 90 else 0 for t in tips] + [0]); low, high = (-66, -8, -40), (66, max(top + 6, 104 if g['head'] else 72), 78)
    v = block(f, low, high, step); parts, many = ndimage.label(v < 0); size = np.bincount(parts.ravel())
    for i in range(1, many + 1):  # What hangs in the air has come down long ago.
        if size[i] < 60 / step ** 3: v = np.where(ndimage.binary_dilation(parts == i, iterations=3) & (parts != np.argmax(size[1:]) + 1), np.maximum(v, 0.6), v)
    solid = v < 0; k, j, i = np.nonzero(solid); pad = lambda a, b, n: (max(0, a - 3), min(n, b + 4)); (z0, z1), (y0, y1), (x0, x1) = [pad(a.min(), a.max(), m) for a, m in zip((k, j, i), v.shape)]
    return v[z0:z1, y0:y1, x0:x1], (low[0] + x0 * step, low[1] + y0 * step, low[2] + z0 * step)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; picture = None
    if '--look' in sys.argv: picture = args.pop()
    rows = []
    for name in args or SEVEN:
        v, low = make(name)
        if picture: rows.append(np.hstack([look(v, low, STEP, y, aim=(0, 48, 8)) for y in (0, 40, -75, 180)]))
        else:
            os.makedirs(OUT, exist_ok=True); b = packed(v); head = json.dumps(dict(n=[v.shape[2], v.shape[1], v.shape[0]], low=[float(a) for a in low], step=STEP)).encode(); open(os.path.join(OUT, f'{name}.bin'), 'wb').write(struct.pack('<I', len(head)) + head + b); print(name, v.shape, len(b))
    if picture:
        import cv2
        cv2.imwrite(picture, np.vstack(rows)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 85])
