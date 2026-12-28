"""The rock of the dungeons: three pictures that go round in every direction (a cliff, stone the water has worn, stone somebody has hewn), and some
great pieces of it, broken and worn in Blender, that are laid over a cliff to give it mass.
   python3 scripts/models/rocks.py [out=packages/client/src/render/env/dungeon/world/rock.glb] [only=sheets|pieces] [look=/tmp/w-logs/models]
A picture is a height first: how far every point stands out. From that come its bumps, the light that does not get into it, and its paint. The client reads
paint as "so much of the colour it is given", 0.5 being all of it (dungeon/world/crag.ts, stone.ts). Needs what make.py needs."""
import numpy as np, sys, os, io, json, struct, time
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
F = np.float32; HERE = os.path.dirname(os.path.abspath(__file__)); arg = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); OUT = arg.get('out', os.path.join(HERE, '../../packages/client/src/render/env/dungeon/world/rock.glb')); LOOK = arg.get('look', '/tmp/w-logs/models'); N = int(arg.get('size', 1024)); S = 2 * N
t0 = time.time(); say = lambda *a: print(f'{time.time() - t0:7.1f}', *a, flush=True)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t

# ── numbers that go round ──
def noise(rng, wx, wy=None, lo=.5):
    """Smooth, mean 0, spread 1; `wx`, `wy`: how many points wide and high its lumps are."""
    wy = wy or wx; fx, fy = np.fft.rfftfreq(S) * wx, np.fft.fftfreq(S)[:, None] * wy; r = np.sqrt(fx ** 2 + fy ** 2); amp = np.exp(-(r * 2.2) ** 2) * (r > 0) * (1 - np.exp(-(r / (lo * .25)) ** 2)); a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((S, S))) * amp, s=(S, S)); return (a / a.std()).astype(F)
def fbm(rng, w, n=4, k=.5): return sum(noise(rng, w * .5 ** i) * k ** i for i in range(n)) / sum((k ** i) ** 2 for i in range(n)) ** .5
blur = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')
def cells(rng, n, warp, squash=1.0):
    """Every point with the nearest of `n` seeds: which, how far it is from it across and up, and how far the next one is."""
    p = rng.random((n, 2)) * S; Y, X = np.mgrid[0:S, 0:S].astype(F); q = np.stack([(X + warp[0]) % S, ((Y + warp[1]) % S)], -1).reshape(-1, 2); k = np.array([1, squash]); d, i = cKDTree(p * k, boxsize=S * k).query(q * k, k=2, workers=-1); own = p[i[:, 0]]; r = (q - own + S / 2) % S - S / 2
    return i[:, 0].reshape(S, S), r[:, 0].reshape(S, S).astype(F), r[:, 1].reshape(S, S).astype(F), (d[:, 1] - d[:, 0]).reshape(S, S).astype(F)
def open_(h, m, reach=(3, 8, 20, 48)):
    """How much sky every point sees: against how far those round it stand out. `m`: points in a metre."""
    o = np.ones_like(h); 
    for r in reach: o *= 1 - np.clip((blur(h, r) - h) * m / (r * 1.5), 0, 1) * .55
    return o
def bend(h, m, k=1.0):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * m * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * m * k; l = np.sqrt(gx ** 2 + gy ** 2 + 1); return np.stack([-gx / l, gy / l, 1 / l], -1)
def brush(a, r):
    s = 2 * r + 1; mean = np.stack([nd.uniform_filter(a[..., c], s, mode='wrap') for c in range(3)], -1); sq = np.stack([nd.uniform_filter(a[..., c] ** 2, s, mode='wrap') for c in range(3)], -1); var = (sq - mean ** 2).sum(-1); best = None
    for dy in (-r, r):
        for dx in (-r, r):
            v, m_ = np.roll(var, (dy, dx), (0, 1)), np.roll(mean, (dy, dx), (0, 1))
            if best is None: best, out = v.copy(), m_.copy()
            else: k = v < best; best[k] = v[k]; out[k] = m_[k]
    return out

