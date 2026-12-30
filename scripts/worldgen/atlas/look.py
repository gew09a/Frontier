"""What the map of a zone and the map of the continent have in common: the colours of water and haze, and where the light comes from."""
import cv2, numpy as np

SHOAL, SHELF, DEEP, HAZE = (104, 146, 140), (52, 92, 104), (31, 57, 70), (27, 38, 45)
rgb = lambda s: [int(s[i:i + 2], 16) for i in (1, 3, 5)]
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)


def soft(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, k):
    k = k[..., None] if np.ndim(k) == 2 else k
    return (a + (b - a) * k).astype(np.float32)


def grain(n, size, seed, m=None):
    """Soft noise of about -1 to 1, `size` px from one hill to the next."""
    rng, m, out = np.random.default_rng(seed), m or n, 0
    for o, k in ((1, 1.), (2.1, .5), (4.3, .25)):
        q = (max(2, int(n * o / size) + 3), max(2, int(m * o / size) + 3))
        out = out + k * cv2.resize(rng.standard_normal(q).astype(np.float32), (m, n), interpolation=cv2.INTER_CUBIC)
    return out / 1.3


def relief(h, step, ex=1.):
    """1 on level ground, more where it turns to the light: from the upper left, as every map has it."""
    gy, gx = np.gradient(h, step)
    gx, gy = gx * ex, gy * ex
    return (gx * .5 + gy * .5 + .72) / np.sqrt(1 + gx * gx + gy * gy) / .72
