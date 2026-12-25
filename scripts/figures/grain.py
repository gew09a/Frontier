"""Eight small painted pictures that repeat, one per material: slope to the right, slope upwards, lightness, height. Brush, not photograph:
broad strokes and the few marks that tell cloth from leather from iron. Better ones can take their places without touching a figure."""
import os, numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(7); Y, X = np.mgrid[0:N, 0:N] / N
fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
def noise(lo, hi, ax=1., ay=1., p=1., a=0.):
    """lo..hi waves a tile; ax, ay: how much shorter it is allowed to be that way; a: turned by so much"""
    u, v = fx * np.cos(a) + fy * np.sin(a), -fx * np.sin(a) + fy * np.cos(a); r = np.sqrt((u * ax) ** 2 + (v * ay) ** 2) + 1e-9; m = np.exp(-(r / hi) ** 4) * (1 - np.exp(-(r / lo) ** 4)) / r ** p; m[0, 0] = 0; q = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * m).real; return q / q.std()
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s / N) ** 2 * (fx ** 2 + fy ** 2))).real
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def strokes(size=9, long=4., around=0., spread=.7, hard=1.6, n=5):
    """dabs of a flat brush, laid over each other, each a little lighter or darker"""
    out = np.zeros((N, N))
    for i in range(n): a = around + rng.normal(0, spread); d = np.tanh(noise(2, size * 1.6, 1., long, .3, a) * hard); m = sm(noise(1, 5, p=.5), -.2, .5); out = out * (1 - m) + d * m
    return out
def pack(h, tint, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * N / 100; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * N / 100; z = h - h.min(); z /= max(z.max(), 1e-9); return np.stack([.5 - gx * k, .5 - gy * k, np.clip(tint * .5, 0, 1), z], -1)
def weave(n):
    tx, ty = X * n, Y * n; i, j = np.floor(tx), np.floor(ty); u, v = tx - i, ty - j; over = (i + j) % 2 == 0; a = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); b = np.sqrt(np.clip(1 - (2 * v - 1) ** 2, 0, 1)); return np.where(over, a, b)
out = []
s = strokes(6, 2.5, .6, .8); out.append(pack(s * .15, 1 + s * .035, .10))                                                       # skin: a few planes of tone, nothing else
s = strokes(9, 4, 1.4, .5); w = blur(weave(34), 1.6); out.append(pack(w * .18 + s * .25, .96 + s * .055 + (w - w.mean()) * .10, .10))  # linen: the weave only just told
s = strokes(8, 3.5, 1.3, .6); f = strokes(22, 3, .9, .6); out.append(pack(s * .30 + f * .10, .97 + s * .075 + f * .035, .10))           # wool: matt, soft dabs
s = strokes(8, 3, .5, .9); c = noise(2, 11, 1, 1.6, .8); cr = np.exp(-(c / .12) ** 2); wr = sm(strokes(13, 5, .8, .5), .55, .95); out.append(pack(s * .28 - cr * .3, .97 + s * .07 - cr * .07 + wr * .12, .12))  # leather: creases, worn light
s = strokes(7, 3.5, .7, .5); t = strokes(16, 7, .9, .25, 2.2); g = np.zeros((N, N))
for _ in range(26):
    L = rng.integers(40, 200); a = rng.normal(.7, .5); x, y = rng.random(2) * N; q = np.arange(L); cc = (x + np.cos(a) * q).astype(int) % N; r = (y + np.sin(a) * q).astype(int) % N; g[r, cc] = np.maximum(g[r, cc], np.sin(q / L * np.pi))
g = np.clip(blur(g, 1.2) * 2.4, 0, 1); out.append(pack(s * .45 - g * .3, .97 + s * .085 + t * .05 + g * .17, .10))                       # iron: broad flats, some scratches
n = 9; h = np.zeros((N, N))
for row in range(2 * n):
    for col in range(n):
        cx = (col + .5 * (row % 2)) / n; cy = (row + .5) / (2 * n); dx = X - cx; dx -= np.round(dx); dy = Y - cy; dy -= np.round(dy); r = np.sqrt(dx ** 2 + (dy * 1.05) ** 2) * n; ring = np.sqrt(np.clip(1 - ((r - .47) / .16) ** 2, 0, 1)); h = np.maximum(h, np.where(ring > 0, ring * .6 + (dy * n * (1 if row % 2 else -1)) * .5 + .2 * dx * n + 1.2, 0))
s = strokes(5, 2.5); out.append(pack(h * .8, .22 + .48 * sm(h, .45, 1.9) + .28 * sm(h, 1.4, 2.1) + s * .05, .09))                      # mail: rings one can count
l = np.tanh(noise(3, 15, 1, 11, .3) * 1.4); l2 = np.tanh(noise(9, 34, 1, 14, .2) * 1.2); out.append(pack(l * .35 + l2 * .12, .97 + l * .10 + l2 * .05, .09))  # hair: streaks of a broad brush, no single hairs
l = np.tanh(noise(3, 26, 1, 14, .4) * 1.3); s = strokes(6, 5, 1.57, .1); out.append(pack(l * .4, .97 + l * .10 + s * .07, .10))          # wood
im = (np.clip(np.concatenate(out, 0), 0, 1) * 255 + .5).astype('u1'); here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../packages/client/src/preview/people/'); small = np.round(im[..., :3].reshape(8 * 256, 2, 256, 2, 3).astype(float).mean((1, 3))).astype('u1'); Image.fromarray(small).save(here + 'grain.png', optimize=True); print(small.shape)
if os.path.isdir('/tmp/w-logs/figures/out'): Image.fromarray(np.concatenate([np.concatenate([(np.clip(o[..., [2, 2, 2]], 0, 1) * 255).astype('u1') for o in out[i:i + 4]], 1) for i in (0, 4)], 0)).resize((1400, 700)).save('/tmp/w-logs/figures/out/grain.jpg')
