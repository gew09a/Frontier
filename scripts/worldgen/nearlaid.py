"""Where the zones round the coast lie on its map, and the line round each: python3 nearlaid.py, after nearzone.py. Writes packages/shared/src/frontline/near/laid.ts.

Towards the coast the line follows the border the continent has given, bulges out round each pass that has been opened (there the zone's own ground has to hold at once), and at the gate it goes straight
through between the towers. Towards each other they meet half-way. A zone behind these (BEHIND) comes last and lies on top of them: their own lines stay as they are, and its line goes through the gates they already have. Outside it takes in all that is to be seen from within, as far as the map goes."""
import importlib
import json
import os
import zlib

import cv2
import numpy as np
from scipy.ndimage import map_coordinates

import nearout

HERE = os.path.dirname(os.path.abspath(__file__)); SHARED = os.path.join(HERE, '..', '..', 'packages', 'shared'); ASSETS = os.path.join(SHARED, 'assets', 'frontline')
# Ground of the coast's own country that the continent's border has given away although the coast lives on it (outposts at the foot of the east wall, the mouth of a cave): it stays the coast's as far as both have about the same height there.
LIVED = {'eastwood': [(3136, -256), (3267, -914), (3174, -497), (3267, -622), (3393, -865), (3296, -752), (3265, -359), (3405, -763), (3285, -434)]}
ZONES, CELL, EDGE, REACH, MEET = ('eastwood', 'moors', 'westcape', 'southcape'), 8.0, 8128, 4130, 40
BEHIND = {'forest': ('eastwood', 'southcape')}
g = np.arange(-EDGE, EDGE + 1, CELL); X, Z = [a.astype(np.float32) for a in np.meshgrid(g, g)]
take = lambda a, x, z, half, cell, out=0.0: map_coordinates(a, [(z + half) / cell, (x + half) / cell], order=1, mode='constant', cval=out)
grown = lambda m, metres: cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5) * CELL <= metres

_m, _maps, coast = nearout.read_all(ASSETS)
# The sea before the coast's own shores stays the coast's, with whatever stands in it.
dry = (take(coast, X, Z, 5120, 5.0, -34.0) > 0.5).astype(np.uint8); _n, lab, st, _c = cv2.connectedComponentsWithStats(dry); dry[st[lab, cv2.CC_STAT_AREA] * CELL**2 < 1.5e6] = 0; sea = (dry == 0) & (np.maximum(np.abs(X), np.abs(Z)) < 4080)
got = {}
for name in ZONES:
    meta, _maps, h = nearout.read_all(os.path.join(ASSETS, name)); ox, oz = meta['at']; T = np.load(os.path.join(HERE, 'continent', 'near', name + '.npz')); u, v = X - ox, Z - oz
    n = T['coast'].shape[0]; step = 8500 / (n - 1); there = np.maximum(np.abs(u), np.abs(v)) < REACH
    theirs = take(T['coast'].astype(np.float32), u, v, 4250, step, 255.0); own = take(T['d_in'].astype(np.float32), u, v, 4250, step, -1e4)
    near = np.maximum(np.abs(X), np.abs(Z)) < 4040; differs = there & near & (theirs > 60) & (np.abs(take(h, u, v, 5120, 5.0) - take(coast, X, Z, 5120, 5.0)) > 1.5)
    p = importlib.import_module('nearby.' + name).PASSES[0]; gx, gz = p[1][0] + ox, p[1][1] + oz; differs &= np.hypot(X - gx, Z - gz) < 420
    alike = there & near & (np.abs(take(h, u, v, 5120, 5.0) - take(coast, X, Z, 5120, 5.0)) < 9); got[name] = dict(alike=alike, at=(ox, oz), there=there, coast=theirs, own=own, differs=differs, gate=(gx, gz))
# Which way the coast's road goes through its gate: the line lies across it.
def read_road(zone=''):
    folder = os.path.join(ASSETS, zone); l = next(q for q in json.load(open(os.path.join(folder, 'land.json')))['layers'] if q['name'] == 'roads')
    return np.frombuffer(zlib.decompress(open(os.path.join(folder, 'land.bin'), 'rb').read()[l['at']:l['at'] + l['bytes']]), '<i2').reshape(4, -1) / 5
