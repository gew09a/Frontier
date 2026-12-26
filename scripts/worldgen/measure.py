"""Is a country made for playing? python3 measure.py [tree] [country ...]: a line for each.

mid: share of the land that is neither ground (under 0.6) nor wall (over 1.2). on: share one can walk to from the first gate without setting a
foot on anything steeper than LIMIT. places: level spots at least eighty metres across, counted so that none lies in another; ways: how many
separate ways lead into the poorest and into the middling one. next: seconds from one place's edge to the next, the longest there is where no
other place lies nearly on the way; climb: the longest of those that go up ten metres or more. off: what stands where nobody gets to.
"""
import json
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np

from native import claim

HERE = os.path.dirname(os.path.abspath(__file__))
N, CELL, LIMIT, PACE, HALF = 2561, 4.0, 0.84, 6.6, 5120


def lay_out(tree):
    out = os.path.join(tempfile.mkdtemp(), 'land')
    subprocess.check_call(['npx', 'tsx', os.path.join(HERE, 'measure.ts'), out, tree], cwd=os.path.join(HERE, '..', '..'))
    read = lambda e, t: np.fromfile(f'{out}.{e}', t).reshape(N, N)
    return read('h', np.float32), read('l', np.float32), read('k', np.uint8), read('r', np.uint8), json.load(open(f'{out}.json'))


def places(level, walk):
    """Centres of level ground, widest first, each at least most of both their radii from the next."""
    d = cv2.distanceTransform(np.pad(level, 1)[1:-1, 1:-1].astype(np.uint8), cv2.DIST_L2, 5) * CELL
    free, out = d.copy(), []
    zs, xs = np.mgrid[0:d.shape[0], 0:d.shape[1]]
    while True:
        i = int(np.argmax(free))
        r, c = divmod(i, d.shape[1])
        if free[r, c] < 40:
            return out
        size = min(float(d[r, c]), 125.0)
        out.append((r, c, size))
        k = int(size * 2.1 / CELL) + 32
        win = np.s_[max(0, r - k):r + k, max(0, c - k):c + k]
        far = np.hypot(zs[win] - r, xs[win] - c) * CELL
        free[win] = np.where(far < size + 0.75 * np.minimum(d[win], 125), 0, free[win])


def links(walk, spots, h):
    lab = np.where(walk, 0, -1).astype(np.int32)
    for i, (r, c, size) in enumerate(spots):
        k = int(size * 0.8 / CELL)
        win = np.s_[max(0, r - k):r + k + 1, max(0, c - k):c + k + 1]
        z, x = np.mgrid[win[0].start:min(win[0].stop, walk.shape[0]), win[1].start:min(win[1].stop, walk.shape[1])]
        lab[win] = np.where((np.hypot(z - r, x - c) <= k) & (lab[win] >= 0), i + 1, lab[win])
    lab, dist = claim(lab, np.ones(walk.shape, np.float32))
    ways, best = {}, {}
    touch = {}
    for a, b in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1], np.s_[1:])):
        la, lb, m = lab[a], lab[b], (lab[a] > 0) & (lab[b] > 0) & (lab[a] != lab[b])
        rows, cols = np.nonzero(m)
        for r, c, p, q, v in zip(rows, cols, la[m], lb[m], (dist[a] + dist[b])[m]):
            key = (min(p, q), max(p, q))
            touch.setdefault(key, []).append((r, c))
            best[key] = min(best.get(key, 1e9), float(v) * CELL + CELL)
    for key, cells in touch.items():
        pts = np.array(cells)
        img = np.zeros(np.ptp(pts, 0) + 5, np.uint8)
        img[tuple((pts - pts.min(0) + 2).T)] = 1
        n = cv2.connectedComponents(cv2.dilate(img, np.ones((7, 7), np.uint8)))[0] - 1
        for p in key:
            ways[p] = ways.get(p, 0) + n
    return best, ways


