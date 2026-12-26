#!/usr/bin/env python3
"""
Makes the surface textures of the world: stone, masonry, timber, bark, plaster, thatch, slate, cloth,
metal, earth, turf, cobbles, leaves, bone. Every one tiles, and none of them is a photograph.

    python3 scripts/surfaces/make.py            needs numpy, scipy, opencv-python

Writes packages/client/src/render/materials/surfaces/{colour,height,cards}.webp, layers one below the other.
The game reads colour as a tint around mid-grey (so the paint of a model still decides what it looks
like) and works out bumps from the height.

Better ones by hand: put `<name>.png` (colour) and `<name>-height.png` (grey) into scripts/surfaces/scans.
They are resized, levelled and used instead of the made ones. They have to tile.
"""
import os
import sys
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

N = int(os.environ.get('SURFACE_N', 512))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'packages', 'client', 'src', 'render', 'materials', 'surfaces')
# The order is the layer number: the same list as SURFACES in surfaces.ts.
ORDER = ['stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'cloth', 'metal', 'earth', 'turf', 'cobble', 'leaf', 'bone']

Y, X = np.mgrid[0:N, 0:N] / N


def rng(seed): return np.random.default_rng(seed)


def noise(seed, lo, hi, slope=1.0, sx=1.0, sy=1.0):
    """Tileable noise with features between 1/hi and 1/lo of the tile; sx, sy stretch it along an axis. 0..1, mean about .5."""
    fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij')
    f = np.hypot(fx * sx, fy * sy)
    amp = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1e-6) ** slope, 0)
    v = np.fft.ifft2(np.fft.fft2(rng(seed).normal(size=(N, N))) * amp).real
    return np.clip(0.5 + v / (v.std() * 5.0), 0, 1)


def cells(points):
    """Distance to the nearest and the second nearest point, and which it is, on a torus. Points in 0..1."""
    tree = cKDTree(np.mod(points, 1.0), boxsize=1.0)
    d, i = tree.query(np.stack([X.ravel(), Y.ravel()], 1) % 1.0, k=2)
    return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), i[:, 0].reshape(N, N)


def grid_points(seed, nx, ny, wild):
    r = rng(seed)
    gy, gx = np.mgrid[0:ny, 0:nx]
    p = np.stack([(gx.ravel() + 0.5 + (r.random(nx * ny) - 0.5) * wild) / nx, (gy.ravel() + 0.5 + (r.random(nx * ny) - 0.5) * wild) / ny], 1)
    return np.mod(p, 1)


def bend(img, dx, dy):
    """Moves every pixel by dx, dy (share of the tile), round the edges."""
    return map_coordinates(img, [(Y + dy) * N, (X + dx) * N], order=1, mode='grid-wrap')


def blur(a, s): return gaussian_filter(a, s, mode='wrap')
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def lift(a): lo, hi = np.percentile(a, 0.5), np.percentile(a, 99.5); return np.clip((a - lo) / (hi - lo), 0, 1)
def rgb(v, *c): return v[..., None] * np.array(c)
def cavity(h, s=6): return np.clip((h - blur(h, s)) * 2.4, -1, 1)


def ridges(seed, lo, hi, slope=1.0, sx=1.0, sy=1.0):
    return 1 - np.abs(noise(seed, lo, hi, slope, sx, sy) * 2 - 1)


def dye(base, h, warm, cool, seed, amount=0.5):
    """Colour from height: base grey level, drifting between two tints, darker in the hollows."""
    t = noise(seed, 1, 6, 1.0)[..., None]
    return base[..., None] * lerp(np.array(cool), np.array(warm), t * amount + (1 - amount) / 2) * (1 + 0.55 * cavity(h)[..., None])


