"""Where the large shapes of a neighbor zone stand, and what of them is in the way of feet: python3 seat.py moors, after nearzone.py and sitters.py. Writes packages/shared/src/frontline/near/sights/<zone>Laid.ts:
middle on the map of the coast, height, which way it looks, and the discs one runs into, measured from the block itself over the ground as it is there. What lies higher than a head one walks under; a nook nobody gets out of is shut."""
import importlib
import json
import os
import struct
import sys
import zlib

import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
SHARED, BLOCKS = os.path.join(HERE, '../../../packages/shared'), os.path.join(HERE, '../../../packages/client/src/render/frontline/near/blocks')

# x and z on the zone's own grid, which way it looks (degrees, 0 south, 90 east), metres up or down.
SEATS = {
    'moors': dict(watcher=(-705, 1615, -12, 0), reacher=(320, 820, 196, 0), bowed=(-460, -1260, 62, 0), sunken=(-1330, 262, 84, 1), leaner=(1640, -60, 268, 0), headless=(1650, 1620, 232, 0), listener=(860, -1630, 290, 0)),
    # On the boards of the bridge the main road has there (f_bridge_0): its level, and across the water where the bridge goes along it.
    'eastwood': dict(oak=(-500.5, -37.9, -45.65, 110.98, 19)),
}


def read(name):
    b = open(os.path.join(BLOCKS, f'{name}.bin'), 'rb').read(); k = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + k]); n = m['n']
    return m, np.cumsum(np.frombuffer(zlib.decompress(b[4 + k:]), np.uint8).reshape(n[2], n[1], n[0]).astype(np.int64), 2).astype(np.int64) + 128 & 255


def discs(m, v, g, seat, feet=(0.45, 2.7), road=None):
    """g: height of the ground at spots of the zone's grid. Discs in metres from the middle, in the world's directions."""
    x, z, yaw, y0 = seat; c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); R = 100; a = np.arange(-R, R + 1, dtype=np.float32); X, Z = np.meshgrid(a, a); U, W = X * c - Z * s, X * s + Z * c; G = g(x + X, z + Z); solid = np.zeros(X.shape, bool); lo, st = m['low'], m['step']
    for up in np.arange(feet[0], feet[1] + 0.01, 0.45): solid |= nd.map_coordinates(v.astype(np.float32), [(W - lo[2]) / st, (G + up - y0 - lo[1]) / st, (U - lo[0]) / st], order=1, cval=255) < 128
    solid = nd.binary_closing(np.pad(solid, 4), iterations=1)[4:-4, 4:-4]
    # Along her back goes a road, and under it a river: neither is in anybody's way.
    if road: from oak import road as aside; way = (np.abs(W - aside(U)) < 4.5) | (np.abs(U) < road - 1); solid &= ~way
    room = nd.distance_transform_edt(~solid) > 1.3; lab, _ = nd.label(room); open_ = nd.binary_dilation(lab == lab[0, 0], iterations=2); solid |= ~open_ & (nd.distance_transform_edt(~solid) <= 30) & (~way if road else True)
    left, out, d0 = solid.copy(), [], nd.distance_transform_edt(solid)
    while len(out) < 260:
        d = np.where(left, d0, 0); j, i = np.unravel_index(np.argmax(d), d.shape); r = min(float(d[j, i]), 7.0)
        if r < 1.0: break
        out.append((round(float(X[j, i]), 1), round(float(Z[j, i]), 1), round(r - 0.1, 1))); left &= (X - X[j, i]) ** 2 + (Z - Z[j, i]) ** 2 > (r * 0.86) ** 2
    return out, solid


if __name__ == '__main__':
    import nearout
    zone = sys.argv[1]
    if zone not in SEATS: sys.exit(0)
    meta, _, raw = nearout.read_all(os.path.join(SHARED, 'assets/frontline', zone)); at = meta['at']; g = lambda x, z: nd.map_coordinates(raw, [(np.asarray(z) + 5120) / 5, (np.asarray(x) + 5120) / 5], order=1); rows = []
    for name, (x, z, yaw, up, *over) in SEATS[zone].items():
        m, v = read(name); y = round(up if over else float(g([x], [z])[0]) + up, 2); near = g(x + np.cos(np.arange(0, 6.3, .4)) * 45, z + np.sin(np.arange(0, 6.3, .4)) * 45); d, _ = discs(m, v, g, (x, z, yaw, y), road=over[0] if over else None)
        print(name, 'y', y, 'ground round it', round(float(near.min()), 1), round(float(near.max()), 1), 'discs', len(d)); rows.append(f"  {{ id: '{name}', x: {x + at[0]}, z: {z + at[1]}, y: {y}, yaw: {round(float(np.radians(yaw)), 4)}, solid: [{', '.join(f'[{a}, {b}, {r}]' for a, b, r in d)}] }},")
    open(os.path.join(SHARED, f'src/frontline/near/sights/{zone}Laid.ts'), 'w').write(f"import type {{ Seat }} from './types.ts';\n\n/** Written by scripts/worldgen/sculpt/seat.py {zone}. */\nexport const {zone.upper()}_SEATS: readonly Seat[] = [\n" + '\n'.join(rows) + '\n];\n')
