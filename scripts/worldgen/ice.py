"""What the ice has left behind: tarns in hollows it has scraped, long and bent, with a bay; rock on one bank, a flat shore on the other."""
import cv2
import numpy as np

from relief import blur, smooth

KEEP = ('Widow Tarn',)  # drawn by hand already


def tarns(w, old, ids, lakes, rivers, sites, roll, say):
    """Small lakes that lie wholly in the land being made get a new outline, about as large as before and in the same place.
    Returns the ground with the new beds in it, which lake every cell is under, and 0..1 where the bank is a wall."""
    old, new, wall = old.copy(), ids.copy(), np.zeros(w.shape, np.float32)
    for i, l in enumerate(lakes):
        m = ids == i + 1
        n = int(m.sum())
        if l['kind'] != 'lake' or l['name'] in KEEP or n < 40 or n > 1400 or w.w[m].min() < 0.95:
            continue
        x0, z0, size = float(w.xs[m].mean()), float(w.zs[m].mean()), float(np.sqrt(n * 25 / np.pi))
        dice = lambda k: roll(x0, z0, 40 + k)
        # Along the hill it was scraped into, more or less.
        gz, gx = np.gradient(blur(old, 60, 5.0), 5.0)
        turn = float(np.arctan2(np.median(gx[m]), -np.median(gz[m]))) + 1.6 * (dice(1) - 0.5)
        ux, uz = np.cos(turn), np.sin(turn)
        long, bent = size * (1.75 + 0.5 * dice(2)), (0.55 + 0.35 * dice(3)) * (1 if dice(4) > 0.5 else -1)
        u = np.linspace(-1, 1, 40)
        off = bent * (0.33 - u ** 2) + 0.16 * np.sin(u * 5 + 6 * dice(5))
        px, pz = x0 + long * (u * ux - 0.6 * off * uz), z0 + long * (u * uz + 0.6 * off * ux)
        half = size * 0.56 * np.clip(1 - np.abs(u) ** 2.6, 0, 1) ** 0.55 * (1 + 0.45 * np.sin(u * (2.2 + 2 * dice(6)) + 6 * dice(7)))
        win, d, (hw, t), side = w.path(px, pz, [np.maximum(half, 1), u], size * 3 + 120, True)
        rag = 1 + 0.55 * w.noise(100, 46, 3)[win] + 0.25 * w.noise(101, 17, 2)[win]
        e = d * rag - hw
        # A bay on the side that lies open, and an arm wherever a brook comes or goes.
        flip = 1 if dice(8) > 0.5 else -1
        k = int(8 + 22 * dice(9))
        c = np.gradient(px)[k], np.gradient(pz)[k]
        c = c / (np.hypot(*c) + 1e-9)
        bx, bz = px[k] + flip * c[1] * half[k] * 1.05, pz[k] - flip * c[0] * half[k] * 1.05
        e = np.minimum(e, np.hypot(w.xs[win] - bx, w.zs[win] - bz) * rag - size * (0.34 + 0.2 * dice(10)))
        for r in rivers:
            near = np.flatnonzero(np.hypot(r['x'] - x0, r['z'] - z0) < size * 2.4)
            hit = [q for q in near if m[int(np.clip((r['z'][q] - w.z0) / 5, 0, w.shape[0] - 1)), int(np.clip((r['x'][q] - w.x0) / 5, 0, w.shape[1] - 1))]]
            if r['kind'] == 'river' and len(hit):
                q = hit[0] if hit[-1] == len(r['x']) - 1 else hit[-1]
                j = int(np.argmin(np.hypot(px - r['x'][q], pz - r['z'][q])))
                win2, d2, _v = w.path(np.array([px[j], r['x'][q]]), np.array([pz[j], r['z'][q]]), [np.zeros(2)], 30)
                full = np.full(w.shape, 1e3, np.float32)
                full[win2] = d2
                e = np.minimum(e, full[win] * rag - 8)
        for q in sites:
            e = np.maximum(e, q['r'] + 22 - np.hypot(w.xs[win] - q['x'], w.zs[win] - q['z']))
        wet = e < 0
        grew = np.zeros(w.shape, bool)
        grew[win] = wet
        # Where the old water was and the new is not, there is ground now a little over the surface.
        gone = m & ~grew
        old[gone] = l['level'] + 1.2
        part = old[win]
        part[wet] = l['level'] - (0.7 + 8 * smooth(0, 30, -e[wet]))
        new[gone] = 0
        new[grew] = i + 1
        rock = smooth(0.10, 0.45, -flip * side * d / (hw + 25) + 0.5 * w.noise(102, 70, 2)[win]) * (np.abs(t) < 0.93) * (e < 110)
        wall[win] = np.maximum(wall[win], rock * (e > -20))
        say(f"  {l['name']}: {n * 25} m2, now {int(wet.sum()) * 25}")
    return old, new, wall


