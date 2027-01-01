"""Shapes too large and too crooked for the kit: what is solid is said as a distance, metre by metre, and written down as a block of bytes (sitters.py, oaks.py). The page lays a skin over it
(client/src/render/frontline/near/skin.ts), as fine or as coarse as the distance asks for. Everything in metres; y is up, z is where it looks."""
import zlib

import numpy as np
from scipy import ndimage

BAND = 2.0


class Noise:
    def __init__(self, seed, n=48):
        self.g = np.random.default_rng(seed).random((n, n, n)).astype(np.float32); self.n = n

    def at(self, p, size, k=0):
        """-1 to 1, one wave to `size` metres."""
        q = p / size + 17.3 * (k + 1); i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f)
        return ndimage.map_coordinates(self.g, np.moveaxis(np.mod(i + f, self.n), -1, 0), order=1, mode='grid-wrap') * 2 - 1

    def fbm(self, p, size, n=3, k=0):
        return sum(self.at(p, size / 2 ** j, k + j) / 2 ** j for j in range(n)) / (2 - 2 ** (1 - n))


def turn(yaw=0, pitch=0, roll=0):
    """Its own axes as rows: q = (p - at) @ M.T. Degrees: yaw to its left, pitch nods, roll leans to its left."""
    y, p, r = np.radians([yaw, pitch, roll]); cy, sy, cp, sp, cr, sr = np.cos(y), np.sin(y), np.cos(p), np.sin(p), np.cos(r), np.sin(r)
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); P = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]); R = np.array([[cr, sr, 0], [-sr, cr, 0], [0, 0, 1]])
    return (Y @ P @ R).T.astype(np.float32)


def ball(p, c, r):
    r = np.broadcast_to(np.asarray(r, np.float32), 3); q = p - np.asarray(c, np.float32); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def limb(p, a, b, ra, rb, flat=1.0):
    """A round thing from a to b. `flat`: lower than it is wide."""
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); d = b - a; t = np.clip(((p - a) @ d) / max(float(d @ d), 1e-6), 0, 1); q = p - a - t[..., None] * d
    if flat != 1.0: q = q * np.array([1, 1 / flat, 1], np.float32)
    return (np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t)) * min(flat, 1.0) ** 0.5


def slab(p, c, h, r=0.0, M=None):
    q = p - np.asarray(c, np.float32)
    if M is not None: q = q @ M.T
    q = np.abs(q) - (np.asarray(h, np.float32) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def join(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def cut(a, b, k):
    return -join(-a, b, k)


def cracks(p, n, size, squash, rng, warp=0.25):
    """How near to a joint between two blocks, metres: 0 in the joint."""
    q = p / (size * np.asarray(squash, np.float32)) + warp * np.stack([n.at(p, size * 1.4, 5 + j) for j in range(3)], -1); i0 = np.floor(q); best = np.full(q.shape[:-1], 9.0, np.float32); next_ = best.copy()
    table = rng.random((16, 16, 16, 3)).astype(np.float32)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                i = i0 + (dx, dy, dz); j = np.mod(i, 16).astype(np.int8); d = np.linalg.norm(i + 0.1 + 0.8 * table[j[..., 0], j[..., 1], j[..., 2]] - q, axis=-1)
                near = d < best; next_ = np.where(near, best, np.minimum(next_, d)); best = np.minimum(best, d)
    return (next_ - best) * size * 0.5


def block(sdf, low, high, step):
    """The distances on a lattice: x fastest, then y, then z."""
    n = [int(np.ceil((h - l) / step)) + 1 for l, h in zip(low, high)]; ax = [l + step * np.arange(k, dtype=np.float32) for l, k in zip(low, n)]; out = np.empty((n[2], n[1], n[0]), np.float32)
    for k in range(0, n[2], 16):
        Z, Y, X = np.meshgrid(ax[2][k:k + 16], ax[1], ax[0], indexing='ij'); out[k:k + 16] = sdf(np.stack([X, Y, Z], -1))
    return out


def packed(v):
    """One byte each, 128 at the skin; the steps from one to the next, deflated."""
    b = np.clip(np.round(v / BAND * 127), -127, 127).astype(np.int16) + 128; d = np.diff(b, axis=2, prepend=128).astype(np.uint8)
    return zlib.compress(d.tobytes(), 9)


def look(v, low, step, yaw, size=(300, 340), span=130, aim=(0, 42, 0), pitch=-4, sun=(-0.55, 0.62, 0.55), moss=0.0, paint=(0.60, 0.585, 0.56)):
    """A picture of it without a browser: in parallel light, from so many degrees round it."""
    w, h = size; a, p = np.radians(yaw), np.radians(pitch); f = np.array([-np.sin(a) * np.cos(p), np.sin(p), -np.cos(a) * np.cos(p)]); r = np.array([np.cos(a), 0, -np.sin(a)]); u = np.cross(r, f)
    X, Y = np.meshgrid((np.arange(w) - w / 2) / w * span, -(np.arange(h) - h / 2) / w * span); o = np.array(aim) - f * 110 + X[..., None] * r + Y[..., None] * u; lo = np.array(low)
    at = lambda q, m=BAND: ndimage.map_coordinates(v, [(q[..., k] - lo[k]) / step for k in (2, 1, 0)], order=1, mode='constant', cval=m)
    t = np.zeros((h, w)); hit = np.zeros((h, w), bool)
    for _ in range(170):
        q = o + t[..., None] * f; d = np.minimum(np.clip(at(q), -2, 2), q[..., 1] + 0.0); hit |= d < 0.06; t += np.where(hit, 0, np.maximum(d, 0.08) * 0.9)
    q = o + t[..., None] * f; e = step; n = np.stack([at(q + np.eye(3)[k] * e) - at(q - np.eye(3)[k] * e) for k in range(3)], -1); floor = q[..., 1] < 0.12; n[floor] = (0, 1, 0); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
    s = np.array(sun) / np.linalg.norm(sun); lit = np.clip(n @ s, 0, 1); dark = np.zeros((h, w), bool); k = np.full((h, w), 1.6)
    for _ in range(60): dark |= at(q + n * 0.6 + k[..., None] * s) < 0; k += 1.6
    ao = np.clip(0.35 + sum(np.clip(at(q + n * m), 0, 2) for m in (1, 2)) / 3.2, 0, 1); light = (lit * ~dark)[..., None] * np.array([1.0, 0.93, 0.80]) * 1.05 + ao[..., None] * (0.55 + 0.45 * n[..., 1:2]) * np.array([0.44, 0.48, 0.60])
    c = np.broadcast_to(np.array(paint), (h, w, 3)).copy(); c[(n[..., 1] > 0.62 - moss) & ~floor] = (0.36, 0.42, 0.22); c[floor] = (0.42, 0.27, 0.40); out = np.where(hit[..., None], c * light, (0.62, 0.68, 0.78))
    return (np.clip(out, 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)
