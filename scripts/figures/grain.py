"""Eight small pictures that repeat, one per material: slope to the right, slope upwards, lightness, height. Made from numbers."""
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(7); Y, X = np.mgrid[0:N, 0:N] / N
fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
def noise(lo, hi, ax=1., ay=1., p=1.):
    r = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2) + 1e-9; m = np.exp(-(r / hi) ** 4) * (1 - np.exp(-(r / lo) ** 4)) / r ** p; m[0, 0] = 0; q = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * m).real; return q / q.std()
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s / N) ** 2 * (fx ** 2 + fy ** 2))).real
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def pack(h, tint, k):
    """h: height, 1 = as high as a hundredth of the tile"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * N / 100; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * N / 100; z = h - h.min(); z /= z.max(); return np.stack([.5 - gx * k, .5 - gy * k, np.clip(tint * .5, 0, 1), z], -1)
def cells(n, seed):
    g = np.random.default_rng(seed); p = g.random((n, 2)); d1 = np.full((N, N), 9.); d2 = d1.copy()
    for x, y in p:
        dx = abs(X - x); dx = np.minimum(dx, 1 - dx); dy = abs(Y - y); dy = np.minimum(dy, 1 - dy); d = np.sqrt(dx * dx + dy * dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return d1, d2
out = []
# skin: pores and fine creases
a, b = cells(2600, 1); h = sm(b - a, 0, .008) * .25 + noise(4, 40) * .10; out.append(pack(h, 1 + noise(3, 24) * .045 + noise(30, 200, p=0) * .015, .32))
# linen, threads over and under, some thicker than others
def weave(n, twill=0, irr=.25):
    tx = X * n; ty = Y * n; jx = noise(1, 60, ax=1, ay=.05, p=0) * irr * .12; jy = noise(1, 60, ax=.05, ay=1, p=0) * irr * .12; tx = tx + jx; ty = ty + jy; i, j = np.floor(tx), np.floor(ty); u, v = tx - i, ty - j; over = ((i + j) % 2 == 0) if not twill else (((i + j) % 4) < 2)
    warp = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)) * (.55 + .45 * np.cos((v - .5) * np.pi)); weft = np.sqrt(np.clip(1 - (2 * v - 1) ** 2, 0, 1)) * (.55 + .45 * np.cos((u - .5) * np.pi)); return np.where(over, np.maximum(warp, weft * .45), np.maximum(weft, warp * .45))
w = weave(72); out.append(pack(w * .55 + noise(2, 20) * .25, .80 + .28 * w + noise(2, 16) * .05 + noise(1, 90, ax=1, ay=.04, p=0) * .035, .14))
# wool: twill under a nap
w = blur(weave(56, 1), 1.0); nap = noise(20, 170, p=.3); out.append(pack(w * .5 + nap * .12 + noise(2, 12) * .35, .86 + .16 * w + nap * .045 + noise(2, 12) * .06, .13))
# leather: grain, creases, scuffs
a, b = cells(1500, 2); g = sm(b - a, 0, .011); c = noise(2, 26, ax=1, ay=.6); cr = np.exp(-(c / .10) ** 2); sc = sm(noise(4, 60, ax=.25, ay=1.4, p=.6), 1.2, 2.6); out.append(pack(g * .35 - cr * .55 + noise(2, 9) * .5, .93 + .07 * g - .16 * cr + sc * .22 + noise(2, 12) * .07, .17))
# steel: hammered flat, scratched, pitted
sw = noise(2, 11); sc = np.zeros((N, N))
for _ in range(230):
    L = rng.integers(20, 190); ang = rng.normal(0.4, .9); x, y = rng.random(2) * N; t = np.arange(L); q = (x + np.cos(ang) * t).astype(int) % N; r = (y + np.sin(ang) * t).astype(int) % N; sc[r, q] = np.maximum(sc[r, q], rng.random() * np.sin(t / L * np.pi))
sc = blur(sc, .7); pit = sm(noise(30, 150, p=.4) + noise(2, 10) * .6, 2.0, 3.2); out.append(pack(sw * .55 - sc * .30 - pit * .5, 1 + noise(2, 10) * .06 + sc * .30 - pit * .38 + noise(3, 160, ax=.12, ay=1, p=.5) * .03, .15))
# mail: rows of rings, four through each
n = 12; h = np.zeros((N, N)); m = np.zeros((N, N))
for row in range(2 * n):
    for col in range(n):
        cx = (col + .5 * (row % 2)) / n; cy = (row + .5) / (2 * n); dx = X - cx; dx -= np.round(dx); dy = Y - cy; dy -= np.round(dy); r = np.sqrt(dx ** 2 + (dy * 1.05) ** 2) * n; ring = np.sqrt(np.clip(1 - ((r - .50) / .125) ** 2, 0, 1)); tilt = (dy * n * (1 if row % 2 else -1)) * .55 + .2 * dx * n; z = np.where(ring > 0, ring * .6 + tilt + 1.2, 0); h = np.maximum(h, z)
out.append(pack(h * .9, .16 + .52 * sm(h, .35, 1.9) + .30 * sm(h, 1.3, 2.1), .10))
# hair: strands along Y, in locks
lock = noise(2, 26, ax=1, ay=.10, p=.6); st = noise(20, 240, ax=1, ay=.03, p=.2); out.append(pack(lock * .9 + st * .35, .92 + lock * .10 + st * .16, .10))
# wood and horn: long grain
gr = noise(3, 90, ax=1, ay=.05, p=.7); out.append(pack(gr * .5, 1 + gr * .16 + noise(2, 9) * .05, .12))
im = np.concatenate(out, 0); im = (np.clip(im, 0, 1) * 255 + .5).astype('u1'); im.tofile('/tmp/w/figures/packages/client/src/preview/people/grain.bin'); print(im.shape)
Image.fromarray(np.concatenate([np.concatenate([(np.clip(o[..., [2, 2, 2]], 0, 1) * 255).astype('u1') for o in out[i:i + 4]], 1) for i in (0, 4)], 0)).resize((1400, 700)).save('/tmp/w-logs/figures/out/grain.jpg')
