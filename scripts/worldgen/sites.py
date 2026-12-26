"""Where people settled, where things went wrong, and what is worth a name. The land chooses; places.py only wishes."""
import cv2
import numpy as np

import places as P
from native import fbm
from relief import HALF, SEED, blur, grid, resize, smooth
from water import sample


class Ground:
    """What a place has to know about the land, on the 10 m grid."""

    def __init__(self, h, region, d_river, half, level, under, coast, soft_magic=None):
        self.h, self.region, self.d, self.half, self.level, self.under, self.coast = h, region, d_river, half, level, under, coast
        self.xs, self.zs = grid(h.shape[0])
        self.taken = []
        self.clear = np.full(h.shape, 1e9, np.float32)  # metres to the nearest place, counted from half way out of it
        self.memo = {}
        self.foot = np.ones(h.shape, bool)
        gz, gx = np.gradient(h, 10.0)
        self.slope = np.hypot(gx, gz)

    def window(self, region):
        """Only the rectangle the region lies in, and only what is well inside its border."""
        if region not in self.memo:
            i = P.REGIONS.index(region) + 1
            mine = (self.region == i).astype(np.uint8)
            deep = cv2.erode(mine, np.ones((7, 7), np.uint8)) > 0
            r, c = np.flatnonzero(deep.any(1)), np.flatnonzero(deep.any(0))
            self.memo[region] = np.s_[r[0]:r[-1] + 1, c[0]:c[-1] + 1], deep[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
        return self.memo[region]

    def find(self, region, r, gap, score, wish=None, within=420.0, flat=1.0):
        win, deep = self.window(region)
        h, d, half = self.h[win], self.d[win], self.half[win]
        s = max(1.0, r / 10 * 0.62) * 10
        mean = blur(h, s, 10)
        rough = np.sqrt(np.maximum(blur(h * h, s, 10) - mean * mean, 0))
        ok = deep & self.foot[win] & (self.under[win] == 0) & (self.coast[win] > r * 0.9 + 12) & (d - half > min(r * 0.62, 70) + 5) & (self.clear[win] > gap) & (mean > self.level[win] + 1.2 * (d < 60 + r))
        s = score[win] - rough * (30.0 / (r + 12)) * 1.6 * flat
        xs, zs = self.xs[win], self.zs[win]
        o = ok
        if wish:
            far = np.hypot(xs - wish[0], zs - wish[1])
            for reach in (within, within * 2, 1e9):
                o = ok & (far < reach)
                if o.any():
                    break
            s = s - far / 130
        if not o.any():
            return None
        i = int(np.argmax(np.where(o, s, -1e9)))
        return float(xs.flat[i]), float(zs.flat[i])

    def still_good(self, q, region):
        return self.region[q] == P.REGIONS.index(region) + 1 and self.under[q] == 0 and self.d[q] > self.half[q] + 5 and self.coast[q] > 5 and self.foot[q]

    def take(self, **site):
        self.taken.append(site)
        self.clear = np.minimum(self.clear, np.hypot(self.xs - site['x'], self.zs - site['z']) - site['r'] * 0.5)
        return site


def level(h, site, cell):
    """The ground under a place: a leaning plane with a little of the old unevenness, running out raggedly. Changes `h`."""
    n = h.shape[0]
    r = site['r']
    far = r * 2.4 + 45
    c0, c1 = [int(np.clip(np.floor((site[a] - far + HALF) / cell), 0, n - 1)) for a in 'xz'], [int(np.clip(np.ceil((site[a] + far + HALF) / cell), 0, n - 1)) for a in 'xz']
    win = np.s_[c0[1]:c1[1] + 1, c0[0]:c1[0] + 1]
    xs, zs = np.meshgrid(np.arange(c0[0], c1[0] + 1) * cell - HALF, np.arange(c0[1], c1[1] + 1) * cell - HALF)
    old, dx, dz = h[win], xs - site['x'], zs - site['z']
    d = np.hypot(dx, dz)
    m = d < r * 1.05
    A = np.stack([dx[m], dz[m], np.ones(m.sum())], 1)
    (a, b, c), *_ = np.linalg.lstsq(A, old[m], rcond=None)
    k = min(1.0, 0.07 / (np.hypot(a, b) + 1e-9))
    c = max(c, site.get('least', -1e9))
    plane = c + k * (a * dx + b * dz)
    # Longer than wide and frayed at the edge: nobody levels a disc.
    seed = abs(hash_of(site['id']))
    turn = seed % 628 / 100
    u, v = dx * np.cos(turn) + dz * np.sin(turn), dz * np.cos(turn) - dx * np.sin(turn)
    rr = np.hypot(u / 1.22, v) / r * (1 + 0.55 * fbm(xs, zs, SEED + seed % 9999, r * 1.6 + 22, 3))
    rr = np.minimum(rr, d / r * 1.0) if r < 30 else np.minimum(rr, d / (r * 0.98))
    w = 1 - smooth(1.0, 1.0 + max(0.75, 34 / r), rr)
    h[win] = old + (plane + 0.10 * np.clip(old - plane, -8, 8) - old) * w
    site['y'] = float(c)
    return h



def nestle(h, site, cell):
    """The same for countries made for playing: no scarp round the place. Beyond its frayed edge the ground may leave the plane as fast as a meadow rises, and only further out as fast as rock."""
    n, r = h.shape[0], site['r']
    far = r * 1.6 + 90
    c0, c1 = [int(np.clip(np.floor((site[a] - far + HALF) / cell), 0, n - 1)) for a in 'xz'], [int(np.clip(np.ceil((site[a] + far + HALF) / cell), 0, n - 1)) for a in 'xz']
    win = np.s_[c0[1]:c1[1] + 1, c0[0]:c1[0] + 1]
    xs, zs = np.meshgrid(np.arange(c0[0], c1[0] + 1) * cell - HALF, np.arange(c0[1], c1[1] + 1) * cell - HALF)
    old, dx, dz = h[win], xs - site['x'], zs - site['z']
    d = np.hypot(dx, dz)
    m = d < r * 1.05
    A = np.stack([dx[m], dz[m], np.ones(m.sum())], 1)
    (a, b, c), *_ = np.linalg.lstsq(A, old[m], rcond=None)
    k = min(1.0, 0.09 / (np.hypot(a, b) + 1e-9))
    c = max(c, site.get('least', -1e9))
    plane = c + k * (a * dx + b * dz)
    seed = abs(hash_of(site['id']))
    turn = seed % 628 / 100
    u, v = dx * np.cos(turn) + dz * np.sin(turn), dz * np.cos(turn) - dx * np.sin(turn)
    wob = fbm(xs, zs, SEED + seed % 9999, r * 1.6 + 22, 3)
    out = np.minimum(np.hypot(u / 1.3, v) * (1 + 0.6 * wob) - r, d - 0.86 * r)
    lean = 0.27 + 0.14 * fbm(xs, zs, SEED + 77 + seed % 9999, 60, 2)
    room = np.maximum(out, 0) * lean + 2.6 * np.maximum(out - 34 - 22 * wob, 0)
    leave = 0.12 * np.clip(old - plane, -8, 8)
    h[win] = np.clip(old, plane + leave - room, plane + leave + room) if site.get('least') is None else np.maximum(np.clip(old, plane + leave - room, plane + leave + room), np.where(out < 0, plane, -1e9))
    site['y'] = float(c)
    return h


def hash_of(s):
    v = 2166136261
    for ch in s:
        v = ((v ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return v
