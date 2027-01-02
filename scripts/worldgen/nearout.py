"""What grows on the land of a neighbour zone, the files it is written into, and a look at it (nearzone.py)."""
import json
import os
import zlib

import cv2
import numpy as np

import pack
from frontbase import CELL, N, SEED, at, box, far_from, w, xs, zs
from native import F, I, call, f32
from relief import blur, smooth, warp

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/away/near')


def read_all(folder):
    """land.json, its maps, and its heights in metres."""
    meta, blob = json.load(open(os.path.join(folder, 'land.json'))), open(os.path.join(folder, 'land.bin'), 'rb').read()
    maps, raw = {}, None
    for l in meta['layers']:
        a = np.frombuffer(zlib.decompress(blob[l['at']:l['at'] + l['bytes']]), np.uint8) if l['type'] != 'lines' else None
        if l['type'] == 'u16':
            n = l['n']; v = a[:n * n].astype(np.int64) + (a[n * n:].astype(np.int64) << 8)
            left = np.where(v & 1, -((v + 1) >> 1), v >> 1).reshape(n, n)
            raw = (meta['low'] + meta['step'] * (np.cumsum(np.cumsum(left, 0), 1) & 0xFFFF)).astype(np.float32)
        elif a is not None:
            a = a.reshape(l['n'], l['n']); maps[l['name']] = a if l['type'] == 'u8' else np.cumsum(np.cumsum(a.astype(np.int64), 0), 1).astype(np.uint8)
    return meta, maps, raw


def wished(pins, X, Z):
    """0 to 1: how much of it somebody has wished for here. pins: (x, z, metres round it, how much)."""
    out = np.zeros(X.shape, np.float32)
    for x, z, r, much in pins:
        win = box(x, z, 2.4 * r + 90)
        out[win] = np.maximum(out[win], much * np.exp(-((X[win] - x) ** 2 + (Z[win] - z) ** 2) / r ** 2))
    return out


def grown(m, Z):
    """Whose ground is whose, and two things that grow there with their shares. A zone says in GROWS what each of its kinds of ground carries, and in `kinds` which ground is of which kind."""
    h, inland = m['h'], m['inland']
    X, Y = warp(xs, zs, SEED + 640, 55, 260, 3); X, Y = warp(X, Y, SEED + 645, 16, 70, 2)
    near, wide = blur(h, 9, CELL), blur(h, 95, CELL)
    steep = np.hypot(*np.gradient(blur(h, 6, CELL), CELL)); disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    tall = blur(cv2.dilate(near, disc) - cv2.erode(near, disc), 20, CELL)
    face = blur((smooth(0.34, 0.58, np.hypot(*np.gradient(near, CELL))) * smooth(16, 30, tall)).astype(np.float32), 14, CELL)
    g = dict(h=h, inland=inland, steep=steep, wall=m['wall'], tall=tall, face=face, top=smooth(5, 12, near - wide) * smooth(12, 26, tall), slope=blur(steep.astype(np.float32), 60, CELL), lie=blur(h, 60, CELL) - h,
             water=far_from(m['wet'] | (m['lake'] > 0)), n1=w.noise(410, 620, 4), n2=w.noise(411, 190, 3), n3=w.noise(413, 70, 2), n4=w.noise(414, 28, 2), smooth=smooth, road=road_far(m), wish=lambda pins: wished(pins, X, Y), lanes=lanes, giants=near_giants(Z))
    g['bare'] = np.clip(1.25 * g['face'] + g['top'], 0, 1)
    who, share = Z.grows(g)
    for r in range(3):
        votes = [blur((who == i).astype(np.float32), 24, CELL) for i in range(len(Z.COUNTRIES))]
        who = np.argmax(votes, 0).astype(np.uint8)
    names = [*dict.fromkeys([*share, 'scree', 'snowpeak', 'beach'])]
    A = np.stack([np.broadcast_to(share.get(b, np.zeros((1, 1), np.float32)), h.shape).astype(np.float32).clip(0) for b in names])
    k = {b: i for i, b in enumerate(names)}
    wall = smooth(0.75, 1.15, steep); rock = getattr(Z, 'ROCK', 'scree')
    # Under every crag lies what has come down from it.
    above = cv2.dilate(np.where(steep > 0.95, h, -1e3).astype(np.float32), np.ones((9, 9), np.uint8))
    A[k['scree']] += getattr(Z, 'FALLEN', 0.8) * smooth(3, 12, above - h) * smooth(1.0, 0.6, steep) * smooth(-0.2, 0.2, g['n2']) * np.where(m['opened'], smooth(300, 262, h), 1)
    A *= 1 - 0.85 * wall; near_sea = smooth(1100, 700, inland) if rock != 'scree' else 1.0
    A[k[rock]] += 1.6 * wall * near_sea; A[k['scree']] += 1.6 * wall * (1 - near_sea)
    high = smooth(getattr(Z, 'SNOW', 430), getattr(Z, 'SNOW', 430) + 90, h + 40 * w.noise(410, 210, 4)); A *= 1 - high; A[k['snowpeak']] += 1.5 * high
    if inland.min() < 0:
        sand = smooth(34, 12, inland) * smooth(6, 2.4, h); A *= 1 - sand; A[k[getattr(Z, 'SAND', 'beach')]] += 2 * sand
    order = np.argsort(-A, 0)[:2]
    wa, wb = np.take_along_axis(A, order[:1], 0)[0], np.take_along_axis(A, order[1:], 0)[0]
    # What the coast has beyond the border it has here, too.
    c = m['coast']; theirs = [b for b in c['meta']['biomes']]; every = [*names, *[b for b in theirs if b not in names]]
    to = np.array([every.index(b) for b in theirs], np.uint8); over = (m['side'] < 25) & (c['there'] > 0.5) & ~m['opened']
    m['biomes'], m['regions'] = every, [*Z.COUNTRIES, *c['meta']['regions']]
    m['a'] = np.where(over, to[c['biomeA'].clip(0, len(to) - 1)], order[0]).astype(np.uint8); m['b'] = np.where(over, to[c['biomeB'].clip(0, len(to) - 1)], order[1]).astype(np.uint8)
    m['wa'] = np.where(over, c['biomeW'], np.clip(np.round(255 * wa / np.maximum(wa + wb, 1e-6)), 128, 255)).astype(np.uint8)
    m['who'] = np.where(over & (c['region'] > 0), c['region'].astype(int) + len(Z.COUNTRIES), who.astype(int) + 1).astype(np.uint8)
    m['crag'] = np.clip(255 * (0.75 * wall + 0.5 * smooth(150, 260, h) * smooth(0.3, 0.7, steep)), 0, 255)
    m['steep'], m['g'] = steep, g