# ── a cliff: 9 metres of it. Beds, split where they always split, broken where they broke; the first row is a seam, so that the picture can be laid row on row, each shifted ──
def planes(rng, n, warp, squash, tip, out, k=5):
    """Broken faces that meet in edges: of the planes through the nearest few seeds always the one that lies deepest, so that every edge stands out."""
    p = rng.random((n, 2)) * S; Y, X = np.mgrid[0:S, 0:S].astype(F); q = np.stack([(X + warp[0]) % S, (Y + warp[1]) % S], -1).reshape(-1, 2); z = np.array([1, squash]); d, i = cKDTree(p * z, boxsize=S * z).query(q * z, k=k, workers=-1); g = rng.uniform(-tip, tip, (n, 2)); o = rng.uniform(-out, out, n); R = (S * S / n / np.pi) ** .5; best = np.full(S * S, 9e9, F)
    for j in range(k): r = (q - p[i[:, j]] + S / 2) % S - S / 2; best = np.minimum(best, o[i[:, j]] + ((r * g[i[:, j]]).sum(1) + (d[:, j] / R) ** 2 * R * tip * .34))
    return best.reshape(S, S).astype(F), i[:, 0].reshape(S, S)
def cliff(rng, M=9.0):
    m = S / M; Y, X = np.mgrid[0:S, 0:S].astype(F) / m; wav = noise(rng, 2.2 * m, 9 * m) * .16 + noise(rng, .5 * m, 3 * m) * .035
    thick = np.array([1.9, .6, 2.6, .45, 1.2, 2.25]); thick *= M / thick.sum(); top = np.concatenate([[0], np.cumsum(thick)]); edge = st(0, .5, Y) * st(M, M - .5, Y); y = Y + wav * edge
    # Faults: along some of the splits everything has slipped by a hand or an arm.
    faults = np.sort(rng.uniform(0, M, 5)); slip = rng.uniform(-.34, .34, 5); lean = noise(rng, .9 * m, 2.5 * m) * .10 + .16 * np.sin(Y * 2 * np.pi / M + 1) + noise(rng, .25 * m) * .02; f_ = np.searchsorted(faults, ((X + lean) % M).ravel(), side='right') % 5; y = y + slip[f_].reshape(S, S) * edge
    bed = np.clip(np.searchsorted(top, y.ravel(), side='right').reshape(S, S) - 1, 0, len(thick) - 1); h = np.zeros((S, S), F); tone = np.zeros((S, S), F); joint = np.full((S, S), 9.0, F); stand = np.array([.12, -.16, .08, -.24, -.02, .12])
    for b in range(len(thick)):
        k = bed == b; xs, x = [], rng.uniform(0, 1.5)
        while x < M - .7: xs.append(x); x += rng.choice([.8, 1.5, 2.4, 3.3]) * rng.uniform(.8, 1.25) * min(1.2, .5 + thick[b] * .4)
        xs = np.array(xs); slant = rng.uniform(-.22, .22, len(xs)); yy = Y[k] - (top[b] + top[b + 1]) / 2; xx = (X + lean)[k] % M; i = np.searchsorted(xs, xx, side='right') - 1; i %= len(xs); xx = xx + slant[i] * yy; i = (np.searchsorted(xs, xx % M, side='right') - 1) % len(xs)
        out = rng.uniform(-.13, .13, len(xs)); ax = rng.uniform(-.10, .10, len(xs)); a = xs[i]; c = np.roll(xs, -1)[i]; c = np.where(c <= a, c + M, c); r = (xx - a) % M; w = c - a; h[k] = stand[b] + out[i] + ax[i] * (r - w / 2) + rng.uniform(-.02, .12, len(xs))[i] * yy; tone[k] = rng.uniform(-1, 1, len(xs))[i] * .5 + rng.uniform(-1, 1) * .7; joint[k] = np.minimum(r, w - r)
    # Broken faces the size of a door, of a table top and of a hand.
    wr = [noise(rng, .6 * m) * .10 * m, noise(rng, .6 * m) * .10 * m]; g1, i1 = planes(rng, 46, wr, .62, .42, .10 * m); g2, _ = planes(rng, 330, [w * .5 for w in wr], .8, .46, .035 * m); g3, _ = planes(rng, 2600, [w * .25 for w in wr], 1.0, .5, .010 * m); big = st(-.7, .5, noise(rng, 2.4 * m, 2.0 * m)); mid = st(-.5, .6, noise(rng, 1.3 * m)); small = st(-.1, .9, noise(rng, .8 * m)); c0 = lambda g: (g - g.mean()) / m
    h = h * (1 - .62 * big) + c0(g1) * (.25 + .95 * big) + c0(g2) * (.15 + .75 * mid) + c0(g3) * small * .8; tone = tone * (1 - .5 * big) + .7 * big * rng.uniform(-1, 1, 46)[i1]
    # Seams between beds: here deep, there gone; what lies under one is washed back.
    lie = np.min(np.abs(y[..., None] - top), -1); deep = st(-.15, 1.2, noise(rng, 1.5 * m, .8 * m)) * (1 - .55 * big); first = np.minimum(Y, M - Y); under = np.min(np.where(top[None, None, :-1] <= y[..., None], y[..., None] - top[:-1], 9), -1)
    h -= .24 * deep * np.exp(-(lie / .05) ** 2) + .13 * deep * np.exp(-under / .22); h -= .09 * np.exp(-(first / .05) ** 2)
    split = st(.0, 1.1, noise(rng, .8 * m, 1.6 * m)); h -= .17 * split * np.exp(-(joint / .032) ** 2)
    # A few long cracks that keep to no bed.
    for _ in range(6):
        x, yv = rng.uniform(0, S), rng.uniform(0, S); a = rng.uniform(1.0, 2.1); path = []
        for _ in range(int(rng.uniform(1.6, 4.6) * m)): path.append((x, yv)); a += rng.normal(0, .03); x += np.cos(a); yv += np.sin(a)
        l = np.zeros((S, S), F); q = np.array(path); l[(q[:, 1].astype(int)) % S, (q[:, 0].astype(int)) % S] = 1; d = nd.distance_transform_edt(1 - l); h -= .11 * np.exp(-(d / (.020 * m)) ** 2)
    round_ = st(-.3, 1.2, noise(rng, 1.8 * m)); h = mix(h, blur(h, .022 * m), .75); h = mix(h, blur(h, .075 * m), .30 + .55 * round_); h += fbm(rng, .28 * m, 4) * .013 + noise(rng, .035 * m) * .0024
    h -= np.maximum(0, noise(rng, .07 * m) - 1.6) * st(0, 1, noise(rng, .8 * m)) * .014
    ao = open_(h, m); up = h - blur(h, .05 * m); up2 = h - blur(h, .16 * m); shelf = blur(np.maximum(0, h - np.roll(h, -4, 0)), 2)
    run = np.zeros((S, S), F); src = st(.02, .10, shelf) * st(-.2, 1, noise(rng, .12 * m, .4 * m))
    for k in range(9): run = np.maximum(run, np.roll(src, int((2 ** k) * .012 * m), 0) * (1 - k / 9))
    run = blur(run, 3) * st(-.6, .9, noise(rng, .10 * m, 2.6 * m))
    v = 1 + .10 * blur(tone, 2) + .08 * noise(rng, 1.4 * m) + .05 * fbm(rng, .2 * m, 3); v *= 1 + 4.6 * np.clip(up, -.03, .05) + 1.5 * np.clip(up2, -.08, .10); v *= .34 + .70 * ao ** 1.2; v *= 1 - .30 * run
    hue = .05 * (blur(tone, .1 * m) * .5 + noise(rng, 1.1 * m) * .7); c = np.stack([v * (1 + hue), v * (1 + .1 * hue), v * (1 - 1.2 * hue)], -1)
    lich = st(1.05, 1.5, noise(rng, .16 * m)) * st(.2, .9, noise(rng, 1.2 * m)) * st(.5, .8, ao); c = mix(c, np.array([1.16, 1.20, .92]), (.4 * lich)[..., None])
    return h, c, m
