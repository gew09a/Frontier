"""Fire under a country: cones with ravines and a broken rim, streams of lava in beds of their own, the cold ones beside them."""
import cv2
import numpy as np

import beds as B
import water as H
from native import fbm
from relief import SEED, blur, smooth

# name, x, z, top of the rim, radius of the crater, radius and height of its floor, where the rim has broken (radians, 0 south, a quarter east),
# where a second way leads in (None: there is none), how high the skirt of ash round it lies and how far it runs out.
CONES = [
    ('Old Mother', 3130, -3320, 418, 215, 156, 170, 0.72, 3.55, 40, 250), ('The Cough', 2480, -2960, 268, 82, 44, 205, 2.2, None, 16, 150), ('Sister Ash', 3750, -3640, 268, 100, 58, 152, 1.4, None, 22, 170),
    ('Tinder Hill', 3560, -2560, 218, 78, 44, 134, 0.4, None, 14, 140), ('The Stub', 2620, -4010, 196, 84, 50, 118, 0.95, 3.6, 12, 130), ('Low Kiln', 4075, -2860, 168, 74, 44, 84, 5.2, 2.6, 10, 110),
]
# Lava: middle of its width, how it begins, how it ends, where it runs; `under`: where it goes on beneath its own crust and one can cross.
STREAMS = [
    dict(id='tongue', half=13, head='breach', mouth='fan', cone='Old Mother', pts=[(3165, -3275), (3240, -3190), (3335, -3080), (3400, -2990), (3490, -2930), (3620, -2925), (3740, -2905), (3850, -2835), (3950, -2765), (4080, -2700), (4200, -2700), (4320, -2745)], under=[0.63, 0.86]),
    dict(id='cough', half=9, head='breach', mouth='fan', cone='The Cough', pts=[(2492, -2972), (2565, -3030), (2650, -3020), (2735, -2950), (2770, -2850), (2850, -2745), (2960, -2745), (3060, -2690), (3085, -2560), (3200, -2505), (3280, -2400), (3420, -2330), (3480, -2190), (3600, -2085), (3740, -1990)], under=[0.24, 0.47, 0.72]),
    dict(id='sister', half=11, head='breach', mouth='fan', cone='Sister Ash', pts=[(3765, -3636), (3870, -3622), (3985, -3618), (4085, -3630), (4170, -3720), (4160, -3830), (4080, -3920), (4015, -4020), (4020, -4150), (3995, -4290), (3940, -4410), (3905, -4500)], under=[0.42, 0.74]),
    dict(id='tinder', half=9, head='breach', mouth='crust', cone='Tinder Hill', pts=[(3567, -2545), (3600, -2470), (3665, -2385), (3780, -2370), (3890, -2400)], under=[]),
    dict(id='rent', half=10, head='fissure', mouth='fan', cone=None, pts=[(3010, -3935), (3100, -4000), (3215, -4065), (3330, -4130), (3440, -4215), (3545, -4300), (3625, -4385)], under=[0.45]),
]
# The lakes in the craters, by the names they have.
POOLS = {"Old Mother's Eye": 'Old Mother', 'The Cough': 'The Cough', 'Sister Ash': 'Sister Ash', 'Tinder Hill': 'Tinder Hill'}
# Where a stream has found flat ground and spreads: of which one, where along it (0..1), how far to either side, how long. Rafts of crust lie in it.
FIELDS = [('tongue', 0.47, 46, 95), ('tongue', 0.74, 34, 60), ('cough', 0.36, 42, 90), ('cough', 0.585, 30, 60), ('sister', 0.24, 34, 60), ('sister', 0.60, 44, 85), ('rent', 0.33, 36, 70), ('tinder', 0.62, 26, 50)]
# Arms round islands and lobes that ran out: of which stream, from where to where along it (0..1; one number: it does not come back), how far off, to which side (1 left), half width.
ARMS = [('tongue', 0.27, 0.41, 52, 1, 8), ('cough', 0.66, 0.84, 52, -1, 6), ('sister', 0.30, 0.41, 40, 1, 6), ('rent', 0.52, 0.8, 48, -1, 6)]
LOBES = [('tongue', 0.6, (90, 130), 1, 8), ('cough', 0.30, (110, 60), 1, 6), ('sister', 0.55, (60, 130), -1, 7), ('rent', 0.25, (70, 120), 1, 6), ('cough', 0.9, (90, 60), 1, 6)]
# Flows gone cold: points, half width at the front, height.
COLD = [
    ([(3440, -3500), (3560, -3560), (3640, -3480), (3760, -3400), (3900, -3390)], 44, 9), ([(3470, -3200), (3620, -3200), (3760, -3150), (3880, -3080), (4010, -3090)], 50, 10), ([(2960, -2960), (2930, -2880), (2990, -2800)], 34, 9),
    ([(2860, -3110), (2760, -3130), (2700, -3230), (2590, -3280)], 40, 10), ([(3050, -3680), (3090, -3790), (3190, -3850), (3270, -3960)], 42, 9), ([(2380, -2880), (2360, -2790), (2440, -2700), (2430, -2590)], 36, 8), ([(3880, -3800), (3860, -3910), (3780, -4000), (3790, -4130)], 40, 9),
    ([(2700, -4120), (2790, -4180), (2880, -4270), (2900, -4390)], 38, 8), ([(3660, -2480), (3740, -2560), (3760, -2660)], 30, 7), ([(2900, -2500), (2840, -2400), (2900, -2310), (3010, -2290)], 36, 8), ([(4130, -3300), (4230, -3250), (4330, -3300), (4450, -3270)], 44, 9), ([(3330, -2230), (3240, -2140), (3260, -2030)], 34, 8), ([(2560, -2470), (2640, -2380), (2620, -2290)], 30, 7),
]
# Where the ground has broken along a line: one side a wall, the other a slope one can walk up to its edge. Points, height; the wall looks to the left, looking along it.
SCARPS = [([(2330, -3790), (2500, -3690), (2560, -3560), (2690, -3520)], 14), ([(2960, -4400), (3080, -4270), (3090, -4130)], 13), ([(3450, -3990), (3560, -3900), (3580, -3800)], 13), ([(4330, -4300), (4290, -4120), (4330, -3950), (4270, -3800)], 17), ([(4560, -3290), (4440, -3170), (4300, -3120), (4200, -3010)], 16),
          ([(2330, -2130), (2420, -2020), (2570, -2010), (2690, -1930)], 14), ([(2600, -2640), (2720, -2560), (2760, -2480), (2900, -2420)], 12), ([(3390, -2010), (3420, -2120), (3320, -2210), (3300, -2300)], 13), ([(3890, -2230), (4000, -2310), (4060, -2390), (4170, -2380)], 14)]
