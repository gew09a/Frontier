"""A first rough Eastwood Vale, so that there is ground behind Eastgate: `python3 nearland.py`, half a minute. It writes shared/assets/frontline/eastwood/land.{bin,json} (format of the
coast's, but in metres of its own: `AT` is where its middle lies) and shared/src/frontline/near/laid.ts: where the middle is and the line round it. Then `npx tsx scripts/worldgen/near-lines.ts`.

The line follows the crest that has been the coast's border all along; behind it the first kilometre is what the coast's own file has there, further out made up. Its look is somebody
else's work: whoever makes the real one writes the same three files and leaves this script behind."""
import json, os, zlib, heapq
import cv2, numpy as np
import pack

HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '..', '..', 'packages', 'shared', 'assets', 'frontline')
AT = (4864, 448); FAR_X, NORTH, SOUTH = 6900, -1450, 2350; GATE = (2915.0, 595.0)
N, CELL = 2049, 5.0
g = (np.arange(N) - 1024) * CELL; X, Z = np.meshgrid(g + AT[0], g + AT[1])
rng = np.random.default_rng(7)

def coast():
    meta = json.load(open(os.path.join(ASSETS, 'land.json'))); blob = open(os.path.join(ASSETS, 'land.bin'), 'rb').read(); l = next(q for q in meta['layers'] if q['name'] == 'height')
    raw = np.frombuffer(zlib.decompress(blob[l['at']:l['at'] + l['bytes']]), np.uint8).astype(np.int64); m = N * N; f = raw[:m] | (raw[m:] << 8); left = np.where(f & 1, -((f + 1) >> 1), f >> 1).reshape(N, N)
    return ((np.cumsum(np.cumsum(left, 0), 1) & 0xFFFF) * meta['step'] + meta['low']).astype(np.float32)

def noise(scale, octaves=4):
    out = np.zeros((N, N), np.float32); amp = 1.0
    for _ in range(octaves):
        k = max(4, int(N * CELL / scale) + 3); out += amp * cv2.resize(rng.standard_normal((k, k)).astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC); amp *= 0.5; scale /= 2
    return out

def at(a, x, z, mid=AT): return a[np.clip(np.round((np.asarray(z) - mid[1]) / CELL).astype(int) + 1024, 0, N - 1), np.clip(np.round((np.asarray(x) - mid[0]) / CELL).astype(int) + 1024, 0, N - 1)]

def way(cost, a, b, x0, z0, step):
    """The cheapest way over a grid."""
    n, m = cost.shape; s = (round((a[1] - z0) / step), round((a[0] - x0) / step)); e = (round((b[1] - z0) / step), round((b[0] - x0) / step)); d = np.full((n, m), np.inf); d[s] = 0; came = {}; q = [(0.0, s)]
    while q:
        k, c = heapq.heappop(q)
        if c == e: break
        if k > d[c]: continue
        for i in range(-1, 2):
            for j in range(-1, 2):
                r = (c[0] + i, c[1] + j)
                if (i or j) and 0 <= r[0] < n and 0 <= r[1] < m:
                    t = k + np.hypot(i, j) * (cost[c] + cost[r]) / 2
                    if t < d[r]: d[r] = t; came[r] = c; heapq.heappush(q, (t, r))
    out = [e]
    while out[-1] != s: out.append(came[out[-1]])
    return [(x0 + c * step, z0 + r * step) for r, c in reversed(out)]

def simpler(p, eps): return cv2.approxPolyDP(np.array(p, np.float32).reshape(-1, 1, 2), eps, False).reshape(-1, 2)
def evenly(p, step):
    p = np.asarray(p, float); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); t = np.linspace(0, s[-1], max(2, int(s[-1] / step) + 1)); return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)
def eased(p, k): 
    for _ in range(k): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    return p

old = coast(); smooth = cv2.GaussianBlur(old, (0, 0), 8)
# The line: along the crest from north to south, through the middle of the pass.
gx, gz = np.arange(2600, 4001, 25), np.arange(NORTH, SOUTH + 1, 25); C = at(smooth, *np.meshgrid(gx, gz), (0, 0)); cost = 1 / np.clip(C / 300, .1, 3) ** 4
start = (float(gx[np.argmax(C[0])]), NORTH); end = (float(gx[np.argmax(C[-1])]), SOUTH); crest = way(cost, start, GATE, 2600, NORTH, 25)[:-1] + [GATE] + way(cost, GATE, end, 2600, NORTH, 25)[1:]
i = crest.index(GATE); line = np.concatenate([simpler(crest[:i + 1], 28), simpler(crest[i:], 28)[1:]]); area = [[round(float(x)), round(float(z))] for x, z in line] + [[FAR_X, SOUTH - 60], [FAR_X + 120, 1200], [FAR_X - 60, 300], [FAR_X + 60, NORTH + 80]]

