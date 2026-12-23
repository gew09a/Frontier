"""Pictures of the land for whoever has to judge it."""
import cv2
import numpy as np


def shade(h, cell, sun=(-0.6, -0.6, 0.75), exaggerate=1.6):
    gz, gx = np.gradient(h.astype(np.float32), cell)
    gx, gz = gx * exaggerate, gz * exaggerate
    l = np.sqrt(gx * gx + gz * gz + 1)
    s = np.array(sun) / np.linalg.norm(sun)
    return np.clip((-gx * s[0] - gz * s[1] + s[2]) / l, 0, 1)


RAMP = [(-60, (110, 70, 30)), (-12, (160, 115, 60)), (-0.5, (190, 160, 105)), (0.5, (150, 205, 215)), (8, (130, 190, 160)), (40, (110, 175, 130)), (110, (120, 190, 190)), (220, (100, 150, 190)), (340, (110, 130, 160)), (460, (170, 175, 185)), (560, (250, 250, 250)), (700, (255, 255, 255))]


def tint(h):
    ks = [k for k, _ in RAMP]
    return np.stack([np.interp(h, ks, [c[q] for _, c in RAMP]) for q in range(3)], -1)


def relief(h, cell, path, size=1400, box=None, water=None):
    if box:
        n = h.shape[0]
        a = [int(round((v + 5120) / cell)) for v in box]
        a = [max(0, min(n - 1, v)) for v in a]
        h = h[a[1]:a[3] + 1, a[0]:a[2] + 1]
        water = water[a[1]:a[3] + 1, a[0]:a[2] + 1] if water is not None else None
    im = tint(h) * (0.35 + 0.75 * shade(h, cell))[..., None]
    if water is not None:
        im[water > 0] = im[water > 0] * 0.35 + np.array((190, 120, 40)) * 0.65
    im = np.clip(im, 0, 255).astype(np.uint8)
    k = size / max(im.shape[:2])
    cv2.imwrite(path, cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC))


def field(a, path, size=900, lo=None, hi=None, cmap=cv2.COLORMAP_VIRIDIS):
    lo, hi = np.min(a) if lo is None else lo, np.max(a) if hi is None else hi
    im = cv2.applyColorMap((np.clip((a - lo) / (hi - lo + 1e-9), 0, 1) * 255).astype(np.uint8), cmap)
    cv2.imwrite(path, cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA))