# Ravines in the ash: a flat floor between walls, open at both ends. Points, half width of the floor, depth.
RAVINES = [([(2740, -3400), (2610, -3440), (2500, -3500), (2420, -3560)], 9, 15), ([(3010, -2880), (3010, -2790)], 9, 9), ([(3480, -3390), (3610, -3330), (3760, -3290), (3900, -3270), (4050, -3220)], 10, 14), ([(3150, -3720), (3200, -3700), (3330, -3790), (3420, -3920), (3460, -4060)], 9, 14), ([(2560, -2790), (2640, -2690), (2720, -2620), (2820, -2570)], 9, 12), ([(4200, -3480), (4310, -3520), (4420, -3480), (4560, -3500)], 9, 14), ([(2700, -2060), (2830, -2090), (2960, -2130), (3080, -2200)], 9, 12)]


def spokes(w, x0, z0, seed, lobes, amount):
    """A number that changes with the direction seen from a point, and a little with the distance: spurs."""
    dx, dz = w.xs - x0, w.zs - z0
    r = np.hypot(dx, dz) + 1e-3
    return 1 + amount * 2 * fbm(dx / r * lobes + dx / 900, dz / r * lobes + dz / 900, SEED + seed, 1.0, 4)


def cones(w, floor, edge, target, sea):
    """The skirts lie on the floor, the cones are rock over it, the craters are ground again, and through every broken rim one can go."""
    info = {}
    for i, (name, x0, z0, top, rim, flat, low, gap, second, skirt, reach) in enumerate(CONES):
        r, ang = np.hypot(w.xs - x0, w.zs - z0), np.arctan2(w.xs - x0, w.zs - z0)
        around = float(np.median(floor[(r < rim * 1.7) & (r > rim)]))
        foot = rim + (top - around) / 1.5
        near = (r < foot * 1.5 + 4 * reach) & ~sea
        spur, lip = spokes(w, x0, z0, 770 + i, 2.6, 0.15) * (1 + 0.22 * w.noise(60 + i, 170, 3)), spokes(w, x0, z0, 780 + i, 1.4, 0.24)
        out = np.maximum(r * (1 + 0.25 * w.noise(66, 420, 2)) - foot, 0)
        ash = around + skirt - floor
        floor = np.where(near, floor + np.maximum(ash, 0) * np.exp(-(out / (1.25 * reach)) ** 1.4), floor)
        # The rim is torn: highest across from the breach, low beside it, notched in between.
        off = np.abs(np.angle(np.exp(1j * (ang - gap))))
        crown = top * (0.93 + 0.07 * lip) + 22 * (lip - 1) - (top - low) * (0.62 * np.exp(-(off / 0.5) ** 2) + 0.16 * np.exp(-(off / 1.3) ** 2))
        inner = flat * (0.85 + 0.3 * (spokes(w, x0, z0, 790 + i, 1.7, 0.5) - 0.5))
        t = np.clip((r - rim * lip) / (foot * spur - rim * lip + 1e-3), 0, 1)
        shell = np.where(r > rim * lip, floor + (crown - floor) * (1 - t) ** 1.12, low + (crown - low) * np.clip((r - inner) / (rim * lip - inner + 1e-3), 0, 1) ** 0.75)
        rock = np.minimum(r - inner, foot * spur - r)
        inside = r < rim * lip * 0.98
        floor = np.where(inside, low + 1.6 * w.noise(30 + i, 60, 3), floor)
        edge = np.where(near, np.where(inside, np.maximum(rock, -60), np.maximum(edge, rock)), edge)
        target = np.where(near & (rock > 0), shell, target)
        info[name] = dict(x=x0, z=z0, low=low, rim=rim, foot=foot, inner=flat)
        if name in POOLS.values():
            # The pool leaves a shore to walk on: broad on one side, hardly any on the other.
            u, v = w.xs - x0 + 0.13 * flat, w.zs - z0 - 0.08 * flat
            e = np.hypot(u, v) * (1 + 0.5 * w.noise(70 + i, flat * 0.9, 3)) - flat * (0.56 if flat > 100 else 0.66)
            floor = np.where(e < 14, np.where(e < 0, low - 3.4 - 2.6 * smooth(0, 9, -e), low - 3.0 + 3.6 * smooth(0, 8, e)), floor) * inside + floor * ~inside
            info[name]['pool'] = (e < 6) & inside
        # Through the breach, level enough to walk beside what runs there.
        a = np.linspace(flat * 0.5, foot * 1.12, 24)
        px, pz = x0 + np.sin(gap) * a, z0 + np.cos(gap) * a
        px, pz = B.way(list(zip(px, pz)), 40 + i, 10)
        floor, edge = passage(w, floor, edge, px, pz, None, low, 34 if rim > 150 else 24)
        if second is not None:
            a = np.linspace(flat * 0.7, foot * 1.1, 24)
            px, pz = B.way(list(zip(x0 + np.sin(second + 0.0018 * (a - rim)) * a, z0 + np.cos(second + 0.0018 * (a - rim)) * a)), 50 + i, 12)
            d = np.hypot(px - x0, pz - z0)
            up = low + (46 if rim > 150 else 14) - 0.42 * np.abs(d - rim)
            floor, edge = passage(w, floor, edge, px, pz, up, low, 11, wide_at=(rim, 9))
            j = int(np.argmin(np.abs(d - rim)))
            info[name]['saddle'] = (float(px[j]), float(pz[j]))
    return floor, edge, target, info


