"""Hills that look like something, because a name says so. Each is laid down last, on finished ground, and can be walked up from one side."""
import cv2
import numpy as np

from forms import gentle
from relief import blur, smooth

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


# Nine white peaks and a gap: where one stands before them, how far off they are, from which side to which (degrees, 0 is north, 90 east), and the slot that is empty.
TEETH = (1285.0, -4195.0, 158.0, -62.0, 64.0, 6)


def gum(w, h):
    """The ground before and under the teeth: the plain runs on to where they stand, and right behind them it breaks off down to the ice at the sea."""
    x0, z0, far, a, b, _gap = TEETH
    dx, dz = w.xs - x0 + 12 * w.noise(116, 80, 2), w.zs - z0 + 12 * w.noise(117, 80, 2)
    turn, away = np.arctan2(dx, -dz), np.hypot(dx, dz)
    beyond = np.maximum(np.abs(turn - np.radians(0.5 * (a + b))) - np.radians(0.5 * (b - a)), 0)
    out = np.maximum(away * (1 + 0.16 * w.noise(115, 60, 3)) - far - 40, 0)
    level = 196 + np.where(dx < 0, 0.14, 0.03) * dx + 3 * w.noise(114, 80, 3)
    held = np.clip(h, level - 2.2 * out, level + 2.2 * out)
    return (h + (held - h) * smooth(20, 70, away) * (1 - smooth(0.15, 0.6, beyond))).astype(np.float32)


def teeth(w, h):
    """The King's Teeth: a jaw of horns of ice and rock in a bow round the plain. Between them it is too steep, but one is missing, and there one walks through."""
    x0, z0, far, a, b, gap = TEETH
    out = h.copy()
    for k, s in enumerate(np.radians(np.linspace(a, b, 10))):
        if k == gap:
            continue
        d1, d2, d3 = (((k * 37 + q * 53) % 17) / 16 for q in (1, 2, 3))
        r, high = 17 + 6 * d1, (46 + 34 * np.sin(np.pi * (k + 0.7) / 10.4)) * (0.80 + 0.36 * d2)
        x, z = x0 + (far + 16 * (d3 - 0.5)) * np.sin(s), z0 - (far + 16 * (d3 - 0.5)) * np.cos(s)
        u, v = (w.xs - x) * np.cos(s) + (w.zs - z) * np.sin(s), (w.xs - x) * np.sin(s) - (w.zs - z) * np.cos(s)
        # Narrow along the jaw, deep across it, the point bent inwards; edges and flutes, nowhere a cone.
        t = np.zeros(w.shape, np.float32)
        for _ in range(3):
            lean = 9 * t ** 1.5 * (1 if d3 > 0.4 else -0.4)
            t = np.clip(1 - np.hypot(u / r, (v + 5 + lean) / (1.35 * r)) * (1 + 0.55 * w.noise(118 + k, 27, 3)), 0, 1)
        out = np.maximum(out, h + high * t ** 0.86)
    return out.astype(np.float32)


# Flat as a board, and laid for nobody: a point on it, how high its foot is taken to be, and how high the board lies.
TABLE = (4000.0, 2180.0, 146.0, 174.0)


def table(w, h):
    """The King's Table: what was a dome behind its cliffs is a plain up to the edge, and the cliffs gain by it."""
    x, z, foot, high = TABLE
    _n, lab = cv2.connectedComponents(((h > foot) & (np.hypot(w.xs - x, w.zs - z) < 420)).astype(np.uint8), connectivity=4)
    on = lab == lab[int(round((z - w.z0) / 5)), int(round((x - w.x0) / 5))]
    far = cv2.distanceTransform(on.astype(np.uint8), cv2.DIST_L2, 5) * 5
    board = high + 0.012 * (w.xs - x) + 3 * w.noise(119, 130, 3)
    return (h + (board - h) * smooth(4, 26, far)).astype(np.float32)