# ── stone the water has worn: scoops as large as a head and as a table, one running into the other, and beds one only guesses at ──
def worn(rng, M=6.0):
    m = S / M; Y, X = np.mgrid[0:S, 0:S].astype(F) / m; h = noise(rng, 1.5 * m, 1.1 * m) * .10 + noise(rng, .6 * m, .45 * m) * .035
    for n, d, k in ((46, .16, 1.0), (240, .055, .8)):
        wr = [noise(rng, .7 * m) * .10 * m, noise(rng, .7 * m) * .08 * m]; i, dx, dy, e = cells(rng, n, wr, 1.7); R = (S * S / n / np.pi) ** .5; r2 = (dx ** 2 + (dy * 1.7) ** 2) / R ** 2; bowl = np.minimum(1, r2 / 1.7); h += d * bowl * (.6 + .4 * rng.random(n)[i]); h -= d * .5
    y = Y + noise(rng, 1.3 * m) * .10; beds = np.sin(y * 2 * np.pi * 7 / M) * .5 + np.sin(y * 2 * np.pi * 17 / M + noise(rng, 2 * m)) * .3; h += .012 * beds; h = blur(h, .028 * m); h += fbm(rng, .16 * m, 3) * .0035
    crack = np.abs(noise(rng, 1.2 * m)); l = np.exp(-(crack / .012) ** 2) * st(.3, 1.2, noise(rng, .9 * m)); h -= .04 * blur(l, 1.5)
    ao = open_(h, m); up = h - blur(h, .09 * m); v = 1 + .08 * noise(rng, .9 * m) + .05 * beds + .04 * fbm(rng, .12 * m, 3); v *= 1 + 4.5 * np.clip(up, -.03, .04); v *= .40 + .62 * ao ** 1.2
    vein = np.exp(-(np.abs(noise(rng, .8 * m, .5 * m) + .4) / .03) ** 2) * st(.4, 1.1, noise(rng, 1.3 * m)); hue = .04 * noise(rng, 1.0 * m); c = np.stack([v * (1 + hue), v * (1 + .1 * hue), v * (1 - hue)], -1); c = mix(c, c * 1.3, (.7 * vein)[..., None]); return h, c, m