def passage(w, floor, edge, x, z, over, start, half, wide_at=None):
    """A way through rock from `start` to whatever the ground is at its other end; `over`: a saddle it has to climb."""
    s = H.along(x, z)
    end = float(w.at(floor, x[-1:], z[-1:])[0])
    lv = start + (end - start) * smooth(0.1, 0.95, s / s[-1])
    if over is not None:
        lv = np.maximum(lv, over)
        lv = H.ease(lv, 1.5)
    hw = half * (1 + 0.5 * fbm(s, np.full(len(s), x[0] * 0.13), SEED + 765, 60, 2))
    if wide_at:
        hw = hw + wide_at[1] * np.exp(-((s - s[int(np.argmax(lv))]) / 16) ** 2)
    win, d, (l, h) = w.path(x, z, [lv, hw], half + 60)
    ragged = d + 5 * w.noise(36, 34, 3)[win]
    e = ragged - h
    k = 1 - smooth(6, 30, e)
    fade = 1 - smooth(0.86, 1.0, 0)  # the line ends on the ground outside, level with it
    floor[win] = floor[win] + (l - floor[win]) * k * fade
    edge[win] = np.minimum(edge[win], e)
    return floor, edge


def cold(w, floor, away):
    """Tongues of old lava: a wall in front, a rough back, and at the upper end one can get on."""
    mark = np.zeros(w.shape, np.float32)
    rough = 1 + 0.8 * w.noise(40, 55, 3)
    for i, (pts, half, high) in enumerate(COLD):
        x, z = B.way(pts, 60 + i, 14)
        s = H.along(x, z) / H.along(x, z)[-1]
        hw = half * (0.42 + 0.58 * smooth(0.1, 0.85, s)) * (1 + 0.6 * fbm(s * 500, np.full(len(s), i * 7.7), SEED + 766, 110, 2))
        win, d, (h, t) = w.path(x, z, [hw, s], half * 2 + 30)
        e = d * rough[win] - h
        body = high * smooth(0.0, 0.5, t) * (1 - smooth(-5.5, 0.5, e))
        # Its edges stand a little higher than its back.
        body = body * smooth(4, 34, away[win] + 8 * rough[win])
        body = body * (0.78 + 0.22 * np.exp(-((e + 9) / 6) ** 2)) + 0.8 * w.noise(41, 16, 2)[win] * smooth(0, 3, body)
        old = mark[win]
        floor[win] = floor[win] + np.maximum(body - old, 0)
        mark[win] = np.maximum(old, body)
    return floor, mark