def stone():
    # Bedrock: slabs pushed against each other, cracked, pitted, with lichen on the high parts.
    wx, wy = noise(1, 2, 10) * 0.10, noise(2, 2, 10) * 0.10
    pts = grid_points(3, 5, 7, 0.95)
    d1, d2, i = cells(pts)
    tilt = rng(4).normal(size=(len(pts), 3)) * [2.2, 2.2, 0.16]
    dx, dy = (X - pts[i, 0] + 0.5) % 1 - 0.5, (Y - pts[i, 1] + 0.5) % 1 - 0.5
    slab = dx * tilt[i, 0] + dy * tilt[i, 1] + tilt[i, 2]
    slab, edge = bend(slab, wx, wy), bend(d2 - d1, wx, wy)
    crack = ss(0.0, 0.028, edge)
    fine = noise(5, 6, 200, 1.25)
    hair = ss(0.93, 0.995, ridges(6, 3, 40, 1.35))
    pits = ss(0.66, 0.8, noise(7, 24, 90, 0.6))
    h = lift(blur(slab, 1.2) * 0.9 + fine * 0.75) * (0.62 + 0.38 * crack) - hair * 0.16 - pits * 0.07
    h = lift(h)
    c = dye(0.72 + 0.36 * fine + 0.12 * blur(slab, 2), h, (1.06, 1.0, 0.92), (0.94, 0.99, 1.05), 8)
    c *= (0.55 + 0.45 * crack)[..., None] * (1 - 0.35 * hair)[..., None]
    lichen = ss(0.60, 0.72, noise(9, 3, 60, 0.9)) * ss(0.4, 0.7, h)
    return lerp(c, rgb(0.85 + 0.3 * fine, 0.95, 1.0, 0.72), (lichen * 0.45)[..., None]), h


def brick():
    # Field-stone masonry in courses: no two blocks alike, mortar washed out.
    r, rows = rng(20), [0, 62, 118, 186, 240, 306, 358, 430, 512]
    label, dist, tone, tilt = np.zeros((N, N), int), np.ones((N, N)), [], []
    wob_x, wob_y = (noise(21, 2, 14) - 0.5) * 16, (noise(22, 2, 14) - 0.5) * 14
    px, py = (X * N + wob_x) % N, (Y * N + wob_y) % N
    n = 0
    for a, b in zip(rows, rows[1:]):
        cuts, x = [], r.integers(0, 60)
        first = x
        while x < first + N - 50: cuts.append(x); x += int(r.uniform(0.9, 2.1) * (b - a))
        cuts.append(first + N)
        for l, q in zip(cuts, cuts[1:]):
            u = (px - l) % N
            inside = (py >= a) & (py < b) & (u < q - l)
            label[inside] = n
            ex, ey = np.minimum(u, (q - l) - u), np.minimum(py - a, b - py)
            # Round corners.
            k = 9.0
            d = np.minimum(np.minimum(ex, ey), k - np.hypot(np.maximum(k - ex, 0), np.maximum(k - ey, 0)))
            dist[inside] = d[inside]
            tone.append(r.uniform(0.74, 1.14)); tilt.append(r.normal(size=2) * 0.0016); n += 1
    tone, tilt = np.array(tone), np.array(tilt)
    fine, rough = noise(23, 6, 200, 1.2), noise(24, 3, 40, 1.1)
    face = ss(1.5, 11, dist + (fine - 0.5) * 9)
    h = face * (0.62 + 0.3 * rough + 0.2 * fine + tilt[label, 0] * (px - 256) * 0.35 + tilt[label, 1] * (py - 256) * 0.35) + (1 - face) * 0.16 * fine
    h = lift(blur(h, 0.6))
    hue = rng(25).normal(size=(n, 3)) * [0.016, 0.004, 0.022]
    c = (tone[label] * (0.74 + 0.42 * fine))[..., None] * (1 + hue[label])
    c = lerp(rgb(0.50 + 0.22 * fine, 1.02, 1.0, 0.95), c, face[..., None]) * (1 + 0.45 * cavity(h)[..., None])
    # Rain has run down it and left the soot in streaks.
    streak = ss(0.55, 0.85, noise(26, 2, 90, 0.8, 1.0, 9.0))
    return c * (1 - 0.22 * streak)[..., None], h


