"""The oak of Eastwood Vale that has grown across the river: python3 oak.py LONG [--look file]. She stands on one bank, x is the way over the water, and the road goes through between her legs and along her back to the other bank.
LONG: metres from bank to bank; the height of her back is that of the boards the land has there (client/src/render/frontline/near/eastwood.ts puts her on them), at y = 0."""
import json
import os
import struct
import sys

import numpy as np

from clay import Noise, block, cut, join, limb, look, packed
from sitters import OUT, V


# Where the middle of the road is beside her own middle line, as it comes to her and goes on: along her, aside. Read off the land (contRoads); only over the water does it run straight.
ROAD = ((-60, -37, -25, -13, 0, 10, 16, 22, 28, 38, 49, 60), (-11.6, -6.2, -3.7, -1.4, 0, -.6, -1.8, -3.5, -6.0, -11.2, -16.8, -21.0))
road = lambda x: np.interp(x, *ROAD).astype(np.float32)


def oak(long, seed=4):
    n, r = Noise(seed), np.random.default_rng(seed); foot = -long / 2 - 9.0; limbs = []; aside = float(road(foot - 2))
    def way(pts, rs, k, off=0.0): pts = [(x, y, z + off) for x, y, z in pts]; limbs.extend((a, b, ra, rb, k) for a, b, ra, rb in zip(pts[:-1], pts[1:], rs[:-1], rs[1:]))
    # Her legs: out of the ground on both sides of the road, closing over it, and up as one trunk that leans out over the water.
    way([(foot - 9, -7, -15), (foot - 5, 1, -11.5), (foot - 1, 11, -7), (foot + 1, 20, -2)], [6.5, 5.6, 5.6, 6.5], 4, aside); way([(foot + 7, -8, -14), (foot + 5, 2, -11), (foot + 3, 12, -6), (foot + 2, 20, -1)], [5, 4.6, 5, 6], 4, aside)
    way([(foot - 9, -7, 14), (foot - 5, 1, 11.5), (foot - 2, 11, 7.5), (foot + 1, 20, 2)], [6.5, 5.6, 5.4, 6.5], 4, aside); way([(foot + 8, -8, 14), (foot + 5, 2, 11), (foot + 3, 12, 7), (foot + 2, 20, 2)], [5, 4.4, 5, 6], 4, aside)
    way([(foot + 1, 18, 0), (foot + 4, 28, 1), (foot + 9, 40, 0), (foot + 12, 50, -2)], [9.5, 8.6, 7.4, 5.5], 5)
    # Her back: one limb that came down on the other side long ago and has taken root there. Two lie beside each other, with a hollow worn along between them.
    way([(foot - 2, -4.5, -5), (foot + 9, -2.6, -4.4), (-long * 0.2, -4.2, -4.0), (long * 0.15, -4.0, -4.3), (long / 2 + 4, -3.6, -5.2), (long / 2 + 16, -5.2, -10), (long / 2 + 26, -10, -15)], [5.2, 4.8, 4.6, 4.3, 4.4, 3.8, 2.0], 3)
    way([(foot - 2, -4.5, 5), (foot + 9, -2.6, 4.4), (-long * 0.2, -4.3, 4.2), (long * 0.15, -4.0, 4.0), (long / 2 + 4, -3.6, 5.0), (long / 2 + 15, -5.0, 10), (long / 2 + 25, -10, 16)], [5.2, 4.8, 4.5, 4.3, 4.4, 3.8, 2.0], 3)
    way([(foot + 6, 9, 9.5), (-long * 0.3, 2.5, 8.8), (-long * 0.05, 0.3, 7.2), (long * 0.25, 1.0, 7.9), (long / 2 + 6, -3, 11)], [3.4, 2.5, 1.9, 1.9, 2.6], 2); way([(foot + 5, 8, -9), (-long * 0.25, 1.6, -8.6), (long * 0.1, 0.5, -7.3), (long / 2 + 5, -3, -11)], [3.2, 2.2, 1.7, 2.4], 2)
    way([(long / 2 + 2, -3, 6), (long / 2 + 8, 8, 9), (long / 2 + 11, 19, 12), (long / 2 + 10, 28, 17)], [3.2, 2.6, 2.1, 1.2], 2)  # where it took root a second tree came up
    # Limbs and boughs; the longest goes out over the river above its own first try.
    tips = []
    for a, h, reach, up, thick in [(8, 27, 46, 10, 4.6), (-38, 33, 34, 18, 3.7), (52, 31, 33, 15, 3.8), (100, 36, 27, 17, 3.3), (150, 30, 30, 13, 3.8), (205, 34, 28, 19, 3.5), (-95, 38, 26, 15, 3.1), (20, 44, 27, 20, 3.2), (-60, 48, 20, 19, 2.6), (170, 47, 19, 21, 2.7), (90, 50, 15, 22, 2.4)]:
        t = np.radians(a); s = V(foot + 1 + 0.28 * max(h - 18, 0), h, 0); d = V(np.cos(t), 0, np.sin(t)); side = V(-np.sin(t), 0, np.cos(t)); q = [s, s + d * reach * .3 + V(0, up * .15, 0) + side * r.uniform(-3, 3), s + d * reach * .65 + V(0, up * .62, 0) + side * r.uniform(-5, 5), s + d * reach + V(0, up, 0) + side * r.uniform(-4, 4)]
        way(q, [thick, thick * .74, thick * .5, thick * .2], 2); tips.append([*q[3], 9.5]); tips.append([*(q[2] + V(0, 5, 0)), 9.0])
        for w in (-1, 1):
            b = [q[1], q[1] + d * reach * .28 + side * w * reach * .24 + V(0, up * .45, 0), q[1] + d * reach * .48 + side * w * reach * .46 + V(0, up * 1.0, 0)]; way(b, [thick * .55, thick * .38, thick * .14], 1.2); tips.append([*b[2], 8.6])
    tips += [[foot + 13, 58, -3, 10.5], [foot + 9, 62, 5, 9], [long / 2 + 10, 31, 17, 8], [long / 2 + 15, 27, 11, 7], [long / 2 + 7, 27, 15, 7.5], [long / 2 + 11, 23, 20, 7], [long / 2 + 12, 36, 14, 7.5], [foot - 2, 52, 4, 9]]

    def sdf(p):
        q = p + 1.3 * np.stack([n.at(p, 13, j) for j in range(3)], -1); d = np.full(p.shape[:-1], 60, np.float32)
        for a, b, ra, rb, k in limbs: d = join(d, limb(q, a, b, ra, rb), k)
        # What goes over her keeps its height: the back is worn flat where feet and wheels have been for a thousand years.
        beside = np.abs(p[..., 2] - road(p[..., 0])); deck = np.maximum(beside - 4.1, p[..., 1] * -1 + 0.25); free = np.maximum(deck, p[..., 1] - 8.5 - 2 * np.cos(beside * 0.3)); d = cut(d, np.maximum(free, np.abs(p[..., 0]) - long / 2 - 32), 0.8); d = join(d, np.maximum(np.maximum(beside - 4.3, np.abs(p[..., 1] + 1.22) - 1.15), np.abs(p[..., 0]) - long / 2 - 5), 0.8)
        rib = np.abs(n.at(p * V(.35, 1, 1), 3.4, 8)); up = np.abs(n.at(p * V(1, .3, 1), 3.2, 12)); w = np.clip((p[..., 1] - 8) / 8, 0, 1); f = np.where(p[..., 1] > 8, up * w + rib * (1 - w), rib)
        return d + 0.95 * np.clip(0.30 - f, 0, 1) / 0.30 * np.clip((beside - 3.8) / 1.2 + (p[..., 1] > 1.5), 0, 1) - 0.5 * n.fbm(p, 5, 2, 20)
    return sdf, tips, foot


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; long = float(args[0]); f, tips, foot = oak(long); step = 0.8; low = (foot - 34, -11, -44); v = block(f, low, (long / 2 + 36, 62, 44), step)
    if '--look' in sys.argv:
        import cv2
        cv2.imwrite(args[1], np.hstack([look(v, low, step, y, (480, 380), 150, aim=(0, 22, 0), pitch=-6, paint=(.42, .33, .26)) for y in (0, 60, 110)])[..., ::-1])
    else:
        b = packed(v); head = json.dumps(dict(n=[v.shape[2], v.shape[1], v.shape[0]], low=[float(a) for a in low], step=step)).encode(); open(os.path.join(OUT, 'oak.bin'), 'wb').write(struct.pack('<I', len(head)) + head + b); print('oak', v.shape, len(b)); print(json.dumps([[round(float(a), 1) for a in t] for t in tips]))
