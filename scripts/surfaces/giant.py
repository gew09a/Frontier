"""The two pictures the giants of Jadewater wear: bark in plates as large as doors, and sprays of leaves.

    python3 scripts/surfaces/giant.py

bark.webp    512 x 1024, goes on without a seam both ways. Red: height; green: how open to the sky; blue: lighter and darker plates.
leaves.webp  1024 x 512, two sprays side by side: a round one and one that hangs. Red: brightness; green: cover.
No grain anywhere: every line in them is the edge of something.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / 'packages/client/src/render/env/giants/pictures'
rng = np.random.default_rng(57)
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def waves(u, v, nu, nv, seed, n=5):
    """Soft and without a seam: a few waves that fit into the picture."""
    r = np.random.default_rng(seed)
    out = np.zeros_like(u)
    for _ in range(n):
        a, b = r.integers(-nu, nu + 1), r.integers(1, nv + 1)
        out += np.sin(2 * np.pi * (a * u + b * v) + r.uniform(0, 6.283)) * r.uniform(0.5, 1)
    return out / n


def plates(u, v, nu, nv, seed, squash=1.0, loose=0.86):
    """Distance to the seam between a cell and its neighbour, and a number for each cell. `nv` has to be even: every other row stands half a cell aside."""
    r = np.random.default_rng(seed)
    ju, jv, tone = r.uniform(0, loose, (nv, nu)), r.uniform(0, loose, (nv, nu)), r.uniform(0, 1, (nv, nu))
    x, y = u * nu, v * nv
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    best, second, who = np.full(u.shape, 9.0), np.full(u.shape, 9.0), np.zeros(u.shape)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            cx, cy = (ix + dx) % nu, (iy + dy) % nv
            px, py = ix + dx + ju[cy, cx] + 0.5 * ((iy + dy) % 2), iy + dy + jv[cy, cx]
            d = np.hypot(x - px, (y - py) * squash)
            closer = d < best
            second = np.where(closer, best, np.minimum(second, d))
            who = np.where(closer, tone[cy, cx], who)
            best = np.where(closer, d, best)
    return second - best, who


def bark():
    w, h = 512, 1024
    v, u = np.mgrid[0:h, 0:w]
    u, v = (u + 0.5) / w, (v + 0.5) / h
    uu = u + 0.030 * waves(u, v, 2, 3, 1) + 0.012 * waves(u, v, 5, 7, 2)
    vv = v + 0.020 * waves(u, v, 3, 2, 3)
    big, who = plates(uu, vv, 7, 6, 11, 0.40)
    small, whos = plates(uu + 0.01 * waves(u, v, 9, 9, 4), vv, 17, 22, 12, 0.6)
    groove = step(0.015, 0.34, big)
    crack = step(0.0, 0.17, small)
    # Fibres: lines that run up a plate, a little bent, some deeper than others.
    f = uu * 58 + 1.6 * waves(u, v, 3, 5, 5) + who * 9
    fibre = np.abs((f - np.floor(f)) * 2 - 1) ** 0.7
    height = groove ** 0.75 * (0.66 + 0.16 * who) + groove * (0.15 * crack + 0.05 * whos * crack + 0.06 * fibre)
    height = (height - height.min()) / (height.max() - height.min())
    g = Image.fromarray((height * 255).astype('u1'))
    big3 = Image.new('L', (w * 3, h * 3))
    for i in range(3):
        for j in range(3):
            big3.paste(g, (i * w, j * h))
    soft = lambda r: np.asarray(big3.filter(ImageFilter.GaussianBlur(r)).crop((w, h, w * 2, h * 2))).astype(float) / 255
    opened = np.clip(1 - 1.9 * np.maximum(0, soft(14) - height) - 1.1 * np.maximum(0, soft(5) - height), 0, 1)
    tone = np.clip(0.5 + 0.34 * (who - 0.5) + 0.16 * (whos - 0.5) + 0.12 * waves(u, v, 2, 2, 7) + 0.10 * (fibre - 0.5), 0, 1)
    Image.fromarray((np.stack([height, opened, tone], -1) * 255).astype('u1')).save(OUT / 'bark.webp', quality=88, method=6)


def leaf(d, c, x, y, a, long, wide, bright):
    """A leaf with a point and a middle rib, one half in the light and one in the shade."""
    ca, sa = np.cos(a), np.sin(a)
    edge = [(t, wide * np.sin(np.pi * t ** 0.8) * (1 - 0.25 * t)) for t in np.linspace(0, 1, 9)]
    at = lambda t, s: (x + (t * long) * ca - s * sa, y + (t * long) * sa + s * ca)
    one, two = [at(t, s) for t, s in edge] + [at(1, 0), at(0, 0)], [at(t, -s) for t, s in edge] + [at(1, 0), at(0, 0)]
    c.polygon(one, fill=255); c.polygon(two, fill=255)
    d.polygon(one, fill=int(np.clip(bright * 1.10, 0, 255))); d.polygon(two, fill=int(np.clip(bright * 0.86, 0, 255)))


def spray(hangs):
    n = 1024
    d, c = Image.new('L', (n, n), 96), Image.new('L', (n, n), 0)
    dd, dc = ImageDraw.Draw(d), ImageDraw.Draw(c)
    tufts = []
    for k in range(420):
        # Spread evenly, as leaves are that all want light, with a ragged rim.
        t = (k + 0.5) / 420
        r, a = 0.415 * np.sqrt(t) * rng.uniform(0.86, 1.10), k * 2.39996 + rng.normal(0, 0.25)
        x, y = 0.5 + r * np.cos(a) * (0.60 if hangs else 1.0), 0.5 + r * np.sin(a)
        if t > 0.58 and rng.uniform() < 0.36:
            continue
        tufts.append((x, y, r))
    order = rng.uniform(0, 0.16, len(tufts))
    tufts = [q for _, q in sorted(zip([-q[2] + o for q, o in zip(tufts, order)], tufts), key=lambda e: e[0])]
    for q, (x, y, r) in enumerate(tufts):
        near = q / len(tufts)
        out = np.arctan2(y - 0.40, x - 0.5) if not hangs else np.pi / 2 + (x - 0.5) * 1.6
        for i in range(7):
            a = out + rng.normal(0, 0.9 if not hangs else 0.42)
            long = n * rng.uniform(0.024, 0.036)
            leaf(dd, dc, x * n + rng.normal(0, 9), y * n + rng.normal(0, 9), a, long, long * 0.27, 84 + 84 * near + rng.uniform(-24, 28) - 60 * (y - 0.5))
    # What stands alone and is smaller than a leaf far away only flickers: the cover goes over softly at its edge.
    return d.resize((512, 512), Image.LANCZOS), c.resize((512, 512), Image.LANCZOS)


def leaves():
    out = Image.new('RGB', (1024, 512))
    for i, hangs in enumerate((False, True)):
        d, c = spray(hangs)
        # The brightness goes on past the edge of the leaves, or a dark line would come in from outside.
        a, m = np.asarray(d).astype(float), np.asarray(c).astype(float) / 255
        blur = lambda q, r: np.asarray(Image.fromarray(q.astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(float)
        fill = blur(a * m, 9) / np.maximum(blur(m * 255, 9) / 255, 0.02)
        a = np.where(m > 0.9, a, np.clip(fill, 60, 220))
        out.paste(Image.merge('RGB', [Image.fromarray(a.astype('u1')), c, Image.new('L', (512, 512), 0)]), (i * 512, 0))
    out.save(OUT / 'leaves.webp', quality=86, method=6)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    bark(); leaves()
    print({p.name: p.stat().st_size for p in OUT.iterdir()})
