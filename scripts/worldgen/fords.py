"""Where a road goes through a brook it goes through shallow water: above a fall and not over its lip, with a bed of stones that is wider than
the road. And roads somebody has asked to have laid elsewhere."""
import numpy as np

import roads as Road
import water as H
from relief import HALF

SHALLOW, STEEP = 0.17, 0.32
# Roads laid anew by hand: a point the old one goes through, the last point that stays, and how it goes on from there.
LAID = {'four passes in Skerrow': [((-3374.6, -2651.2), (-3343.8, -2633.6), [(-3349.5, -2636.0), (-3354.5, -2639.8), (-3359.0, -2644.6), (-3363.6, -2650.0), (-3369.0, -2654.6), (-3375.6, -2657.8), (-3383.4, -2659.4), (-3391.8, -2660.2),
                                    (-3400.0, -2661.2), (-3408.6, -2662.0), (-3417.4, -2662.2), (-3426.0, -2661.6), (-3434.4, -2660.2)])]}
# In finished countries only the crossings somebody has named are touched: where, and how far round.
NAMED = {'four passes in Skerrow': [(-3360, -2645, 26), (-3429, -2647, 16)], 'the gap at Highanvil': [(628, -1912, 24)]}

# Made before the rule about the dips beside a ford; they stay as they are.
BEFORE = ('four passes in Skerrow', 'the gap at Highanvil', 'amberveldt', 'jadewater')
# Made before fords were mended in a drawn country at all; their brooks and bridges have been looked at as they are.
AS_DRAWN = ('hollowdown', 'sallowfen', 'elderwood')