def timber():
    # Weathered boards: grain along v, checks, knots.
    knots = [(0.21, 0.32, 0.018), (0.68, 0.74, 0.022), (0.86, 0.17, 0.014)]
    u = X + (noise(31, 1, 6, 1.4, 1.0, 5.0) - 0.5) * 0.05
    swirl = np.zeros((N, N))
    for kx, ky, s in knots:
        dx, dy = (X - kx + 0.5) % 1 - 0.5, (Y - ky + 0.5) % 1 - 0.5
        g = np.exp(-(dx ** 2 + (dy * 0.42) ** 2) / (2 * (s * 1.9) ** 2))
        u += g * np.sign(dx) * 0.03 * (1 - np.exp(-np.abs(dx) / 0.01)); swirl = np.maximum(swirl, np.exp(-(dx ** 2 + (dy * 0.75) ** 2) / (2 * s ** 2)))
    grain = np.zeros((N, N))
    for k, (f, a) in enumerate(((11, 1.0), (23, 0.7), (47, 0.5))):
        phase = noise(32 + k, 1, 4, 1.0, 1.0, 4.0) * 3
        grain += a * np.abs(np.sin(np.pi * (np.round(f) * u + phase)))
    grain = lift(grain)
    fibre = noise(36, 20, 230, 0.7, 1.0, 26.0)
    check = ss(0.80, 0.93, ridges(37, 4, 34, 1.0, 1.0, 14.0)) * ss(0.45, 0.6, noise(38, 2, 6, 1.0))
    h = lift(0.5 * grain + 0.6 * fibre - 0.9 * check + 0.3 * swirl)
    c = dye(0.62 + 0.30 * grain + 0.34 * fibre, h, (1.08, 1.0, 0.88), (0.95, 1.0, 1.04), 39, 0.7)
    return c * (1 - 0.55 * check)[..., None] * (1 - 0.45 * swirl)[..., None], h


def bark():
    wx, wy = (noise(41, 2, 12) - 0.5) * 0.10, (noise(42, 2, 12) - 0.5) * 0.12
    d1, d2, i = cells(grid_points(43, 13, 4, 1.0))
    # Long plates: cells in a space squeezed along the trunk.
    pts = grid_points(44, 12, 12, 1.0)
    tree = cKDTree(pts, boxsize=1.0)
    d, i = tree.query(np.stack([((X + wx) % 1).ravel(), (((Y + wy)) % 1).ravel()], 1), k=2)
    edge = (d[:, 1] - d[:, 0]).reshape(N, N)
    furrow = ss(0.60, 0.93, ridges(45, 2, 26, 1.0, 1.0, 5.5))
    plates = ss(0.0, 0.05, edge)
    fibre = noise(46, 10, 220, 0.85, 1.0, 5.0)
    h = lift((1 - furrow) * (0.65 + 0.35 * plates) + 0.42 * fibre)
    c = dye(0.52 + 0.55 * h + 0.18 * fibre, h, (1.05, 1.0, 0.92), (0.96, 1.0, 1.02), 47)
    moss = ss(0.55, 0.72, noise(48, 2, 30, 0.9)) * 0.4
    return lerp(c, rgb(0.6 + 0.55 * h, 0.88, 1.06, 0.62), moss[..., None]), h


def plaster():
    hand, fine = noise(51, 2, 18, 1.5), noise(52, 20, 220, 0.7)
    # Cracks run where the wall has moved, not everywhere; and what falls off falls off in one or two big pieces.
    crack = ss(0.955, 0.995, ridges(53, 2, 30, 1.5)) * ss(0.56, 0.72, noise(56, 1, 5, 1.0))
    gone = ss(0.850, 0.872, noise(54, 1, 30, 1.75))
    # Where it has fallen off, the wattle shows.
    lath = 0.5 + 0.5 * np.sin(2 * np.pi * (Y * 22 + 0.35 * np.sin(2 * np.pi * X * 4)))
    h = lift((0.72 + 0.3 * hand + 0.10 * fine - 0.35 * crack) * (1 - gone) + gone * (0.12 + 0.22 * lath))
    stain = ss(0.45, 0.85, noise(55, 1, 60, 1.0, 1.0, 5.0))
    c = rgb(0.90 + 0.16 * hand + 0.10 * fine, 1.02, 1.0, 0.95) * (1 - 0.20 * stain[..., None] * np.array([0.8, 1.0, 1.25])) * (1 - 0.32 * crack[..., None])
    return lerp(c, rgb(0.34 + 0.24 * lath + 0.1 * fine, 1.12, 0.96, 0.78), gone[..., None]), h