# ── hewn: the strokes of a chisel, not quite in rows, chips, and holes the frost has made. Joints are the builder's affair ──
def hewn(rng, M=2.6):
    m = S / M; Y, X = np.mgrid[0:S, 0:S].astype(F) / m; wr = [noise(rng, .25 * m) * .05 * m, noise(rng, .25 * m) * .05 * m]; i, dx, dy, e = cells(rng, 26, wr); a = rng.normal(.95, .22, 26)[i]; f = rng.uniform(.030, .042, 26)[i] * m; ph = (dx * np.cos(a) + dy * np.sin(a)) / f * 2 * np.pi + noise(rng, .10 * m) * .8; stroke = np.maximum(0, np.sin(ph)) ** 1.5 * st(-.5, .9, noise(rng, .10 * m, .05 * m)) * st(0, .02 * m, e); h = noise(rng, .5 * m) * .006 + noise(rng, .13 * m) * .0030 - stroke * .0026
    i, dx, dy, e = cells(rng, 120, [noise(rng, .06 * m) * .016 * m, noise(rng, .06 * m) * .016 * m]); some = rng.random(120) < .30; R = rng.uniform(.02, .085, 120) * m; g = rng.uniform(-1, 1, (120, 2)); r2 = (dx ** 2 + dy ** 2) / R[i] ** 2; h -= .013 * np.maximum(0, 1 - r2) ** .8 * some[i] * np.clip(1 + (g[i, 0] * dx + g[i, 1] * dy) / R[i], 0, 2)
    h -= np.maximum(0, noise(rng, .022 * m) - 1.4) * .0050 * st(-.3, .8, noise(rng, .4 * m)); l = np.exp(-(np.abs(noise(rng, .7 * m)) / .012) ** 2) * st(.4, 1.3, noise(rng, .5 * m)); h -= .008 * blur(l, 1.4); h = blur(h, .0035 * m); h += noise(rng, .009 * m) * .0005
    ao = open_(h * 3, m, (3, 8, 18)); up = h - blur(h, .012 * m); v = 1 + .08 * noise(rng, .4 * m) + .05 * noise(rng, .09 * m) + .03 * noise(rng, .02 * m); v *= 1 + 26 * np.clip(up, -.006, .006); v *= .45 + .56 * ao; hue = .04 * noise(rng, .45 * m); c = np.stack([v * (1 + hue), v, v * (1 - hue)], -1); return h, c, m
