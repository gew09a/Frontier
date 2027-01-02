"""Where the rivers of the coast meet the sea. Last of all steps, on the finished files: python3 frontmouths.py [folder] (frontline.py runs it by itself when it has written them).

Until here a river is a line with a bed and banks of its own, cut in by the game as it goes along. That ends badly at the sea: the line ran on for seventy metres, bed, banks and round end, out
on the open water. So the line stops at the shore, and over its last stretch the heights take over from it (`open` in the layer `beds`: nought, the game digs the bed; one, it lies in the map).
In the heights a mouth opens: wider and shallower the nearer the sea, one shore flatter than the other, banks that lie back, sand that lies under water before it as far as the floor allows, and no
ground anywhere over the sea. Nothing changes further than `REACH` metres from a mouth; roads, fords and bridges stay as they are."""
import json
import os
import sys
import zlib

import numpy as np
from scipy import ndimage as nd

from native import fbm
from pack import LOW, STEP, predicted
from relief import smooth

FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'packages', 'shared', 'assets', 'frontline')
HALF_M, CELL, MAP, SEED, REACH, SEA = 5120, 5.0, 10.0, 90210, 250, 255
# river: as in saltmouth.py. long: metres over which it opens. wide: metres it gains by then on its left and on its right, looking downstream. lower: between these two distances from the sea its water comes down to
# the sea's height. fan: how far out its sand lies under water. drift: to which side the sea carries it (-1 left, 1 right). flat: rise of the shore on its left and right. path: so far from a path or road the ground is no water (9).
MOUTHS = [
    dict(river='Saltmouth River', long=150, wide=(22, 44), lower=(60, 5), fan=125, drift=-0.5, flat=(0.09, 0.05)),
    dict(river='Camp Brook', long=62, wide=(34, 0), lower=(46, 8), fan=80, drift=0.4, flat=(0.05, 0.10), path=22),
    dict(river='North Brook', long=56, wide=(13, 22), lower=(30, 5), fan=85, drift=0.3, flat=(0.10, 0.07)),
    dict(river='Mill Stream', long=42, wide=(26, 17), lower=(30, 5), fan=70, drift=-0.4, flat=(0.06, 0.08)),
    # These two come together on the strand: the smaller one ends in the greater, and they have one mouth.
    dict(river='Reed Brook', long=85, wide=(20, 15), lower=(30, 5), fan=90, drift=0.5, flat=(0.06, 0.05), on=1, takes=dict(river='Ridge Brook', long=70, wide=(6, 9))),
]


def load(folder):
    with open(os.path.join(folder, 'land.json'), encoding='utf8') as f:
        meta = json.load(f)
    with open(os.path.join(folder, 'land.bin'), 'rb') as f:
        blob = f.read()
    return meta, {l['name']: blob[l['at']:l['at'] + l['bytes']] for l in meta['layers']}


def unpacked(meta, packed, name):
    l = next(l for l in meta['layers'] if l['name'] == name)
    raw = zlib.decompress(packed[name])
    if l['type'] == 'lines':
        return np.frombuffer(raw, '<i2').reshape(5 if name == 'beds' else 4, -1).astype(np.int64)
    n = l['n']
    if l['type'] == 'u8':
        return np.frombuffer(raw, np.uint8).reshape(n, n).copy()
    if l['type'] == 'd8':
        return np.cumsum(np.cumsum(np.frombuffer(raw, np.uint8).reshape(n, n).astype(np.int64), 0), 1).astype(np.uint8)
    a = np.frombuffer(raw, np.uint8).astype(np.int64)
    z = a[:n * n] | (a[n * n:] << 8)
    return (np.cumsum(np.cumsum(np.where(z & 1, -((z + 1) >> 1), z >> 1).reshape(n, n), 0), 1) & 0xFFFF)


def along(x, z):
    return np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]