mask = np.zeros((N, N), np.uint8); cv2.fillPoly(mask, [np.round((np.array(area, float) - AT) / CELL + 1024).astype(np.int32)], 1); inside = cv2.distanceTransform(mask, cv2.DIST_L2, 5) * CELL
open_side = np.zeros((N, N), np.uint8); cv2.fillPoly(open_side, [np.round((np.array([[2000, NORTH]] + [list(p) for p in line] + [[2000, SOUTH]], float) - AT) / CELL + 1024).astype(np.int32)], 1); to_coast = cv2.distanceTransform(1 - open_side, cv2.DIST_L2, 5) * CELL
base = cv2.warpAffine(old, np.float32([[1, 0, -AT[0] / CELL], [0, 1, -AT[1] / CELL]]), (N, N), borderMode=cv2.BORDER_REPLICATE)
# Made up: a broad vale from north to south with a swell in it, higher to the sides, and a wall of rock where nothing comes yet.
vale = 188 + 26 * noise(900) + 6 * noise(160, 3) - 34 * np.exp(-((X - 5050) / 520) ** 2 - ((Z + 150) / 420) ** 2) + 90 * np.clip(np.abs(X - 4900) / 1700, 0, 1.2) ** 2
w = cv2.GaussianBlur(np.clip((X - 3350 + 60 * noise(400, 2)) / 550, 0, 1).astype(np.float32), (0, 0), 12); w = w * w * (3 - 2 * w); H = base * (1 - w) + vale.astype(np.float32) * w
H = np.where(mask > 0, H, np.maximum(base, -40)); rim = np.clip(1 - (inside + 45 * noise(300, 3)) / 400, 0, 1) * np.clip((to_coast - 150) / 250, 0, 1); H = np.maximum(H, (rim > 0) * (170 + rim * (300 + 40 * noise(250, 3)))).astype(np.float32)
# Still water and the brook that feeds it, north of the road.
LAKE, LEVEL = (5050, -150), 0
d = np.hypot((X - LAKE[0]) / 1.35, Z - LAKE[1]) + 26 * noise(220, 3); LEVEL = round(float(np.percentile(H[(d > 130) & (d < 200)], 12)) - 1.5, 2)
H = np.where(d < 260, np.minimum(H, LEVEL + np.clip((d - 135) * .09, -7, 60)) * np.clip((260 - d) / 90, 0, 1) + H * (1 - np.clip((260 - d) / 90, 0, 1)), H); H = np.where((d >= 128) & (d < 210), np.maximum(H, LEVEL + .5), H).astype(np.float32); lake_at = (d < 175)
slope = lambda a: np.hypot(*np.gradient(cv2.GaussianBlur(a, (0, 0), 3), CELL))
def lead(points, cost, x0, z0, x1, z1):
    s = 20; X_, Z_ = np.meshgrid(np.arange(x0, x1 + 1, s), np.arange(z0, z1 + 1, s)); c = at(cost, X_, Z_); out = []
    for a, b in zip(points, points[1:]): out += way(c, a, b, x0, z0, s)[1 if out else 0:]
    return eased(evenly(out, 12), 6)
brook = lead([(4300, -1000), (4700, -520), (LAKE[0] - 120, LAKE[1] - 60)], 1 + 8 * np.clip((cv2.GaussianBlur(H, (0, 0), 6) - LEVEL) / 80, 0, 4) + 6 * slope(H), 3900, -1300, 5400, 200)
bl = np.minimum.accumulate(np.maximum(at(cv2.GaussianBlur(H, (0, 0), 4), brook[:, 0], brook[:, 1]) - 1.2, LEVEL)); bl[-3:] = LEVEL
# The road out of the pass: where the coast's own ends, down into the vale and through it.
road = lead([(2960, 640), (3500, 760), (4200, 620), (5200, 760), (6250, 560)], 1 + 14 * np.clip(slope(H), 0, 2) + 40 * (rim > .2) + 40 * (d < 230), 2800, 0, 6500, 1500); road = evenly(np.concatenate([[(2905, 588.4), GATE, (2935, 609)], road[1:]]), 6); eased(road[4:], 4)
rl = at(cv2.GaussianBlur(H, (0, 0), 5), road[:, 0], road[:, 1]).astype(float); # The coast's own road runs so for its last steps: what it does further on is a gorge that leads nowhere.
rl[:8] = [240.6, 242.2, 243.6, 244.9, 244.1, 243.0, 241.9, 240.9]
for _ in range(60): rl[8:-1] = (rl[7:-2] + 2 * rl[8:-1] + rl[9:]) / 4
for k in range(8, len(rl)): rl[k] = np.clip(rl[k], rl[k - 1] - .16 * 6, rl[k - 1] + .16 * 6)
def lay(p, level, wide):
    """Metres to a line, and how high it runs where it is nearest."""
    m = np.ones((N, N), np.uint8); q = np.round((evenly(np.column_stack([p]), 4) - AT) / CELL + 1024).astype(int); m[q[:, 1], q[:, 0]] = 0; t = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(level)), level); v = np.zeros((N, N), np.float32); v[q[:, 1], q[:, 0]] = t
    far, lab = cv2.distanceTransformWithLabels(m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); of = np.zeros(lab.max() + 1, np.float32); of[lab[q[:, 1], q[:, 0]]] = v[q[:, 1], q[:, 0]]; return far * CELL, of[lab]
