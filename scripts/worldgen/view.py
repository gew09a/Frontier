"""Views from the ground: python3 view.py name x z [eye height] [yaw degrees, 0 south, 90 east] [pitch] ...

Takes what the game itself would say about the land (look.ts), so a cliff here is a cliff there."""
import json
import os
import subprocess
import sys

import cv2
import numpy as np

import countries as C
from atlas import COLOUR, OUT
from native import CACHE, F, I, call

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PAL = np.array([COLOUR[b] for b in C.BIOMES], np.float32)[:, ::-1]


def sheet(name):
    j = json.load(open(os.path.join(CACHE, f'look-{name}.json')))
    n, m, raw = j['n'], j['n'] ** 2, open(os.path.join(CACHE, f'look-{name}.bin'), 'rb').read()
    h, w = np.frombuffer(raw, np.float32, m).reshape(n, n), np.frombuffer(raw, np.float32, m, 4 * m).reshape(n, n)
    kind, ids = np.frombuffer(raw, np.uint8, m, 8 * m).reshape(n, n), np.frombuffer(raw, np.uint8, 3 * m, 9 * m).reshape(n, n, 3)
    k = 12 * m
    ws, road = np.frombuffer(raw[k:k + 12 * m], np.float32).reshape(n, n, 3), np.frombuffer(raw[k + 12 * m:k + 16 * m], np.float32).reshape(n, n)
    rgb = (PAL[ids] * ws[..., None]).sum(2)
    gz, gx = np.gradient(h, j['step'])
    bare = np.clip((np.hypot(gx, gz) - 0.8) / 0.5, 0, 1)[..., None] * 0.7
    rgb = rgb * (1 - bare) + np.array((112, 118, 124)) * bare
    rgb = np.where((road < 0.3)[..., None], np.array((95, 125, 150)), rgb)
    rgb[kind == 5] = (20, 60, 230)
    return h.copy(), np.where(np.isnan(w), -1e4, w).astype(np.float32), np.clip(rgb, 0, 255).astype(np.uint8), j, kind


def dump(*jobs):
    subprocess.check_call(['node', '--import', 'tsx', 'scripts/worldgen/look.ts', os.path.join(CACHE, 'look'), *[str(v) for v in jobs]], cwd=ROOT)


def shot(far, name, x, z, eye=9.0, yaw=0.0, pitch=-6.0, size=(1100, 560), fov=70, local=True):
    if local:
        near = sheet(name)
    else:
        near = far
    fh, fw, fc, fj, _ = far
    nh, nw, nc, nj, _ = near
    c, r = int(round((x - nj['x0']) / nj['step'])), int(round((z - nj['z0']) / nj['step']))
    y = max(nh[r, c], nw[r, c]) + eye
    out = np.empty((size[1], size[0], 3), np.uint8)
    call('view', out, I(size[0]), I(size[1]), nh, nw, nc, I(nj['n']), F(nj['x0']), F(nj['z0']), F(nj['step']), fh, fw, fc, I(fj['n']), F(fj['x0']), F(fj['z0']), F(fj['step']),
         F(x), F(y), F(z), F(np.radians(yaw)), F(np.radians(pitch)), F(np.radians(fov)))
    return out


def views(path, spots, refresh=True):
    """spots: (label, x, z, eye, yaw, pitch). One picture of them all, two to a row."""
    jobs = []
    for i, (_l, x, z, *_r) in enumerate(spots):
        jobs += [f'v{i}', round(x / 2) * 2 - 500, round(z / 2) * 2 - 500, 2, 501]
    if refresh or not os.path.exists(os.path.join(CACHE, 'look-all.json')):
        dump()
    dump(*jobs)
    far = sheet('all')
    ims = []
    for i, (label, x, z, eye, yaw, pitch) in enumerate(spots):
        im = shot(far, f'v{i}', x, z, eye, yaw, pitch, size=(900, 470))
        cv2.putText(im, label, (10, 22), cv2.FONT_HERSHEY_SIMPLEX, .6, (0, 0, 0), 3, cv2.LINE_AA)
        cv2.putText(im, label, (10, 22), cv2.FONT_HERSHEY_SIMPLEX, .6, (255, 255, 255), 1, cv2.LINE_AA)
        ims.append(im)
    if len(ims) % 2:
        ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(os.path.join(OUT, path), np.vstack([np.hstack(ims[i:i + 2]) for i in range(0, len(ims), 2)]))


if __name__ == '__main__':
    a = sys.argv[1:]
    nums = [float(v) for v in a[1:]]
    views(f'{a[0]}.png', [(a[0], nums[0], nums[1], *(nums[2:] + [9, 0, -6][len(nums) - 2:]))])