def sheets():
    paint, bump = [], []
    for name, make, seed, k, r in (('cliff', cliff, 7, 1.15, 4), ('worn', worn, 11, 1.2, 4), ('hewn', hewn, 23, 1.5, 3)):
        h, c, m = make(np.random.default_rng(seed)); c = np.clip(c, .02, 2.2); lum = c.mean(-1); c = c / lum.mean() * .5
        c = np.clip(brush(c, r) * .74 + c * .26, 0, 1); low = np.stack([blur(c[..., q], 3) for q in range(3)], -1); c = np.clip(c + .5 * (c - low), .012, 1)
        n = bend(blur(h, .8), m, k); down = lambda a: a.reshape(N, 2, N, 2, -1).mean((1, 3)); c, n = down(c), down(n); n /= np.linalg.norm(n, axis=-1, keepdims=True); c *= .5 / c.mean((0, 1)).mean()
        paint.append((np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055), 0, 1) * 255 + .5).astype(np.uint8)); bump.append((np.clip(n * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8)); say(name, 'height', round(float(h.min()), 2), round(float(h.max()), 2), 'mean', c.mean((0, 1)).round(3))
    return np.concatenate(paint), np.concatenate(bump)

# ── great pieces: a few planes through a lump, beds that stand forward or back, edges worn; then a light version that keeps the edges ──
def carve(half, seed, planes, beds=(), wear=6, rough=.02, scoops=0, tris=(170, 30)):
    """`planes`: (nx, ny, nz, how far out as a share of its half size). Its back is +-z: -z lies in the cliff, +z looks out of it."""
    import bpy, bmesh
    rng = np.random.default_rng(seed); half = np.array(half, float); n = 72; g = np.linspace(-1, 1, n + 1); U, V = np.meshgrid(g, g, indexing='ij'); o = np.ones_like(U); f = [np.stack(q, -1).reshape(-1, 3) for q in ((U, V, o), (V, U, -o), (o, U, V), (-o, V, U), (V, o, U), (U, -o, V))]; key = np.arange((n + 1) ** 2).reshape(n + 1, n + 1); quad = np.stack([key[:-1, :-1], key[1:, :-1], key[1:, 1:], key[:-1, 1:]], -1).reshape(-1, 4)
    P = np.concatenate(f); Q = np.concatenate([quad + i * (n + 1) ** 2 for i in range(6)]); k = np.round(P, 6); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); P = P[first]; Q = inv.reshape(-1)[Q]; d = P * half; d /= np.linalg.norm(d, axis=1, keepdims=True); r = np.full(len(d), 9e9)
    for a, b, c, w in planes: m = np.array([a, b, c], float); m /= np.linalg.norm(m); t = d @ m; far = w * np.linalg.norm(m * half); r = np.where(t > 1e-3, np.minimum(r, far / np.maximum(t, 1e-3)), r)
    p = d * r[:, None]
    # Beds: each stands a little forward or back of the next, with a groove between.
    if len(beds):
        y = p[:, 1] / half[1] + .10 * p[:, 0] / half[0] + .04 * np.sin(p[:, 0] * 2.1 + seed); j = np.searchsorted(np.array(beds), y); out = rng.uniform(-.13, .10, len(beds) + 1)[j]; lie = np.min(np.abs(y[:, None] - np.array(beds)), 1) * half[1]; s_ = np.clip(1 + out - .10 * np.exp(-(lie / .07) ** 2), .6, 1.2); p[:, 0] *= 1 + (s_ - 1) * .5; p[:, 2] = np.where(p[:, 2] > 0, p[:, 2] * s_, p[:, 2])
    for _ in range(scoops): c = d[rng.integers(len(d))] * half; R = rng.uniform(.35, .7) * half.min(); e = np.linalg.norm(p - c * .98, axis=1) / R; p -= d * (np.maximum(0, 1 - e ** 2) * R * .34)[:, None]
    waves = sum(np.sin(p @ rng.normal(0, w, 3) + rng.uniform(0, 6)) * a for w, a in ((1.1, 1), (1.9, .7), (3.4, .45), (6, .3), (6, .3), (11, .18))); p += d * (waves * rough * half.min())[:, None]
    return light(p, Q, wear, tris, rng)
