"""Who gets round the narrows of the Far Shore, and where: python3 frontline_round.py [from-to ...]

After frontline.py. Every narrow (NARROWS in farshore.py, laid.ts) is closed with a line from rock to rock; then it is tried on foot from every place to every other. One way
round here and there is meant to be: long, high, and hard to find. None may begin within a stone's throw of the line it goes round. The strand counts as closed, for whoever swims
gets everywhere."""
import os
import re
import sys
from collections import deque

import cv2
import numpy as np

import frontplan as P
from frontbase import CELL, X0, Z0
from native import reach

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    f = np.load(os.path.join(os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache'), 'frontline.npz'))
    h, core, inland = f['h'], f['core'], f['inland']
    text = open(os.path.join(HERE, '..', '..', 'packages', 'shared', 'src', 'frontline', 'laid.ts')).read()
    narrows = {m[0]: np.array([float(v) for v in m[1:]]).reshape(2, 2) for m in re.findall(r"id: '(\w+)', a: \[([-\d.]+), ([-\d.]+)\], b: \[([-\d.]+), ([-\d.]+)\]", text)}
    cell = lambda x, z: (int(round((x - X0) / CELL)), int(round((z - Z0) / CELL)))
    lines = np.zeros(h.shape, np.uint8)
    for a, b in narrows.values():
        u = (b - a) / np.hypot(*(b - a)) * 12
        cv2.line(lines, cell(*(a - u)), cell(*(b + u)), 1, 3)
    shut = (inland < 26) | (lines > 0)
    nodes, asked = [n for n in P.NODES if P.LAND_OF[n[0]] == 'shore'], [tuple(a.split('-')) for a in sys.argv[1:]]
    left, groups, pairs = list(nodes), [], []
    while left:
        n = left[0]
        seen = reach(h, shut, CELL, cell(n[1], n[2]), 0.72) > 0
        mine = [o for o in left if seen[cell(o[1], o[2])[::-1]]]
        groups.append(' + '.join(o[0] for o in mine))
        pairs += [(p[0], o[0]) for p, o in zip(mine, mine[1:])]
        left = [o for o in left if o not in mine]
    print('shut off from each other but for the narrows:', ' | '.join(groups))
    n_ = h.shape[1]
    for a, b in asked or pairs:
        s, e = [cell(*P.PLACE[k][1:3])[::-1] for k in (a, b)]
        came, q = np.full(h.shape, -1, np.int64), deque([s])
        came[s] = 0
        while q and came[e] < 0:
            r, c = q.popleft()
            for dr, dc, l in ((0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 1.4142), (1, -1, 1.4142), (-1, 1, 1.4142), (-1, -1, 1.4142)):
                j = (r + dr, c + dc)
                if came[j] < 0 and not shut[j] and h[j] - h[r, c] <= 0.72 * CELL * l:
                    came[j] = r * n_ + c
                    q.append(j)
        if came[e] < 0:
            print(f'  {a} to {b}: no way round')
            continue
        way = [e]
        while way[-1] != s:
            v = came[way[-1]]
            way.append((int(v // n_), int(v % n_)))
        spots = [(int(X0 + CELL * c), int(Z0 + CELL * r)) for r, c in way[::-1] if core[r, c] > 0.2]
        # Every crossing by itself: where it climbs onto the rock, how long it stays there, how far that is from the end of the next narrow.
        runs = []
        for p in spots:
            if runs and np.hypot(p[0] - runs[-1][-1][0], p[1] - runs[-1][-1][1]) < 60:
                runs[-1].append(p)
            else:
                runs.append([p])
        for run in runs:
            name, far = min(((k, min(np.hypot(*(np.array(q_) - g)) for g in ends for q_ in (run[0], run[-1]))) for k, ends in narrows.items()), key=lambda o: o[1])
            print(f'  {a} to {b}: over the rock from {run[0]} to {run[-1]}, {len(run) * 5} m of it, {far:.0f} m from the end of "{name}"')


if __name__ == '__main__':
    main()