def thatch():
    # Bundles laid in courses down the roof (v), each course over the next.
    rows, h, c = 4, np.zeros((N, N)), None
    lay = (Y * rows + (noise(61, 3, 20, 0.9) - 0.5) * 0.30) % rows
    k = np.floor(lay); t = lay - k
    straw = np.stack([noise(62 + j, 24, 250, 0.45, 1.0, 11.0) for j in range(2)])
    s = np.where(k % 2 == 0, straw[0], straw[1])
    clump = noise(65, 6, 40, 0.8, 1.0, 3.0)
    h = lift(0.55 * t + 0.55 * s + 0.35 * clump)
    under = 1 - ss(0.0, 0.16, t)
    v = (0.56 + 0.5 * s + 0.16 * clump) * (1 - 0.55 * under)
    c = dye(v, h, (1.06, 1.0, 0.82), (0.93, 0.99, 1.02), 66, 0.8)
    rot = ss(0.55, 0.75, noise(67, 2, 24, 1.0))
    return lerp(c, rgb(v * 0.9, 0.78, 0.92, 0.62), (rot * 0.6)[..., None]), h


def slate():
    rows, cols, r = 8, 7, rng(70)
    wob = (noise(71, 6, 60, 0.9) - 0.5) * 0.10
    y = (Y * rows + wob * 1.2) % rows
    k = np.floor(y).astype(int); t = y - k
    # Uneven widths, every other course shifted.
    jit = r.uniform(-0.16, 0.16, (rows, cols + 1)); jit[:, -1] = jit[:, 0]
    x = (X * cols + (k % 2) * 0.5 + r.uniform(-0.1, 0.1, rows)[k]) % cols
    i = np.floor(x).astype(int); f = x - i
    lo, hi = jit[k, i], jit[k, i + 1]
    prev = f < lo; nxt = f > 1 + hi
    j = np.where(prev, (i - 1) % cols, np.where(nxt, (i + 1) % cols, i))
    side = np.minimum(np.abs(f - lo), np.abs(1 + hi - f))
    drop = r.uniform(-0.10, 0.06, (rows, cols))[k, j]
    broken = (r.random((rows, cols)) < 0.09)[k, j]
    fine, flake = noise(72, 8, 220, 1.0), noise(73, 3, 40, 1.2, 1.0, 2.0)
    lip = ss(0.0, 0.07, t - np.maximum(drop, 0)) 
    gap = ss(0.0, 0.055, side)
    tilt = r.normal(size=(rows, cols))[k, j] * 0.05
    h = lift((0.25 + 0.62 * t + tilt + 0.14 * flake + 0.10 * fine) * (0.35 + 0.65 * gap) * (0.6 + 0.4 * lip) - 0.3 * broken * t)
    tone = r.uniform(0.70, 1.18, (rows, cols))[k, j]
    c = (tone * (0.72 + 0.3 * fine + 0.16 * flake))[..., None] * (1 + r.normal(size=(rows, cols, 3))[k, j] * [0.018, 0.005, 0.024])
    c = c * (0.45 + 0.55 * gap)[..., None] * (0.55 + 0.45 * lip)[..., None]
    moss = ss(0.60, 0.75, noise(74, 2, 40, 0.9)) * (1 - ss(0.2, 0.7, t)) * 0.8
    return lerp(c, rgb(0.6 + 0.4 * fine, 0.86, 1.0, 0.58), moss[..., None]), h


def cloth():
    w = 64
    a, b = 0.5 + 0.5 * np.sin(2 * np.pi * X * w), 0.5 + 0.5 * np.sin(2 * np.pi * Y * w)
    over = (np.floor(X * w) + np.floor(Y * w)) % 2
    weave = np.where(over > 0, a, b)
    fold = noise(81, 1, 8, 1.5, 1.0, 2.2)
    slub = noise(82, 6, 150, 0.8, 1.0, 5.0)
    h = lift(0.30 * weave + 1.0 * fold + 0.25 * slub)
    dirt = ss(0.5, 0.85, noise(83, 2, 40, 1.1))
    c = rgb(0.78 + 0.14 * weave + 0.22 * slub + 0.2 * (fold - 0.5), 1, 1, 1) * (1 - 0.35 * dirt[..., None] * np.array([0.9, 1.0, 1.15]))
    return c, h