def scarps(w, floor, away):
    for i, (pts, high) in enumerate(SCARPS):
        x, z = B.way(pts, 100 + i, 24)
        s = H.along(x, z)
        up = high * np.minimum(smooth(0, 90, s), smooth(0, 90, s[-1] - s)) * (1 + 0.7 * fbm(s, np.full(len(s), i * 2.9), SEED + 774, 90, 3))
        win, d, (h,), side = w.path(x, z, [up], high / 0.17 + 40, True)
        u = np.where(side > 0, -d, d) + 9 * w.noise(43, 45, 3)[win]
        floor[win] += np.where(u > -h / 2.6, h * np.clip(1 + np.minimum(u, 0) * 2.6 / np.maximum(h, 0.1), 0, 1) * (1 - smooth(0, 1, np.maximum(u, 0) * 0.17 / high)), 0) * smooth(10, 60, away[win])
    return floor


def ravines(w, floor, away):
    for i, (pts, half, deep) in enumerate(RAVINES):
        x, z = B.way(pts, 80 + i, 16)
        s = H.along(x, z)
        hw = half * (1 + 0.6 * fbm(s, np.full(len(s), i * 3.1), SEED + 767, 70, 2))
        dp = deep * np.minimum(smooth(0, 70, s), smooth(0, 70, s[-1] - s))
        win, d, (h, p) = w.path(x, z, [hw, dp], half + 40)
        e = d + 6 * w.noise(42, 30, 3)[win] - h
        floor[win] -= p * (1 - smooth(0, 1.0 + p / 2.0, e)) * smooth(10, 60, away[win])
    return floor


def routes(w, floor, coast, info):
    """Where every stream, arm and lobe runs, how high it stands and how wide it gets."""
    parents, beds = {}, []
    for i, st in enumerate(STREAMS):
        x, z = B.way(st['pts'], 90 + i, 15)
        if st['mouth'] == 'fan':
            x, z = to_sea(w, x, z, coast)
        s = H.along(x, z)
        lv = np.minimum.accumulate(H.ease(w.at(floor, x, z).astype(float), 3) - 2.4)
        if st['cone']:
            pool = info[st['cone']]['low'] - 3.4
            lv = np.minimum(lv, pool)
            lv[s < info[st['cone']]['inner'] * 0.6] = pool
        lv = np.maximum(B.falls(lv, s, 90 + i), 0.0)
        if st['mouth'] == 'fan':
            lv = np.where(s > s[-1] - 95, np.minimum(lv, 2.6 * (s[-1] - s) / 95), lv)
            lv = np.minimum.accumulate(lv)
        half = B.widths(lv, s, st['half'], 90 + i)
        for of, k, wide, long in FIELDS:
            if of == st['id']:
                near = np.exp(-((s - k * s[-1]) / long) ** 2)
                half = half + np.maximum(wide - half, 0) * near
                # It stands level there, like a pond.
                lv = lv + (np.interp(k * s[-1], s, lv) - lv) * smooth(0.45, 0.85, near)
        lv = np.minimum.accumulate(lv)
        half = B.H.ease(half, 1.5)
        if st['head'] == 'fissure':
            half = np.where(s < 90, 3.2 + (half - 3.2) * smooth(30, 90, s), half)
        crust = np.clip(0.12 + 0.62 * s / s[-1] + 0.5 * fbm(s, np.full(len(s), i * 4.1), SEED + 768, 90, 2) - 2.2 * np.maximum(-np.gradient(lv, s), 0), 0, 0.92)
        # At the foot of a fall it gathers, and there it is cold enough for a crust.
        pool = B.pools(lv, s, half, 5.0)
        half = half + 0.9 * st['half'] * pool
        crust = np.maximum(crust, 0.85 * pool * smooth(8, 20, np.convolve(pool, np.ones(5) / 5, 'same') * 20))
        k = s / s[-1]
        # It goes under where it runs level and narrow, never on the edge of a fall.
        slope = np.maximum(-np.gradient(H.ease(lv, 2), s), 0)
        under = [float(k[int(np.argmin(np.where(np.abs(k - at) < 0.07, np.convolve(slope, np.ones(9) / 9, 'same') * 12 + half / 45 + np.abs(k - at) * 4, 1e9)))]) for at in st['under']]
        parents[st['id']] = one = dict(id=st['id'], x=x, z=z, level=lv, half=half, crust=crust, k=k, head=st['head'], mouth=st['mouth'], cut=under, seed=90 + i)
        beds.append(one)
    for j, (of, k0, k1, off, side, half) in enumerate(ARMS):
        o = parents[of]
        m = (o['k'] >= k0) & (o['k'] <= k1)
        x, z, lv, t = o['x'][m], o['z'][m], o['level'][m], np.linspace(0, 1, m.sum())
        dx, dz = H.ease(np.gradient(x), 6), H.ease(np.gradient(z), 6)
        l = np.hypot(dx, dz) + 1e-9
        out = off * side * np.sin(np.pi * t) ** 0.62 * (1 + 0.5 * fbm(t * 300, np.full(len(t), j * 3.3), SEED + 769, 110, 2))
        ax, az = H.ease(x + dz / l * out, 2), H.ease(z - dx / l * out, 2)
        ax[0], az[0], ax[-1], az[-1] = x[0], z[0], x[-1], z[-1]
        # It leaves the stream at once and comes back to it at once: the two touch at one point at either end.
        own = np.hypot(ax - x, az - z) > 3.2
        own[[0, -1]] = True
        ax, az, lv, t, crust = ax[own], az[own], lv[own], t[own], o['crust'][m][own]
        s = H.along(ax, az)
        beds.append(dict(id='arm', x=ax, z=az, level=lv, half=B.widths(lv, s, half, 120 + j), crust=np.clip(crust + 0.15, 0, 0.95), k=t, head='fork', mouth='stream', cut=[], seed=120 + j, of=o, m=m))
    for j, (of, k0, (ox, oz), _side, half) in enumerate(LOBES):
        o = parents[of]
        # It leaves where the stream runs level for a while, never beside a fall, and it stays on land.
        so = H.along(o['x'], o['z'])
        after = np.interp(np.minimum(so + 150, so[-1]), so, o['level'])
        before = np.interp(np.maximum(so - 25, 0), so, o['level'])
        x = z = None
        for i0 in np.argsort(before - after + 45 * np.abs(o['k'] - k0), kind='stable'):
            if abs(o['k'][i0] - k0) > 0.16 or before[i0] - after[i0] > 9:
                continue
            a, b = o['x'][i0], o['z'][i0]
            # Away from the stream, not along with it.
            lo, hi = max(i0 - 4, 0), min(i0 + 4, len(o['x']) - 1)
            dx, dz = o['x'][hi] - o['x'][lo], o['z'][hi] - o['z'][lo]
            dx, dz, far = dx / np.hypot(dx, dz), dz / np.hypot(dx, dz), np.hypot(ox, oz)
            side = 1 if ox * dz - oz * dx >= 0 else -1
            px, pz = far * (0.42 * dx + 0.9 * side * dz), far * (0.42 * dz - 0.9 * side * dx)
            x, z = B.way([(a, b), (a + 0.12 * far * (dx * 0.5 + side * dz), b + 0.12 * far * (dz * 0.5 - side * dx)), (a + px * 0.5 + pz * 0.1, b + pz * 0.5 - px * 0.1), (a + px, b + pz)], 140 + j, 9)
            if w.at(coast, x, z).min() > 45:
                break
            x = None
        if x is None:
            print('  no room for a lobe of', of, k0)
            continue
        s = H.along(x, z)
        t = s / s[-1]
        lv = np.minimum(o['level'][i0] - 0.02 * s, H.ease(w.at(floor, x, z).astype(float), 3) - 0.4)
        # Lava builds itself up: it goes over a hollow and does not drop into it.
        lv = np.minimum.accumulate(np.maximum(lv, o['level'][i0] - 0.11 * s))
        lv[0] = o['level'][i0]
        beds.append(dict(id='lobe', x=x, z=z, level=lv, half=half * (0.8 + 0.9 * t), crust=np.clip(0.45 + 0.6 * t, 0, 1), k=t, head='fork', mouth='crust', cut=[], seed=140 + j))
    return beds


