"""The land of a zone beside the Saltmouth Coast: python3 nearzone.py eastwood [--sketch]

What is drawn stands in nearby/<zone>.py, data and nothing else, in the words of saltshape.py; what the continent has given is cut out by continent/near.py. The tools are those of the coast (zoneform.py,
forms.py, drawn.py, pack.py). Here is only the order in which they are used. Writes packages/shared/assets/frontline/<zone>/land.{bin,json}: the same format as the coast's, on a grid of its own;
`at` in land.json says where its nought lies on the map of the coast. Along the border both lands have the same ground: the coast's, up to STRIP metres inside this zone. --sketch: only the picture."""
import importlib
import json
import os
import sys
import time
import zlib

import cv2
import numpy as np
from scipy import ndimage as nd

import drawn as Dr
import forms as M
import holms
import nearout
import pack
import roads as Road
import water as H
import zoneform
from frontbase import CELL, SEED, at, box, far_from, part, w, xs, zs
from native import f32, road
from relief import blur, smooth, warp

HERE, START = os.path.dirname(os.path.abspath(__file__)), time.time()
STRIP = (180, 450)
G10 = np.arange(851) * 10.0 - 4250


def say(*a):
    print(f'{time.time() - START:5.0f} s ', *a, flush=True)


def bigger(a, how=cv2.INTER_CUBIC):
    return cv2.remap(f32(a), f32((xs + 4250) / 10), f32((zs + 4250) / 10), how, borderMode=cv2.BORDER_REPLICATE)