def metal():
    dent, fine = noise(91, 3, 22, 1.3), noise(92, 30, 240, 0.5)
    scratch = ss(0.86, 0.98, ridges(93, 6, 120, 0.6, 1.0, 12.0)) + ss(0.9, 0.99, ridges(94, 6, 120, 0.6, 7.0, 1.0))
    rust = ss(0.56, 0.70, noise(95, 2, 70, 0.95))
    pit = ss(0.62, 0.78, noise(96, 30, 150, 0.4)) * rust
    h = lift(0.6 * dent + 0.18 * fine - 0.12 * scratch + 0.22 * rust - 0.3 * pit)
    c = rgb(0.86 + 0.2 * dent + 0.10 * fine + 0.18 * np.clip(scratch, 0, 1), 1.0, 1.0, 1.02)
    return lerp(c, rgb(0.50 + 0.34 * fine + 0.1 * dent, 1.30, 0.80, 0.52), (rust * 0.75)[..., None]), h


def earth():
    # Mud that has dried and been walked on: clods, pebbles, puddle-smooth hollows.
    big, mid, fine = noise(101, 2, 12, 1.3), noise(102, 8, 60, 1.0), noise(103, 40, 250, 0.5)
    h = 0.75 * big + 0.42 * mid + 0.16 * fine
    c = dye(0.66 + 0.26 * mid + 0.24 * fine, lift(h), (1.07, 1.0, 0.90), (0.92, 0.98, 1.04), 104)
    p = rng(105).random((210, 2)); size = rng(106).uniform(0.004, 0.016, 210)
    d, i = cKDTree(p, boxsize=1.0).query(np.stack([((X + (mid - 0.5) * 0.02) % 1).ravel(), ((Y + (fine - 0.5) * 0.01) % 1).ravel()], 1))
    d, i = d.reshape(N, N), i.reshape(N, N)
    dome = np.sqrt(np.clip(1 - (d / size[i]) ** 2, 0, 1))
    shade = rng(107).uniform(0.75, 1.3, 210)[i]
    h = lift(h + dome * 0.34)
    c = lerp(c, rgb((0.7 + 0.3 * dome) * shade, 1.0, 1.0, 1.02), ss(0.1, 0.4, dome)[..., None])
    return c * (1 - 0.35 * ss(0.0, 0.25, d / size[i] - 1) * (d / size[i] < 1.5))[..., None], h


def turf():
    # Blades of grass seen from above, thrown down one over the other. What leaves the tile comes in on the other side.
    r = rng(111)
    h, t = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    count = 5200
    for k in range(count):
        x, y, a, l = r.random() * N, r.random() * N, r.uniform(0, 2 * np.pi), 30 * r.uniform(0.5, 1.3)
        z, v, bow, w = 0.2 + 0.8 * k / count, r.random(), r.normal() * 0.9, int(r.integers(2, 4))
        s = np.linspace(0, 1, 6)
        p = np.stack([x + np.cos(a + bow * s) * l * s, y + np.sin(a + bow * s) * l * s], 1)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                q = p + [ox, oy]
                if q.max() < 0 or q.min() > N or q[:, 0].max() < 0 or q[:, 0].min() > N or q[:, 1].max() < 0 or q[:, 1].min() > N: continue
                i = [(q * 8).astype(np.int32)]
                cv2.polylines(h, i, False, float(z), w, cv2.LINE_8, 3)
                cv2.polylines(t, i, False, float(v), w, cv2.LINE_8, 3)
    h, t = blur(h.astype(float), 0.7), blur(t.astype(float), 0.6)
    clump, bare = noise(112, 3, 14, 1.1), ss(0.64, 0.78, noise(113, 2, 26, 1.1))
    hh = lift(0.75 * h + 0.55 * clump - 0.35 * bare)
    v = 0.40 + 0.62 * h + 0.16 * (t - 0.5)
    c = rgb(v, 1, 1, 1) * lerp(np.array([1.12, 1.0, 0.70]), np.array([0.88, 1.03, 0.92]), t[..., None])
    c = lerp(c, rgb(0.62 + 0.3 * noise(114, 20, 200, 0.7), 1.22, 0.92, 0.72), (bare * 0.55)[..., None])
    return c, hh


