"""The map of the continent, painted like the map of a zone, and its zones, roads, rivers and seats as lines for the window to draw (metres, in the same measure as the zone, so one map lies on the other).
Needs what the scripts in ../continent leave in their folder: c.npz, b.npz, s.npz, who.npy, campaign.pkl.
    python3 scripts/worldgen/atlas/continent.py <that folder>"""
import json, os, pickle, sys
import cv2, numpy as np
from scipy import ndimage as nd
from look import DEEP, HAZE, SHELF, SHOAL, blur, grain, mix, relief, rgb, soft

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/w-logs/cont'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'packages', 'client', 'src', 'ui', 'atlas', 'sheets')
M, CX, CY = 32768., .3135, .533          # metres to one height of the map, and where on it the middle of the game's land lies (continent/salt.py)
C, B, F = np.load(f'{SRC}/c.npz'), np.load(f'{SRC}/b.npz'), np.load(f'{SRC}/s.npz'); who = np.load(f'{SRC}/who.npy').astype(int); W = pickle.load(open(f'{SRC}/campaign.pkl', 'rb'))
n, m = who.shape; k = 2; N, L = n * k, m * k; S = M / N
f3 = lambda s: np.float32(rgb(s)); up = lambda a, o=cv2.INTER_CUBIC: cv2.resize(a.astype(np.float32), (L, N), interpolation=o); g = lambda size, seed: grain(N, size, seed, L)

land = up(blur(C['land'], .8)); land = land + (up(np.abs(C['land'])) < .02) * .0012 * g(26, 21); SEA = land < 0
H = np.where(SEA, 0, np.maximum(up(C['h']), .5)); steep = up(blur(B['slope'], 1.2)); bio = B['bio']
drift, fine = g(300, 3), g(22, 4)
H = H + np.clip(steep, 0, 1.2) * 60 * g(30, 8) + np.clip(steep - .2, 0, 1) * 50 * g(13, 9)

