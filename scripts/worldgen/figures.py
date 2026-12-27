"""Hills that look like something, because a name says so. Each is laid down last, on finished ground, and can be walked up from one side."""
import numpy as np

import water as H

from relief import smooth

# Name of the place on it, where its middle lies, and where it looks to (degrees, 90 is east).
LION = ('amberveldt_landmark_2', 1600.0, 1330.0, 104.0)


def bump(u, v, u0, v0, a, b, high, flat=0.0):
    """A rounded back: `a` long and `b` wide to either side, its sides steeper than its top."""
    d = np.hypot((u - u0) / a, (v - v0) / b)
    return high * np.clip(1 - np.maximum(d - flat, 0) / (1 - flat), 0, 1) ** 0.62


def on_back():
    """Where one stands on it: in the hollow behind the shoulders."""
    id_, x, z, yaw = LION
    return id_, (x - 14 * float(np.sin(np.radians(yaw))), z - 14 * float(np.cos(np.radians(yaw))))


def lion(w, floor):
    """A lion asleep, chin on its paws: from behind one walks up over the rump on to the back; its flanks and its face are rock."""
    _id, x, z, yaw = LION
    a = np.radians(yaw)
    dx, dz = w.xs - x + 9 * w.noise(110, 60, 2), w.zs - z + 9 * w.noise(111, 60, 2)
    u, v = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    # The spine: up over the rump, a little hollow behind the shoulders, the mane highest, then down over the brow.
    spine = np.interp(u, [-150, -84, -40, 10, 40, 64, 84, 98], [0, 23, 27, 21.5, 36, 33, 19, 0])
    wide = np.interp(u, [-150, -84, -40, 10, 44, 66, 84, 96], [40, 38, 36, 31, 38, 32, 22, 10])
    body = spine * np.clip(1 - np.maximum(np.abs(v) - 0.55 * wide, 0) / (0.45 * wide), 0, 1) ** 0.7
    muzzle = bump(u, v, 88, 0, 27, 15, 15.5, 0.45)
    paws = np.maximum(bump(u, v, 104, 17, 42, 10, 8, 0.4), bump(u, v, 102, -19, 42, 10, 8, 0.4))
    # Haunches at the sides, so that it lies and does not stand.
    haunch = np.maximum(bump(u, v, -62, 34, 34, 21, 17, 0.4), bump(u, v, -62, -34, 34, 21, 17, 0.4))
    high = np.maximum.reduce([body, muzzle, paws, haunch])
    # It lies on level ground, whatever the slope does round it.
    under = smooth(0, 1.5, high)
    lie = np.interp(u, [-170, 130], [float(np.median(floor[(np.abs(u + 150) < 12) & (np.abs(v) < 30)])), float(np.median(floor[(np.abs(u - 130) < 12) & (np.abs(v) < 30)]))])
    return floor + (lie - floor) * under * smooth(0, 4, high) + high + 1.2 * w.noise(112, 18, 2) * smooth(2, 8, high)


def leap(w, h, r, beside):
    """A river that comes down in one leap needs a cliff to leap from: a horseshoe, open downstream, and on both sides a slope to go round by."""
    j, x, z = r['leap'], r['x'], r['z']
    a = np.arctan2(x[j + 4] - x[j - 4], z[j + 4] - z[j - 4])
    dx, dz = w.xs - 0.5 * (x[j] + x[j + 1]), w.zs - 0.5 * (z[j] + z[j + 1])
    u, v = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    lip = 52 * (1 - np.exp(-(v / 70) ** 2)) + 16 * w.noise(113, 45, 3) * smooth(6, 30, np.abs(v))
    here = (1 - smooth(110, 200, np.abs(v + 40 * w.noise(114, 90, 2)))) * (1 - smooth(70, 180, -u)) * (1 - smooth(90, 230, u)) * smooth(0, 4, beside)
    top = np.maximum(h, float(r['level'][j]) + 1.4 + 0.07 * beside)
    foot = np.minimum(h, float(r['level'][j + 1]) + 1.2 + 0.07 * beside + 0.25 * np.maximum(beside - 50, 0))
    t = smooth(-4, 5, u - lip)
    return (h + (top + (foot - top) * t - h) * here).astype(np.float32)