def coast(at_):
    """The Saltmouth Coast as the game has it, on this zone's grid: heights, what grows there, and where there is any of it."""
    pack.OUT = os.path.join(HERE, '..', '..', 'packages', 'shared', 'assets', 'frontline')
    meta, maps, raw = nearout.read_all(pack.OUT)
    U, V = xs + at_[0], zs + at_[1]
    take = lambda a, cell, how: cv2.remap(a, f32((U + 5120) / cell), f32((V + 5120) / cell), how, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    there = smooth(4100, 4040, np.maximum(np.abs(U), np.abs(V)))
    return dict(h=take(raw, 5, cv2.INTER_NEAREST), there=there, meta=meta, **{k: take(maps[k], 10, cv2.INTER_NEAREST) for k in ('biomeA', 'biomeB', 'biomeW', 'region', 'lake', 'crag')})


def neighbors(Z, at_):
    """Of a zone behind the others: the ground of those before it, each where it is nearer, on this zone's grid."""
    out, best = np.full(xs.shape, -34.0, np.float32), np.full(xs.shape, -1e5, np.float32)
    for o in Z.NEXT_TO:
        meta, _maps, raw = nearout.read_all(os.path.join(HERE, '..', '..', 'packages', 'shared', 'assets', 'frontline', o)); T = np.load(os.path.join(HERE, 'continent', 'near', o + '.npz')); U, V = xs + at_[0] - meta['at'][0], zs + at_[1] - meta['at'][1]
        d = cv2.remap(f32(T['d_in']), f32((U + 4250) / 20), f32((V + 4250) / 20), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=-1e5); h = cv2.remap(f32(raw), f32((U + 5120) / 5), f32((V + 5120) / 5), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=-34)
        on = d > best; out[on], best[on] = h[on], d[on]
    return out, smooth(-3000, -2400, best)


def gate(Z, at_, meta):
    """None for a zone behind the others (`INLAND`): its ways in are passes its neighbors have too, point for point. Else the coast's own road where it comes to this zone: a point every six metres, from two before the gate to thirty metres behind it. Up to there both lands are the same, and the road goes through the line without a step."""
    if getattr(Z, 'INLAND', False): return None
    l = next(q for q in meta['layers'] if q['name'] == 'roads'); blob = open(os.path.join(pack.OUT, 'land.bin'), 'rb').read()
    v = np.frombuffer(zlib.decompress(blob[l['at']:l['at'] + l['bytes']]), '<i2').reshape(4, -1).astype(float); x, z = v[0] / 5 - at_[0], v[1] / 5 - at_[1]
    gx, gz = Z.PASSES[0][1][:2]; i = int(np.argmin(np.hypot(x - gx, z - gz))); k = slice(i - 2, i + 6)
    return dict(x=x[k], z=z[k], level=v[2][k] * 0.025, at=(gx, gz))


def crest(p):
    """Where a way out of the zone is highest: there its gate stands, shut as long as nobody has made the land behind it."""
    return max((q for q in range(len(p)) if p[q][2] is not None), key=lambda q: p[q][2])


def narrow(p):
    """A pass that ends at a gate goes from rock to rock there."""
    k = crest(p); return [(*q[:3], 3, max(q[4], 1.7)) if i == k else q for i, q in enumerate(p)]


def pool(Z, X, Y):
    """Standing water: metres from its shore, below nought in it. (name, x, z, half its length, half its width, turned, level, how deep)."""
    for q, (name, x, z, a, b, turn, level, deep) in enumerate(Z.POOLS):
        U, V = warp(X, Y, SEED + 900 + 7 * q, 0.30 * b, 2.4 * b, 3)
        s, c = np.sin(np.radians(turn)), np.cos(np.radians(turn))
        u, v = (U - x) * s + (V - z) * c, (U - x) * c - (V - z) * s
        v = v + 0.22 * b * np.sin(u / a * 2.4 + q)
        yield q, name, level, deep, ((np.hypot(u / a, v / b) - 1) * b * (0.6 + 0.4 * np.abs(v) / np.maximum(np.hypot(u, v), 1))).astype(np.float32)


def shape(Z, T):
    """Mountains outside, the drawing inside, as frontground.terrain does it for the coast."""
    q = lambda k: T[k].astype(np.float32)
    raw, land10, in10, wall10 = q('h'), q('land'), q('d_in'), q('wall')
    # Bays the sea has bitten out of the coast.
    X10, Y10 = [a.astype(np.float32) for a in np.meshgrid(G10, G10)]; X10, Y10 = warp(X10, Y10, SEED + 950, 46, 260, 3)
    for x, z, r in getattr(Z, 'BAYS', []):
        land10 = np.minimum(land10, np.hypot(X10 - x, Y10 - z) - r)
    sea10 = land10 < 0
    fine, inner = zoneform.of_zone(raw, sea10, in10, wall10, -4250.0, 10.0, Z)
    if getattr(Z, 'GIANTS', None): fine = Z.mounds(fine.copy(), xs, zs, lambda win, seed, wave: w.noise(seed, wave, 2)[win])
    h, land, wall, in_ = bigger(raw), bigger(land10), bigger(wall10), bigger(in10)
    dry = (blur(land, 14, CELL) + 5 * w.noise(2, 90, 3) > 0).astype(np.uint8)
    _n, lab, st, _c = cv2.connectedComponentsWithStats(dry, connectivity=4)
    dry[st[lab, cv2.CC_STAT_AREA] < 60] = 0
    inland = ((cv2.distanceTransform(dry, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - dry, cv2.DIST_L2, 5)) * CELL).astype(np.float32)
    if dry.all():
        inland = np.full(h.shape, 5e3, np.float32)
    lean = blur(np.hypot(*np.gradient(blur(h, 40, CELL), CELL)).astype(np.float32), 50, CELL)
    high, beyond = smooth(0.28, 0.7, lean) * smooth(40, 130, h), smooth(20, 220, -in_)
    wild = np.maximum(high, 0.75 * beyond * smooth(20, 90, h))
    h += (blur(h, 26, CELL) - h) * smooth(0.06, 0.18, lean)
    h += (blur(h, 60, CELL) - h) * smooth(0.0, 0.6, wild)
    bent, close = (lambda k, m, o: w.noise(k, m, o, mode='ridged') - 0.42), smooth(320, 60, -in_)
    h += wild * (92 * bent(601, 520, 3) + 34 * bent(606, 210, 2) + close * (18 * bent(602, 110, 3) + 7 * w.noise(603, 44, 3))) + (1 - wild) * smooth(0.10, 0.24, lean) * (9 * bent(604, 260, 4) + 2.2 * w.noise(605, 70, 3))
    steep = lambda a, s: np.hypot(*np.gradient(blur(a, s, CELL), CELL))
    h = np.maximum(h, 1.5) + (2.2 * w.noise(9, 150, 3) + 0.8 * w.noise(11, 45, 3)) * smooth(2, 16, h) * smooth(0.5, 0.2, steep(h, 30)) + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.6, 1.1, steep(h, 12))
    drawn = fine + (1.5 * w.noise(9, 120, 3) + 0.7 * w.noise(11, 45, 3)) * smooth(2, 12, fine) + 5 * w.noise(12, 38, 3, mode='ridged') * smooth(0.65, 1.2, steep(fine, 9))
    h = h + (np.maximum(drawn, 1.5) - h) * inner
    return h.astype(np.float32), inland, np.where(in_ < 0, -wall, wall), in_, fine, sea10


