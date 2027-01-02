"""The trees of the Giant Forest as the game needs them: python3 grove.py, after nearzone.py forest. Reads GIANTS of nearby/forest.py and the finished land, writes packages/shared/src/frontline/near/sights/forestLaid.ts:
where each of them stands on the map of the coast, how high the ground is at her middle, and which way the road goes through those that stand over one. How they are built is said by near/forest/form.ts."""
import json
import os
import sys
import zlib

import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
SHARED = os.path.join(HERE, '../../../packages/shared')

if __name__ == '__main__':
    import nearout
    from nearby.forest import GIANTS
    folder = os.path.join(SHARED, 'assets/frontline/forest'); meta, _, raw = nearout.read_all(folder); ox, oz = meta['at']; l = next(q for q in meta['layers'] if q['name'] == 'roads')
    road = np.frombuffer(zlib.decompress(open(os.path.join(folder, 'land.bin'), 'rb').read()[l['at']:l['at'] + l['bytes']]), '<i2').reshape(4, -1) / 5; rows = []
    for name, x, z, thick, high, season, form, lean in GIANTS:
        a = np.arange(0, 6.3, .5); y = float(np.median(nd.map_coordinates(raw, [(z + np.r_[0, np.cos(a) * 12] + 5120) / 5, (x + np.r_[0, np.sin(a) * 12] + 5120) / 5], order=1))); way = ''
        if form == 'arch':
            d = np.hypot(road[0] - x, road[1] - z); i = int(np.argmin(d)); near = np.flatnonzero(d < 42); x, z = round(float(road[0][i]), 1), round(float(road[1][i]), 1); p, q = near.min(), near.max(); way = f', road: {round(float(np.arctan2(road[0][q] - road[0][p], road[1][q] - road[1][p])), 3)}'
        rows.append(f"  {{ id: '{name}', x: {round(x + ox, 1)}, z: {round(z + oz, 1)}, y: {round(y, 1)}, thick: {thick}, high: {high}, season: '{season}', shape: '{form}', lean: [{lean[0]}, {lean[1]}]{way} }},")
    open(os.path.join(SHARED, 'src/frontline/near/sights/forestLaid.ts'), 'w').write("import type { Tree } from '../forest/form.ts';\n\n/** Written by scripts/worldgen/sculpt/grove.py. */\nexport const FOREST_TREES: readonly Tree[] = [\n" + '\n'.join(rows) + '\n];\n'); print(len(rows), 'trees')