def dig(w, floor, edge, beds):
    """Every stream gets a bed. Returns the ground, how far every cell is from the nearest bed, and how much of the land by it is young rock."""
    away, shell = np.full(w.shape, 1e9, np.float32), np.zeros(w.shape, np.float32)
    # The ground first: it comes to meet the lava over eighty metres; then the beds, the main streams last.
    n1, n2, n3 = w.noise(50, 34, 3), w.noise(51, 13, 2), w.noise(55, 24, 2)
    for b in beds:
        turn = B.turning(b['x'], b['z'])
        levee = 6.5 + 2.5 * fbm(H.along(b['x'], b['z']), np.full(len(b['x']), b['seed'] * 2.3), SEED + 770, 80, 2) * 2
        b['bedL'] = b['half'] + np.clip(levee * (1 + 0.5 * turn), 4, 14)
        b['bedR'] = b['half'] + np.clip(levee * (1 - 0.5 * turn), 4, 14)
        b['bank'] = np.clip(1.5 + 0.09 * b['half'] + 1.2 * fbm(H.along(b['x'], b['z']), np.full(len(b['x']), b['seed'] * 1.3), SEED + 771, 120, 2), 0.9, 4.2) * (1.9 if b['head'] == 'fissure' else 1) ** (1 - smooth(0.05, 0.25, b['k']))
        if b['mouth'] == 'fan':
            b['bank'] = np.where(b['level'] < 2.6, np.minimum(b['bank'], 0.5 + 0.5 * b['level']), b['bank'])
        b['deep'] = 1.6 + 0.09 * b['half']
        b['calm'] = H.ease(b['level'], 9)
        b['shore'] = np.ones(len(b['x']))
        if b['mouth'] == 'crust':
            b['shore'] = 1 - 0.95 * smooth(0.72, 1.0, b['k'])
        if b['head'] == 'fissure':
            b['shore'] = b['shore'] * smooth(-0.02, 0.05, b['k'])
        for at in b['cut']:
            # Under its crust: what is left of the surface runs to a point at both ends.
            s = H.along(b['x'], b['z'])
            gap = np.abs(s - at * s[-1])
            b['shore'] = b['shore'] * smooth(15, 42, gap)
            b['crust'] = np.maximum(b['crust'], 1 - smooth(20, 60, gap))
        win, d, (lv, bl, br, calm), side = w.path(b['x'], b['z'], [b['level'], b['bedL'], b['bedR'], b['calm']], 190, True)
        bed = np.where(side > 0, bl, br)
        lv = B.headwall(lv, calm, d - bed, side * (1 if b['seed'] % 2 else -1))
        floor[win] = B.meet(floor[win], lv + 1.0 + 0.5 * n1[win], np.maximum(d - bed, 0), 30 + 34 * np.clip(0.5 + 1.4 * w.noise(54, 150, 2)[win], 0, 1))
        edge[win] = np.minimum(edge[win], d - bed - 14 + 8 * n1[win])
    for a in [b for b in beds if b['id'] == 'arm']:
        # The island: rock the stream has not got over.
        o = a['of']
        win, d, (bl,) = w.path(a['x'], a['z'], [a['bedL']], 100)
        win2, d2, (br,) = w.path(o['x'][a['m']], o['z'][a['m']], [o['bedL'][a['m']]], 100)
        full, full2 = np.full(w.shape, 1e3, np.float32), np.full(w.shape, 1e3, np.float32)
        full[win], full2[win2] = d - bl, d2 - br
        px, pz = np.r_[a['x'], o['x'][a['m']][::-1]], np.r_[a['z'], o['z'][a['m']][::-1]]
        ring = np.stack([(px - w.x0) / 5, (pz - w.z0) / 5], 1).astype(np.int32)
        within = np.zeros(w.shape, np.uint8)
        cv2.fillPoly(within, [ring], 1)
        room = np.where(within > 0, np.minimum(full, full2) + 5 * n1, 0)
        floor += (3 + 5 * np.clip(room / 40, 0, 1)) * smooth(1, 6, room)
    shores = []
    for b in sorted(beds, key=lambda b: ('toe', 'lobe', 'arm').index(b['id']) if b['id'] in ('toe', 'lobe', 'arm') else 3):
        win, d, (lv, half, bl, br, bank, deep, shore), side = w.path(b['x'], b['z'], [b[k] for k in ('level', 'half', 'bedL', 'bedR', 'bank', 'deep', 'shore')], 60, True)
        bed = np.where(side > 0, bl, br)
        broad = smooth(16, 34, half)
        line = np.maximum(half * shore * np.clip(0.87 - 0.10 * broad + (0.42 + 0.5 * broad) * n1[win] + 0.16 * n2[win], 0.5, 1.0), 0.01)
        e = d - line
        old = floor[win]
        inside = lv - 0.12 - deep * (1 - np.clip(d / line, 0, 1) ** 2.4) * smooth(0, 0.3, shore)
        # Rafts of cooled crust, frozen fast.
        inside = inside + broad * (deep + 1.3) * smooth(0.17, 0.27, n3[win]) * smooth(4, 12, -e)
        rim = lv + 0.35 + bank * smooth(0, np.maximum((bed - line) * 0.75, 2.5), e) * (1 + 0.5 * n2[win])
        # Where it has gone under, plates of crust lie across it.
        roof = lv + 1.4 + 1.1 * n2[win]
        rim = roof + (rim - roof) * smooth(0.05, 0.6, shore)
        out = old + (np.maximum(rim, old) - old) * (1 - smooth(bed, bed + 11, d))
        new = np.where((e < 0) & (shore > 0.02), inside, np.where(d < bed + 11, np.where(d < bed, rim, out), old))
        sea = smooth(-2.5, -0.5, old)
        new = np.where(e < 0, new, old + (new - old) * sea)
        # Another stream's bed is not filled up again.
        keep = away[win] < 0
        floor[win] = np.where(keep, np.minimum(old, new), new)
        away[win] = np.minimum(away[win], np.where(e < 0, e, np.maximum(d - bed, 0.01)))
        # Beside a fall the dam is as high as the stream above it.
        top = np.array([b['level'][max(0, i - 2):i + 1].max() if b['level'][i] > 6 else b['level'][i] for i in range(len(b['x']))])
        _w, _d, (above,) = w.path(b['x'], b['z'], [top], 60)
        shores.append((win, e, above, sea))
        shell[win] = np.maximum(shell[win], 1 - smooth(4, 46, d - bed + 14 * n1[win]))
    # What stands higher than the ground beside it needs a dam: young rock, a few metres broad, and steep on the outside.
    for win, e, lv, sea in shores:
        dam = lv + 0.5 - 1.5 * np.maximum(e - 7, 0)
        floor[win] = np.where((e >= 0) & (e < 45) & (away[win] >= 0) & (sea > 0.5) & (lv > 6), np.maximum(floor[win], dam), floor[win])
    return floor, edge, away, shell


