"""Where a few men can shut a way: python3 frontline_narrows.py [widest]

After frontline_feet.py. Goes along every road and path and asks the game's own ground every two metres how far one can step aside to the left and to the right before rock, a drop or deep water stands in the way.
Prints every stretch narrower than `widest` metres (26), the narrowest spot of it, and what shuts it on either side; then shuts it, from wall to wall, and asks how long the way round is for whoever wants to
get past: from sixty metres before it to sixty metres behind it, on ground one can walk both up and down. On ground steeper than STEEP nobody gets higher, whichever way he goes (movement.ts), so all of that is shut. "none" is a place where one has to fight."""
import ctypes
import os
import pickle
import subprocess
import sys

import numpy as np

from frontline_feet import CACHE, N, STEP, X0, Z0

FAR, STEEP, WADE = 60, 0.84, 1.1
WALK = """#include <stdlib.h>
#include <math.h>
typedef struct { float k; int i; } It;
float go(const float *h, const unsigned char *shut, int w, int n, int a, int b, float cell, float up) {
  float *d = malloc(4L * w * n); for (int i = 0; i < w * n; i++) d[i] = 1e9f; It *q = malloc(sizeof(It) * 9L * w * n); int m = 0; float out = -1; d[a] = 0; q[m++] = (It){0, a};
  while (m) { It t = q[0], l = q[--m]; int c = 0; for (;;) { int k = 2 * c + 1; if (k >= m) break; if (k + 1 < m && q[k + 1].k < q[k].k) k++; if (q[k].k >= l.k) break; q[c] = q[k]; c = k; } q[c] = l;
    if (t.k > d[t.i]) continue; if (t.i == b) { out = t.k; break; } int x = t.i % w, z = t.i / w;
    for (int e = -1; e < 2; e++) for (int f = -1; f < 2; f++) { int X = x + f, Z = z + e; if ((!e && !f) || X < 0 || Z < 0 || X >= w || Z >= n) continue; int j = Z * w + X; if (shut[j]) continue; float s = cell * (e && f ? 1.41421f : 1.f), y = fabsf(h[j] - h[t.i]); if (y > up * s) continue;
      float g = t.k + sqrtf(s * s + y * y); if (g < d[j]) { d[j] = g; c = m++; while (c && q[(c - 1) / 2].k > g) { q[c] = q[(c - 1) / 2]; c = (c - 1) / 2; } q[c] = (It){g, j}; } } }
  free(d); free(q); return out; }"""


def aside(h, deep, x, z, dx, dz):
    """Metres to where one cannot go on, that way; and what it is."""
    at = lambda m: (int(round((z + dz * m - Z0) / STEP)), int(round((x + dx * m - X0) / STEP)))
    if not (X0 + 80 < x < X0 + STEP * N - 80 and Z0 + 80 < z < Z0 + STEP * N - 80):
        return FAR, ''
    for m in range(2, FAR, 2):
        a, b = at(m), at(m + 4)
        if deep[a] > WADE:
            return m, 'water'
        rise = (h[b] - h[a]) / 4
        # A step of a man's height one climbs over: it has to be higher than that.
        c = at(m + 8)
        if abs(rise) > STEEP and abs(h[c] - h[a]) > 3.5:
            return m, 'rock' if rise > 0 else 'drop'
    return FAR, ''


def walker():
    lib = os.path.join(CACHE, 'walk.so')
    with open(lib + '.c', 'w') as f:
        f.write(WALK)
    subprocess.check_call(['gcc', '-O2', '-shared', '-fPIC', '-o', lib, lib + '.c', '-lm'])
    go = ctypes.CDLL(lib).go
    go.restype = ctypes.c_float
    return go