def light(p, Q, wear, tris, rng):
    """Edges worn, then a light version for near by and one for afar, with the light of the fine one."""
    import bpy, bmesh
    me = bpy.data.meshes.new('rock'); me.from_pydata(p.tolist(), [], Q.tolist()); ob = bpy.data.objects.new('rock', me); bpy.context.scene.collection.objects.link(ob); bm = bmesh.new(); bm.from_mesh(me)
    for _ in range(wear): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.update(); H = np.array([v.co for v in me.vertices]); HN = np.array([v.normal for v in me.vertices]); tree = cKDTree(H); from mathutils.bvhtree import BVHTree; bvh = BVHTree.FromPolygons(H.tolist(), Q.tolist()); out = []
    curve = np.zeros(len(H)); cnt = np.zeros(len(H)); 
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)): np.add.at(curve, Q[:, a], ((H[Q[:, b]] - H[Q[:, a]]) * HN[Q[:, a]]).sum(1)); np.add.at(cnt, Q[:, a], np.linalg.norm(H[Q[:, b]] - H[Q[:, a]], axis=1))
    curve = -curve / np.maximum(cnt, 1e-6); rays = rng.normal(0, 1, (48, 3)); rays /= np.linalg.norm(rays, axis=1, keepdims=True)
    for want in tris:
        m2 = me.copy(); o2 = bpy.data.objects.new('light', m2); bpy.context.scene.collection.objects.link(o2); mod = o2.modifiers.new('d', 'DECIMATE'); mod.ratio = want / (len(Q) * 2); dg = bpy.context.evaluated_depsgraph_get(); e = o2.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); L = np.array([v.co for v in e.vertices]); T = np.array([t.vertices for t in e.loop_triangles]); fn = np.cross(L[T[:, 1]] - L[T[:, 0]], L[T[:, 2]] - L[T[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); near = tree.query(L, k=24)[1]
        pos, nor, uv, idx, had = [], [], [], [], {i: [] for i in range(len(L))}
        ao = np.array([np.mean([bvh.ray_cast((l + hn * .06).tolist(), (ry if ry @ hn > 0 else -ry).tolist(), 1.6)[0] is None for ry in rays]) for l, hn in zip(L, HN[near[:, 0]])]); ed = np.array([np.clip(curve[q].mean() * 2.6, -1, 1) for q in near])
        for t, fnn in zip(T, fn):
            tri = []
            for v in t:
                # Faces share a corner as long as its light tells the truth for both; only at an edge there are two.
                k = next((q for q in had[int(v)] if nor[q] @ fnn > .80), None)
                if k is None: hn = HN[near[v]]; best = hn[np.argmax(hn @ fnn)]; m_ = best if best @ fnn > .72 else fnn; k = len(pos); had[int(v)].append(k); pos.append(L[v]); nor.append(m_ / np.linalg.norm(m_)); uv.append((ao[v], ed[v] * .5 + .5))
                tri.append(k)
            idx.append(tri)
        out.append((np.array(pos), np.array(nor), np.array(uv), np.array(idx))); bpy.data.objects.remove(o2)
    bpy.data.objects.remove(ob); return out
def leaf(seed, tris=(44, 12)):
    """A leaf of a capital: it climbs, spreads and rolls over at the tip. One wide, one high, one deep; its back is the pier."""
    rng = np.random.default_rng(seed); nu, nv = 28, 72; u, v = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); climb = np.minimum(v / .62, 1); a = np.maximum(0, (v - .62) / .38) * 3.9; R = .19 * (1 - .45 * np.maximum(0, (v - .62) / .38)); cy = -.5 + .80 * climb + np.where(v > .62, np.sin(a) * R, 0); cz = -.42 + .20 * climb ** 2 + np.where(v > .62, .19 - np.cos(a) * R, 0); ty, tz = np.gradient(cy, axis=1), np.gradient(cz, axis=1); l = np.hypot(ty, tz) + 1e-9; ny, nz = -tz / l, ty / l
    wide = .13 + .34 * np.sin(np.pi * np.clip(v, 0, 1) ** .85) ** .8 * (1 - .35 * np.maximum(0, v - .62) / .38); lobe = 1 + .22 * np.abs(np.sin(v * np.pi * 4.3 + rng.uniform(-.3, .3))) * (v < .8); x = u * wide * lobe; bulge = .10 * (1 - u ** 2) + .05 * np.exp(-(u / .16) ** 2) - .035 * np.exp(-((np.abs(u) - .52) / .12) ** 2) + .02 * np.cos(u * 9 + v * 16); thick = .055 * (1 - np.abs(u) ** 3) + .01
    front = np.stack([x, cy + ny * bulge, cz + nz * bulge], -1).reshape(-1, 3); back = np.stack([x, cy + ny * (bulge * .25 - thick), cz + nz * (bulge * .25 - thick)], -1).reshape(-1, 3); k = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1); q = np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 4); o = len(front); rim = [*k[:-1, 0], *k[-1, :-1], *k[::-1, -1][:-1], *k[0, ::-1][:-1]]; side = [(b, a_, a_ + o, b + o) for a_, b in zip(rim, rim[1:] + rim[:1])]
    return light(np.concatenate([front, back]), np.concatenate([q, q[:, ::-1] + o, np.array(side)]), 2, tris, rng)