def shores(w, ground, ids, lakes, rivers, sites, say, names=None):
    """The same for larger waters: bays and points, now and then an island, as large as before and out of the way of hills and houses."""
    ground, new, wall = ground.copy(), ids.copy(), np.zeros(w.shape, np.float32)
    for i, l in enumerate(lakes):
        m = ids == i + 1
        n = int(m.sum())
        if l['kind'] != 'lake' or n <= 1400 or w.w[m].min() < 0.95 or (names and l['name'] not in names):
            continue
        size = float(np.sqrt(n * 25 / np.pi))
        to = lambda a: cv2.distanceTransform(a.astype(np.uint8), cv2.DIST_L2, 5) * 5
        out = to(~m) - to(m)
        level = l['level']
        hill = np.maximum(blur(ground, 12, 5.0) - level - 5, 0) * (out > 0)
        e = out + size * (0.95 * w.noise(103, size * 1.05, 2) + 0.42 * w.noise(104, size * 0.36, 3)) + 1.6 * hill + 4 * w.noise(105, 24, 2)
        for q in sites:
            e = np.maximum(e, q['r'] + 24 - np.hypot(w.xs - q['x'], w.zs - q['z']))
        e = np.where((w.w < 0.96) | (out > 0.55 * size), np.maximum(e, 30), e)
        # As much water as there was.
        near = np.sort(e[out < 0.6 * size])
        e = e - float(near[min(n, len(near) - 1)])
        for r in rivers:
            hit = [k for k in np.flatnonzero((np.abs(r['x'] - w.xs[m].mean()) < 3 * size) & (np.abs(r['z'] - w.zs[m].mean()) < 3 * size)) if w.at(out, [r['x'][k]], [r['z'][k]])[0] < 12]
            if r['kind'] == 'river' and hit:
                # Where a river comes or goes the water still reaches up to it.
                k = hit[0] if len(r['x']) - 1 - hit[-1] <= hit[0] else hit[-1]
                x0, z0 = float(r['x'][k]), float(r['z'][k])
                c = int(np.argmin(np.where(e < -14, np.hypot(w.xs - x0, w.zs - z0), 1e9)))
                win, d, _v = w.path(np.array([x0, float(w.xs.flat[c])]), np.array([z0, float(w.zs.flat[c])]), [np.zeros(2)], 60)
                e[win] = np.minimum(e[win], d * (1 + 0.6 * w.noise(106, 40, 2)[win]) - 11)
        for q in sites:
            e = np.maximum(e, q['r'] + 10 - np.hypot(w.xs - q['x'], w.zs - q['z']))
        wet = (e < 0).astype(np.uint8)
        c, lab, stat, _c = cv2.connectedComponentsWithStats(wet, connectivity=4)
        wet = lab == 1 + int(np.argmax(stat[1:, cv2.CC_STAT_AREA]))
        c, lab, stat, _c = cv2.connectedComponentsWithStats((~wet).astype(np.uint8), connectivity=4)
        wet |= np.isin(lab, 1 + np.flatnonzero(stat[1:, cv2.CC_STAT_AREA] < 26))
        wet &= (new == 0) | (new == i + 1)
        gone = m & ~wet
        far = to(~wet)
        ground[gone] = level + 1.0 + 0.05 * np.minimum(far[gone], 60)
        deep = to(wet)
        ground[wet] = level - (0.6 + 9 * smooth(0, 46, deep[wet] + 6 * w.noise(107, 60, 2)[wet]))
        new[gone], new[wet] = 0, i + 1
        wall = np.maximum(wall, smooth(6, 20, blur(ground, 25, 5.0) - level + 24 * w.noise(108, 130, 2)) * (far > 0) * (far < 110))
        say(f"  {l['name']}: {n * 25} m2, now {int(wet.sum()) * 25}; {int(stat.shape[0] - 2)} pieces of land in it")
    return ground, new, wall
