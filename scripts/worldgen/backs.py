"""The backs of hills are grazing, not scenery: whoever stands below finds a combe to walk up, and on a wide one a second to go down again."""
import cv2
import numpy as np

import beds as B
import water as H
from native import claim

CELL = 5.0
LEAST = 520        # cells: a back smaller than this stays rock
GRADE = 0.36
DIRS = [(np.sin(a), np.cos(a)) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)]


def slope(h):
    gz, gx = np.gradient(h, CELL)
    return np.hypot(gx, gz)


def search(w, h, still, px, pz, there, most=210):
    """Ramps from the points into the cells of `there`, the cheapest first: (cost, x0, z0, x1, z1)."""
    found = []
    if not len(px):
        return found
    for ux, uz in DIRS:
        for long in range(50, most + 1, 20):
            qx, qz = px + ux * long, pz + uz * long
            ok = (qx > w.xs[0, 0]) & (qx < w.xs[0, -1]) & (qz > w.zs[0, 0]) & (qz < w.zs[-1, 0])
            ok &= w.at(there.astype(np.float32), qx, qz) > 0.9
            y0, y1 = w.at(h, px, pz), w.at(h, qx, qz)
            ok &= np.abs(y1 - y0) < GRADE * long
            if not ok.any():
                continue
            i = np.flatnonzero(ok)
            t = np.linspace(0, 1, 15)[:, None]
            X, Z = px[i][None] + t * ux * long, pz[i][None] + t * uz * long
            ground = w.at(h, X.ravel(), Z.ravel()).reshape(X.shape)
            wet = w.at(still.astype(np.float32), X.ravel(), Z.ravel()).reshape(X.shape).max(0) > 0
            off = ground - (y0[i][None] + t * (y1[i] - y0[i])[None])
            # To bank up looks made by hand, to cut looks made by rain.
            cost = np.maximum(off, 0).mean(0) + 2.2 * np.maximum(-off, 0).mean(0) + 0.03 * long + 1e3 * wet
            found += [(float(v), float(px[j]), float(pz[j]), float(qx[j]), float(qz[j])) for v, j in zip(cost, i)]
    return sorted(found)


def points(w, cells, most):
    r, c = np.nonzero(cells)
    pick = np.linspace(0, len(r) - 1, min(len(r), most)).astype(int)
    return w.xs[0, c[pick]].astype(float), w.zs[r[pick], 0].astype(float)


def comb(w, h, still, x0, z0, x1, z1, k, bow=0.0):
    """One combe, dug into `h`. `bow`: how far it swings out to one side, against its length."""
    long = np.hypot(x1 - x0, z1 - z0)
    over = 14 / long
    x, z = B.way([(x0 - (x1 - x0) * over, z0 - (z1 - z0) * over), (x0 + (x1 - x0) * 0.5 + bow * (z1 - z0) * (-1) ** k, z0 + (z1 - z0) * 0.5 - bow * (x1 - x0) * (-1) ** k), (x1 + (x1 - x0) * over, z1 + (z1 - z0) * over)], 91 + k, wild=7)
    s = H.along(x, z)
    lv = np.interp(s, [0, 14, s[-1] - 14, s[-1]], [float(w.at(h, [a], [b])[0]) for a, b in ((x[0], z[0]), (x0, z0), (x1, z1), (x[-1], z[-1]))])
    half = 7.5 + 3.5 * np.sin(np.linspace(0.4, 2.6, len(s))) + 2.5 * np.sin(s / 23 + k)
    win, d, (y, hw) = w.path(x, z, [H.ease(lv, 1.2), half], 90)
    d = d + 3.5 * w.noise(92, 26, 2)[win]
    # The sides lean, and not both alike.
    lean = 1.5 + 1.1 * np.clip(0.5 + 1.2 * w.noise(93, 60, 2)[win], 0, 1)
    cut, bank = y + 0.06 * d + lean * np.maximum(d - hw, 0), y - 1.6 * np.maximum(d - hw - 1, 0) - 1e3 * (d > hw + 40)
    h[win] = np.where(still[win], h[win], np.maximum(np.minimum(h[win], cut), bank))


def on_foot(w, easy, p):
    """Metres on foot from a place, 1e6 where one does not get to."""
    lab = np.where(easy, 0, -1).astype(np.int32)
    lab[easy & (np.hypot(w.xs - p[0], w.zs - p[1]) < 30)] = 1
    lab, dist = claim(lab, np.ones(w.shape, np.float32))
    return np.where(lab == 1, dist * CELL, 1e6)


def between(w, h, still, pairs, say, bow=0.0):
    """A combe where two places lie side by side and yet far apart on foot: there where it shortens the way most for the least digging."""
    for k, (a, b) in enumerate(pairs):
        if w.at(w.w, [a[0], b[0]], [a[1], b[1]]).min() < 0.9:
            continue
        easy = (slope(h) < 0.78) & ~still
        da, db = on_foot(w, easy, a), on_foot(w, easy, b)
        now = float(np.min(da[np.hypot(w.xs - b[0], w.zs - b[1]) < 30]))
        found = search(w, h, still, *points(w, (da < 330) & (da < db), 1500), (db < 330) & (db < da), 250)
        found = sorted((v + 0.12 * (q := float(w.at(da, [x0], [z0])[0] + w.at(db, [x1], [z1])[0]) + np.hypot(x1 - x0, z1 - z0)), q, v, x0, z0, x1, z1) for v, x0, z0, x1, z1 in found[:4000])
        if not found or found[0][2] > 60 or found[0][1] > 0.75 * now:
            say('  no combe between', a, b)
            continue
        comb(w, h, still, *found[0][3:], 40 + k, bow)
        say(f'  a combe between {a} and {b}: {min(now, 9999):.0f} m on foot become {found[0][1]:.0f}')
    return h


def ways_up(w, h, still, mine, say, bow=0.0):
    """Returns the ground with the combes in it. `mine`: where the country lies. It comes last: what falls and slumps before could close them."""
    made = 0
    for _round in range(3):
        # Two backs that hang together by a thread do not hang together.
        easy = (slope(h) < 0.78) & ~still
        easy = cv2.morphologyEx(easy.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, lab, stat, _c = cv2.connectedComponentsWithStats(easy, connectivity=4)
        main = 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
        backs = [k for k in 1 + np.flatnonzero(stat[1:, cv2.CC_STAT_AREA] > LEAST) if k != main and mine[lab == k].mean() > 0.7]
        if not backs:
            break
        for k in sorted(backs, key=lambda k: -stat[k, cv2.CC_STAT_AREA]):
            here = lab == k
            near = (lab == main) & (cv2.distanceTransform((~here).astype(np.uint8), cv2.DIST_L2, 5) * CELL < 130) & mine
            if not near.any():
                continue
            taken = []
            for v, *ends in search(w, h, still, *points(w, near, 700), here):
                if v > 60 or len(taken) >= (2 if stat[k, cv2.CC_STAT_AREA] > 1500 else 1):
                    break
                if any(np.hypot(ends[0] - a[0], ends[1] - a[1]) < 170 or np.hypot(ends[2] - a[2], ends[3] - a[3]) < 110 for a in taken):
                    continue
                taken.append(ends)
            for ends in taken:
                comb(w, h, still, *ends, made, bow)
                made += 1
    say(made, 'ways up on the backs')
    return h
