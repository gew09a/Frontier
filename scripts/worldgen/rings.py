"""Round scarps: steps in the ground that keep one distance from a place, as a round brush leaves them.

rings.py <land folder> <stage file> <country>...   A ring counts from a quarter of the way round.
"""
import json
import os
import pickle
import sys
import zlib

import cv2
import numpy as np

HALF, TURNS = 5120.0, 72


def unpacked(folder):
    about, blob, out = json.load(open(os.path.join(folder, 'land.json'))), open(os.path.join(folder, 'land.bin'), 'rb').read(), {}
    for l in about['layers']:
        if l['name'] in ('height', 'region'):
            a, n = np.frombuffer(zlib.decompress(blob[l['at']:l['at'] + l['bytes']]), np.uint8).astype(np.int64), l['n']
            if l['type'] == 'u16':
                z = a[:n * n] | (a[n * n:] << 8)
                a = np.where(z & 1, -((z + 1) >> 1), z >> 1)
            whole = a.reshape(n, n) if l['type'] == 'u8' else np.cumsum(np.cumsum(a.reshape(n, n), 0), 1)
            out[l['name']] = whole * about['step'] + about['low'] if l['type'] == 'u16' else whole.astype(np.uint8)
    return about, out


def ring(h, x, z):
    """The most complete ring round a point: (share of the way round in one piece, metres high, radius). Inside it the ground is
    a plane, and it leaves that plane at one and the same distance, up or down."""
    r = np.arange(4, 118, 4.0)
    a = np.linspace(0, 2 * np.pi, TURNS, endpoint=False)[:, None]
    p = cv2.remap(h, ((x + np.sin(a) * r + HALF) / 5).astype(np.float32), ((z + np.cos(a) * r + HALF) / 5).astype(np.float32), cv2.INTER_LINEAR)
    X, Z, best = np.sin(a) * r, np.cos(a) * r, (0.0, 0.0, 0.0)
    for k in range(4, len(r) - 3):
        A = np.stack([X[:, :k].ravel(), Z[:, :k].ravel(), np.ones(TURNS * k)], 1)
        fit, *_ = np.linalg.lstsq(A, p[:, :k].ravel(), rcond=None)
        off = p - (fit[0] * X + fit[1] * Z + fit[2])
        if off[:, :k].std() > 0.5:
            break
        # Still on it at the edge, off it eight metres on: a scarp and not the slope of a knoll.
        for sign in (1, -1):
            on = (np.abs(off[:, k - 1]) < 0.7) & (sign * (off[:, k + 1] - off[:, k - 1]) > 2.0)
            run = longest(on)
            if run / TURNS > best[0]:
                best = run / TURNS, float(np.median(sign * off[:, k + 2][on])), float(r[k])
    return best


def longest(on):
    if on.all():
        return len(on)
    n = most = 0
    for v in np.concatenate([on, on]):
        n = n + 1 if v else 0
        most = max(most, n)
    return most


def main():
    land, stage, names = sys.argv[1], sys.argv[2], sys.argv[3:]
    about, layers = unpacked(land)
    h, region = layers['height'].astype(np.float32), layers['region']
    here = lambda x, z: region[int(round((z + HALF) / 10)), int(round((x + HALF) / 10))]
    plan = pickle.load(open(stage, 'rb'))['plan']['places']
    for name in names:
        n = about['regions'].index(name) + 1
        mid = [(s['x'], s['z'], s['id']) for s in about['sites'] if here(s['x'], s['z']) == n and s['kind'] != 'bridge']
        mid += [(p['x'], p['z'], 'place') for p in plan if here(p['x'], p['z']) == n and all(np.hypot(p['x'] - m[0], p['z'] - m[1]) > 12 for m in mid)]
        dice = np.random.default_rng(5)
        rows, cols = np.nonzero(region == n)
        pick = dice.integers(0, len(rows), 600)
        any_ = np.array([ring(h, cols[i] * 10 - HALF, rows[i] * 10 - HALF)[0] for i in pick])
        found = sorted(((*ring(h, x, z), i, x, z) for x, z, i in mid), reverse=True)
        bad = [f for f in found if f[0] >= 1 / 4]
        print(f'{name}: {len(bad)} of {len(mid)} places have a ring; of 600 points anywhere {(any_ >= 1 / 4).mean() * 100:.1f} in a hundred do')
        for share, high, r, i, x, z in bad:
            print(f'  {share * 100:3.0f} % round, {high:4.1f} m high, radius {r:3.0f}   {i} {x:.0f}, {z:.0f}')


if __name__ == '__main__':
    main()
