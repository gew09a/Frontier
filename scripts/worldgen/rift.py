"""The Riven: a table that has broken. The places are its plates, each at a height and an angle of its own; between them the ground
goes down instead of up. Bridges of rock join the plates, and on the bottom of the cracks one can walk as well."""
import cv2
import numpy as np

import sketch as S
from native import cells, fbm, flood
from relief import SEED, blur, smooth

LEAN, STEP = 0.055, 17.0  # how much a plate leans, and how far one may lie over the next


def tables(w, pts, a, ground, roll):
    """How high the ground lies: every plate for itself."""
    out = np.zeros(w.shape, np.float32)
    calm = w.at(blur(ground, 110, 5.0), [p['x'] for p in pts], [p['z'] for p in pts])
    for i, p in enumerate(pts):
        m = a == i
        if m.any():
            turn = 6.2832 * roll(p['x'], p['z'], 21)
            up = STEP * (2 * roll(p['x'], p['z'], 22) - 1)
            out[m] = calm[i] + up + LEAN * ((w.xs[m] - p['x']) * np.cos(turn) + (w.zs[m] - p['z']) * np.sin(turn))
    return out


def slabs(w, floor, edge, sites, links):
    """No plate is a table top: it lies in slabs, with low scarps between them that break off after a few dozen metres, and swells."""
    free = smooth(-6, -22, edge) * smooth(60, 160, w.inside)
    for q in sites:
        free = free * smooth(q['r'] + 6, q['r'] + 34, np.hypot(w.xs - q['x'], w.zs - q['z']))
    ways = np.ones(w.shape, np.float32)
    for l in links:
        win, d, (hw,) = w.path(l['x'], l['z'], [l['half']], 60)
        ways[win] = np.minimum(ways[win], smooth(2, 16, d - hw))
    # Beds that dip to the north-west: a back one walks up slowly, a scarp as high as a house, the next back.
    k = 0.0098 * (0.8 * w.xs + 0.6 * w.zs) + 1.5 * w.noise(103, 210, 4)
    f = k - np.floor(k)
    step = np.floor(k) + smooth(0.455, 0.545, f) - k
    broken = smooth(-0.16, -0.04, w.noise(104, 105, 3))
    return floor + free * (0.35 + 0.65 * ways) * (8.5 * step * broken * ways + 1.5 * w.noise(105, 85, 3) + 0.7 * w.noise(106, 24, 2))


def cracks(w, floor, inland, hang, still, links, coast, say):
    """From the edge of every plate down to the bottom of the crack, and out again beside a bridge."""
    lower = -blur(cv2.dilate(-floor, np.ones((25, 25), np.uint8)), 30, 5.0)
    deep = 38 + 46 * np.clip(0.5 + 1.2 * w.noise(90, 420, 2), 0, 1)
    # Towards the sea the cracks run out as firths of dry land, not under water.
    bottom = np.maximum(lower - deep, 3.0 + 1.5 * w.noise(91, 90, 2) + 0.04 * np.maximum(coast, 0))
    ragged = np.maximum(inland * (1 + 0.8 * w.noise(92, 44, 3)) + 5 * w.noise(93, 22, 2), 0.5 * inland)
    drop = ragged * 1.25 * hang
    # Two or three beds of harder rock stand out of the wall as ledges.
    storey = 17 * (1 + 0.3 * w.noise(94, 300, 2))
    k = drop / storey
    f = k - np.floor(k)
    drop = drop + ((np.floor(k) + smooth(0.0, 0.62, f)) * storey - drop) * 0.8 * smooth(-0.1, 0.1, w.noise(95, 90, 3)) * smooth(4, 12, drop)
    wall = floor - drop
    away = cv2.distanceTransform((wall > bottom).astype(np.uint8) * 0 + (wall <= bottom).astype(np.uint8), cv2.DIST_L2, 5) * 5
    scree = 0.42 * np.maximum(11 * np.clip(0.6 + 1.5 * w.noise(96, 40, 3), 0, 1.3) - away, 0)
    low = bottom + scree + 0.9 * w.noise(97, 34, 3)
    h = np.where(inland > 0, np.maximum(wall, low), floor)
    # What the crack has left standing.
    d, _e, dice, _x, _z = cells(*np.broadcast_arrays(w.xs + 11 * w.noise(98, 30, 3), w.zs + 11 * w.noise(99, 30, 3)), SEED + 797, 62, 0.8)
    d = d * (1 + 0.55 * w.noise(87, 17, 2) + 0.35 * w.noise(86, 40, 2))
    r = 7 + 9 * ((dice * 7.7) % 1)
    stack = (dice < 0.34) & (inland > r + 9)
    h = np.where(stack, np.maximum(h, low + (0.45 + 0.65 * ((dice * 31.3) % 1)) * (floor - low) * np.clip(1.25 - (d / r) ** 3, 0, 1)), h)
    h = np.where(still, floor, h).astype(np.float32)
    return pools(w, ways_out(w, h, floor, inland, links, say), inland, still, say)