def draw(path, h, slope, on, m, spots, real, x0, z0, sites, zoom=2):
    """The country as a player finds it: ground he can walk on, places, and the seconds between them."""
    big = lambda a, how=cv2.INTER_LINEAR: cv2.resize(a.astype(np.float32), None, fx=zoom, fy=zoom, interpolation=how)
    gz, gx = np.gradient(big(h), CELL / zoom)
    light = np.clip((0.55 * gx + 0.6 * gz + 0.58) / np.sqrt(1 + gx * gx + gz * gz), 0, 1)
    ground = np.where(big(on, cv2.INTER_NEAREST)[..., None] > 0, np.array([150, 200, 175]), np.array([95, 95, 110]))
    ground = np.where((big(h) <= 0.3)[..., None], np.array([170, 120, 70]), ground)
    im = (ground * (0.35 + 0.8 * light)[..., None] * np.where(big(m, cv2.INTER_NEAREST) > 0, 1, 0.55)[..., None]).clip(0, 255).astype(np.uint8)
    at = lambda i: (int(spots[i - 1][1] * zoom), int(spots[i - 1][0] * zoom))
    for (a, b), v in real.items():
        t = v / PACE
        cv2.line(im, at(a), at(b), (60, 200, 60) if t <= 45 else (40, 200, 240) if t <= 60 else (50, 50, 235), 2, cv2.LINE_AA)
    for i, (r, c, size) in enumerate(spots):
        cv2.circle(im, at(i + 1), 5, (20, 20, 20), -1, cv2.LINE_AA)
        cv2.circle(im, at(i + 1), 4, (255, 255, 255), -1, cv2.LINE_AA)
    for (a, b), v in real.items():
        p = (at(a)[0] + at(b)[0]) // 2 - 8, (at(a)[1] + at(b)[1]) // 2 + 4
        for colour, thick in (((0, 0, 0), 3), ((255, 255, 255), 1)):
            cv2.putText(im, f'{v / PACE:.0f}', p, cv2.FONT_HERSHEY_SIMPLEX, 0.42, colour, thick, cv2.LINE_AA)
    for s in sites:
        q = int((s['x'] - x0) / CELL * zoom), int((s['z'] - z0) / CELL * zoom)
        if 0 <= q[0] < im.shape[1] and 0 <= q[1] < im.shape[0] and s['kind'] not in ('bridge', 'waystone', 'founding'):
            cv2.drawMarker(im, q, (0, 230, 255), cv2.MARKER_DIAMOND, 10, 2)
            for colour, thick in (((0, 0, 0), 3), ((120, 240, 255), 1)):
                cv2.putText(im, s.get('name') or s['id'], (q[0] + 8, q[1] - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.42, colour, thick, cv2.LINE_AA)
    cv2.imwrite(path, im)


def main():
    args = sys.argv[1:]
    # --map <folder>: a picture of every country asked for.
    maps = args.pop(args.index('--map') + 1) if '--map' in args else None
    # --things <folder>: what reach's audit knows of (<country>.json), and whether one still gets to where it lies.
    known = args.pop(args.index('--things') + 1) if '--things' in args else None
    args = [a for a in args if a not in ('--map', '--things')]
    tree = os.path.abspath(args.pop(0)) if args and os.path.isdir(args[0]) else os.path.join(HERE, '..', '..')
    h, level, kind, region, about = lay_out(tree)
    gz, gx = np.gradient(h, CELL)
    slope = np.hypot(gx, gz)
    deep = np.where(kind > 0, level - h, 0)
    land = (kind != 1) & (h > 0.3) & (deep < 1.25)
    walk = (slope <= LIMIT) & (deep < 1.25) & (kind != 5) & (h > -1)
    at = lambda s: (int(round((s['z'] + HALF) / CELL)), int(round((s['x'] + HALF) / CELL)))
    lab = cv2.connectedComponents(walk.astype(np.uint8), connectivity=4)[1]
    gate = at(next(s for s in about['sites'] if s['kind'] == 'gate'))
    near = lab[gate[0] - 3:gate[0] + 4, gate[1] - 3:gate[1] + 4]
    on = lab == np.bincount(near[near > 0]).argmax()
    print(f"{'':13s}{'km2':>5s}{'<0.6':>6s}{'mid':>6s}{'>1.2':>6s}{'on':>6s}{'places':>8s}{'across':>10s}{'ways':>7s}{'next':>6s}{'climb':>7s}  off")
    for i, name in enumerate(about['names']):
        if i == 0 or (args and name not in args):
            continue
        m = land & (region == i)
        rows, cols = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
        win = np.s_[max(0, rows[0] - 90):rows[-1] + 90, max(0, cols[0] - 90):cols[-1] + 90]
        share = lambda c: f'{(c & m).sum() / m.sum() * 100:5.0f}%'
        flat = cv2.morphologyEx(((slope < 0.45) & on)[win].astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0
        # The neighbours' places near the border count as places too, but not as ours.
        here = (region == i)[win]
        spots = sorted(places(flat, on[win]), key=lambda s: not here[s[0], s[1]])
        ours = sum(bool(here[s[0], s[1]]) for s in spots)
        best, ways = links(on[win], spots, h[win])
        # Two level spots a few steps from each other are one place: the wider one stands for both.
        gone = set()
        for a in range(1, len(spots) + 1):
            gone |= {j for j in range(a + 1, len(spots) + 1) if a not in gone and best.get((a, j), 1e9) / PACE < 7}
        if gone:
            spots = [q for a, q in enumerate(spots) if a + 1 not in gone]
            ours = sum(bool(here[q[0], q[1]]) for q in spots)
            best, ways = links(on[win], spots, h[win])
        height = lambda p: float(h[win][spots[p - 1][0], spots[p - 1][1]])
        real = {k: v for k, v in best.items() if not any(max(best.get((min(k[0], o), max(k[0], o)), 1e9), best.get((min(k[1], o), max(k[1], o)), 1e9)) < v * 0.95 for o in range(1, len(spots) + 1) if o not in k)}
        real = {k: v for k, v in real.items() if min(k) <= ours}
        if maps:
            draw(os.path.join(maps, f'{name}.png'), h[win], slope[win], on[win], (region == i)[win], spots, real, win[1].start * CELL - HALF, win[0].start * CELL - HALF, about['sites'])
            where = lambda p: f"({(win[1].start + spots[p - 1][1]) * CELL - HALF:.0f}, {(win[0].start + spots[p - 1][0]) * CELL - HALF:.0f})"
            print('  longer than a minute:', '; '.join(f'{where(a)} to {where(b)} {v / PACE:.0f}s' for (a, b), v in sorted(real.items(), key=lambda e: -e[1]) if v / PACE > 60))
            print('  45 to 60 s:', sum(45 < v / PACE <= 60 for v in real.values()))
            print('  one way in:', ' '.join(where(p + 1) for p in range(ours) if ways.get(p + 1, 0) < 2))
        climb = [v for k, v in real.items() if abs(height(k[0]) - height(k[1])) > 10]
        off = [s['id'] for s in about['sites'] if s['region'] == name and s['kind'] != 'bridge' and not on[at(s)[0] - 1:at(s)[0] + 2, at(s)[1] - 1:at(s)[1] + 2].any()]
        across = sorted(2 * s[2] for s in spots[:ours])
        n = sorted(ways.get(p + 1, 0) for p in range(ours))
        print(f"{name:13s}{m.sum() * 16e-6:5.1f}{share(slope < 0.6)}{share((slope >= 0.6) & (slope <= 1.2))}{share(slope > 1.2)}{share(on)}{ours:8d}{(f'{across[0]:.0f}-{across[-1]:.0f} m' if across else '-'):>10s}{(f'{n[0]}/{n[len(n) // 2]}' if n else '-'):>7s}{max(real.values(), default=0) / PACE:5.0f}s{max(climb, default=0) / PACE:6.0f}s  {len(off)}: {' '.join(off)}")
        if known and os.path.exists(os.path.join(known, f'{name}.json')):
            told = json.load(open(os.path.join(known, f'{name}.json')))['items']
            reach = lambda t: bool(on[at(t)[0] - 1:at(t)[0] + 2, at(t)[1] - 1:at(t)[1] + 2].any())
            lost = [t for t in told if t['state'] == 'ok' and not reach(t)]
            late = [t for t in told if t['state'] != 'ok']
            print(f"  {len(told)} things: {len(lost)} would be cut off where they lie now;", f'{sum(map(reach, late))} of {len(late)} that were cut off are not any more')
            for t in lost[:12] + [t for t in late if not reach(t)][:12]:
                print(f"    {t['state']:6s} {t['kind']} {t['id']} {t['x']}, {t['z']}")


if __name__ == '__main__':
    main()