def to_sea(w, x, z, coast):
    """The line runs on until it lies well out in the water; the land comes after it as a fan."""
    k = np.flatnonzero(w.at(coast, x, z) < 6)
    if len(k):
        x, z = x[:k[0] + 1], z[:k[0] + 1]
    dx, dz = x[-1] - x[-6], z[-1] - z[-6]
    l = np.hypot(dx, dz)
    out = np.arange(1, 13) * 8.0
    return np.r_[x, x[-1] + dx / l * out], np.r_[z, z[-1] + dz / l * out]


def fans(w, floor, beds):
    """What has run into the sea stands there as black land, in lobes, low, with a little cliff all round."""
    made = np.zeros(w.shape, np.float32)
    arms = []
    for b in [b for b in beds if b['mouth'] == 'fan']:
        x, z = b['x'], b['z']
        i = len(x) - 13
        dx, dz = x[-1] - x[i], z[-1] - z[i]
        l = np.hypot(dx, dz)
        dx, dz = dx / l, dz / l
        u, v = (w.xs - x[i]) * dx + (w.zs - z[i]) * dz, (w.zs - z[i]) * dx - (w.xs - x[i]) * dz
        r, a = np.hypot(u, v * 0.86), np.arctan2(v, u)
        size = 118 + 26 * (b['half'][i] - 9) / 5
        lobes = size * (1 + 0.55 * fbm(np.cos(a) * 1.9 + b['seed'], np.sin(a) * 1.9, SEED + 772, 1.0, 3)) * np.clip(1.05 - 0.28 * np.abs(a), 0.2, 1)
        e = r - lobes + 9 * w.noise(52, 30, 3)
        top = (1.9 + 2.2 * np.clip(1 - r / lobes, 0, 1) ** 0.7 + 0.9 * w.noise(53, 22, 2)) * (1 - smooth(-4, 1.5, e)) - 4 * smooth(-3, 3, e)
        sea = (floor < 1.5) & (r < size * 2)
        floor[:] = np.where(sea & (e < 2), np.maximum(floor, top), floor)
        made = np.maximum(made, np.where(e < 6, 1 - smooth(-4, 6, e), 0))
        for q, turn in enumerate((-0.85, 0.75, 0.3)):
            far = float(np.median(lobes[(np.abs(a - turn) < 0.06) & (r < size * 1.5)])) * 0.98
            t = np.linspace(0, 1, 12)
            bent = turn * (0.35 + 0.65 * t)
            px, pz = x[i + 1] + (dx * np.cos(bent) - dz * np.sin(bent)) * far * t, z[i + 1] + (dz * np.cos(bent) + dx * np.sin(bent)) * far * t
            px, pz = B.way(list(zip(px, pz)), b['seed'] * 3 + q, 6)
            if q < 2 or b['half'][i] > 11:
                n = len(px)
                k = np.linspace(0, 1, n)
                arms.append(dict(id='toe', x=px, z=pz, level=b['level'][i + 1] * (1 - k) ** 0.8, half=(3.4 + 1.6 * (q % 2)) * (1 + 0.5 * k), crust=0.35 + 0.35 * k, k=k, head='fork', mouth='fan', cut=[], seed=b['seed'] * 3 + q))
    return floor, arms, made