def pools(w, h, inland, still, say):
    """What has gathered at the bottom of the cracks: each in the deepest hollow near where the drawing has it, as high as the hollow holds it."""
    out = []
    for name, x, z, _r, _lv, _kind in S.DEEPS:
        if w.at(w.w, [x], [z])[0] < 0.9:
            continue
        free = (inland > 4) & ~still & (np.hypot(w.xs - x, w.zs - z) < 420)
        for _n, _l, m in out:
            free &= cv2.dilate(m.astype(np.uint8), np.ones((41, 41), np.uint8)) == 0
        # Deep and wide: the middle of the broadest bottom that lies low.
        wide = blur(np.where(free & (inland > 14), 0, 1).astype(np.float32), 20, 5.0)
        i = int(np.argmin(np.where(free, h + 160 * wide + 0.05 * np.hypot(w.xs - x, w.zs - z), 1e9)))
        best = None
        for up in np.arange(1.2, 14, 0.4):
            level = float(h.flat[i]) + up
            _k, lab = cv2.connectedComponents(((h < level) & (inland > 0) & ~still).astype(np.uint8), connectivity=4)
            m = lab == lab.flat[i]
            if m.sum() * 25 > 7500:
                break
            best = level, m
        if best is None or best[1].sum() * 25 < 2600:
            # No hollow holds enough: it has eaten one into the bottom for itself.
            d = np.hypot(w.xs - w.xs.flat[i], w.zs - w.zs.flat[i]) * (1 + 0.9 * w.noise(107, 60, 3))
            _k, lab = cv2.connectedComponents((free & (inland > 9) & (d < 58) & (h < h.flat[i] + 9)).astype(np.uint8), connectivity=4)
            m = lab == lab.flat[i]
            ring = (cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & ~m
            best = float(np.percentile(h[ring], 12)) - 0.3, m
        level, m = best
        inside = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5) * 5
        h = np.where(m, np.minimum(h, level - 0.3 - 2.8 * smooth(4, 16, inside)), h).astype(np.float32)
        say(f'  {name}: {int(m.sum()) * 25} m2 at {level:.0f} m')
        out.append((name, round(level, 2), m))
    return h, out


def inner(wall, bottom):
    """Metres from the foot of the wall, on the bottom."""
    return cv2.distanceTransform((wall <= bottom).astype(np.uint8), cv2.DIST_L2, 5) * 5


def fill(w, h, inland):
    """Holes too small for a way of their own are full of rubble."""
    for _round in range(3):
        gz, gx = np.gradient(h, 5.0)
        n, lab, stat, _c = cv2.connectedComponentsWithStats((np.hypot(gx, gz) <= 0.62).astype(np.uint8), connectivity=4)
        main = 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
        small = np.isin(lab, [i for i in range(1, n) if i != main and stat[i, cv2.CC_STAT_AREA] < 90]) & (inland > 0) & (w.w > 0.3)
        if not small.any():
            break
        near = cv2.dilate(small.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        full, _r, _o = flood(h, ~near, 0.05, 0)
        h = np.where(near & (h > 0.5), np.maximum(h, full), h).astype(np.float32)
    return h


def ways_out(w, h, floor, inland, links, say):
    """Whoever jumps down finds a way up: beside a bridge the crack is full of what has fallen in, a slope one can climb."""
    made = 0
    for _round in range(6):
        gz, gx = np.gradient(h, 5.0)
        walk = ((np.hypot(gx, gz) <= 0.8) & (w.w > 0)).astype(np.uint8)
        n, lab, stat, _c = cv2.connectedComponentsWithStats(walk, connectivity=4)
        main = 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
        lost = [i for i in range(1, n) if i != main and stat[i, cv2.CC_STAT_AREA] >= 9]
        lost = [i for i in lost if np.median(inland[lab == i]) > 4]
        if not lost:
            break
        done = 0
        for i in sorted(lost, key=lambda i: -stat[i, cv2.CC_STAT_AREA]):
            z, x = np.nonzero(lab == i)
            X, Z = w.xs[0, x], w.zs[z, 0]
            best = None
            for l in links:
                j = np.argmin((X - l['at'][0]) ** 2 + (Z - l['at'][1]) ** 2)
                far = float(np.hypot(X[j] - l['at'][0], Z[j] - l['at'][1]))
                if best is None or far < best[0]:
                    best = far, l, (X[j], Z[j])
            if best is None or best[0] > 330:
                continue
            far, l, (tx, tz) = best
            win, d, (hw,), side = w.path(l['x'], l['z'], [l['half']], 330, True)
            q = int(np.clip((tz - w.z0) / 5, 0, w.shape[0] - 1)) - win[0].start, int(np.clip((tx - w.x0) / 5, 0, w.shape[1] - 1)) - win[1].start
            if not (0 <= q[0] < d.shape[0] and 0 <= q[1] < d.shape[1]):
                continue
            near = np.argmin((l['x'] - l['at'][0]) ** 2 + (l['z'] - l['at'][1]) ** 2)
            top = float(w.at(floor, [l['x'][near]], [l['z'][near]])[0])
            out = np.maximum(d - hw, 0)
            slope = top - 0.34 * out + 0.8 * w.noise(89, 26, 2)[win]
            same = (side == side[q]) & (inland[win] > 0) & (np.hypot(w.xs[win] - l['at'][0], w.zs[win] - l['at'][1]) < 330)
            h[win] = np.where(same & (slope < floor[win] + 1), np.maximum(h[win], np.minimum(slope, floor[win])), h[win])
            done += 1
        made += done
        if not done:
            break
    say(f'{made} ways out of the cracks')
    return fill(w, h, inland)