def nearest(line, x, z):
    """For every point: metres to a line, and its level and half width there."""
    ax, az, bx, bz = line['x'][:-1], line['z'][:-1], line['x'][1:], line['z'][1:]
    dx, dz = bx - ax, bz - az
    t = np.clip(((x[:, None] - ax) * dx + (z[:, None] - az) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1)
    d = np.hypot(x[:, None] - ax - t * dx, z[:, None] - az - t * dz)
    j = d.argmin(1)
    i, k = np.arange(len(x)), t[np.arange(len(x)), j]
    mix = lambda v: v[j] * (1 - k) + v[j + 1] * k
    return d[i, j], mix(np.asarray(line['level'], float)), mix(np.asarray(line['half'], float))


def off_the_lip(l, c, r):
    """How far the road has to give way so that it crosses eighteen metres above the fall it now goes over; None where there is none."""
    s = H.along(r['x'], r['z'])
    j = int(np.argmin(np.hypot(r['x'] - c['x'], r['z'] - c['z'])))
    near = np.flatnonzero((np.abs(s[:-1] - s[j]) < 15) & (np.abs(np.diff(s)) < 30))
    if not len(near):
        return None
    drop = r['level'][near] - r['level'][near + 1]
    if drop.max() < 0.7:
        return None
    lip = s[near[int(np.argmax(drop))]]
    to = lip - 13 if lip > 45 else min(lip + 30, s[-1] - 10)
    return float(np.interp(to, s, r['x'])) - c['x'], float(np.interp(to, s, r['z'])) - c['z']


def mend(h, roads, rivers, say, here=None, name=None):
    """Returns the ground and the roads. `here(x, z)`: whether a point lies in the country that is being made; without it only what is named."""
    out, changed = [], []
    spots = NAMED.get(name, [])
    wanted = lambda x, z: bool(here(x, z)) if here else any(np.hypot(x - a, z - b) < r for a, b, r in spots)
    brooks = [r for r in rivers if r['kind'] == 'river']
    for l in roads:
        n, was = len(l['x']), l
        for (px, pz), (qx, qz), more in LAID.get(name, []):
            if np.hypot(l['x'] - px, l['z'] - pz).min() < 1.5:
                k = int(np.argmin(np.hypot(l['x'] - qx, l['z'] - qz))) + 1
                x, z = np.r_[l['x'][:k], [p[0] for p in more]], np.r_[l['z'][:k], [p[1] for p in more]]
                lv = np.r_[l['level'][:k], H.ease(H.sample(h, np.array([p[0] for p in more]), np.array([p[1] for p in more]), 5.0).astype(float), 1.2)]
                # Beside the water it lies above the water, whatever has been dug there before.
                for b in brooks:
                    d, water, half = nearest(b, x[k:], z[k:])
                    lv[k:] = np.where((d < half + 14) & (d > half + 2), np.maximum(lv[k:], water + 0.75), lv[k:])
                end = min((o for o in roads if o is not l), key=lambda o: np.hypot(o['x'] - x[-1], o['z'] - z[-1]).min())
                lv[-1] = end['level'][int(np.argmin(np.hypot(end['x'] - x[-1], end['z'] - z[-1])))]
                l = dict(l, x=x, z=z, level=lv, half=np.r_[l['half'][:k], np.full(len(more), float(np.median(l['half'])))], flag=np.r_[np.asarray(l.get('flag', np.zeros(n)))[:k], np.zeros(len(more))].astype(np.uint8))
                n = len(x)
                say(f'  a road laid anew at {px:.0f}, {pz:.0f}')
        cross = [c for c in Road.crossings(l, brooks) if c['half'] <= Road.FORD and wanted(c['x'], c['z'])]
        if cross:
            l = dict(l, x=l['x'].copy(), z=l['z'].copy(), level=np.asarray(l['level'], float).copy(), half=np.asarray(l['half'], float).copy(), flag=np.asarray(l.get('flag', np.zeros(n)), np.uint8).copy())
            for c in cross:
                r = min(brooks, key=lambda r: nearest(r, np.array([c['x']]), np.array([c['z']]))[0][0])
                by = off_the_lip(l, c, r)
                s = H.along(l['x'], l['z'])
                at = s[c['i']] + c['t'] * (s[c['i'] + 1] - s[c['i']])
                if by:
                    far = np.hypot(*by)
                    k = np.cos(np.clip(np.abs(s - at) / max(45, 2.6 * far), 0, 1) * np.pi / 2) ** 2 * (np.minimum(s, s[-1] - s) > 1)
                    if (l['flag'] == 2).any():
                        # A bridge stands where it stands.
                        k = k * np.clip((np.min(np.abs(s[:, None] - s[l['flag'] == 2][None]), 1) - 14) / 20, 0, 1)
                    l['x'], l['z'] = l['x'] + by[0] * k, l['z'] + by[1] * k
                    new = H.ease(H.sample(h, l['x'], l['z'], 5.0).astype(float), 1.2)
                    l['level'] = np.where(k > 0.02, l['level'] + (new - l['level']) * np.minimum(1, 3 * k), l['level'])
                    say(f"  a ford moves {far:.0f} m off a fall at {c['x']:.0f}, {c['z']:.0f}")
                s = H.along(l['x'], l['z'])
                d, water, half = nearest(r, l['x'], l['z'])
                near = np.abs(s - at) < 42
                wet = near & (d < half + 2.2)
                i = int(np.argmin(np.where(near, d, 1e9)))
                wet[[i, min(i + 1, n - 1) if i + 1 < n and d[min(i + 1, n - 1)] < d[max(i - 1, 0)] else max(i - 1, 0)]] = True
                l['level'][wet] = water[wet] - SHALLOW
                if name not in BEFORE:
                    # No dip where an older ford has lain, just beside the water.
                    low = near & ~wet & (d < half + 9)
                    l['level'][low] = np.maximum(l['level'][low], water[low] - SHALLOW)
                l['flag'][near & (l['flag'] == 1)] = 0
                l['flag'][wet] = 1
                l['half'] = np.where(near, np.maximum(l['half'], H.ease(np.where(wet, 5.2, l['half']), 0.8)), l['half'])
                l['level'] = Road.limit(l['level'], s, STEEP, wet | ~near | (np.arange(n) == 0) | (np.arange(n) == n - 1), 600)
        if l is not was:
            changed.append((was, l))
        out.append(l)
    for was, l in changed:
        # The hill gives way where the road has moved to.
        moved = nearest(dict(was, half=was['half']), l['x'], l['z'])[0] > 1.5
        for run in np.split(np.arange(len(moved)), np.flatnonzero(np.diff(moved.astype(int))) + 1):
            if moved[run[0]] and len(run) > 1:
                part = {q: l[q][run] for q in ('x', 'z', 'level', 'half')}
                h = dig(h, part, brooks)
    return h, out


def dig(h, part, brooks):
    """The same cut as a new road gets, on the piece of the map that needs it."""
    c, r = [slice(max(0, int((v.min() - 40 + HALF) / 5)), int((v.max() + 40 + HALF) / 5) + 2) for v in (part['x'], part['z'])]
    xs, zs = np.meshgrid(np.arange(c.start, c.stop) * 5.0 - HALF, np.arange(r.start, r.stop) * 5.0 - HALF)
    if len(part['x']) < 2:
        return h
    d, level, half = nearest(part, xs.ravel(), zs.ravel())
    free = np.full(d.shape, 1e3)
    for b in brooks:
        if b['x'].max() > xs.min() - 9 and b['x'].min() < xs.max() + 9 and b['z'].max() > zs.min() - 9 and b['z'].min() < zs.max() + 9:
            e, _l, w = nearest(b, xs.ravel(), zs.ravel())
            free = np.minimum(free, e - w)
    ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / np.maximum(b - a, 1e-6), 0, 1))
    was = h[r, c].ravel()
    k = (1 - ease(half + 1.2, half + 2.5 + np.minimum(2.6 * np.abs(was - level), 13.5), d)) * ease(0, 5, free)
    h = h.copy()
    h[r, c] = (was + (level - was) * k).reshape(xs.shape).astype(np.float32)
    return h