def cobble():
    wx, wy = (noise(121, 3, 20) - 0.5) * 0.035, (noise(122, 3, 20) - 0.5) * 0.035
    pts = grid_points(123, 9, 9, 0.62)
    d1, d2, i = cells(pts)
    d1, edge = bend(d1, wx, wy), bend(d2 - d1, wx, wy)
    ii = np.rint(map_coordinates(i.astype(float), [(Y + wy) * N, (X + wx) * N], order=0, mode='grid-wrap')).astype(int)
    fine, mid = noise(124, 10, 220, 0.9), noise(125, 4, 40, 1.1)
    dome = ss(0.004, 0.052, edge + (fine - 0.5) * 0.012)
    r = rng(126)
    sunk = r.uniform(0.78, 1.0, len(pts))[ii]
    h = lift(dome * sunk * (0.75 + 0.18 * mid + 0.12 * fine) + (1 - dome) * 0.15 * fine)
    c = (r.uniform(0.72, 1.16, len(pts))[ii] * (0.70 + 0.3 * fine + 0.2 * mid))[..., None] * (1 + r.normal(size=(len(pts), 3))[ii] * [0.016, 0.004, 0.02])
    mud = rgb(0.40 + 0.25 * fine, 1.10, 1.0, 0.84)
    return lerp(mud, c, dome[..., None]) * (1 + 0.3 * cavity(h)[..., None]), h


def leaf():
    # A crown from outside, or what lies under it: leaf upon leaf.
    r, count = rng(131), 1500
    h, t = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    for k in range(count):
        x, y, a, l = r.random() * N, r.random() * N, r.uniform(0, np.pi), r.uniform(13, 24)
        z, v = 0.15 + 0.85 * k / count, r.random()
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if not (-40 < x + ox < N + 40 and -40 < y + oy < N + 40): continue
                box = ((x + ox, y + oy), (l, l * 0.46), np.degrees(a))
                cv2.ellipse(h, box, float(z), -1); cv2.ellipse(t, box, float(v), -1)
    h2 = blur(h.astype(float), 0.8)
    v = 0.52 + 0.42 * h2 + 0.24 * (t - 0.5)
    c = rgb(v, 1, 1, 1) * lerp(np.array([1.16, 0.98, 0.72]), np.array([0.90, 1.03, 0.90]), t[..., None].astype(float))
    return c, lift(h2 + 0.3 * noise(132, 3, 12, 1.0))


def bone():
    fine, long = noise(141, 14, 220, 0.8), noise(142, 4, 90, 0.9, 1.0, 9.0)
    pore = ss(0.68, 0.82, noise(143, 40, 170, 0.3)); crack = ss(0.94, 0.99, ridges(144, 3, 30, 1.2, 1.0, 5.0))
    h = lift(0.6 * long + 0.25 * fine - 0.3 * pore - 0.6 * crack)
    stain = ss(0.42, 0.8, noise(145, 2, 24, 1.1))
    c = rgb(0.86 + 0.2 * long + 0.08 * fine - 0.22 * pore - 0.4 * crack, 1, 1, 1)
    return c * (1 - 0.36 * stain[..., None] * np.array([0.7, 1.0, 1.35])), h


CARD = 512