def pieces():
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); rng = np.random.default_rng(3); out = []; r = lambda a, b: float(rng.uniform(a, b))
    for i in range(3):  # a bed that stands out of the wall: flat above, washed out below, broken off in front
        pl = [(r(-.05, .05), 1, r(-.10, .02), .92), (r(-.1, .1), -1, r(.35, .7), .72)] + [(np.sin(a), r(-.06, .20), np.cos(a), r(.74, .98)) for a in (r(-1.25, -.8), r(-.55, -.2), r(-.12, .2), r(.35, .7), r(.9, 1.3))] + [(1, r(-.2, .2), r(-.4, 0), 1), (-1, r(-.2, .2), r(-.4, 0), 1), (0, 0, -1, 1)]
        out.append((f'ledge_{i}', (2.4, .62, 1.2), carve((2.4, .62, 1.2), 11 + i, pl, beds=(r(-.25, .25),), wear=5, tris=(130, 26))))
    for i in range(3):  # a buttress: taller than wide, split from top to bottom
        pl = [(r(-.3, .3), 1, r(.1, .5), .95), (r(-.4, .4), 1, r(.5, 1), .9), (r(-.2, .2), -1, r(.3, .6), .95)] + [(np.sin(a), r(-.10, .16), np.cos(a), r(.72, 1)) for a in (r(-1.4, -1.05), r(-.85, -.5), r(-.3, 0), r(.2, .5), r(.75, 1.1), r(1.2, 1.5))] + [(0, 0, -1, 1)]
        out.append((f'crag_{i}', (1.4, 2.4, 1.2), carve((1.4, 2.4, 1.2), 21 + i, pl, beds=sorted((r(-.75, -.4), r(-.2, .1), r(.35, .7))), wear=5, tris=(180, 32))))
    for i in range(4):  # what has come down
        pl = []
        for q in range(13): m = rng.normal(0, 1, 3); m /= np.linalg.norm(m); pl.append((*m, r(.66, 1)))
        pl += [(0, 1, 0, .95), (0, -1, 0, .95), (1, 0, 0, 1), (-1, 0, 0, 1), (0, 0, 1, 1), (0, 0, -1, 1)]; out.append((f'block_{i}', (1.0, .78, .86), carve((1.0, .78, .86), 31 + i, pl, wear=5, rough=.03, tris=(84, 18))))
    for i in range(3):  # what the water has had for long
        pl = [(*(lambda m: m / np.linalg.norm(m))(rng.normal(0, 1, 3)), r(.8, 1)) for _ in range(22)] + [(0, 1, 0, 1), (0, -1, 0, 1), (1, 0, 0, 1), (-1, 0, 0, 1), (0, 0, 1, 1), (0, 0, -1, 1)]; out.append((f'worn_{i}', (1.3, .72, 1.05), carve((1.3, .72, 1.05), 41 + i, pl, wear=46, rough=.05, scoops=5, tris=(100, 22))))
    for i in range(2): out.append((f'leaf_{i}', (.5, .5, .5), leaf(51 + i)))
    return out
