"""The window the second world is drawn in, and the pencils: distances to lines and to places, each worked out only where it matters. Used by frontline.py and what it is made of."""
import types

import cv2
import numpy as np

from native import f32, fbm
from relief import smooth, warp

CELL, SEED, N = 5.0, 90210, 1701
X0, Z0 = -4250.0, -4250.0
xs, zs = [a.astype(np.float32) for a in np.meshgrid(X0 + CELL * np.arange(N), Z0 + CELL * np.arange(N))]


def part(win):
    """A piece of the window that the tools take for a whole one."""
    X, Z = xs[win], zs[win]
    out = types.SimpleNamespace(xs=X, zs=Z, x0=float(X[0, 0]), z0=float(Z[0, 0]), shape=X.shape)
    out.noise = lambda seed, wave, octaves=4, **k: fbm(X, Z, SEED + seed, wave, octaves, **k)
    return out


w = part(np.s_[:, :])


def box(x, z, far):
    """The part of the window within `far` metres of a place, or of all points of a line."""
    a, b = [np.clip((np.array([np.min(v) - far, np.max(v) + far]) - o) / CELL, 0, N - 1) for v, o in ((x, X0), (z, Z0))]
    return np.s_[int(b[0]):int(np.ceil(b[1])) + 1, int(a[0]):int(np.ceil(a[1])) + 1]


def at(a, x, z):
    m = cv2.remap(f32(a), f32(np.atleast_1d((np.asarray(x) - X0) / CELL)).reshape(1, -1), f32(np.atleast_1d((np.asarray(z) - Z0) / CELL)).reshape(1, -1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).ravel()
    return m if np.ndim(x) else float(m[0])


def poly(line):
    return np.array(line, float)


def pushed(win, shake):
    X, Z = xs[win], zs[win]
    for much, wave, seed in shake:
        X, Z = warp(X, Z, SEED + seed, much, wave, 3)
    return X, Z


def away(line, shake=()):
    """Metres to a line of points; `shake`: (metres, wave, seed) pushes the map about, so that nothing follows the ruler."""
    X, Z = pushed(np.s_[:, :], shake)
    p, best = poly(line), np.full(xs.shape, 1e9, np.float32)
    for (ax, az), (bx, bz) in zip(p[:-1], p[1:]):
        dx, dz = bx - ax, bz - az
        t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1)
        best = np.minimum(best, np.hypot(X - ax - t * dx, Z - az - t * dz))
    return best.astype(np.float32)


def ridge_of(line, shake, far=260):
    """Metres to a line of rock, and what the line says there: half its width and how high it is. At its ends it runs out. Only round the line: where that is comes first."""
    p = np.array(line, float)
    win = box(p[:, 0], p[:, 1], p[:, 2].max() + far)
    X, Z = pushed(win, shake)
    best, half, high = np.full(X.shape, 1e9, np.float32), np.zeros(X.shape, np.float32), np.zeros(X.shape, np.float32)
    for a, b in zip(p[:-1], p[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        t = np.clip(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1)
        d, hw, hg = np.hypot(X - a[0] - t * dx, Z - a[1] - t * dz), a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t
        k = d - hw < best - half
        best, half, high = [np.where(k, u, v).astype(np.float32) for u, v in ((d, best), (hw, half), (hg, high))]
    return win, best, half, high


def lobed(x, z, lobes, seed, far=140):
    """Metres outside a place made of lobes that run into each other; below nought within. Only as far as `far` round it."""
    win = box(x, z, max(np.hypot(l[0], l[1]) + l[2] for l in lobes) + far)
    X, Z = warp(xs[win], zs[win], SEED + seed, 9, 50, 3)
    out = np.full(X.shape, 1e9, np.float32)
    for dx, dz, r in lobes:
        d = np.hypot(X - x - dx, Z - z - dz) - r
        k = np.clip(0.5 + 0.5 * (out - d) / 16, 0, 1)
        out = (out + (d - out) * k - 16 * k * (1 - k)).astype(np.float32)
    return win, out


def inside(line, shake):
    """Metres within an outline, below nought outside of it. More than one: all of them together."""
    X, Z = pushed(np.s_[:, :], shake)
    m = np.zeros((N, N), np.uint8)
    for l in line:
        cv2.fillPoly(m, [np.round((poly(l) - (X0, Z0)) / CELL * 4).astype(np.int32)], 255, shift=2)
    ins = (cv2.distanceTransform((m > 0).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((m == 0).astype(np.uint8), cv2.DIST_L2, 5)) * CELL
    return cv2.remap(ins.astype(np.float32), f32((X - X0) / CELL), f32((Z - Z0) / CELL), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def far_from(mask):
    """Metres to the nearest cell that is meant."""
    return cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5) * CELL if mask.any() else np.full(mask.shape, 1e3, np.float32)


def lying(h, win, d, most):
    """The ground under a camp or a post as people make it: the slope that was there, evened out and never steeper than `most`. A dead level round in a hillside is seen from far off, and is a circle."""
    X, Z, on = xs[win], zs[win], d < 0
    x, z, y = X[on] - X[on].mean(), Z[on] - Z[on].mean(), h[win][on]
    a = np.stack([x, z, np.ones_like(x)], 1)
    gx, gz, mid = np.linalg.lstsq(a, y, rcond=None)[0] if on.sum() > 3 else (0.0, 0.0, float(np.median(y)))
    k = min(1.0, most / max(float(np.hypot(gx, gz)), 1e-6))
    return (mid + k * (gx * (X - X[on].mean()) + gz * (Z - Z[on].mean()))).astype(np.float32)
