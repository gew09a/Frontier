"""Where people settled, where things went wrong, and what is worth a name. The land chooses; places.py only wishes."""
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
        gz, gx = np.gradient(h, 10.0)
        self.slope = np.hypot(gx, gz)

    def uneven(self, r):
        s = max(1.0, r / 10 * 0.62) * 10
        m = blur(self.h, s, 10)
        return np.sqrt(np.maximum(blur(self.h * self.h, s, 10) - m * m, 0)), m

    def room(self, r):
        """Cells where a place of this size has dry ground under it."""
        ok = (self.under == 0) & (self.coast > r * 0.9 + 12) & (self.d - self.half > min(r * 0.62, 70) + 5)
        return ok

    def away(self, gap):
        return self.clear > gap

    def find(self, region, r, gap, score, wish=None, within=420.0):
        rough, mean = self.uneven(r)
        ok = self.room(r) & self.away(gap) & (self.region == P.REGIONS.index(region) + 1) & (mean > self.level + 1.2 * (self.d < 60 + r))
        # The whole place lies in its region, not only its middle.
        s = score - rough * (30.0 / (r + 12)) * 1.6
        if wish:
            far = np.hypot(self.xs - wish[0], self.zs - wish[1])
            for reach in (within, within * 2, 1e9):
                o = ok & (far < reach)
                if o.any():
                    break
            s = s - far / 130
        else:
            o = ok
        if not o.any():
            return None
        i = int(np.argmax(np.where(o, s, -1e9)))
        return float(self.xs.flat[i]), float(self.zs.flat[i])

    def take(self, **site):
        self.taken.append(site)
        self.clear = np.minimum(self.clear, np.hypot(self.xs - site['x'], self.zs - site['z']) - site['r'] * 0.5)
        return site


def level(h, site, cell):
    """The ground under a place: a leaning plane with a little of the old unevenness, running out raggedly."""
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
    out = h.copy()
    out[win] = old + (plane + 0.10 * np.clip(old - plane, -8, 8) - old) * w
    site['y'] = float(c)
    return out


def hash_of(s):
    v = 2166136261
    for ch in s:
        v = ((v ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return v