def flats(h, Z, inland):
    """Sand the tide has left: hardly over the water and hardly under it, with runnels and pools in it. (x, z, metres round it)."""
    if not getattr(Z, 'FLATS', None): return h
    X, Y = warp(xs, zs, SEED + 930, 260, 620, 4); d = np.full(h.shape, 1e4, np.float32)
    for x, z, r in Z.FLATS: d = np.minimum(d, np.hypot(X - x, Y - z) - r)
    U, V = warp(xs, zs, SEED + 940, 40, 160, 3)
    from native import fbm
    run = np.abs(fbm(U, V, SEED + 941, 420, 4)); bars = fbm(U, V, SEED + 942, 90, 3)
    # How high the sand lies, how much higher and lower its bars, how deep the runnels are and how wide.
    high, more, deep, wide = getattr(Z, 'SANDBARS', (0.17, 0.44, 1.7, 0.10)); sand = high + more * bars - deep * smooth(wide, 0.0, run)
    k = smooth(30, -120, d) * smooth(26, 4, inland)
    return (h + (np.maximum(h, sand) - h) * k).astype(np.float32)


def passes(h, Z):
    """The ways through the border of rock: a floor of stones between two walls. (x, z, y, half the floor, how steep beside it)."""
    s = zoneform.Sheet(xs, zs)
    for k, p in enumerate(Z.PASSES):
        h = zoneform.cut(s, h, dict(line=p, far=330, shake=((10, 110), (5, 40))), 60 + k)
    return h


