"""What stands on open ground, every country in its own way: backs of rock the ice has rubbed smooth, heaps of boulders, knolls, hollows,
ridges of pressed ice. None of them is round, and most can be walked up, or down into, from one side and broken off on the other."""
import cv2
import numpy as np

from native import I, F, call, cells, f32, fbm
from relief import SEED, blur, smooth, warp

CELL = 5.0
# kind; many: how many to the square kilometre at most; least: metres to everything else; high, long: metres; slim: how wide against how long;
# turn: which way they point (degrees, 0 is south, None: any way), and how far one may stray from it;
# patch: only where a slow noise is lower than this, so that they stand in herds.
STANDS = {
    'frostmere': [dict(free=1, kind='whaleback', many=12, least=62, high=(8, 24), long=(48, 105), slim=(0.34, 0.5), turn=(-20, 16))],
    'gloamwood': [dict(free=1, kind='dell', many=4, least=78, high=(8, 14), long=(56, 105), slim=(0.36, 0.55), turn=None),
                  dict(free=1, kind='whaleback', many=9, least=56, high=(9, 19), long=(44, 105), slim=(0.34, 0.56), turn=None)],
    'palewaste': [dict(free=1, kind='dell', many=4, least=74, high=(9, 15), long=(60, 120), slim=(0.16, 0.25), turn=(78, 24)),
                  dict(free=1, kind='serac', many=4, least=66, high=(8, 18), long=(60, 125), slim=(0.14, 0.24), turn=(78, 30))],
    'amberveldt': [dict(kind='cuesta', many=3.2, least=88, high=(8, 15), long=(85, 175), slim=(0.26, 0.38), turn=(4, 28)),
                   dict(kind='kopje', many=2.6, least=78, high=(10, 27), long=(28, 84), slim=(0.42, 0.72), turn=None)],
    'foot': [dict(kind='whaleback', many=12, least=52, high=(12, 28), long=(46, 100), slim=(0.34, 0.5), turn=None)],
    'elderwood': [dict(kind='whaleback', many=8, least=52, high=(7, 13), long=(36, 78), slim=(0.36, 0.55), turn=None), dict(kind='dell', many=2.5, least=66, high=(6, 10), long=(46, 76), slim=(0.36, 0.5), turn=None)],
    'jadewater': [dict(free=1, kind='tower', many=15, least=38, high=(20, 84), long=(20, 62), slim=(0.42, 0.8), turn=None, patch=0.02)],
    'sunscar': [dict(free=1, kind='butte', many=4, least=88, high=(18, 46), long=(52, 115), slim=(0.42, 0.68), turn=(20, 40), patch=0.05)],
}


