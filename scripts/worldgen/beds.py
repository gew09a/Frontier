"""Lines of water and lava as parts of the land: how they step down, how wide they get, what bed they lie in, how they begin and end."""
import numpy as np

import water as H
from native import fbm
from relief import SEED, smooth


def way(pts, seed, wild=16.0, step=8.0):
    """Points of a drawing into a line that swings a little."""
    x, z = np.array([p[0] for p in pts], float), np.array([p[1] for p in pts], float)
    x, z = H.resample([x, z], step)
    ends = x[0], z[0], x[-1], z[-1]
    x, z = H.ease(x, 4), H.ease(z, 4)
    s = H.along(x, z)
    nx, nz = -np.gradient(z), np.gradient(x)
    l = np.hypot(nx, nz) + 1e-9
    fade = np.clip(np.minimum(s, s[-1] - s) / 60, 0, 1)
    off = wild * fade * (2 * fbm(s, np.full(len(s), seed * 31.7), SEED + 760, 210, 2) + 0.8 * fbm(s, np.full(len(s), seed * 17.1), SEED + 761, 75, 2))
    x, z = H.ease(x + nx / l * off, 1.2), H.ease(z + nz / l * off, 1.2)
    x[0], z[0], x[-1], z[-1] = ends
    return H.resample([x, z], step)


def falls(lv, s, seed, storey=8.0, gentle=0.22):
    """A steady slope into stretches that hardly fall and steps between them, none as high or as far apart as the next."""
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 4)
    k = lv / storey + 0.55 * fbm(s, np.full(len(s), seed * 9.3), SEED + 762, 260, 2)
    f = k - np.floor(k)
    bent = (np.floor(k) + gentle * f + (1 - gentle) * smooth(0.0, 0.16, f)) * storey - (k - lv / storey) * storey
    out = lv + (bent - lv) * smooth(0.015, 0.05, slope)
    return np.minimum.accumulate(out)


def turning(x, z, over=5):
    """How hard a line bends at every point, in radians over about eighty metres; to the right positive."""
    dx, dz = H.ease(np.gradient(x), over), H.ease(np.gradient(z), over)
    a = np.unwrap(np.arctan2(dz, dx))
    n = len(x)
    i = np.arange(n)
    return a[np.minimum(i + over, n - 1)] - a[np.maximum(i - over, 0)]


def widths(lv, s, middle, seed, room=None):
    """Half the width: slow where it is flat, narrow where it falls, 0.6 to 1.8 times the middle."""
    slope = H.ease(np.maximum(-np.gradient(lv, s), 0), 1.5)
    k = 0.75 + 0.75 * (1 - smooth(0.01, 0.07, slope)) - 0.25 * smooth(0.12, 0.5, slope) + 0.9 * fbm(s, np.full(len(s), seed * 5.9), SEED + 763, 130, 3)
    half = middle * np.clip(H.ease(k, 1.5), 0.6, 1.8)
    return half if room is None else np.minimum(half, np.maximum(room, middle * 0.6))