def streams(Z, fine, sea10, h):
    """Where the water runs, by itself (saltmouth.streams): out of the drawing, into the sea or a lake."""
    H10 = fine[::2, ::2]
    X, Y = np.meshgrid(G10, G10)
    lake10 = np.zeros(sea10.shape, bool)
    for _q, _n, _l, _d, d in pool(Z, X, Y):
        lake10 |= d < -14
    sink = sea10 | lake10
    acc, rec = zoneform.runoff(H10, sink, Z.SPRINGS, -4250.0, 10.0)
    T, A, R, S_ = Z.T, acc.ravel(), rec.ravel(), sink.ravel()
    ok = ((T['d_in'] > 60) & (T['wall'] > getattr(Z, 'NEAR_WALL', 150))) & ~sink
    ups, big = {}, np.flatnonzero(((acc > 700) & ok).ravel())
    for i in big:
        ups.setdefault(int(R[i]), []).append(int(i))
    todo, out = sorted([(int(i), None) for i in big if S_[R[i]]], key=lambda q: -A[q[0]]), []
    while todo and len(out) < getattr(Z, 'BROOKS', 16):
        todo.sort(key=lambda q: -A[q[0]])
        i, into = todo.pop(0)
        path = [i]
        while path[-1] in ups:
            u = sorted(ups[path[-1]], key=lambda q: -A[q])
            path.append(u[0])
            todo += [(q, path[-2]) for q in u[1:]]
        if len(path) * 10 < 420 or A[i] < 1500:
            continue
        p = path[::-1] + [int(R[i])]
        x, z = np.array([G10[q % 851] for q in p]), np.array([G10[q // 851] for q in p])
        salt = into is None and bool(sea10.ravel()[R[i]])
        if into is None:
            d = np.array([x[-1] - x[-8], z[-1] - z[-8]]); d = d / (np.hypot(*d) + 1e-6); n = 70 if salt else 30
            x, z = np.r_[x, x[-1] + n * d[0]], np.r_[z, z[-1] + n * d[1]]
        X_, Z_ = nd.gaussian_filter1d(x, 3, mode='nearest'), nd.gaussian_filter1d(z, 3, mode='nearest')
        X_[0], Z_[0], X_[-1], Z_[-1] = x[0], z[0], x[-1], z[-1]
        end = 0.0
        if into is None and not salt:
            end = next(l for _q, _n, l, _d, d in pool(Z, np.array([[x[-1]]], np.float32), np.array([[z[-1]]], np.float32)) if d[0, 0] < 30)
        s = np.r_[0, np.cumsum(np.hypot(np.diff(X_), np.diff(Z_)))]
        lv = nd.gaussian_filter1d(np.array([float(H10[q // 851, q % 851]) for q in p] + [end] * (len(X_) - len(p))), 1, mode='nearest') - 1.0
        lv = np.minimum.accumulate(np.maximum(lv, end))
        cx, cz = Dr.curve(X_[::4] if (len(X_) - 1) % 4 == 0 else np.r_[X_[::4], X_[-1]], Z_[::4] if (len(Z_) - 1) % 4 == 0 else np.r_[Z_[::4], Z_[-1]], 6)
        t = H.along(cx, cz)
        hw = lambda a: float(np.clip(0.055 * a ** 0.5, 1.3, getattr(Z, 'WIDEST', 12)))
        r = dict(x=cx, z=cz, level=np.interp(t / t[-1], s / s[-1], lv), half=np.interp(t / t[-1], [0, 1], [hw(A[p[0]]), hw(A[i])]), kind='river', name=f'Brook {len(out) + 1}', young=1, head='spring', mouth='sea' if salt else 'river' if into is not None else 'lake', deepcut=[], into=into)
        r = Dr.bed(r, 40 + len(out), 0.8, 1)
        for a, b, broad in Z.FALLS:
            d = np.hypot(r['x'] - a, r['z'] - b)
            if d.min() < 40:
                s2 = H.along(r['x'], r['z']); t0, near = s2[int(np.argmin(d))], (lambda q: float(np.interp(q, s2, r['level'])))
                up, low, k = near(t0 - 100), near(t0 + 100), np.abs(s2 - t0) < 100
                r['level'][k] = np.interp(s2[k], [t0 - 100, t0 - 4, t0 + 4, t0 + 100], [up, up - 0.9, low + 0.9, low])
                r['half'] = np.maximum(r['half'], broad * smooth(190, 60, np.abs(s2 - t0)))
                for side in ('bedL', 'bedR'): r[side] = np.maximum(r[side], r['half'] + 1.2)
                say(f"a fall of {up - low:.0f} m at {a}, {b}")
        out.append(r)
    for r in out:
        if r['mouth'] == 'river':
            o = min((o for o in out if o is not r), key=lambda o: np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1]).min() - 3 * float(o['half'][-1]))
            # It does not run along beside the other: where it first comes near it, it goes into it.
            e = np.hypot(r['x'][:, None] - o['x'][None], r['z'][:, None] - o['z'][None]); first = np.flatnonzero(e.min(1) < o['half'][e.argmin(1)] + r['half'] + 16)
            if len(first) and 12 < first[0] + 3 < len(r['x']):
                for k_, v in list(r.items()):
                    if isinstance(v, np.ndarray) and len(v) == len(e): r[k_] = v[:first[0] + 3].copy()
            i = int(np.argmin(np.hypot(o['x'] - r['x'][-1], o['z'] - r['z'][-1])))
            r['x'][-1], r['z'][-1] = o['x'][i], o['z'][i]
            r['level'] = np.maximum(r['level'], o['level'][i])
    say('streams:', ', '.join(f"{r['name']} {H.along(r['x'], r['z'])[-1]:.0f} m, {r['level'][0]:.0f} to {r['level'][-1]:.0f}" for r in out))
    return out


def valley(h, r):
    """Only the bed and its banks: the valleys are drawn (frontline.valley)."""
    win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 170)
    p, out = part(win), np.maximum(d - hf - 2, 0)
    room = (9 + 3.2 * hf) * (1 + 0.9 * p.noise(30, 150, 3))
    rocky = (np.hypot(*np.gradient(blur(h[win].astype(np.float32), 5, CELL), CELL)) > 0.95).astype(np.float32)
    bank = 0.6 + 2.0 * smooth(0.15, 0.6, blur(cv2.dilate(rocky, np.ones((25, 25), np.uint8)), 14, CELL))
    high, was = lv + 0.9 + bank * np.maximum(out - (3 + 0.3 * room), 0), h[win]
    least = lv + 0.55 + (was - lv - 0.55) * smooth(8, 60, out)
    got = np.where(d < 170, np.minimum(was, high), was)
    h = h.copy()
    h[win] = np.where((d < 60) & (lv > 0.6), np.maximum(got, least), got)
    return h


def ways(h, Z, rivers, wet, shut):
    """The roads, each found from point to point on the ground as it lies, and even enough for a cart."""
    lines, extra, used = [], np.where(shut, 60.0, 0) + np.where(wet, 14.0, 0), np.zeros(h.shape, np.uint8)
    cell = lambda v, o: int(round((v - o) / CELL))
    floor = {**({Z.GATE['at']: 0.0} if Z.GATE else {}), **{tuple(p[:2]): p[2] for q in Z.PASSES for p in q if p[2] is not None}}
    for no, r in enumerate(Z.ROADS):
        c = []
        for p, q in zip(r['by'][:-1], r['by'][1:]):
            if p in floor and q in floor:
                # Through a pass it goes as the pass goes.
                k = int(np.hypot(q[0] - p[0], q[1] - p[1]) / CELL)
                c += [(cell(p[0] + (q[0] - p[0]) * t / k, -4250), cell(p[1] + (q[1] - p[1]) * t / k, -4250)) for t in range(1 if c else 0, k + 1)]
                continue
            win = box(np.array([p[0], q[0]]), np.array([p[1], q[1]]), 380)
            f = lambda v: (cell(v[0], -4250) - win[1].start, cell(v[1], -4250) - win[0].start)
            way = road(h[win], extra[win].astype(np.float32), used[win], CELL, f(p), f(q), r.get('grade', 0.14), 1.2)
            assert way is not None, (no, p, q)
            c += [(int(v[0]) + win[1].start, int(v[1]) + win[0].start) for v in way[1 if c else 0:]]
        c = np.array(c); used[c[:, 1], c[:, 0]] = 1
        x, z = H.resample([c[:, 0] * CELL - 4250.0, c[:, 1] * CELL - 4250.0], 8)
        x, z = H.resample([H.ease(x, 3.6), H.ease(z, 3.6)], 6)
        head = Z.GATE if Z.GATE and r['by'][0] == Z.GATE['at'] else None
        if head:
            j = max(8, int(np.argmax(np.hypot(x - head['x'][-1], z - head['z'][-1]) * (np.arange(len(x)) > 4) >= 48)))
            a, b = np.array([head['x'][-1], head['z'][-1]]), np.array([x[j], z[j]]); L = np.hypot(*(b - a)); u = (a - [head['x'][-2], head['z'][-2]]) / 6 * L; v = np.array([x[j + 1] - x[j], z[j + 1] - z[j]]) / 6 * L
            t = np.linspace(0, 1, int(L / 6) + 2)[1:-1, None]; m = (2 * t**3 - 3 * t**2 + 1) * a + (t**3 - 2 * t**2 + t) * u + (3 * t**2 - 2 * t**3) * b + (t**3 - t**2) * v
            x, z = np.r_[head['x'], m[:, 0], x[j:]], np.r_[head['z'], m[:, 1], z[j:]]; joint = len(head['x']) + len(m)
        s = H.along(x, z); was = at(h, x, z).astype(float)
        lv, half, flag, fixed = H.ease(was, 5), np.full(len(x), r.get('half', 2.8)), np.zeros(len(x), np.uint8), np.zeros(len(x), bool)
        for line in Z.PASSES:
            for p, q in zip(line[:-1], line[1:]):
                if p[2] is None or q[2] is None: continue
                L = np.hypot(q[0] - p[0], q[1] - p[1]); t = ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / L ** 2
                k = (t >= 0) & (t <= 1) & (np.abs((x - p[0]) * (q[1] - p[1]) - (z - p[1]) * (q[0] - p[0])) / L < 8); lv[k] = p[2] + (q[2] - p[2]) * t[k]
        half *= 1 + 0.22 * w_line(s, no)
        if head:
            n = len(head['x']); lv[:n], fixed[:n] = head['level'], True; lv[n - 1:joint + 1] = np.interp(s[n - 1:joint + 1], [s[n - 1], s[joint]], [lv[n - 1], lv[joint]])
        for q in Road.crossings(dict(x=x, z=z), rivers):
            t = s[q['i']] + q['t'] * (s[min(q['i'] + 1, len(s) - 1)] - s[q['i']])
            big = q['half'] > 3.4
            deck, reach = (q['level'] + 2.3, q['half'] + 8) if big else (q['level'] - 0.17, q['half'] + 2.5)
            k = np.abs(s - t) <= max(reach, 5)
            lv[k], flag[k], fixed[k] = deck, 2 if big else 1, True
            Z.CROSS.append(dict(q, bridge=big, deck=deck, reach=reach, yaw=float(np.arctan2(x[min(q['i'] + 1, len(x) - 1)] - x[q['i']], z[min(q['i'] + 1, len(x) - 1)] - z[q['i']]))))
        for o in lines:
            d = np.hypot(x[:, None] - o['x'][None], z[:, None] - o['z'][None]); k = (d.min(1) < 4.5) & ~fixed
            lv[k], fixed[k] = o['level'][d.argmin(1)[k]], True
        lines.append(dict(x=x, z=z, level=Road.limit(lv, s, 0.2, fixed, 300), half=half, flag=flag, paved=r.get('paved', False), dug=True))
        o = lines[-1]; d = np.hypot(x[:, None] - x[None], z[:, None] - z[None]); far = np.abs(s[:, None] - s[None]); bad = np.flatnonzero(((d < 12) & (far > 36) & (np.abs(o['level'][:, None] - o['level'][None]) > 1.2)).any(1))
        if len(bad): say(f"  a bend of road {no} lies on itself: {[(round(float(x[i])), round(float(z[i]))) for i in bad[::4]]}")
        say(f"road {no}: {s[-1]:.0f} m, highest cut or bank {np.abs(lines[-1]['level'] - was).max():.0f} m at {x[int(np.abs(lines[-1]['level'] - was).argmax())]:.0f}, {z[int(np.abs(lines[-1]['level'] - was).argmax())]:.0f}")
    return lines


def w_line(s, no):
    from native import fbm
    return fbm(s, np.full(len(s), no * 9.1), SEED + 60, 60, 2)


def make(Z):
    say('begin')
    h, inland, wall, in_, fine, sea10 = shape(Z, Z.T)
    sea = getattr(Z, 'COAST', {})
    # The sea: a strand where the land is low, a cliff where it is high.
    under = np.maximum(np.where(inland > 0, 0.5 + 0.02 * inland, np.maximum(0.16 * inland, -9 + 0.045 * inland)) + 0.8 * w.noise(20, 60, 3) * smooth(4, -20, inland), -34)
    if inland.min() < 0:
        o = sea
        lip = o.get('strand', 3) + o.get('sway', 9) * smooth(-0.3, 0.3, w.noise(21, 130, 2))
        reach = np.where(h < 12, 90, 12 + h / o.get('cliff', 1.6))
        h = under + (h - under) * smooth(lip, lip + reach, inland)
    h = flats(h, Z, inland)
    h = passes(h, Z)
    rivers = streams(Z, fine, sea10, h)
    wet, faces = np.zeros(h.shape, bool), np.zeros(h.shape, np.float32)
    clear = np.full(h.shape, 170, np.float32)
    for line in [r['by'] for r in Z.ROADS] + [[p[:2] for p in q] for q in Z.PASSES]:
        x, z = np.array(line, float)[:, :2].T
        win, d, _s, _c = Dr.lie(w, x, z, [x], 60); clear[win] = np.minimum(clear[win], d - 16)
    for v in Z.CUTS:
        x, z = Dr.curve(*np.array([p[:2] for p in v['line']], float).T, 6)
        win, d, _s, _c = Dr.lie(w, x, z, [x], 90); clear[win] = np.minimum(clear[win], d - 30)
        for a, b in zip(v['line'][:-1], v['line'][1:]):
            if max(a[4], b[4]) >= 1.4:
                x, z = np.linspace([a[0], a[1]], [b[0], b[1]], 5).T
                win, d, _s, _c = Dr.lie(w, x, z, [x], 90); faces[win] = np.maximum(faces[win], smooth(max(a[3], b[3]) + 48, max(a[3], b[3]) + 18, d))
    for t in Z.TABLES:
        if t.get('keep'):
            x, z = Dr.curve(*np.array([p[:2] for p in t['rim']] + [t['rim'][0][:2]], float).T, 6)
            win, d, _s, _c = Dr.lie(w, x, z, [x], 90); faces[win] = np.maximum(faces[win], smooth(70, 40, d))
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60); clear[win] = np.minimum(clear[win], d - hf - 14)
    # What stands about on open ground: heaps, beds, backs of rock.
    clear = np.minimum.reduce([clear, inland - 40, in_ - 60, 1.2 * far_from(np.hypot(*np.gradient(blur(h, 14, CELL), CELL)) > 0.40)]).astype(np.float32)
    for k, s in enumerate(Z.STANDS):
        some = M.spots(w, clear, s, float((clear > 0).sum()) * 25 / 1e6, 11 + k)
        for o in some:
            b, up, _in = M.shape(w, o); h[b] += up * smooth(2, 16, clear[b] + 0.7 * o['long']); clear = np.minimum(clear, np.hypot(xs - o['x'], zs - o['z']) - 0.62 * o['long'])
    for q, (kind, x, z, long, wide, turn, high) in enumerate(Z.BLOCKS):
        b, up, _in = M.shape(w, dict(kind=kind, x=x, z=z, long=long, wide=wide, high=high, turn=np.radians(turn), bend=0.3 * (-1) ** q, seed=7919 * (q + 3), free=1)); h[b] += up
    say('strewn')
    for r in rivers:
        h = valley(h, r)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60); wet[win] |= d < hf + 7
    lake, lakes = np.zeros(h.shape, np.uint8), []
    for q, name, level, deep, d in pool(Z, xs, zs):
        bed = level - 0.25 - deep * smooth(0, -90, d)
        shore = level + 0.35 + 0.03 * np.maximum(d, 0) + 2.4 * np.maximum(d - 9, 0)
        high = np.minimum(np.maximum(h, level + 0.4), shore)
        h = np.where(d < 80, np.where(d < 0, bed, np.where(d < 14, high, np.minimum(h, shore) + (np.maximum(h, level + 0.35) - h) * smooth(40, 14, d))), h).astype(np.float32)
        lake[d < 12] = q + 1; wet |= d < 6; lakes.append(dict(name=name, kind='lake', level=level))
    was, calm = h.astype(np.float32), np.zeros_like(h)
    hold = wet | (inland < 4)
    disc = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    h, _low, _stands = M.crisp(w, was, hold, calm)
    h = np.clip(h, cv2.erode(was, disc(9)) - 0.5, cv2.dilate(was, disc(9)) + 0.5)
    tall = smooth(18, 28, blur(cv2.dilate(was, disc(15)) - cv2.erode(was, disc(15)), 8, CELL))
    slope = lambda a: np.hypot(*np.gradient(blur(a, 5, CELL), CELL))
    h = h + (was - h) * np.clip(2.2 * blur(tall * smooth(0.95, 0.7, slope(h)) * smooth(0.95, 1.2, slope(was)), 9, CELL), 0, 1)
    h = M.crumbs(h, hold); h = h + (was - h) * faces
    h = zoneform.stacks(zoneform.Sheet(xs, zs), h.astype(np.float32), Z.STACKS); h = zoneform.stacks(zoneform.Sheet(xs, zs), h, getattr(Z, 'FINS', []), True)
    h = holms.holms(zoneform.Sheet(xs, zs), h, getattr(Z, 'HOLMS', []))
    say('walls and slopes')
    # The strip both lands share: the coast's own ground up to so far inside this zone.
    c = coast(Z.T['at'].tolist())
    mine = bigger(Z.T['coast'].astype(np.float32)) / 255
    side = cv2.distanceTransform((mine < 0.5).astype(np.uint8), cv2.DIST_L2, 5) * CELL
    k = smooth(STRIP[1], STRIP[0], side) * c['there']
    h = (h + (c['h'] - h) * k).astype(np.float32)
    if Z.GATE is None:
        # And with its neighbors: on the crest their ground holds, so that nothing moves there when this zone's file comes.
        theirs, near = neighbors(Z, Z.T['at'].tolist()); far_east = smooth(1500, 1100, xs); h = (h + (theirs - h) * smooth(210, 50, in_) * near * far_east).astype(np.float32)
    # Right behind the gate the coast has a wall of rock with a slot for its road: from thirty metres on the pass is open, on this side of the gate nothing changes.
    if Z.GATE: (ex, ez), (qx, qz) = Z.GATE['at'], Z.PASSES[0][3][:2]; L = np.hypot(qx - ex, qz - ez); on = np.maximum(smooth(STRIP[0], STRIP[0] + 45, side), smooth(27, 62, np.hypot(xs - ex, zs - ez)) * smooth(-1, 12, ((xs - ex) * (qx - ex) + (zs - ez) * (qz - ez)) / L))
    else: on = np.ones_like(h)
    was = h; h = (h + (passes(h.copy(), Z) - h) * on).astype(np.float32); opened = cv2.dilate((np.abs(h - was) > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    # Round the trunk of a great tree and the thick of her roots a road finds its way; only through an arch it goes.
    shut = np.zeros(h.shape, bool)
    for _n, x, z, thick, _h, _s, form, _l in getattr(Z, 'GIANTS', []): shut |= (np.hypot(xs - x, zs - z) < 1.12 * thick) & (form != 'arch')
    lines = ways(h, Z, rivers, wet, shut)
    m = dict(h=h, inland=inland, wall=wall, in_=in_, wet=wet, lake=lake, lakes=lakes, rivers=rivers, roads=lines, coast=c, side=side, opened=opened, there=c['there'])
    return m


def zone(name):
    Z = importlib.import_module(f'nearby.{name}')
    Z.T = {k: v for k, v in np.load(os.path.join(HERE, 'continent', 'near', name + '.npz')).items()}
    whole = lambda a: cv2.remap(f32(a), f32(np.meshgrid(np.arange(851) / 2, np.arange(851) / 2)[0]), f32(np.meshgrid(np.arange(851) / 2, np.arange(851) / 2)[1]), cv2.INTER_LINEAR)
    Z.T = dict(at=Z.T['at'], h=Z.T['h'] / 2.0, **{k: whole(Z.T[k]) for k in ('land', 'd_in', 'wall', 'coast')})
    Z.CROSS = []
    pack.OUT = os.path.join(HERE, '..', '..', 'packages', 'shared', 'assets', 'frontline'); Z.GATE = g = gate(Z, Z.T['at'].tolist(), json.load(open(os.path.join(pack.OUT, 'land.json'))))
    if g is None: Z.PASSES = [narrow(p) for p in Z.PASSES]; return Z
    # Behind the gate the pass is the coast's road as far as that goes, then the one that is drawn.
    Z.PASSES = [Z.PASSES[0], *[narrow(p) for p in Z.PASSES[1:]]]; first = Z.PASSES[0]; Z.PASSES[0] = [(g['x'][i], g['z'][i], g['level'][i], w_, 1.7) for i, w_ in ((2, 3), (4, 4), (7, 7))] + first[2:]
    return Z


if __name__ == '__main__':
    name = next(a for a in sys.argv[1:] if a[0] != '-')
    Z = zone(name)
    m = make(Z)
    nearout.grown(m, Z)
    say('grown')
    if '--sketch' not in sys.argv:
        nearout.write(m, Z, name)
    nearout.picture(m, Z, name)
    say('done')