v = read_road()
out = {}
for k, name in enumerate(ZONES):
    q = got[name]; gx, gz = q['gate']; i = int(np.argmin(np.hypot(v[0] - gx, v[1] - gz))); d = np.array([v[0][i + 2] - v[0][i - 1], v[1][i + 2] - v[1][i - 1]]); d /= np.hypot(*d); q['gate'] = gx, gz = float(v[0][i]), float(v[1][i])
    along, across = (X - gx) * d[0] + (Z - gz) * d[1], (Z - gz) * d[0] - (X - gx) * d[1]
    bulge = grown(q['differs'], 34) | ((along > 0) & (along < 90) & (np.abs(across) < 14 + 0.8 * along)); bulge &= ~((along < 0) & (np.hypot(X - gx, Z - gz) < 160))
    mine = q['there'] & ((q['coast'] < 128) | bulge); others = np.max([np.where(got[o]['there'], got[o]['own'], -1e4) for o in ZONES if o != name], 0); mine &= ((q['own'] > others - 2 * MEET) & ~(sea & (q['own'] < -60))) | bulge
    mine = cv2.morphologyEx(mine.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) | (bulge & (np.hypot(X - gx, Z - gz) < 90)).astype(np.uint8)
    if name in LIVED:
        close = np.min([np.hypot(X - x, Z - z) for x, z in LIVED[name]], 0) < 180; _n, parts = cv2.connectedComponents(cv2.morphologyEx(((mine > 0) & q['alike'] & close & ~bulge).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
        at = lambda v: int(round((v + EDGE) / CELL)); ids = [parts[at(z), at(x)] for x, z in LIVED[name] if parts[at(z), at(x)] > 0]; mine = np.where(np.isin(parts, ids), 0, mine).astype(np.uint8)
    lines, _h = cv2.findContours(mine, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); line = max(lines, key=cv2.contourArea); line = cv2.approxPolyDP(line, 22 / CELL, True).reshape(-1, 2) * CELL - EDGE
    # At the gate to the metre: what the grid has there goes, two corners across the road come in.
    a, b = [((np.array([gx, gz]) + s * 13 * np.array([-d[1], d[0]])).round(1)) for s in (-1, 1)]; line = line[np.hypot(line[:, 0] - gx, line[:, 1] - gz) > 40]
    # They come in where the line runs past the gate, whatever corner of it is the nearest.
    p, e = line, np.roll(line, -1, 0) - line; t = np.clip(((np.array([gx, gz]) - p) * e).sum(1) / (e * e).sum(1), 0, 1); j = int(np.argmin(np.hypot(*(p + e * t[:, None] - [gx, gz]).T))) + 1; keep = [tuple(q) for q in np.roll(line, -j, 0)]
    if np.hypot(*(np.array(keep[-1]) - a)) > np.hypot(*(np.array(keep[-1]) - b)): a, b = b, a
    out[name] = [*[[round(float(x), 1), round(float(z), 1)] for x, z in [*keep, a, b]]]; q['mine'] = mine; print(name, len(out[name]), 'corners, gate', (gx, gz), 'km2', round(float(mine.sum()) * CELL**2 / 1e6, 1))
# What lies behind them: it has no border with the coast, only gates it shares with the zones before it.
def through_gate(line, gx, gz, d):
    """At the gate to the metre: what the grid has there goes, two corners across the road come in, where the line runs past it."""
    a, b = [((np.array([gx, gz]) + s * 13 * np.array([-d[1], d[0]])).round(1)) for s in (-1, 1)]; line = line[np.hypot(line[:, 0] - gx, line[:, 1] - gz) > 40]
    e = np.roll(line, -1, 0) - line; t = np.clip(((np.array([gx, gz]) - line) * e).sum(1) / (e * e).sum(1), 0, 1); j = int(np.argmin(np.hypot(*(line + e * t[:, None] - [gx, gz]).T))) + 1; line = np.roll(line, -j, 0)
    if np.hypot(*(line[-1] - a)) > np.hypot(*(line[-1] - b)): a, b = b, a
    return np.vstack([line, a, b])


for name, before in BEHIND.items():
    meta, _maps, h = nearout.read_all(os.path.join(ASSETS, name)); ox, oz = meta['at']; T = np.load(os.path.join(HERE, 'continent', 'near', name + '.npz')); u, v_ = X - ox, Z - oz; step = 8500 / (T['d_in'].shape[0] - 1); there = np.maximum(np.abs(u), np.abs(v_)) < REACH
    own = take(T['d_in'].astype(np.float32), u, v_, 4250, step, -1e4); others = np.max([np.where(got[o]['there'], got[o]['own'], -1e4) for o in ZONES], 0); got[name] = dict(at=(ox, oz), there=there, own=own, differs=np.zeros(X.shape, bool), gate=(0, 0))
    mine = there & (own > others) & (own > -900); r = read_road(name); gates = []
    for p in importlib.import_module('nearby.' + name).PASSES[:len(before)]:
        k = max((q for q in range(len(p)) if p[q][2] is not None), key=lambda q: p[q][2]); i = int(np.argmin(np.hypot(r[0] - p[k][0], r[1] - p[k][1]))); g_ = np.array([r[0][i] + ox, r[1][i] + oz]); d = np.array([r[0][i + 3] - r[0][i - 3], r[1][i + 3] - r[1][i - 3]]); d /= np.hypot(*d); gates.append((g_, d))
        along, across = (X - g_[0]) * d[0] + (Z - g_[1]) * d[1], (Z - g_[1]) * d[0] - (X - g_[0]) * d[1]; mine = np.where((np.hypot(X - g_[0], Z - g_[1]) < 110) & (along <= 0), False, mine) | ((along > 0) & (along < 420) & (np.abs(across) < np.minimum(14 + 0.9 * along, 84)))
    # Their other passes stay theirs.
    for o in before:
        for p in importlib.import_module('nearby.' + o).PASSES[1:]:
            a, b = np.array(p[0][:2]) + got[o]['at'], np.array(p[-1][:2]) + got[o]['at']
            if all(min(np.hypot(*(g_ - a)), np.hypot(*(g_ - b))) > 800 for g_, _d in gates): t = np.clip(((X - a[0]) * (b - a)[0] + (Z - a[1]) * (b - a)[1]) / ((b - a) ** 2).sum(), -.3, 1.5); mine &= np.hypot(X - a[0] - t * (b - a)[0], Z - a[1] - t * (b - a)[1]) > 480
    mine = cv2.morphologyEx(mine.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); lines, _h = cv2.findContours(mine, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); line = cv2.approxPolyDP(max(lines, key=cv2.contourArea), 22 / CELL, True).reshape(-1, 2) * CELL - EDGE
    for g_, d in gates: line = through_gate(line, *g_, d)
    out[name] = [[round(float(x), 1), round(float(z), 1)] for x, z in line]; got[name].update(mine=mine, gate=tuple(gates[0][0])); print(name, len(out[name]), 'corners, gates', [tuple(q[0].round(1)) for q in gates], 'km2', round(float(mine.sum()) * CELL**2 / 1e6, 1))
ZONES = (*ZONES, *BEHIND)
ends = {}
for name in ZONES:
    ox, oz = got[name]['at']; ends[name] = []
    for p in importlib.import_module('nearby.' + name).PASSES[0 if name in BEHIND else 1:]:
        k = max((q for q in range(len(p)) if p[q][2] is not None), key=lambda q: p[q][2]); inner = min((0, len(p) - 1), key=lambda q: np.hypot(p[q][0], p[q][1])); step = -1 if inner == 0 else 1; a, b = p[k], p[k + step]
        r = read_road(name); i = int(np.argmin(np.hypot(r[0] - a[0], r[1] - a[1]))); ends[name].append([round(float(r[0][i]) + ox, 1), round(float(r[1][i]) + oz, 1), round(float(np.arctan2(b[0] - a[0], b[1] - a[1])), 2)])
# Two zones that have a pass in common share one gate, and that stands open.
through = {n: [] for n in ZONES}
for k, n in enumerate(ZONES):
    for o in ZONES[:k]:
        for e in [e for e in ends[n] if any(np.hypot(e[0] - q[0], e[1] - q[1]) < 60 for q in ends[o])]:
            q = min(ends[o], key=lambda q: np.hypot(e[0] - q[0], e[1] - q[1])); ends[n].remove(e); ends[o].remove(q); through[o].append(q)
num = lambda v: str(int(v)) if v == int(v) else str(v)
with open(os.path.join(SHARED, 'src', 'frontline', 'near', 'laid.ts'), 'w') as f:
    f.write("/** Written by scripts/worldgen/nearlaid.py: where the middle of a neighbor's file lies, the line round its ground, the gates at its other ends (x, z, and which way is in), and those between it and the next zone, which stand open. */\nexport const LAID_NEAR = {\n" + ''.join(f"  {n}: {{ at: [{got[n]['at'][0]}, {got[n]['at'][1]}], area: [{', '.join(f'[{num(x)}, {num(z)}]' for x, z in out[n])}], ends: {json.dumps(ends[n])}, through: {json.dumps(through[n])} }},\n" for n in ZONES) + "} as const;\n")
im = np.zeros((*X.shape, 3), np.uint8); im[np.maximum(np.abs(X), np.abs(Z)) < 4100] = (60, 60, 60)
for n, c in zip(ZONES, ((60, 90, 200), (160, 70, 140), (110, 150, 90), (200, 190, 160), (70, 190, 90))): im[got[n]['mine'] > 0] = im[got[n]['mine'] > 0] // 2 + np.array(c, np.uint8) // 2; im[got[n]['differs']] = (0, 0, 255); im[(np.abs(got[n]['own']) < 9)] = (0, 255, 0)
for n in ZONES: cv2.polylines(im, [((np.array(out[n]) + EDGE) / CELL).round().astype(np.int32)], True, (255, 255, 255), 2); cv2.circle(im, tuple(int((t + EDGE) / CELL) for t in got[n]['gate']), 9, (0, 255, 255), 2)
cv2.imwrite(os.path.join(os.environ.get('WORLDGEN_PICTURES', '/tmp'), 'areas.jpg'), im[::2, ::2])
