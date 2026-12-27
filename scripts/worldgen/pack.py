"""Everything the game needs, small: heights and maps predicted from their neighbours and deflated, lines as short integers."""
import json
import os
import subprocess
import zlib

import cv2
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'packages', 'shared', 'assets', 'continent')
STEP, LOW = 0.02, -80.0


def predicted(a, kind):
    """What is left when every value is guessed from the one before, the one above and the one between."""
    v = a.astype(np.int64)
    g = np.zeros_like(v)
    g[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]
    g[0, 1:], g[1:, 0] = v[0, :-1], v[:-1, 0]
    left = v - g
    if kind == 'u16':
        # Small either way: fold the sign in, then low bytes and high bytes apart.
        z = np.where(left >= 0, left * 2, -left * 2 - 1).astype(np.uint32) & 0xFFFF
        return np.concatenate([(z & 255).astype(np.uint8).ravel(), (z >> 8).astype(np.uint8).ravel()]).tobytes()
    return (left & 255).astype(np.uint8).tobytes()


def read():
    """The land as it was last committed: heights, maps and what it says of them. What nobody has touched is taken from here, and never
    from the file on the disk: that may be a trial. $WORLDGEN_BASE names a folder to take it from instead."""
    base = os.environ.get('WORLDGEN_BASE')

    def load(name):
        if base:
            with open(os.path.join(base, name), 'rb') as f:
                return f.read()
        return subprocess.check_output(['git', 'show', f'HEAD:./{name}'], cwd=OUT)

    meta, blob = json.loads(load('land.json')), load('land.bin')
    maps = {}
    for l in meta['layers']:
        if l['type'] in ('u8', 'd8'):
            a = np.frombuffer(zlib.decompress(blob[l['at']:l['at'] + l['bytes']]), np.uint8).reshape(l['n'], l['n'])
            maps[l['name']] = a if l['type'] == 'u8' else np.cumsum(np.cumsum(a.astype(np.int64), 0), 1).astype(np.uint8)
    return meta, maps


def write(h, maps, rivers, roads, sites, lakes, meta):
    os.makedirs(OUT, exist_ok=True)
    layers, blob = [], b''

    def add(name, raw, **about):
        nonlocal blob
        z = zlib.compress(raw, 9)
        layers.append(dict(name=name, at=len(blob), bytes=len(z), raw=len(raw), **about))
        blob += z
        print(f'  {name}: {len(z) / 1e6:.2f} MB')

    q = np.clip(np.round((h - LOW) / STEP), 0, 65535).astype(np.uint16)
    add('height', predicted(q, 'u16'), n=int(h.shape[0]), type='u16')
    for name, m in maps.items():
        if name in ('biomeA', 'biomeB', 'region', 'lake'):
            add(name, m.astype(np.uint8).tobytes(), n=int(m.shape[0]), type='u8')
        else:
            add(name, predicted(m.astype(np.uint8), 'u8'), n=int(m.shape[0]), type='d8')

    def line(points):
        # x z in 1/5 m, level in 2.5 cm, half width in 2 cm; a road's half width also says what lies under it (land, ford, bridge) in its ten thousands.
        return np.stack([np.round(points['x'] * 5), np.round(points['z'] * 5), np.round(points['level'] / 0.025), np.round(points['half'] / 0.02) + 10000 * np.asarray(points.get('flag', 0), np.int32)], 1).astype(np.int16)

    for name, ls in (('rivers', rivers), ('roads', roads)):
        rows = [line(l) for l in ls]
        flat = np.concatenate(rows) if rows else np.zeros((0, 4), np.int16)
        cut = [(i, l['dug']) for i, l in enumerate(ls) if l.get('dug')] if name == 'roads' else []
        # From where to where a road is cut in: a country made anew does not dig in its neighbour's ground.
        parts = {'parts': [list(d) if isinstance(d, tuple) else [0, len(ls[i]['x'])] for i, d in cut]} if any(isinstance(d, tuple) for _i, d in cut) else {}
        add(name, flat.T.astype('<i2').tobytes(), type='lines', counts=[len(r) for r in rows], kinds=[l.get('kind', 'paved' if l.get('paved') else 'dirt') for l in ls], names=[l.get('name', '') for l in ls], **({'of': [i for i, _d in cut]} if cut else {}), **parts)
    # The beds of lines whose bed is part of the land: banks in decimetres, depth and height of the banks in 2 cm, crust in thousandths.
    of = [i for i, l in enumerate(rivers) if l.get('shaped')]
    if of:
        k = lambda name, step: np.concatenate([np.round(np.asarray(rivers[i][name]) / step) for i in of]).astype('<i2')
        add('beds', np.stack([k('bedL', 0.1), k('bedR', 0.1), k('deep', 0.02), k('bank', 0.02), k('crust', 0.001)]).tobytes(), type='lines', of=of, counts=[len(rivers[i]['x']) for i in of], heads=[rivers[i]['head'] for i in of], mouths=[rivers[i]['mouth'] for i in of])
    with open(os.path.join(OUT, 'land.bin'), 'wb') as f:
        f.write(blob)
    with open(os.path.join(OUT, 'land.json'), 'w') as f:
        json.dump(dict(format=1, hash=f'{zlib.crc32(blob):08x}', low=LOW, step=STEP, **meta, lakes=lakes, layers=layers, sites=sites), f, separators=(',', ':'), ensure_ascii=False)
    print(f'  in all {len(blob) / 1e6:.2f} MB')