def near_giants(Z):
    """Metres to the middle of the nearest great tree, as if all of them were 56 m thick."""
    d = np.full(xs.shape, 1e3, np.float32)
    for _n, x, z, thick, *_r in getattr(Z, 'GIANTS', []): d = np.minimum(d, np.hypot(xs - x, zs - z) * 56 / thick)
    return d


def lanes(some):
    """0 to 1 where trees would stand in the way of something one is to see: (x, z, x, z, metres wide here, metres wide there)."""
    out = np.zeros(xs.shape, np.float32)
    for ax, az, bx, bz, a, b in some:
        dx, dz = bx - ax, bz - az
        t = np.clip(((xs - ax) * dx + (zs - az) * dz) / (dx * dx + dz * dz), 0, 1); half = 0.5 * (a + (b - a) * t) * (1 + 0.5 * w.noise(420, 90, 2))
        out = np.maximum(out, smooth(half + 14, half - 6, np.hypot(xs - ax - t * dx, zs - az - t * dz)))
    return out


def road_far(m):
    d = np.full(m['h'].shape, 1e3, np.float32)
    import drawn as Dr
    for r in m['roads']:
        win, e, _s, _c = Dr.lie(w, r['x'], r['z'], [r['x']], 60); d[win] = np.minimum(d[win], e)
    return d