def beside(x, z, px, pz):
    """Of every spot: metres to a line, on which side of it (1 left, looking along), and how far along the line."""
    s, best = along(px, pz), np.full(x.shape, 1e9)
    side, far = np.ones(x.shape), np.zeros(x.shape)
    for i in range(len(px) - 1):
        dx, dz = px[i + 1] - px[i], pz[i + 1] - pz[i]
        t = np.clip(((x - px[i]) * dx + (z - pz[i]) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1)
        d = np.hypot(x - px[i] - t * dx, z - pz[i] - t * dz)
        k = d < best
        best, side, far = np.where(k, d, best), np.where(k, np.where((x - px[i]) * dz - (z - pz[i]) * dx >= 0, 1, -1), side), np.where(k, s[i] + t * (s[i + 1] - s[i]), far)
    return best, side, far


def opened(folder=FOLDER, say=print):
    meta, packed = load(folder)
    layer = {l['name']: l for l in meta['layers']}
    assert not layer['beds'].get('open'), 'these mouths have been opened already: take the files as frontline.py writes them'
    H = unpacked(meta, packed, 'height') * STEP + LOW
    maps = {k: unpacked(meta, packed, k) for k in ('biomeA', 'biomeB', 'biomeW', 'lake', 'crag')}
    lines, beds, roads = [unpacked(meta, packed, k) for k in ('rivers', 'beds', 'roads')]
    names, counts = layer['rivers']['names'], layer['rivers']['counts']
    assert layer['beds']['of'] == list(range(len(names))) and layer['beds']['counts'] == counts
    at = np.r_[0, np.cumsum(counts)]
    river = {n: dict(x=lines[0, a:b] / 5, z=lines[1, a:b] / 5, level=lines[2, a:b] * 0.025, half=lines[3, a:b] * 0.02, left=beds[0, a:b] * 0.1, right=beds[1, a:b] * 0.1, deep=beds[2, a:b] * 0.02, bank=beds[3, a:b] * 0.02, open=np.zeros(b - a)) for n, a, b in zip(names, at[:-1], at[1:])}
    rx, rz, rh = roads[0] / 5, roads[1] / 5, (roads[3] % 10000) * 0.02
    was, mouths, beach = H.copy(), layer['beds']['mouths'][:], meta['biomes'].index('beach')
    get = lambda x, z: nd.map_coordinates(was, [(np.atleast_1d(z) + HALF_M) / CELL, (np.atleast_1d(x) + HALF_M) / CELL], order=1)

    for q, m in enumerate(MOUTHS):
        r = river[m['river']]
        # The shore as it was before any river: where the floor goes under the sea for good.
        y = get(r['x'], r['z'])
        end = int(np.flatnonzero(y >= 0)[-1]) + 1 + m.get('on', 0)
        mx, mz = float(r['x'][end]), float(r['z'][end])
        c0, c1, r0, r1 = [int(round((v + HALF_M) / CELL)) for v in (mx - REACH, mx + REACH, mz - REACH, mz + REACH)]
        win = np.s_[r0:r1 + 1, c0:c1 + 1]
        X, Z = np.meshgrid(c0 * CELL - HALF_M + CELL * np.arange(c1 - c0 + 1), r0 * CELL - HALF_M + CELL * np.arange(r1 - r0 + 1))
        N = was[win]
        lab, _n = nd.label(N < 0)
        sizes = np.bincount(lab.ravel()); sizes[0] = 0
        sea = lab == sizes.argmax()
        inland = (nd.distance_transform_edt(~sea) - nd.distance_transform_edt(sea)) * CELL
        # Rocks that stand in the sea by themselves stay as they are.
        lab, _n = nd.label(~sea)
        rock = (np.bincount(lab.ravel()) < 900)[lab] & ~sea
        noise = lambda seed, wave, octaves=3: fbm(X.astype(np.float32), Z.astype(np.float32), SEED + 7100 + 40 * q + seed, wave, octaves)
        near = (np.abs(rx - mx) < REACH + 20) & (np.abs(rz - mz) < REACH + 20) & (roads[3] < 10000)
        road = np.min([np.hypot(X - u, Z - w) - h for u, w, h in zip(rx[near], rz[near], rh[near])], 0) if near.any() else np.full(X.shape, 1e3)
        # Straight out to sea from the shore on: where the open water lies.
        gz, gx = np.gradient(nd.gaussian_filter(inland, 8))
        j, i = int(round((mz + HALF_M) / CELL)) - r0, int(round((mx + HALF_M) / CELL)) - c0
        out = -np.array([gx[j, i], gz[j, i]]); out /= np.hypot(*out)

        def form(r, end, m, tail):
            """Water's edge and floor of one river: metres beyond its edge (below nought: in it), floor, rise of the shore, and how much of all that counts here."""
            s0 = along(r['x'], r['z'])
            up = s0[end] - s0[:end + 1]
            first = int(np.flatnonzero(up <= m['long'] + 60)[0])
            x, z = np.r_[r['x'][first:end + 1], tail[0]], np.r_[r['z'][first:end + 1], tail[1]]
            d, side, far = beside(X, Z, x, z)
            s = along(x, z)[end - first] - far
            own = lambda k: np.interp(-s, -up[first:], r[k][first:end + 1])
            t = np.clip(1 - s / m['long'], 0, None)
            least = float(np.interp(-m['long'], -up, r['half'][:end + 1]))
            gain = np.where(side > 0, m['wide'][0], m['wide'][1]) * np.minimum(t, 1) ** 1.9 + np.maximum(-s, 0) * 1.1
            e = d - np.minimum(own('half'), least + 2) - gain - ((4.5 + 0.16 * sum(m['wide'])) * noise(1, 52) + 2.6 * noise(2, 17, 2)) * np.clip(1.4 * t, 0, 1)
            wide = np.minimum(own('half'), least + 2) + gain
            # How far beside it its own water reaches (the line's half width, as it is written below).
            reach = np.minimum(own('half'), least + 2) + max(m['wide']) * np.minimum(t, 1) ** 1.9 + 5 * smooth(0.12, 0.6, t)
            return dict(past=d - reach, e=e, s=s, t=np.minimum(t, 1), side=side, level=own('level'), deep=own('deep'), wide=wide)

        # Its water comes down to the sea before it gets there.
        s0 = along(r['x'], r['z'])
        up = s0[end] - s0
        lower = smooth(m['lower'][1], m['lower'][0], up)
        r['level'] = np.minimum.accumulate(r['level'] * lower)
        way = np.array([r['x'][end] - r['x'][end - 3], r['z'][end] - r['z'][end - 3]]); way /= np.hypot(*way)
        tail, p, steps = [], np.array([mx, mz]), 14
        for k in range(steps):
            b = min(1, (k + 1) / 5)
            v = way * (1 - b) + out * b; p = p + 6 * v / np.hypot(*v); tail.append(p)
        a = form(r, end, m, np.array(tail).T)
        ends = [(m['river'], end, m, None)]
        if 'takes' in m:
            o = river[m['takes']['river']]
            # Up to where it comes nearest to the greater one.
            d = np.hypot(o['x'][:, None] - r['x'][None, :end + 1], o['z'][:, None] - r['z'][None, :end + 1])
            k = int(d.min(1).argmin()); into = int(d[k].argmin())
            o['level'] = np.minimum.accumulate(np.maximum(o['level'], r['level'][into]))
            b = form(o, k, m['takes'], ([r['x'][into]], [r['z'][into]]))
            ends.append((m['takes']['river'], k, m['takes'], into))
            # Two that have become one: whichever lies lower at a spot has it.
            nearer = b['e'] < a['e']
            a = {f: np.where(nearer & (b['s'] > -6), b[f], a[f]) for f in a}
        e, t, side = a['e'], a['t'], a['side']
        # A road beside it keeps its bank; where one wades through there is none to keep.
        e = np.maximum(e, np.where(e > -m.get('path', 9) - 5, m.get('path', 9) - road, e))

        # ── On land: the floor of the mouth, and its shores ──
        v = np.clip(-e / np.maximum(0.8 * a['wide'], 1), 0, 1)
        shoal = 0.55 * np.clip(noise(3, 34) + 0.15, 0, 1) * t
        deep = a['deep'] + (0.95 - a['deep']) * t ** 1.3
        floor = a['level'] - 0.04 - np.maximum(deep * (1 - (1 - v) ** 2) - shoal * smooth(0.25, 0.6, v), 0.10 * smooth(0, 0.2, v))
        rise = np.where(side > 0, m['flat'][0], m['flat'][1]) * (1 + 0.5 * noise(4, 60))
        lies = (7 + 26 * t) * (1 + 0.55 * noise(5, 70))
        over = np.maximum(e - lies, 0)
        bank = a['level'] + 0.02 + rise * np.maximum(e, 0) + 0.06 * over ** 2
        much = smooth(0, 0.22, t)
        much = much * smooth(74, 46, e) * smooth(1, 0.72, np.hypot(X - mx, Z - mz) / (m['long'] + 75)) * smooth(12, 5, N - a['level']) * ~rock
        much = much * smooth(1, 9, road)
        land = np.where(e < 0, np.minimum(N, floor), np.minimum(N, bank))
        land = N + (land - N) * much

        # ── At sea: nothing but sand under water, in tongues, as far as the floor lets it lie ──
        side_way = np.array([out[1], -out[0]])
        u, w = (X - mx) * out[0] + (Z - mz) * out[1], (X - mx) * side_way[0] + (Z - mz) * side_way[1]
        w = w + m['drift'] * np.maximum(u, 0)
        rho = np.hypot(u, 0.85 * w) * (1 + 0.42 * noise(6, 75)) * 80 / m['fan']
        fan = -(0.62 + 0.022 * rho + 0.0007 * rho ** 2) + 0.38 * noise(7, 26) * smooth(0, 14, rho)
        sand = np.maximum(N, np.minimum(fan, -0.34) - 60 * smooth(REACH - 70, REACH - 15, np.hypot(X - mx, Z - mz)))
        # Where the floor goes under, one goes over into the other.
        k = smooth(9, -9, inland)
        new = land * (1 - k) + np.where(inland < 12, sand, land) * k
        new = np.where(inland > 0, np.minimum(new, N), np.minimum(new, np.maximum(N, -0.3)))
        # Soft under the water and along it: no step of the map's five metres shows.
        part = np.clip(np.abs(new - N) / 0.15, 0, 1) * smooth(1.6, 0.9, new)
        part = nd.maximum_filter(part, 3) * smooth(0, 0.3, np.maximum(t, smooth(1.6 * m['fan'], m['fan'], np.hypot(u, w)) * (inland < 0)))
        new = new + (nd.gaussian_filter(new, 0.9) - new) * part
        new = np.where(inland <= 0, np.minimum(new, np.maximum(N, -0.3)), new)
        new = np.where(rock, N, new)
        H[win] = np.where(np.abs(new - N) > 0.011, new, H[win])

        # ── Sand, what the sea fills, and no ledges ──
        M0 = np.s_[(r0 + 1) // 2:r1 // 2 + 1, (c0 + 1) // 2:c1 // 2 + 1]
        on = np.s_[((r0 + 1) // 2) * 2 - r0::2, ((c0 + 1) // 2) * 2 - c0::2]
        cut = lambda f: f[on][:maps['lake'][M0].shape[0], :maps['lake'][M0].shape[1]]
        sandy = cut(smooth(1.0, 0, e / (6 + 24 * t * (1 + 0.8 * noise(8, 55)))) * smooth(0.12, 0.5, t) * smooth(2.4, 1.3, new) * (inland > -40) * ((much > 0) | (inland <= 0)) * ~rock * (np.hypot(X - mx, Z - mz) < 130))
        A, B, W = maps['biomeA'][M0], maps['biomeB'][M0], maps['biomeW'][M0]
        most, some = (sandy > 0.5) & (A != beach), (sandy > 0.06) & (sandy <= 0.5) & (A != beach)
        B[most], W[most] = A[most], np.clip(255 * sandy[most], 128, 255)
        A[most] = beach
        B[some], W[some] = beach, np.minimum(W[some], np.clip(255 * (1 - sandy[some]), 128, 255))
        maps['crag'][M0] = np.round(maps['crag'][M0] * (1 - sandy)).astype(np.uint8)
        # Upstream of where it is as open as the sea the water is the river's, from there on the sea's.
        lake, by = maps['lake'][M0], cut((e < 16) & (inland > 0) & (much > 0))
        lake[by & cut(t >= 0.6) & (lake == 0)], lake[by & cut((t < 0.6) & (t > 0) & (a['past'] < -4)) & (lake == SEA)] = SEA, 0
        lake[by & cut((t > 0) & (a['past'] > -8) & (new < 0.1)) & (lake == 0)] = SEA

        # ── The lines: they end at the shore, and the map has their bed from there up ──
        for name, last, mm, into in ends:
            o = river[name]
            s0 = along(o['x'], o['z'])
            up = s0[last] - s0[:last + 1]
            t_ = np.clip(1 - up / mm['long'], 0, 1)
            opens = smooth(0.12, 0.6, t_)
            half = np.minimum(o['half'][:last + 1], np.interp(-mm['long'], -up, o['half'][:last + 1]) + 2) * (t_ > 0) + o['half'][:last + 1] * (t_ <= 0)
            more = max(mm['wide']) * t_ ** 1.9 + 5 * opens
            for f in o:
                o[f] = o[f][:last + 1].copy()
            o['left'] += half + more - o['half']; o['right'] += half + more - o['half']
            o['half'], o['open'] = half + more, opens
            o['bank'] = np.where(t_ > 0, np.minimum(o['bank'], 0.35 + 0.4 * o['level']), o['bank'])
            if into is not None:
                o['x'][-1], o['z'][-1] = r['x'][into], r['z'][into]
                mouths[names.index(name)] = 'river'
        d = np.abs(H[win] - was[win])
        say(f"  {m['river']} opens at ({mx:.0f}, {mz:.0f}): {(d > 0.005).sum()} heights, {d.max():.1f} m at most, {np.hypot(X - mx, Z - mz)[d > 0.005].max():.0f} m away at most")

    flat = lambda k, step: np.concatenate([np.round(river[n][k] / step) for n in names]).astype('<i2')
    write(folder, meta, packed, {
        'height': predicted(np.clip(np.round((H - LOW) / STEP), 0, 65535).astype(np.uint16), 'u16'),
        **{k: (maps[k].tobytes() if k != 'crag' and k != 'biomeW' else predicted(maps[k], 'u8')) for k in maps},
        'rivers': np.stack([flat('x', 0.2), flat('z', 0.2), flat('level', 0.025), flat('half', 0.02)]).tobytes(),
        'beds': np.stack([flat('left', 0.1), flat('right', 0.1), flat('deep', 0.02), flat('bank', 0.02), flat('open', 0.001)]).tobytes(),
    }, {'rivers': dict(counts=[len(river[n]['x']) for n in names]), 'beds': dict(counts=[len(river[n]['x']) for n in names], mouths=mouths, open=True)})


def write(folder, meta, packed, new, about):
    """The same files with some layers made anew; every other one stays as it is, to the byte."""
    blob = b''
    for l in meta['layers']:
        name = l['name']
        z = zlib.compress(new[name], 9) if name in new else packed[name]
        if name in new:
            l['raw'] = len(new[name])
            l.update(about.get(name, {}))
        l['at'], l['bytes'] = len(blob), len(z)
        blob += z
    meta['hash'] = f'{zlib.crc32(blob):08x}'
    with open(os.path.join(folder, 'land.bin'), 'wb') as f:
        f.write(blob)
    with open(os.path.join(folder, 'land.json'), 'w', encoding='utf8') as f:
        json.dump(meta, f, separators=(',', ':'), ensure_ascii=False)


if __name__ == '__main__':
    opened(*sys.argv[1:2])
