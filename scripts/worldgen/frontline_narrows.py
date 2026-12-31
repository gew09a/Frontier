"""Where a few men can shut a way: python3 frontline_narrows.py [widest]

After frontline_feet.py. Goes along every road and path and asks the game's own ground every two metres how far one can step aside to the left and to the right before rock, a drop or deep water stands in the way.
Prints every stretch narrower than `widest` metres (26), the narrowest spot of it, and what shuts it on either side."""
import os
import pickle
import sys

import numpy as np

from frontline_feet import CACHE, N, STEP, X0, Z0

FAR, STEEP, WADE = 60, 0.84, 1.1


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


def main():
    widest, m = float(sys.argv[1]) if len(sys.argv) > 1 else 26, N * N
    with open(os.path.join(CACHE, 'feet-all.bin'), 'rb') as f:
        raw = f.read(8 * m)
    h, water = [np.frombuffer(raw[a:a + 4 * m], np.float32).reshape(N, N) for a in (0, 4 * m)]
    deep = np.nan_to_num(water, nan=-1e3) - h
    with open(os.path.join(CACHE, 'roads.pkl'), 'rb') as f:
        lines = pickle.load(f)
    found = []
    for x, z, half, path in lines:
        run = []
        for i in range(1, len(x) - 1):
            dx, dz = x[i + 1] - x[i - 1], z[i + 1] - z[i - 1]
            l = float(np.hypot(dx, dz)) or 1
            (a, on_a), (b, on_b) = aside(h, deep, x[i], z[i], dz / l, -dx / l), aside(h, deep, x[i], z[i], -dz / l, dx / l)
            if a + b <= widest and on_a and on_b:
                run.append((a + b, x[i], z[i], on_a, on_b))
            elif run:
                found.append((run, path))
                run = []
        if run:
            found.append((run, path))
    # The same narrow, come by on two roads, is one.
    seen = []
    for run, path in sorted(found, key=lambda q: min(q[0])[0]):
        w, x, z, a, b = min(run)
        if any(np.hypot(x - p, z - q) < 90 for p, q in seen):
            continue
        seen.append((x, z))
        print(f"  {w:3.0f} m wide at {x:5.0f}, {z:5.0f}, for {6 * len(run):3d} m, between {a} and {b}{', on a path' if path else ''}")
    print(len(seen), 'narrows')


if __name__ == '__main__':
    main()