def ribs(w, floor, edge, target, away, coast, sites, roads):
    """What is harder than ash stands where the ash has gone: ribs of rock that run out from the cones, and the necks of volcanoes nobody remembers."""
    clear = np.minimum(np.where(away < 1e8, away, 1e3) - 26, coast - 30)
    for q in sites:
        clear = np.minimum(clear, np.hypot(w.xs - q['x'], w.zs - q['z']) - q['r'] - 34)
    fiery = w.share['cinderlands'] * (w.inside > 60)

    def put(d, half, high):
        nonlocal edge, target
        e = np.minimum(half - d, 0.8 * clear)
        rock = (e > 0) & (fiery > 0.6)
        up = floor + high * np.clip(e / np.maximum(half, 1), 0, 1) ** 0.55
        target = np.where(rock, np.maximum(target, up), target)
        edge = np.where(rock, np.maximum(edge, e), edge)

    ragged = 1 + 0.7 * w.noise(44, 42, 3)
    for i, (name, x0, z0, top, rim, flat, low, gap, second, skirt, reach) in enumerate(CONES):
        foot = rim + (top - low) / 1.5
        many = 7 if rim > 150 else 4
        for k in range(many):
            a = gap + 0.75 + (2 * np.pi - 1.5) * (k + 0.25 + 0.5 * roll_(i, k)) / many
            if second is not None and abs(np.angle(np.exp(1j * (a - second)))) < 0.42:
                continue
            long = foot * (0.45 + 0.6 * roll_(i, k + 20))
            t = np.linspace(0, 1, 8)
            r, b = foot * 0.72 + long * t, a + 0.35 * (roll_(i, k + 40) - 0.5) * t
            x, z = B.way(list(zip(x0 + np.sin(b) * r, z0 + np.cos(b) * r)), 300 + 10 * i + k, 13)
            s = np.linspace(0, 1, len(x))
            half = (19 - 9 * s) * (1 + 0.7 * fbm(s * long, np.full(len(s), k * 3.3 + i), SEED + 775, 70, 2)) * smooth(-0.35, 0.1, 0.62 + 1.4 * fbm(s * long, np.full(len(s), k * 1.7 + i), SEED + 776, 95, 2) - 0.45)
            win, d, (h, q) = w.path(x, z, [np.maximum(half, 0.1), s], 60)
            full, hw, fall = np.full(w.shape, 1e3, np.float32), np.ones(w.shape, np.float32), np.ones(w.shape, np.float32)
            full[win], hw[win], fall[win] = d * ragged[win], h, q
            put(full, hw, (30 - 17 * fall))
    made = []
    for k in range(400):
        x, z = w.x0 + roll_(k, 1) * (w.shape[1] * 5), w.z0 + roll_(k, 2) * (w.shape[0] * 5)
        i = int((z - w.z0) / 5), int((x - w.x0) / 5)
        if i[0] >= w.shape[0] or i[1] >= w.shape[1] or fiery[i] < 0.8 or clear[i] < 45 or edge[i] > -30 or any(np.hypot(x - a, z - b) < 330 for a, b in made):
            continue
        made.append((x, z))
        turn, half = 6.28 * roll_(k, 3), 16 + 22 * roll_(k, 4)
        u, v = (w.xs - x) * np.cos(turn) + (w.zs - z) * np.sin(turn), (w.zs - z) * np.cos(turn) - (w.xs - x) * np.sin(turn)
        put(np.hypot(u / (1.1 + 1.1 * roll_(k, 5)), v) * ragged, np.full(w.shape, half, np.float32), 18 + 30 * roll_(k, 6))
    return edge, target