def write(P, B, shapes):
    blob = bytearray(); views, accs, meshes, nodes = [], [], [], []
    def view(b, stride=None):
        while len(blob) % 4: blob.append(0)
        v = dict(buffer=0, byteOffset=len(blob), byteLength=len(b)); blob.extend(b); v.update({'byteStride': stride} if stride else {}); views.append(v); return len(views) - 1
    webp = lambda a, q: (lambda b: (Image.fromarray(a).save(b, 'WEBP', quality=q, method=6), b.getvalue())[1])(io.BytesIO()); ONE = 2.6
    for name, half, lods in shapes:
        for (a, n_, u, t), tag in zip(lods, ('', '.far')):
            ip = np.concatenate([np.round(np.clip(a / ONE, -1, 1) * 32767).astype('<i2'), np.zeros((len(a), 1), '<i2')], 1); inn = np.concatenate([np.round(n_ * 127).astype('i1'), np.zeros((len(a), 1), 'i1')], 1); iu = np.round(np.clip(u, 0, 1) * 65535).astype('<u2'); v0 = len(accs)
            accs.extend([dict(bufferView=view(ip.tobytes(), 8), componentType=5122, normalized=True, count=len(a), type='VEC3', min=ip[:, :3].min(0).tolist(), max=ip[:, :3].max(0).tolist()), dict(bufferView=view(inn.tobytes(), 4), componentType=5120, normalized=True, count=len(a), type='VEC3'), dict(bufferView=view(iu.tobytes(), 4), componentType=5123, normalized=True, count=len(a), type='VEC2'), dict(bufferView=view(t.astype('<u2').tobytes()), componentType=5123, count=t.size, type='SCALAR')])
            meshes.append(dict(name=name + tag, primitives=[dict(attributes=dict(POSITION=v0, NORMAL=v0 + 1, TEXCOORD_0=v0 + 2), indices=v0 + 3, material=0)])); nodes.append(dict(name=name + tag, mesh=len(meshes) - 1, scale=[ONE] * 3, **({} if tag else dict(extras=dict(size=[h * 2 for h in half]))))); print('  ', name + tag, len(t), 'tris', len(a), 'corners')
    c1, c2 = webp(P, 80), webp(B, 78); images = [dict(bufferView=view(c1), mimeType='image/webp', name='paint'), dict(bufferView=view(c2), mimeType='image/webp', name='bump')]; tex = lambda q: dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=q)))
    g = dict(asset=dict(version='2.0', generator='frontier scripts/models/rocks.py'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=list(range(len(nodes))), extras=dict(layers=['cliff', 'worn', 'hewn']))], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], images=images, textures=[tex(0), tex(1)], materials=[dict(name='rock', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.95), normalTexture=dict(index=1))])
    while len(blob) % 4: blob.append(0)
    g['buffers'] = [dict(byteLength=len(blob))]; j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)); say('written', os.path.getsize(OUT) // 1024, 'KB: paint', len(c1) // 1024, 'bumps', len(c2) // 1024)
if __name__ == '__main__':
    os.makedirs(LOOK, exist_ok=True); shapes = pieces(); say('pieces')
    if arg.get('sheets') == 'kept': P, B = (np.asarray(Image.open(f'{LOOK}/{n}.png').convert('RGB')) for n in ('rock', 'rock-bump'))
    else: P, B = sheets(); Image.fromarray(P).save(f'{LOOK}/rock.png'); Image.fromarray(B).save(f'{LOOK}/rock-bump.png')
    write(P, B, shapes)