# ---- what grows, in the colours of the zone map: snow, bare heights, fir, broadleaf, grass, dry steppe, savanna, jungle, desert, rock, marsh
PAL = np.array([rgb(c) for c in ('#c3c8cb', '#8f8f7d', '#52684c', '#5f773f', '#83924f', '#a59a60', '#b09a56', '#4d7543', '#c29c6c', '#8d8679', '#67795a')], np.float32)
col = np.dstack([up(blur(PAL[bio][..., i], 1.1)) for i in range(3)])
col *= (1 + .06 * drift + .035 * fine)[..., None]; col[..., 0] += 6 * drift; col[..., 2] -= 4 * drift
farm = up(blur(F['farm'], 1)) * soft(.16, .06, steep) * up((bio == 4).astype(np.float32) + (bio == 5)); patch = np.kron(np.random.default_rng(3).random((N // 9 + 1, L // 11 + 1)), np.ones((9, 11)))[:N, :L].astype(np.float32)
col = mix(col, np.where((patch > .5)[..., None], f3('#b3a45c'), f3('#8d9c55')) * (.92 + .2 * ((patch * 7) % 1))[..., None], np.clip(farm, 0, 1) * .5 * soft(-.2, .6, g(60, 14)))
woods = up(np.isin(bio, (2, 3, 7)).astype(np.float32)); wood = soft(.45, .6, woods + .14 * g(34, 5) + .05 * fine) * ~SEA
rng = np.random.default_rng(5); leaf = blur(rng.standard_normal((N, L)), 1.0) * 3.2; col = mix(col, col * .80 * (1 + .10 * leaf)[..., None], wood)
col = mix(col, f3('#8d8679') * (1 + .07 * fine)[..., None], soft(.62, 1.1, steep + .1 * fine) * .8)
col = mix(col, f3('#c9c7c1'), soft(620, 1050, H + 80 * drift) * .7)
lit = relief(H, S, 1.7) * .6 + relief(blur(H, 3), S, 2.0) * .4; near = relief(blur(H, .8) + np.maximum(leaf, 0) * wood * 14 + wood * 16, S, 1.5)
shade = (lit - 1) * 1.05 + (near - 1) * .38 - .22 * np.clip((blur(H, 16) - blur(H, 1.5)) / 160, -1, 1)
shade = np.where(shade < 0, -.46 * np.tanh(-shade / .46), .34 * np.tanh(shade / .34)); col *= (1 + shade)[..., None]
col += np.clip(-shade, 0, 1)[..., None] * np.float32([-10, -2, 14]) + np.clip(shade, 0, 1)[..., None] * np.float32([10, 6, -8])
grey = col.mean(-1, keepdims=True); col = np.maximum(grey + (col - grey) * .82, 0); col += 16 * np.exp(-((col - 62) / 46) ** 2)

# ---- the sea and its lakes
D = cv2.distanceTransform(SEA.astype(np.uint8), cv2.DIST_L2, 5); sw = blur(D, 1.5) + 5 * drift * soft(6, 40, D)
sea = mix(np.broadcast_to(np.float32(SHOAL), col.shape), np.float32(SHELF), soft(0, 20, sw))
for at, wide, q in ((5.5, 1.2, .30), (12, 1.2, .18), (20, 1.3, .10)): sea += (np.exp(-((sw - at) / wide) ** 2) * q)[..., None] * np.float32([95, 110, 100])
sea = mix(sea, np.float32([226, 226, 206]), np.exp(-(D / 1.4) ** 2) * .5); sea = mix(sea, np.float32(DEEP), soft(14, 110, sw))
a = blur(SEA.astype(np.float32), .7); coast = cv2.distanceTransform((~SEA).astype(np.uint8), cv2.DIST_L2, 5)
col = mix(col, f3('#3b3a2c'), np.exp(-(coast / 1.6) ** 2) * (1 - a) * .55); col = mix(col, sea, a)

# ---- what nobody has seen: east of the last zones, and the land over the sea in the south. Empty, not dark
X, Y = np.meshgrid((np.arange(L) + .5) / N, (np.arange(N) + .5) / N)
f = 1.225 + .022 * g(330, 91) + .008 * g(70, 92) - X; fog = np.clip(.5 - f / .10, 0, 1); s = .952 + .014 * g(280, 93) + .006 * g(60, 94) - Y; fog = soft(0, 1, np.maximum(fog, np.clip(.5 - s / .10, 0, 1) * soft(.36, .60, X)))
EMPTY = np.float32((62, 72, 77)); grey = col.mean(-1, keepdims=True); col = mix(col, grey, soft(0, .5, fog) * .7); col = mix(col, EMPTY * (1 + .035 * g(120, 95) + .012 * fine)[..., None], fog ** .8)
f = os.path.join(OUT, 'continent.webp'); im = cv2.resize(np.clip(col, 0, 255).astype(np.uint8), (2400, 1600), interpolation=cv2.INTER_AREA); im = np.clip(im + (blur(np.random.default_rng(7).standard_normal(im.shape[:2]), .8) * 3.2)[..., None], 0, 255).astype(np.uint8); cv2.imwrite(f, im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82]); print('continent.webp', round(os.path.getsize(f) / 1024), 'KB')
cv2.imwrite('/tmp/atlas-ground/continent.jpg', im[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])

# ---- lines: metres from the middle of the game's land, in tens of metres
to = lambda p: [[round((x / n - CX) * M / 10), round((y / n - CY) * M / 10)] for x, y in p]
flat = lambda p: [v for q in to(p) for v in q]
seen = blur(cv2.resize(fog.astype(np.float32), (m, n), interpolation=cv2.INTER_AREA), 1) < .62
lab, _ = nd.label(who >= 0, np.ones((3, 3))); size = np.bincount(lab.ravel()); size[0] = 0; main = lab == size.argmax()
def outline(mask):
    out = []; big = cv2.resize(blur(mask.astype(np.float32), 1.6), (m * 2, n * 2), interpolation=cv2.INTER_LINEAR)
    for c in cv2.findContours((big > .5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c) < 900: continue
        p = c[:, 0].astype(np.float32); p = np.stack([nd.gaussian_filter1d(p[:, e], 3, mode='wrap') for e in (0, 1)], 1); out.append(flat(cv2.approxPolyDP(p[:, None], .9, True)[:, 0] / 2))
    return out
line = lambda p, s=2.0: np.stack([nd.gaussian_filter1d(np.array(p, float)[:, e], s, mode='nearest') for e in (0, 1)], 1)
thin = lambda p: cv2.approxPolyDP(np.float32(p)[:, None], .35, False)[:, 0]
def shown(p):
    """The part of a line before it runs into what nobody knows."""
    p = [q for q in p if seen[min(int(q[1]), n - 1), min(int(q[0]), m - 1)]]; return p if len(p) > 3 else None
def borders(i, mask):
    """Only where another zone lies behind it: a coast needs no line, and what nobody knows has none."""
    other = np.zeros_like(mask); [np.logical_or(other, (who == j) & main, out=other) for j in range(i + 1, len(W['Z']))]
    d = nd.distance_transform_edt(~other); clear = blur(cv2.resize(fog.astype(np.float32), (m, n), interpolation=cv2.INTER_AREA), 1) < .30; out = []
    big = cv2.resize(blur(mask.astype(np.float32), 1.6), (m * 2, n * 2), interpolation=cv2.INTER_LINEAR)
    for c in cv2.findContours((big > .5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        p = c[:, 0].astype(np.float32); p = np.stack([nd.gaussian_filter1d(p[:, e], 4, mode='wrap') for e in (0, 1)], 1) / 2; q = p.astype(int); ok = (d[np.clip(q[:, 1], 0, n - 1), np.clip(q[:, 0], 0, m - 1)] < 3.2) & clear[np.clip(q[:, 1], 0, n - 1), np.clip(q[:, 0], 0, m - 1)]
        if not ok.any(): continue
        k = int(np.argmin(ok)) if not ok.all() else 0; p, ok = np.roll(p, -k, 0), np.roll(ok, -k); run = []
        for a, b in zip(p, ok):
            if b: run.append(a)
            elif run: out.append(run); run = []
        if run: out.append(run)
    return [flat(thin(r)) for r in out if len(r) > 24]
zones, lines = [], []
# A name keeps off its own seat and off the large roads.
yy, xx = np.indices((n, m)); busy = np.zeros((n, m), np.uint8)
for r in W['roads']:
    if r['link'][4] >= 2: cv2.polylines(busy, [np.int32(r['pts'])], False, 1, 1)
off = np.minimum(nd.distance_transform_edt(busy == 0) / 16, 1) * .45 + .55
for i, z in enumerate(W['Z']):
    mask = (who == i) & main & seen; d = nd.gaussian_filter(nd.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1], 3); sx, sy = W['seats'][z[0]]; d = d * off * (.35 + .65 * np.clip(np.hypot((xx - sx) * .55, yy - sy) / 22, 0, 1)); y, x = np.unravel_index(int(d.argmax()), d.shape)
    lines += borders(i, mask)
    zones.append(dict(name=z[0], at=to([(x, y)])[0], room=round(float(d.max()) * M / n), seat=to([(sx, sy)])[0], rings=outline(mask)))
roads = [dict(size=r['link'][4], p=flat(thin(q))) for r in sorted(W['roads'], key=lambda r: r['link'][4]) if (q := shown(line(r['pts']))) is not None]
rivers = [flat(thin(q)) for _n, p in W['barges'] if (q := shown(line(p, 3))) is not None]
gates = [dict(name=r['link'][2], kind=r['link'][3], at=to([r['at']])[0]) for r in W['roads'] if r['at']]
f = os.path.join(OUT, 'continent.json'); json.dump(dict(zones=zones, borders=lines, roads=roads, rivers=rivers, gates=gates), open(f, 'w'), separators=(',', ':')); print('continent.json', round(os.path.getsize(f) / 1024), 'KB', len(zones), 'zones', len(roads), 'roads')