def roll_(a, b):
    from sculpt import roll
    return roll(a * 131 + 7, b * 17 + 3, 11)


def settled(w, h, lines, say):
    """Every line of lava lies on the ground there is in the end: its depth is what one measures, and where it would hang in the air it ends."""
    out = []
    for r in lines:
        if not r.get('shaped') or r['kind'] != 'lava':
            out.append(r)
            continue
        next_ = np.r_[r['level'][1:], r['level'][-1]]
        under = np.minimum(r['level'], next_) - w.at(h, r['x'], r['z'])
        hangs = np.flatnonzero(under > r['deep'] + np.where((np.arange(len(under)) < 5) & (r['head'] == 'fork'), 7.0, 2.4))
        n = len(r['x'])
        if len(hangs):
            say(f"  hangs: {r['head']} > {r['mouth']} at {r['x'][hangs[0]]:.0f}, {r['z'][hangs[0]]:.0f}, {under[hangs].max():.0f} m, point {hangs[0]} of {n}")
            if r['head'] == 'fork' and r['mouth'] == 'crust':
                n = hangs[0]
        if n < 5:
            continue
        cut = {k: (v[:n] if isinstance(v, np.ndarray) else v) for k, v in r.items()}
        # Where an arm parts from its stream it still lies in the deeper bed of that one.
        room = np.where((np.arange(n) < 5) & (r['head'] == 'fork'), 7.0, 2.4)
        cut['deep'] = np.clip(np.maximum(cut['deep'], under[:n]), 0.4, cut['deep'] + room)
        out.append(cut)
    return out


def written(beds):
    """The beds as lines for the file: where a stream goes under its crust one line ends and the next begins."""
    out = []
    for b in beds:
        s, n = H.along(b['x'], b['z']), len(b['x'])
        parts, first = [], 0
        for at in b['cut']:
            a, c = int(np.searchsorted(s, at * s[-1] - 14)), int(np.searchsorted(s, at * s[-1] + 14))
            parts.append((first, a + 1))
            first = c
        parts.append((first, n))
        for i, (a, c) in enumerate(parts):
            m = slice(a, c)
            out.append(dict(kind='lava', x=b['x'][m], z=b['z'][m], level=b['level'][m], half=np.maximum(b['half'][m], 1.2), bedL=b['bedL'][m], bedR=b['bedR'][m], deep=b['deep'][m], bank=b['bank'][m], crust=b['crust'][m],
                            head=b['head'] if i == 0 else 'vent', mouth=b['mouth'] if i == len(parts) - 1 else 'crust', area=0.0, shaped=1))
    return out