def write(m, Z, name):
    h = m['h']; H5, o = np.full((2049, 2049), -34.0, np.float32), int((-4250 + 5120) / CELL)
    edge = np.minimum.reduce([xs + 4250, 4250 - xs, zs + 4250, 4250 - zs])
    H5[o:o + N, o:o + N] = h + (-34 - h) * smooth(120, 0, edge)
    # Beyond the border another file answers; here it is only what one sees over it, and need not weigh as much.
    far = np.zeros(H5.shape, bool); far[o:o + N, o:o + N] = m['in_'] < -350; H5 = np.where(far, np.round(cv2.GaussianBlur(H5, (0, 0), 1.6) * 2) / 2, H5)

    def big(q, fill):
        A = np.full((1025, 1025), fill, np.uint8); A[o // 2:o // 2 + N // 2 + 1, o // 2:o // 2 + N // 2 + 1] = q[::2, ::2]; return A
    sand = m['biomes'].index(getattr(Z, 'SAND', 'beach'))
    sea = cv2.dilate(((m['inland'] < 110) & (h < np.where(m['inland'] < 45, 1.6, -0.2))).astype(np.uint8), np.ones((5, 5), np.uint8)) * (m['lake'] == 0) > 0
    maps = dict(crag=big(m['crag'], 0), biomeA=big(m['a'], sand), biomeB=big(m['b'], sand), biomeW=big(m['wa'], 255), region=big(np.where(m['inland'] > -30, m['who'], 0), 0), lake=big(np.where(sea, 255, m['lake']), 255), calm=big(np.zeros_like(h), 0))
    sites = [dict(id=f'f_bridge_{i}', kind='bridge', region=Z.COUNTRIES[0], x=round(c['x'], 1), z=round(c['z'], 1), yaw=round(c['yaw'], 3), r=round(c['reach'], 1), level=round(c['deck'], 2)) for i, c in enumerate(Z.CROSS) if c['bridge']]
    pack.OUT = os.path.join(HERE, '..', '..', 'packages', 'shared', 'assets', 'frontline', name)
    pack.write(H5, maps, m['rivers'], m['roads'], sites, m['lakes'], dict(at=Z.T['at'].tolist(), biomes=m['biomes'], regions=m['regions'], firm=True))
    path = os.path.join(os.environ.get('WORLDGEN_CACHE', '/tmp'), f'near-{name}.npz'); np.savez_compressed(path, h=h, steep=m['steep'], inland=m['inland'], lake=m['lake'], who=m['who'], wall=m['wall'])


TINT = dict(meadow='#7d8644', broadleaf='#55692f', scree='#8a867e', beach='#c9b58a', snowpeak='#e4ebf0', conifer='#4c5a3a', heath='#7a6a58', marsh='#5c5c36', alpine='#87934e', seacliff='#7b8552', oldgrowth='#3a5a2c')


def colours(m, Z):
    table = {**TINT, **Z.TINT}; hexed = lambda s: [int(s[i:i + 2], 16) for i in (5, 3, 1)]
    pal = np.array([hexed(table.get(b, '#808080')) for b in m['biomes']], np.float32)
    a = (m['wa'] / 255.0)[..., None]; rgb = pal[m['a']] * a + pal[m['b']] * (1 - a)
    rock = np.array(hexed(getattr(Z, 'ROCK_TINT', '#77767a')), np.float32); k = (0.85 * smooth(0.8, 1.2, m['steep']))[..., None]
    rgb = rgb * (1 - k) + rock * k
    return np.where((m['g']['road'] < 4)[..., None], np.array((95, 125, 150)), rgb).clip(0, 255).astype(np.uint8)


def picture(m, Z, name):
    """The map, and views from where people will stand, drawn without a browser (native/view.c)."""
    h, rgb = m['h'], colours(m, Z); os.makedirs(PICTURES, exist_ok=True)
    water = np.full(h.shape, -1e4, np.float32); water[(m['inland'] < 60) & (h < 0.2)] = 0
    for i, l in enumerate(m['lakes']): water[(m['lake'] == i + 1)] = l['level']
    import drawn as Dr
    for r in m['rivers']:
        win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 30); water[win] = np.where(d < hf + 3, lv, water[win])
    gz, gx = np.gradient(h, CELL); lit = np.clip(0.75 + 0.55 * (-gx * 0.6 - gz * 0.6) / np.sqrt(1 + gx * gx + gz * gz), 0.25, 1.35)
    im = np.where((water > h)[..., None], (120, 88, 52), rgb * lit[..., None]).clip(0, 255).astype(np.uint8)[::2, ::2].copy()
    p = lambda x, z: (int((x + 4250) / 10), int((z + 4250) / 10))
    for k in range(-4000, 4001, 500):
        cv2.line(im, p(k, -4250), p(k, 4250), (0, 0, 0) if k % 1000 == 0 else (90, 90, 90), 1); cv2.line(im, p(-4250, k), p(4250, k), (0, 0, 0) if k % 1000 == 0 else (90, 90, 90), 1)
        if k % 1000 == 0: cv2.putText(im, str(k), (p(k, 0)[0] + 2, 10), 0, .35, (255, 255, 255), 1); cv2.putText(im, str(k), (1, p(0, k)[1] - 2), 0, .35, (255, 255, 255), 1)
    for l, x, z, *_r in Z.VIEWS: cv2.circle(im, p(x, z), 3, (0, 0, 255), -1); cv2.putText(im, l, p(x + 30, z), 0, .35, (0, 255, 255), 1)
    x0, x1, z0, z1 = getattr(Z, 'FRAME', (-3000, 3000, -3300, 3300)); im = im[p(0, z0)[1]:p(0, z1)[1], p(x0, 0)[0]:p(x1, 0)[0]]
    out = []
    for l, x, z, eye, yaw, pitch in Z.VIEWS:
        v = np.empty((300, 560, 3), np.uint8); q = max(at(h, x, z), at(water, x, z)) + eye; a = (h.copy(), water, rgb.copy(), I(N), F(-4250), F(-4250), F(CELL))
        call('view', v, I(560), I(300), *a, *a, F(x), F(q), F(z), F(np.radians(yaw)), F(np.radians(pitch)), F(np.radians(70))); cv2.putText(v, l, (6, 14), 0, .42, (255, 255, 255), 1); out.append(v)
    while len(out) % 2: out.append(np.zeros_like(out[0]))
    rows = np.vstack([np.hstack(out[i:i + 2]) for i in range(0, len(out), 2)])
    im = cv2.resize(im, None, fx=rows.shape[0] / im.shape[0], fy=rows.shape[0] / im.shape[0], interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(PICTURES, f'shape-{name}.jpg'), np.hstack([im, rows]), [cv2.IMWRITE_JPEG_QUALITY, 84])