def spray(draw, seed):
    """One card of foliage at twice the size: how much is covered, and how bright."""
    S = CARD * 2
    cover, light = np.zeros((S, S), np.uint8), np.zeros((S, S), np.uint8)

    def line(pts, w, v):
        q = [(np.array(pts) * S * 8).astype(np.int32)]
        for img, val in ((cover, 255), (light, int(v * 255))): cv2.polylines(img, q, False, val, max(1, int(w * S)), cv2.LINE_AA, 3)

    def blade(x, y, a, l, w, v, vein=True):
        # A pointed leaf from x, y outwards, its halves lit differently.
        t = np.linspace(0, 1, 12)
        half = w * np.sin(np.pi * t ** 0.8) ** 0.9
        mid = np.stack([x + np.cos(a) * l * t, y + np.sin(a) * l * t], 1)
        side = np.array([-np.sin(a), np.cos(a)])
        for sgn, k in ((1, 1.0), (-1, 0.80)):
            q = (np.concatenate([mid, (mid + sgn * side * half[:, None])[::-1]]) * S * 8).astype(np.int32)
            cv2.fillPoly(cover, [q], 255, cv2.LINE_AA, 3); cv2.fillPoly(light, [q], int(min(1, v * k) * 255), cv2.LINE_AA, 3)
        if vein: cv2.polylines(light, [(mid * S * 8).astype(np.int32)], False, int(min(1, v * 1.25) * 255), 1, cv2.LINE_AA, 3)

    draw(rng(seed), line, blade)
    # Brightness spreads under the edge of the leaves, so that no dark rim shows where they end.
    b, m = light.astype(float), (cover > 100).astype(float)
    wide = cv2.GaussianBlur(b * m, (0, 0), 9) / np.maximum(cv2.GaussianBlur(m, (0, 0), 9), 1e-3)
    b = np.where(m > 0, b, wide)
    half = lambda i: cv2.resize(i.astype(np.uint8), (CARD, CARD), interpolation=cv2.INTER_AREA)
    return half(cover), half(b)


def branch(r, line, blade, x, y, a, l, w, depth, leaf):
    """A twig that forks; `leaf` is called along it."""
    pts, px, py, n = [(x, y)], x, y, 7
    for i in range(n):
        a += r.normal() * 0.13
        px += np.cos(a) * l / n; py += np.sin(a) * l / n
        pts.append((px, py))
        if depth > 0 and i in (1, 2, 4, 5): branch(r, line, blade, px, py, a + (0.75 if i % 2 else -0.75) * r.uniform(0.7, 1.2), l * r.uniform(0.42, 0.62), w * 0.6, depth - 1, leaf)
        leaf(px, py, a, i / n)
    line(pts, w, 0.30)


def broadleaf(r, line, blade):
    def leaf(x, y, a, t):
        # Nothing may be cut off by the edge of the card.
        if np.hypot(x - 0.5, y - 0.52) > 0.385: return
        for s in (-1, 1):
            if r.random() < 0.9: blade(x, y, a + s * r.uniform(0.5, 1.3), r.uniform(0.065, 0.10), r.uniform(0.018, 0.027), r.uniform(0.42, 0.95))
    for a in (-1.57, -2.25, -0.9, -2.9, -0.25): branch(r, line, blade, 0.5, 0.88, a, r.uniform(0.40, 0.52) if a == -1.57 else r.uniform(0.30, 0.38), 0.010, 2, leaf)


def conifer(r, line, blade):
    def leaf(x, y, a, t):
        for k in range(5):
            for s in (-1, 1): blade(x + r.normal() * 0.008, y + r.normal() * 0.008, a + s * r.uniform(0.35, 0.8), r.uniform(0.045, 0.075), 0.0038, r.uniform(0.35, 0.95), False)
    def bough(x, y, a, l):
        px, py = x, y
        for i in range(16):
            px += np.cos(a) * l / 16; py += np.sin(a) * l / 16
            leaf(px, py, a, 0)
        line([(x, y), (px, py)], 0.007, 0.32)
    # Hangs down from a stem that runs along the top edge of the picture outwards.
    for i in range(9):
        y = 0.92 - i * 0.092; l = 0.44 * (1 - i / 10.5)
        for s in (-1, 1): bough(0.5, y, -1.57 + s * r.uniform(1.0, 1.25), l * r.uniform(0.8, 1.05))
    bough(0.5, 0.96, -1.57, 0.90)


def twigs(r, line, blade):
    def leaf(x, y, a, t):
        if r.random() < 0.10 and np.hypot(x - 0.5, y - 0.52) < 0.42: blade(x, y, a + r.normal() * 1.0, r.uniform(0.05, 0.08), 0.018, r.uniform(0.5, 1.0))
    for a in (-1.57, -2.2, -0.95, -2.75): branch(r, line, blade, 0.5, 0.95, a, r.uniform(0.36, 0.48), 0.012, 3, leaf)


