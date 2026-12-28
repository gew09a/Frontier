"""The Hagmother's Mound: a wall of withies in the Sallowfen, grown round like a loaf and open to the sea, with bog all about it (numbers in holes/hagmother_mound.json)."""
import cv2
import numpy as np

import water as H
from holes import Part, numbers, weathered
from relief import smooth

# The arm of the Aldrun that went out to sea here: a point of it, and where the bog before the wall takes it. The rest goes by its other mouth.
STOPPED = (-3209, 4130), (-3102, 4074)


def cut(h, water, roads, say, still=None):
    n = numbers('hagmother_mound')
    w = Part(h, [q[:2] for q in n['foot'] + n['west'] + n['east'] + n['bed']], 60)
    crest, foot = n['crest'], n['foot']
    lie = lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2])
    ids, was = np.zeros(w.xs.shape, np.int16), w.h.copy()
    ring, room = w.inside(foot), w.inside(crest)
    dc, (top,), _s = lie(w.line(crest))
    df, _v, _t = w.line([(*q[:2], 0) for q in foot])
    west, east, bed = n['west'], n['east'], np.array(n['bed'])

    # The arm of the sea: from the open water up to where the ring is open, shoals along both banks, nothing in it that hides the sea.
    banks = [*n['west_bank'], *n['east_bank'][::-1]]
    arm = w.inside(banks)
    db = np.minimum(w.line([(*q, 0) for q in n['west_bank']])[0], w.line([(*q, 0) for q in n['east_bank']])[0])
    # The shore bends in and out, and up in the middle the water comes furthest; a channel winds through the shoals where the river once ran.
    ragged = db + 34 * w.noise(31, 110) + 9 * w.noise(40, 32)
    up = w.zs + 20 * w.noise(41, 95) + 6 * w.noise(42, 30) - 26 * np.clip(np.abs(w.xs + 3372) / 150, 0, 1.4) ** 2 + 14
    deep = np.interp(up, np.r_[4282, bed[:, 1]], np.r_[0.8, bed[:, 2]])
    shoal = 0.9 + (deep - 0.9) * smooth(10, 96, ragged) + 0.45 * w.noise(32, 38)
    old = [(-3331, 4290), (-3380, 4318), (-3416, 4362), (-3440, 4412), (-3470, 4452), (-3462, 4510), (-3440, 4566), (-3415, 4640)]
    shoal -= 1.3 * (1 - smooth(5, 24, w.line([(*q, 0) for q in old])[0])) * smooth(4286, 4330, w.zs)
    end = np.maximum(n['west_bank'][-1][1], n['east_bank'][-1][1])
    inner = (arm > 0) & (w.zs > 4254)
    w.h = np.where(inner, np.where(w.zs > end - 45, np.minimum(shoal, np.maximum(w.h, deep)), shoal), w.h)
    # Further out its bed runs on into the sea's, without a step.
    out = (w.zs > end - 1) & (w.zs < end + 110) & (w.xs > n['west_bank'][-1][0] - 10) & (w.xs < n['east_bank'][-1][0] + 10) & (w.h < 0.5)
    side = smooth(0, 60, np.minimum(w.xs - n['west_bank'][-1][0], n['east_bank'][-1][0] - w.xs) + 10)
    w.h = np.where(out, w.h + (np.minimum(w.h, bed[-1, 2]) - w.h) * (1 - smooth(end, end + 100, w.zs + 16 * w.noise(43, 60))) * side, w.h)
    # Its banks stand a little over what lies beside them.
    w.h = np.where((arm <= 0) & (db < 14) & (w.zs < end - 30), np.maximum(w.h, 1.0 - 0.03 * db + 0.15 * w.noise(33, 20)), w.h)

    # The wall: round like a loaf outside, steep within. Its ends are round as well.
    k = np.where(ring > 0, dc / (dc + df + 1e-6), np.where(dc < 31, dc / 31, 1))
    high = 1 + (top - 1 + 1.8 * w.noise(34, 34) + 0.9 * w.noise(35, 12)) * (1 - np.clip(k, 0, 1) ** 1.7)
    wall = (room <= 0) & (k < 1) & ((ring > 0) | (w.zs > crest[0][1] - 12))
    w.h = np.where(wall, high, w.h)
    # What is inside is the dungeon's own ground: here it lies flat and dry, and no water stands in it.
    flat = (room > 0) & (w.zs < 4300)
    w.h = np.where(flat, np.where(dc < 9, 0.7 + (top - 0.7) * (1 - smooth(0, 9, dc)), 0.7 + 0.15 * w.noise(36, 30)), w.h)

    # The short cutting, nine metres wide (on a map of five it takes three more on each side for that), and the hollow at its end where the front stands.
    door, steep = n['door'], 2.6 + 0.8 * w.noise(37, 16)
    d, (lv,), _s = lie(w.line([(door['x'], door['z'], door['y']), *n['cutting']]))
    dd = np.hypot(w.xs - door['x'], w.zs - door['z'])
    w.h = np.where((d < 36) & (ring > -6), np.minimum(w.h, lv + steep * np.maximum(d - n['width'] / 2 - 3.2, 0) + 9 * np.maximum(w.zs - door['z'] - 4, 0)), w.h)
    # Only forward: from the door to the crest it is sixteen metres, and the hill needs them.
    w.h = np.where((dd < 30) & (w.zs < door['z'] + 3), np.minimum(w.h, door['y'] + (steep + 1.2) * np.maximum(dd - 11.5, 0)), w.h)
    level = w.h.copy()
    w.h = weathered(w, flat | (wall & (d < n['width'] / 2 + 1)))
    w.h = np.where((dd < 10.5) & (w.zs < door['z'] + 3), level, w.h)

    # Standing water round the foot, at the height of the sea, and a causeway of twelve metres before the door. In the south it runs out into the arm:
    # nobody walks dry-shod round the ends of the wall.
    gate = n['cutting'][-1][0]
    lines = [[(gate - 14, 3862, 9), *west, (-3605, 4262, 26), (-3580, 4306, 28), (-3530, 4334, 34), (-3480, 4346, 34)], [(gate + 14, 3861, 9), *east, (-3124, 4264, 24), (-3146, 4306, 28), (-3196, 4334, 34), (-3250, 4346, 34)]]
    pool = np.zeros(w.xs.shape, bool)
    for l in lines:
        d, (wide,), _s = lie(w.line(l))
        half = wide / 2 * (1 + 0.35 * w.noise(38, 40))
        cause = np.abs(w.xs - gate) < 6.5
        near = (d < half + 7) & ~cause & ~(wall & (k < 0.93))
        w.h = np.where(near, np.minimum(w.h, -1.5 + 2.0 * smooth(half - 4.5, half + 2.5, d) + 9 * np.maximum(d - half - 4, 0)), w.h)
        pool |= near
        ring_ = (d >= half + 1.5) & (d < half + 9) & ~inner & ~wall & ~flat
        w.h = np.where(ring_, np.maximum(w.h, 0.55), w.h)
        w.h = np.where(cause & (np.abs(w.zs - 3866) < 14) & ~wall, 1.4, w.h)

    # Where the river ran, between the bog and the wall, the ground has closed.
    for r in water:
        if r['kind'] == 'river' and np.hypot(r['x'] - STOPPED[0][0], r['z'] - STOPPED[0][1]).min() < 8:
            d, (wide,), _s = lie(w.line(np.c_[r['x'], r['z'], r['half']]))
            w.h = np.where((d < wide + 9) & (ring > -90) & ~pool & ~inner & ~wall & ~flat & (w.line(STOPPED)[0] < 60), np.maximum(w.h, 0.75 + 0.2 * w.noise(39, 18)), w.h)
    # Which water is which: the meres that lie in the way are drained or join the bog, the arm is the sea.
    lakes, map_ = still
    old = map_[np.clip(((w.zs + 5120) / 10).round().astype(int), 0, map_.shape[0] - 1), np.clip(((w.xs + 5120) / 10).round().astype(int), 0, map_.shape[1] - 1)].astype(np.int16)
    number = len(lakes) + 1
    ids[:] = -1
    touched = set(np.unique(old[pool | inner | flat | wall])) - {0, 255}
    for t in touched:
        rest = (old == t) & ~(inner | flat | wall)
        # What is left of a mere joins the bog where they meet, or stays by itself behind the bank.
        meets = bool((rest & cv2.dilate(pool.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)).any())
        ids[rest & meets] = number
    ids[pool | cv2.dilate(pool.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)] = number
    ids[flat | wall] = 0
    ids[inner] = np.where(w.h < 0.12, 255, 0)[inner]
    ids[inner & (old == 255)] = 255

    rivers = []
    for r in water:
        (ax, az), (bx, bz) = STOPPED
        if r['kind'] == 'river' and np.hypot(r['x'] - ax, r['z'] - az).min() < 8:
            j = int(np.argmin(np.hypot(r['x'] - bx, r['z'] - bz)))
            say(f"  an arm ends in the bog at {r['x'][j]:.0f}, {r['z'][j]:.0f}, {H.along(r['x'], r['z'])[-1] - H.along(r['x'], r['z'])[j]:.0f} m before the sea")
            r = {q: (v[:j + 1].copy() if isinstance(v, np.ndarray) and v.ndim and len(v) == len(r['x']) else v) for q, v in r.items()}
            if 'mouth' in r:
                r['mouth'] = 'lake'
        rivers.append(r)
    say(f'  the wall is {high[wall].max():.0f} m high; {int((np.abs(w.h - was) > 0.05).sum())} cells')
    rim = [*[q[:2] for q in foot], [-3160, 4296], [-3360, 4306], [-3566, 4296]]
    return w.back(h), rivers, dict(rim=[rim], bare='meadow', open=[(n['cutting'], 12), ([q[:2] for q in n['bed']], 200)], view=None, lakes=[dict(name='', kind='swamp', level=0.0)], still=(w.r, w.c, ids))
