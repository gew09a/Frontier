"""What feet can and cannot do on the Far Shore: python3 frontline_feet.py [--keep] [x z]

Asks the game's own ground every two metres: how much is reached on foot from the portal, where one gets in and never out again, whether anybody gets
over the mountains in the north, where the sea has a hole. With x and z it prints the heights round that place (T a trap, . walked on, # not reached).
Writes a picture to $WORLDGEN_PICTURES."""
import ctypes
import os
import subprocess
import sys

import cv2
import numpy as np

from saltmouth import NODES

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE, PICTURES = os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache'), os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/worldgen')
N, X0, Z0, STEP = 3501, -3200, -3500, 2
HOME, NORTH = NODES[0][1:3], -1420
SOURCE = '''#include <stdint.h>
#include <stdlib.h>
void go(const float *h, const uint8_t *shut, uint8_t *seen, int n, int from, float up, int back) {
  int *q = malloc(sizeof(int) * n * n), a = 0, b = 0, o[4] = {1, -1, n, -n}; q[b++] = from; seen[from] = 1;
  while (a < b) { int i = q[a++], c = i % n, r = i / n; if (c < 1 || r < 1 || c >= n - 1 || r >= n - 1) continue;
    for (int k = 0; k < 4; k++) { int j = i + o[k]; if (seen[j] || shut[j]) continue; float d = h[j] - h[i]; if ((back ? -d : d) > up) continue; seen[j] = 1; q[b++] = j; } }
  free(q); }'''


def spread(h, shut, start, back):
    lib = os.path.join(CACHE, 'feet.so')
    with open(lib + '.c', 'w') as f:
        f.write(SOURCE)
    subprocess.check_call(['gcc', '-O2', '-shared', '-fPIC', '-o', lib, lib + '.c'])
    seen, at = np.zeros((N, N), np.uint8), lambda a: a.ctypes.data_as(ctypes.c_void_p)
    h, shut = np.ascontiguousarray(h, np.float32), np.ascontiguousarray(shut, np.uint8)
    ctypes.CDLL(lib).go(at(h), at(shut), at(seen), N, start, ctypes.c_float(0.84 * STEP), int(back))
    return seen > 0


def inside():
    """Well within the zone's border."""
    import saltmouth as S
    q = lambda a: cv2.resize(a.astype(np.float32), None, fx=S.C / STEP, fy=S.C / STEP, interpolation=cv2.INTER_LINEAR)
    c0, r0 = int((X0 - S.O) / STEP), int((Z0 - S.O) / STEP)
    return (q(np.where(S.IN < 0, -S.WALL, S.WALL)) > 150)[r0:r0 + N, c0:c0 + N]


def main():
    out, m = os.path.join(CACHE, 'feet'), N * N
    if '--keep' not in sys.argv:
        subprocess.check_call(['node', '--import', 'tsx', 'scripts/worldgen/look.ts', out, 'all', str(X0), str(Z0), str(STEP), str(N)], cwd=ROOT, env={**os.environ, 'WORLD': 'frontline'})
    with open(out + '-all.bin', 'rb') as f:
        raw = f.read()
    h, water, road = [np.frombuffer(raw[a:a + 4 * m], np.float32).reshape(N, N) for a in (0, 4 * m, 24 * m)]
    level, dry = np.nan_to_num(water, nan=-1e3), np.isnan(water)
    deep, start = level - h > 1.2, int((HOME[1] - Z0) / STEP) * N + int((HOME[0] - X0) / STEP)
    there = spread(h, deep, start, False)
    # On the way back one may swim.
    trap = there & ~spread(np.where(deep, level, h), np.zeros_like(deep), start, True)

    def spots(what, least):
        k, _lab, st, mid = cv2.connectedComponentsWithStats(what.astype(np.uint8), connectivity=8)
        return sorted([(int(st[i][4]) * STEP ** 2, int(mid[i][0] * STEP + X0), int(mid[i][1] * STEP + Z0)) for i in range(1, k) if st[i][4] * STEP ** 2 > least], reverse=True)[:40]

    print(f'reached on foot {there.sum() * STEP ** 2 / 1e6:.2f} km2; no way out (m2, x, z): {spots(trap, 40)}; over the mountains beside the pass: {int(there[int((NORTH - Z0) / STEP), :int((1560 - X0) / STEP)].sum())}; holes in the sea: {spots(dry & (h < -0.3), 120)}')
    print('not reached, dry and level (m2, x, z):', spots(~there & dry & (h > 1) & inside(), 400))
    where = [float(a) for a in sys.argv[1:] if a != '--keep']
    if where:
        c, r = int((where[0] - X0) / STEP), int((where[1] - Z0) / STEP)
        for i in range(r - 14, r + 15, 2):
            print(' '.join(f'{h[i, j]:4.0f}' + ('T' if trap[i, j] else '.' if there[i, j] else '#') for j in range(c - 14, c + 15, 2)))
    gz, gx = np.gradient(h, STEP)
    light = np.clip(0.6 + 0.5 * (-gx - gz) / np.sqrt(1 + gx * gx + gz * gz), 0.1, 1.2)[..., None]
    im = np.where(there[..., None], np.array((90, 200, 110)), np.array((90, 110, 90))) * light
    im[trap], im[road < 0] = (40, 40, 255), (120, 170, 220)
    im[level > h] = im[level > h] / 2 + np.array((90, 50, 0))
    cv2.imwrite(os.path.join(PICTURES, 'feet.png'), cv2.resize(im.clip(0, 255).astype(np.uint8)[::1, ::1], None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))


if __name__ == '__main__':
    main()