def tussock(r, line, blade):
    for i in range(90):
        x = 0.5 + r.normal() * 0.13; a = -1.57 + (x - 0.5) * 2.0 + r.normal() * 0.20; l = r.uniform(0.35, 0.92) * (1 - abs(x - 0.5) * 1.1)
        t = np.linspace(0, 1, 9); bow = r.normal() * 0.5 + (x - 0.5) * 1.6
        mid = np.stack([x + np.cos(a + bow * t * 0.6) * l * t, 0.985 + np.sin(a + bow * t * 0.6) * l * t], 1)
        v, w = 0.35 + 0.6 * i / 90 * r.uniform(0.7, 1.0), r.uniform(0.006, 0.011)
        for a0, b0, k in zip(mid, mid[1:], np.linspace(1, 0.15, 8)): line([a0, b0], w * k, v * (1.15 - 0.35 * k))


def canopy(r, line, blade):
    # A whole limb of an old tree seen from below it: layers of small leaves, and sky between the layers.
    def leaf(x, y, a, t):
        d = np.hypot((x - 0.5) * 1.02, y - 0.50)
        if d > 0.44: return
        for k in range(5):
            if r.random() > 0.86 - 0.5 * max(0, d - 0.30) / 0.14: continue
            blade(x + r.normal() * 0.013, y + r.normal() * 0.011, a + r.choice([-1, 1]) * r.uniform(0.2, 1.5), r.uniform(0.026, 0.042), r.uniform(0.0085, 0.013), r.uniform(0.38, 0.98), False)
    line([(0.5, 0.97), (0.50, 0.62), (0.51, 0.36)], 0.013, 0.28)
    for i in range(7):
        y = 0.86 - i * 0.105
        for s in (-1, 1): branch(r, line, blade, 0.5, y + r.normal() * 0.015, -1.57 + s * r.uniform(0.95, 1.35) * (1 - i * 0.07), (0.40 - abs(i - 2) * 0.04) * r.uniform(0.85, 1.08), 0.0065, 1, leaf)
    branch(r, line, blade, 0.51, 0.36, -1.57, 0.21, 0.006, 1, leaf)


# The order is the number of the card: the same list as CARDS in surfaces.ts.
SPRAYS = [broadleaf, conifer, twigs, tussock, canopy]


def scanned(name):
    colour, height = (os.path.join(HERE, 'scans', f) for f in (f'{name}.png', f'{name}-height.png'))
    if not (os.path.exists(colour) and os.path.exists(height)): return None
    c = cv2.resize(cv2.imread(colour)[..., ::-1], (N, N), interpolation=cv2.INTER_AREA) / 255.0
    return c, lift(cv2.resize(cv2.imread(height, cv2.IMREAD_GRAYSCALE), (N, N), interpolation=cv2.INTER_AREA) / 255.0)


def cards():
    sprays = [spray(f, 200 + i) for i, f in enumerate(SPRAYS)]
    cv2.imwrite(os.path.join(OUT, 'cards.webp'), np.vstack([np.hstack(s) for s in sprays]), [cv2.IMWRITE_WEBP_QUALITY, 90])
    return sprays


def main():
    # `make.py cards`: only the foliage.
    if sys.argv[1:] == ['cards']: cards(); return
    colour, height = [], []
    for name in ORDER:
        made = scanned(name) or globals()[name]()
        c, h = np.clip(made[0], 0, None), made[1]
        # The mean becomes mid-grey: a surface changes the paint's texture, never its overall value.
        c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
        colour.append((c * 255 + 0.5).astype(np.uint8)); height.append((np.clip(h, 0, 1) * 255 + 0.5).astype(np.uint8))
    os.makedirs(OUT, exist_ok=True)
    cv2.imwrite(os.path.join(OUT, 'colour.webp'), np.vstack(colour)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82])
    cv2.imwrite(os.path.join(OUT, 'height.webp'), np.vstack(height), [cv2.IMWRITE_WEBP_QUALITY, 88])
    sprays = cards()
    if os.environ.get('SHEET'):
        cv2.imwrite(os.environ['SHEET'].replace('.png', '-cards.png'), cv2.resize(np.hstack([np.vstack(s) for s in sprays]), None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA))
        tiles = [np.vstack([a[..., ::-1], np.repeat(b[..., None], 3, 2)]) for a, b in zip(colour, height)]
        cv2.imwrite(os.environ['SHEET'], cv2.resize(np.vstack([np.hstack(tiles[:7]), np.hstack(tiles[7:])]), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
