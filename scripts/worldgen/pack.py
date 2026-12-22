"""Everything the game needs, small: heights and maps predicted from their neighbours and deflated, lines as short integers."""
import json
import os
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
        add(name, flat.T.astype('<i2').tobytes(), type='lines', counts=[len(r) for r in rows], kinds=[l.get('kind', 'paved' if l.get('paved') else 'dirt') for l in ls], names=[l.get('name', '') for l in ls])
    with open(os.path.join(OUT, 'land.bin'), 'wb') as f:
        f.write(blob)
    with open(os.path.join(OUT, 'land.json'), 'w') as f:
        json.dump(dict(format=1, hash=f'{zlib.crc32(blob):08x}', low=LOW, step=STEP, **meta, lakes=lakes, layers=layers, sites=sites), f, separators=(',', ':'), ensure_ascii=False)
    print(f'  in all {len(blob) / 1e6:.2f} MB')