def dice(*key):
    v = 2166136261
    for k in key:
        v = ((v ^ (int(round(k)) & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
        v ^= v >> 13
    return (v * 2654435761 & 0xFFFFFFFF) / 4294967296


def spots(w, clear, s, area, seed):
    """Where they stand: always in the middle of the emptiest ground there still is, though not strictly."""
    clear, out = clear.copy(), []
    taste = 0.62 + 0.9 * np.clip(0.5 + 1.2 * w.noise(140 + seed, 420, 2), 0, 1)
    if 'patch' in s:
        # In herds, and between them none.
        clear = np.where(w.noise(145 + seed, 520, 2) < s['patch'], -1e3, clear)
    for _ in range(int(s['many'] * area)):
        score = np.minimum(clear, 170) * taste
        score[clear < s['least']] = -1
        i = int(np.argmax(score))
        if score.flat[i] < 0:
            break
        x, z, room = float(w.xs.flat[i]), float(w.zs.flat[i]), float(clear.flat[i])
        d = lambda k: dice(x, z, seed, k)
        pick = lambda k, r: r[0] + (r[1] - r[0]) * d(k) ** 1.3
        long = min(pick(1, s['long']), 0.92 * room)
        turn = 360 * d(2) if s['turn'] is None else s['turn'][0] + s['turn'][1] * (2 * d(3) - 1)
        high = min(pick(4, s['high']), 0.62 * long)
        out.append(dict(kind=s['kind'], free=s.get('free', 0), x=x, z=z, long=long, wide=long * (s['slim'][0] + (s['slim'][1] - s['slim'][0]) * d(5)), high=high, turn=np.radians(turn), bend=(0.2 + 0.35 * d(6)) * (1 if d(7) > 0.5 else -1), seed=int(1e6 * d(8))))
        clear = np.minimum(clear, np.hypot(w.xs - x, w.zs - z) - 0.62 * long)
    return out


def body(w, q):
    """The window round one of them; in it metres along, across, and how far one is inside its outline."""
    far = 1.35 * q['long'] + 30
    c0, c1 = [int(np.clip((q['x'] + a * far - w.x0) / CELL, 0, w.shape[1] - 1)) for a in (-1, 1)]
    r0, r1 = [int(np.clip((q['z'] + a * far - w.z0) / CELL, 0, w.shape[0] - 1)) for a in (-1, 1)]
    win = np.s_[r0:r1 + 1, c0:c1 + 1]
    X, Z = w.xs[win], w.zs[win]
    fray = 0.55 * q['wide']
    # `free`: the noise is laid askew, or outlines run along the points of the compass.
    P, Q = (0.83 * X + 0.56 * Z, 0.83 * Z - 0.56 * X) if q['free'] else (X, Z)
    X1, Z1 = X + fray * fbm(P, Q, SEED + 801 + q['seed'] % 997, 58, 3), Z + fray * fbm(P, Q, SEED + 802 + q['seed'] % 997, 58, 3)
    s, u, v = outline(q, X1, Z1)
    return win, X, Z, s, u, v


def outline(q, X, Z):
    dx, dz = X - q['x'], Z - q['z']
    a = q['turn']
    u, v = dx * np.sin(a) + dz * np.cos(a), dx * np.cos(a) - dz * np.sin(a)
    t = u / q['long']
    v = v + q['bend'] * q['long'] * (t * t - 0.33)
    k = q['seed'] % 6
    half = q['wide'] * np.clip(1 - np.abs(t) ** 2.4, 0, 1) ** 0.5 * (1 + 0.24 * np.sin(2.6 * t + k))
    return np.where(np.abs(t) < 1, half - np.abs(v), -np.maximum(np.abs(v), (np.abs(t) - 1) * q['long'])), t, np.clip(v / np.maximum(half, 1), -1, 1)


def shape(w, q):
    """How much one of them adds to the ground (a hollow: takes from it), and where it counts as rock."""
    win, X, Z, s, t, v = body(w, q)
    if q['kind'] in ('whaleback', 'dell'):
        # Rubbed smooth on the side the ice came from: there one walks up. On the other it has been plucked away in steps.
        ramp = q['high'] * np.clip((t + 1) / 1.5, 0, 1)
        steps = 1 - 0.34 * smooth(0.02, 0.10, fbm(X, Z, SEED + 803, 30, 2)) * smooth(0.45, 0.6, t)
        up = np.minimum(ramp * steps * (1 - 0.18 * v * v), 3.2 * np.maximum(s, 0))
        return win, (-0.9 if q['kind'] == 'dell' else 1.0) * up, s
    if q['kind'] == 'cuesta':
        # A hard bed between soft ones, tilted: a long easy back, and in front it breaks off.
        up = np.minimum(q['high'] * np.clip((v + 1) / 1.65, 0, 1) * np.clip(1 - np.abs(t) ** 4, 0, 1) * (1 + 0.5 * fbm(X, Z, SEED + 805, 60, 2)), 3.2 * np.maximum(s, 0))
        return win, up, s
    if q['kind'] in ('kopje', 'serac'):
        ice = q['kind'] == 'serac'
        size = 17.0 if ice else 27.0 + q['seed'] % 19
        if not ice:
            # No two blocks alike, and none of them round.
            X = X + 9 * fbm(X, Z, SEED + 806 + q['seed'] % 991, 27, 2)
            Z = Z + 9 * fbm(X, Z, SEED + 807 + q['seed'] % 991, 27, 2)
        d1, d2, dc, px, pz = cells(X, Z, SEED + 810 + q['seed'] % 7, size, 0.95)
        sb, _t, _v = outline(q, px, pz)
        near = np.clip(sb / q['wide'], 0, 1)
        top = np.where(sb > (-9 if ice else -14) * (dc > 0.72), q['high'] * (0.30 + 0.70 * near ** 0.7) * (0.62 + 0.62 * ((dc * 7.7) % 1)), 0)
        if ice:
            a = dc * 40
            top = top + np.where(top > 0, 0.55 * ((X - px) * np.cos(a) + (Z - pz) * np.sin(a)), 0)
            up = top * np.clip(2.6 * (d2 - d1) / size, 0, 1) ** 0.5
        else:
            # Some blocks have gone, and what has crumbled from the others lies round them as a low mound.
            top = np.where((dc * 13.3) % 1 > 0.70, 0, top)
            # Slabs with a slant of their own, parted by clefts; where two blocks lean on each other there is none.
            a = dc * 40
            top = top * (1 + 0.024 * ((X - px) * np.cos(a) + (Z - pz) * np.sin(a)))
            reach_ = size * (0.52 + 0.42 * ((dc * 5.1) % 1))
            block = np.minimum(top, 2.8 * np.maximum(reach_ - d1, 0)) * np.clip(4.5 * (d2 - d1) / size, 0.25, 1)
            up = np.maximum(block, 0.22 * q['high'] * smooth(-0.25 * q['wide'], 0.8 * q['wide'], s))
        return win, np.maximum(up, 0), np.where(up > 2, np.maximum(s, 2), s)
    if q['kind'] == 'tower':
        # Eaten away from below: a wall all round, green on top.
        up = np.minimum(q['high'] * (1 - 0.34 * v * v - 0.30 * t * t) * (1 + 0.45 * fbm(X, Z, SEED + 804, 30, 3)), 4.6 * np.maximum(s, 0) + 10 * (s > 0)) * (s > 0)
        return win, up, s
    # A butte: hard bed on soft, a flat top, a wall, and below it an apron of what has come down.
    cap = np.minimum(q['high'], 4.0 * np.maximum(s - 0.30 * q['wide'], 0) + 0.30 * q['high'] * (s > 0.30 * q['wide']))
    apron = 0.34 * q['high'] * smooth(-0.15 * q['wide'], 0.34 * q['wide'], s)
    return win, np.maximum(cap, apron), np.where(cap > 0, s, np.minimum(s, 0))


def stand(w, h, edge, clear, still, country, area, say):
    """Puts them on the land. `clear`: metres to the next thing that nothing may be built over."""
    h, edge, made = h.copy(), edge.copy(), []
    free = clear.copy()
    for k, s in enumerate(STANDS.get(country, [])):
        some = spots(w, free, s, area, k)
        for q in some:
            win, up, inside = shape(w, q)
            near = smooth(2, 16, clear[win])
            # On a slope a ramp would become too steep: there it is lower.
            h[win] = np.where(still[win], h[win], h[win] + up * near)
            edge[win] = np.maximum(edge[win], np.where((inside > 0) & (near > 0.5) & (np.abs(up) > 2), 1.0, -1e3))
            free = np.minimum(free, np.hypot(w.xs - q['x'], w.zs - q['z']) - 0.62 * q['long'])
        made += some
        say(f"  {len(some)} of {s['kind']}", *[f"({q['x']:.0f}, {q['z']:.0f})" for q in some[:5]])
    return h, edge, made


def empty(w, h, still, sites, links, streamside, lakeside, coast, spot=True):
    """Metres to the next thing one must not build over: houses, passes, water, the border, the middle of a place, a slope."""
    clear = np.minimum.reduce([streamside - 10, lakeside - 16, np.maximum(coast, -1) - 26, w.inside - 70])
    for q in sites:
        clear = np.minimum(clear, np.hypot(w.xs - q['x'], w.zs - q['z']) - q['r'] - 14)
    for l in links:
        win, d, (hw,) = w.path(l['x'], l['z'], [l['half']], 260)
        clear[win] = np.minimum(clear[win], d - hw - 2)
    gz, gx = np.gradient(blur(h, 14, CELL), CELL)
    wall = np.hypot(gx, gz) > 0.40
    far = cv2.distanceTransform((~wall).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    clear = np.minimum(clear, far * 1.2)
    if spot:
        for x, z in level_spots(w, h, still):
            clear = np.minimum(clear, np.hypot(w.xs - x, w.zs - z) - 44)
    return clear.astype(np.float32)


def level_spots(w, h, still, least=46):
    """Middles of level ground, the widest first: places. Nothing is put in the middle of one."""
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    d = cv2.distanceTransform(((np.hypot(gx, gz) < 0.42) & ~still).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    free, out = d.copy(), []
    while True:
        i = int(np.argmax(free))
        if free.flat[i] < least:
            return out
        x, z = float(w.xs.flat[i]), float(w.zs.flat[i])
        out.append((x, z))
        free = np.where(np.hypot(w.xs - x, w.zs - z) < min(float(d.flat[i]), 110) + 0.75 * np.minimum(d, 110), 0, free)


def gentle(h, grade):
    h = f32(h).copy()
    call('gentle', h, I(h.shape[1]), I(h.shape[0]), F(CELL), f32(np.broadcast_to(grade, h.shape)), I(40))
    return h


def crisp(w, h, hold, calm, grade=0.46):
    """Ground that is neither to be walked on nor a wall becomes one or the other, there where it lies: the foot rises gently, the top falls
    gently, and between them it breaks off. Every wall has gaps, low ones many and high ones few, and there it is a slope one can walk.
    What is a wall already stays one. `calm`: 1 where houses stand, there nothing breaks off."""
    away = cv2.distanceTransform((~hold).astype(np.uint8), cv2.DIST_L2, 5) * CELL if hold.any() else np.full(w.shape, 1e3, np.float32)
    # Rock does not break along the points of the compass, as plain noise does.
    U1, V1 = warp(0.83 * w.xs + 0.56 * w.zs, 0.83 * w.zs - 0.56 * w.xs, SEED + 851, 26, 85, 3)
    noise = lambda seed, wave, octaves=3, **k: fbm(U1, V1, SEED + 700 + seed, wave, octaves, **k)
    # A hillside full of gullies would become a maze of little walls: it is evened out first.
    gz, gx = np.gradient(blur(h, 20, CELL), CELL)
    z2, x2 = np.gradient(blur(h, 6, CELL), CELL)
    cliff = blur((np.hypot(x2, z2) > 0.95).astype(np.float32), 16, CELL)
    cliff = smooth(0.28, 0.5, cliff)
    was = h
    h = h + (blur(h, 17, CELL) - h) * np.maximum(smooth(0.28, 0.5, np.hypot(gx, gz)) * (1 - cliff), calm) * smooth(5, 40, away)
    # No two slopes alike: a ramp of one steepness everywhere has facets.
    grade = (grade * np.clip(0.80 + 0.8 * noise(152, 85, 3), 0.55, 1.06)).astype(np.float32)
    low, high = gentle(h, grade), -gentle(-h, grade)
    gap = high - low
    t = (h - low) / np.maximum(gap, 0.01)
    at = np.clip(0.5 + 0.9 * noise(150, 64, 3), 0.24, 0.76)
    wall = low + gap * smooth(at - 0.07, at + 0.07, t)
    ramp = 0.5 * (low + high)
    if hold.any():
        ramp = np.clip(ramp, -gentle(np.where(hold, -h, 1e4), grade), gentle(np.where(hold, h, 1e4), grade))
    # A gap that would have to be dug or banked up by more than two storeys is none: there the wall stays.
    far = smooth(9, 17, blur(np.abs(ramp - was), 7, CELL))
    whole = smooth(-0.03, 0.03, noise(151, 190, 3) + 0.24 * smooth(5, 34, gap) + 0.12 * cliff + 0.8 * far) * (1 - calm * (1 - far))
    ramp = ramp + (blur(ramp, 9, CELL) - ramp) * smooth(8, 30, away)
    # A cliff keeps its own face.
    face = np.hypot(x2, z2)
    ledge = smooth(16, 30, gap) * (1 - smooth(0.45, 0.62, face))
    # A tall hillside that is steep all the way up goes up in one, two or three storeys, each as high as the others: a step one can stand on,
    # a wall, the next step. They lie now low and now high, and here and there one has crumbled into a slope of scree.
    many = np.clip(0.75 + gap / 62 * (1 + 0.5 * noise(155, 260, 2)), 1, 3)
    u = np.clip(t + (0.55 * noise(156, 120, 2)) * 4 * np.clip(t, 0, 1) * (1 - np.clip(t, 0, 1)) / many, 0, 1)
    mid, soft = 0.52 + 0.4 * np.clip(noise(158, 90, 2), -0.6, 0.6), 0.12 + 0.28 * smooth(0.12, 0.30, noise(159, 70, 2))

    def stair(n):
        f = u * n - np.floor(np.minimum(u * n, n - 1e-4))
        return (np.floor(np.minimum(u * n, n - 1e-4)) + 0.22 * f + 0.78 * smooth(mid - soft, mid + soft, f)) / n

    more = smooth(0.35, 0.65, many - np.floor(many))
    beds = low + gap * (stair(np.floor(many)) * (1 - more) + stair(np.floor(many) + 1) * more)
    tall = smooth(20, 34, gap) * smooth(0.50, 0.60, face) * (1 - smooth(1.2, 1.4, face))
    wall = np.clip(wall, was - 11, was + 11)
    wall = wall + (np.clip(beds, was - 24, was + 24) - wall) * tall
    wall = wall + (was - wall) * np.maximum((1 - tall) * cliff * smooth(0.75, 1.0, face), ledge)
    # Where the wall is whole the ground runs up to its foot as it did; only in a gap is there a ramp. Steps lower than a man's house are none.
    tallest = blur(cv2.dilate(gap.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))), 14, CELL)
    even = h + (ramp - h) * (1 - smooth(4, 6.5, tallest))
    stands = smooth(3.8, 5.4, blur(gap, 7, CELL))
    out = ramp + (even + (wall - even) * stands - ramp) * whole
    stands = stands * whole
    return np.where(hold, h, out).astype(np.float32), low, gap * stands


def crumbs(h, hold, least=70):
    """A step no longer than a house, with nothing beside it, is no landmark but a crumb, and so is a longer one no higher than a man can reach
    twice: there the ground runs on as if it had never been."""
    gz, gx = np.gradient(h, CELL)
    steep = (np.hypot(gx, gz) > 0.62).astype(np.uint8)
    n, lab, stat, _c = cv2.connectedComponentsWithStats(cv2.dilate(steep, np.ones((3, 3), np.uint8)), connectivity=8)
    long = np.maximum(stat[:, cv2.CC_STAT_WIDTH], stat[:, cv2.CC_STAT_HEIGHT]) * CELL
    step = cv2.dilate(h, np.ones((5, 5), np.uint8)) - cv2.erode(h, np.ones((5, 5), np.uint8))
    high = np.zeros(n, np.float32)
    np.maximum.at(high, lab.ravel(), step.ravel().astype(np.float32))
    small = (long < least) | ((long < 2.4 * least) & (high < 7.5))
    small[0] = False
    k = blur(cv2.dilate(small[lab].astype(np.float32), np.ones((5, 5), np.uint8)), 8, CELL)
    out = h + (blur(h, 22, CELL) - h) * np.clip(1.5 * k, 0, 1)
    return np.where(hold, h, out).astype(np.float32)