def round_it(go, h, deep, on_road, line, i, wide, reach=900):
    """Metres on foot past the spot, and past it when it is shut from wall to wall."""
    x, z = line[:2]
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
    ends = [int(np.clip(np.searchsorted(s, s[i] + k), 0, len(s) - 1)) for k in (-60, 60)]
    c0, r0 = max(int((x[i] - reach - X0) / STEP), 0), max(int((z[i] - reach - Z0) / STEP), 0)
    win = np.s_[r0:r0 + int(2 * reach / STEP), c0:c0 + int(2 * reach / STEP)]
    H, shut = np.ascontiguousarray(h[win], np.float32), np.ascontiguousarray(((deep[win] > WADE) | (np.hypot(*np.gradient(h[win], STEP)) > STEEP)) & ~on_road[win], np.uint8)
    n, w = H.shape
    at = lambda e: (int(round((z[e] - Z0) / STEP)) - r0) * w + int(round((x[e] - X0) / STEP)) - c0
    ask = lambda q: go(H.ctypes.data_as(ctypes.c_void_p), q.ctypes.data_as(ctypes.c_void_p), w, n, at(ends[0]), at(ends[1]), ctypes.c_float(STEP), ctypes.c_float(STEEP))
    free = ask(shut)
    dx, dz = x[min(i + 1, len(x) - 1)] - x[max(i - 1, 0)], z[min(i + 1, len(z) - 1)] - z[max(i - 1, 0)]
    l = float(np.hypot(dx, dz)) or 1
    gz, gx = np.mgrid[0:n, 0:w]
    px, pz = X0 + (gx + c0) * STEP - x[i], Z0 + (gz + r0) * STEP - z[i]
    shut[(np.abs(px * dx / l + pz * dz / l) < 5) & (np.abs(px * dz / l - pz * dx / l) < wide + 6)] = 1
    return free, ask(shut)


def main():
    widest, m = float(sys.argv[1]) if len(sys.argv) > 1 else 26, N * N
    with open(os.path.join(CACHE, 'feet-all.bin'), 'rb') as f:
        raw = f.read(8 * m)
    h, water = [np.frombuffer(raw[a:a + 4 * m], np.float32).reshape(N, N) for a in (0, 4 * m)]
    deep = np.nan_to_num(water, nan=-1e3) - h
    with open(os.path.join(CACHE, 'roads.pkl'), 'rb') as f:
        lines = pickle.load(f)
    found = []
    for no, (x, z, half, path) in enumerate(lines):
        run = []
        for i in range(1, len(x) - 1):
            dx, dz = x[i + 1] - x[i - 1], z[i + 1] - z[i - 1]
            l = float(np.hypot(dx, dz)) or 1
            (a, on_a), (b, on_b) = aside(h, deep, x[i], z[i], dz / l, -dx / l), aside(h, deep, x[i], z[i], -dz / l, dx / l)
            if a + b <= widest and on_a and on_b:
                run.append((a + b, x[i], z[i], on_a, on_b, no, i, max(a, b)))
            elif run:
                found.append((run, path))
                run = []
        if run:
            found.append((run, path))
    # A bridge carries one over deep water: what lies in a road can be walked on.
    on_road, go, seen = np.zeros(h.shape, bool), walker(), []
    for x, z, half, _path in lines:
        for a, b, w in zip(x, z, half):
            r, c, k = int(round((b - Z0) / STEP)), int(round((a - X0) / STEP)), int(np.ceil(w / STEP))
            on_road[max(r - k, 0):r + k + 1, max(c - k, 0):c + k + 1] = True
    # The same narrow, come by on two roads, is one.
    for run, path in sorted(found, key=lambda q: min(q[0])[0]):
        w, x, z, a, b, no, i, wide = min(run)
        if any(np.hypot(x - p, z - q) < 90 for p, q in seen):
            continue
        seen.append((x, z))
        free, past = round_it(go, h, deep, on_road, lines[no], i, wide)
        print(f"  {w:3.0f} m wide at {x:5.0f}, {z:5.0f}, for {6 * len(run):3d} m, between {a} and {b}{', on a path' if path else ''}: {free:.0f} m through it, {f'{past:.0f} m round it' if past > 0 else 'none round it'}")
    print(len(seen), 'narrows')


if __name__ == '__main__':
    main()