fd, fl = lay(brook, bl, 20); k = np.clip(1 - (fd - 14) / 60, 0, 1); H = np.where(fd < 74, H + (np.maximum(np.minimum(H, fl + 1 + np.maximum(fd - 14, 0) * .35), fl + .6) - H) * k, H)
rd, rh = lay(road, rl, 40); k = np.clip(1 - (rd - 12) / 70, 0, 1); k = k * k * (3 - 2 * k); H = (H + (rh - H) * k).astype(np.float32)

# What lies further out nobody sees.
out = cv2.distanceTransform(1 - mask, cv2.DIST_L2, 5) * CELL; q = np.clip(np.maximum((out - 20) / 140, np.where(to_coast > 260, (70 - inside + out) / 150, 0)), 0, 1); q = cv2.GaussianBlur((q * q * (3 - 2 * q)).astype(np.float32), (0, 0), 2); H = (H * (1 - q) - 40 * q).astype(np.float32)
# The file keeps what a guess from the neighbours misses, in sixteen bits: a jump of some hundred metres from one point to the next would come out as rubbish.
assert np.abs(np.diff(np.diff(H, axis=0), axis=1)).max() / pack.STEP < 32000 and H.max() < 1200
half = lambda a: a[::2, ::2]; S = half(slope(H)); hh = half(H); n1, n2 = half(noise(260, 3)), half(noise(420, 3)); BIOMES = ['meadow', 'broadleaf', 'conifer', 'oldgrowth', 'marsh', 'alpine', 'scree', 'downs']
A = np.where(half(X) > 4300, 7, 0) * np.ones_like(hh); A = np.where(n2 > .35, 1, A); A = np.where((n2 > 1.35), 3, A); A = np.where(hh + 20 * n1 > 262, 2, A); A = np.where(hh + 20 * n1 > 372, 5, A); A = np.where(S > .95, 6, A); A = np.where((half(d) < 190) & (S < .3), 4, A); A = np.where((half(rd) < 22) & (A != 6), 0, A); A = np.where(half(out) > 160, 0, A).astype(np.uint8)
b = cv2.medianBlur(A, 5); u8 = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
maps = dict(biomeA=b, biomeB=b, biomeW=np.full_like(b, 255), region=np.ones_like(b), lake=half(lake_at).astype(np.uint8), calm=u8(half(np.clip(1 - (rd - 5) / 30, 0, .85))), crag=u8(np.clip((S - .8) / .5, 0, 1) * (half(rd) > 30) * (half(out) == 0)))
loc = lambda p, level, wide, **o: dict(x=p[:, 0] - AT[0], z=p[:, 1] - AT[1], level=np.asarray(level), half=np.full(len(p), wide), **o)
pack.OUT = os.path.join(ASSETS, 'eastwood')
pack.write(H, maps, [loc(brook, bl, 2.2, kind='river', name='Vale Brook')], [loc(road, rl, 2.8, kind='dirt')], [], [dict(name='Vale Mere', kind='lake', level=LEVEL)], dict(biomes=BIOMES, regions=['f_eastwood'], firm=True))
with open(os.path.join(HERE, '..', '..', 'packages', 'shared', 'src', 'frontline', 'near', 'laid.ts'), 'w') as f:
    f.write("/** Written by scripts/worldgen/nearland.py: where the middle of a neighbor's file lies, and the line round its ground. */\nexport const LAID_NEAR = {\n" + f"  eastwood: {{ at: [{AT[0]}, {AT[1]}], area: {json.dumps(area)} }},\n" + "} as const;\n")
print('area', len(area), area[:4], '... lake', LEVEL, 'road', len(road), 'steepest', round(float(np.abs(np.diff(rl)).max() / 6), 2), 'brook', bl[0], bl[-1])
v = np.clip(H / 450, 0, 1) * 255 * (.4 + .6 * mask); im = cv2.applyColorMap(v.astype(np.uint8), cv2.COLORMAP_VIRIDIS); im[rd < 5] = (255, 255, 255); im[fd < 5] = (255, 120, 0); im[lake_at & (H < LEVEL)] = (255, 60, 0); cv2.imwrite('/tmp/w-logs/away/nearland/rough.png', im[500:1550, 550:1500])
