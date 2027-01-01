"""Roads of the second world: each looks for its own way through the land as it lies, is laid into it, and goes over water by ford or bridge. Then what stands beside them:
the outer camps once more, what one knows a place by, and the pickets."""
import os
import itertools

import cv2
import numpy as np

import drawn as Dr
import frontplan as P
import saltmouth as S
import saltshape
import trails
import water as H
from frontbase import CELL, SEED, X0, Z0, at, box, far_from, lobed, lying, part, w, xs, zs
from frontplan import ALL_WILDS, HOME, LAND_OF, LANDS, LINKS, NODES, PLACE
from native import f32, fbm, road
from relief import blur, smooth
from zoneform import along

CROSS = []
# The lines of the roads laid so far, by their number: whoever comes to a bridge that is there goes over it and builds none beside it.
DONE = {}
# Deeper than this under the edge of its banks a brook is not waded through: there is a bridge from edge to edge.
GORGE = 5.0


def decked(h, extra):
    """The land as whoever looks for a way sees it: over a gorge that has a bridge from rim to rim he goes level."""
    h, extra = h.copy(), extra.copy()
    for ax, az, bx, bz in S.BRIDGES:
        L = float(np.hypot(bx - ax, bz - az))
        win = box(np.array([ax, bx]), np.array([az, bz]), 40)
        X, Z = xs[win], zs[win]
        t, side = ((X - ax) * (bx - ax) + (Z - az) * (bz - az)) / L, np.abs((X - ax) * (bz - az) - (Z - az) * (bx - ax)) / L
        on = (side < 6) & (t > -4) & (t < L + 4)
        ya, yb = at(h, ax, az), at(h, bx, bz)
        h[win] = np.where(on, ya + (yb - ya) * np.clip(t / L, 0, 1), h[win])
        extra[win] = np.where(on, 0, np.where((side < 26) & (t > 8) & (t < L - 8), 60, extra[win]))
    return h, extra


def rim_to_rim(x, z):
    """The bridge of that kind which crosses the water here: its middle, how far it reaches, which way it runs."""
    for ax, az, bx, bz in S.BRIDGES:
        L = float(np.hypot(bx - ax, bz - az))
        t, side = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L, abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L
        if side < 22 and 0 < t < L:
            return dict(x=(ax + bx) / 2, z=(az + bz) / 2, reach=L / 2 - 1, yaw=float(np.arctan2(bx - ax, bz - az)), ends=((ax, az), (bx, bz)))
    return None


def lay(h, extra, rivers):
    """The roads, one after the other: where one meets another it goes on in it, to the metre. So a way between two nodes is a chain of pieces, and each piece lies in the land once."""
    lines, ways, used = [], [], np.zeros(h.shape, np.uint8)
    cell = lambda x, z: (int(round((x - X0) / CELL)), int(round((z - Z0) / CELL)))
    grounds = {n[0]: lobed(n[1], n[2], n[5], 0) for n in NODES}
    seen, extra = decked(h, extra)
    for a, b in sorted(LINKS, key=lambda l: (list(LANDS).index(LAND_OF[l[1]]), l not in P.PAVED)):
        shut = extra.copy()
        for id_, (win, d) in grounds.items():
            if id_ not in (a, b):
                shut[win] = np.where(d < 12, 1e7, shut[win])
        stops, c = [PLACE[a][1:3], *P.VIA.get((a, b), []), PLACE[b][1:3]], []
        for p, q in zip(stops[:-1], stops[1:]):
            win = box(np.array([p[0], q[0]]), np.array([p[1], q[1]]), 420)
            oc, or_ = win[1].start, win[0].start
            f = lambda v: (cell(*v)[0] - oc, cell(*v)[1] - or_)
            if p in getattr(S, 'STRAIGHT', ()) and q in S.STRAIGHT:
                n = max(abs(cell(*p)[0] - cell(*q)[0]), abs(cell(*p)[1] - cell(*q)[1]))
                c += [cell(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(1 if c else 0, n + 1)]
                continue
            way = road(seen[win], shut[win], used[win], CELL, f(p), f(q), getattr(S, 'EASY', {}).get((a, b), 0.13), 1.2)
            assert way is not None, (a, b)
            c += [(int(v[0]) + oc, int(v[1]) + or_) for v in way[1 if c else 0:]]
        # Round a point it had to pass it does not go there and back.
        k = 0
        while k < len(c):
            last = len(c) - 1 - c[::-1].index(c[k])
            c[k:last] = []
            k += 1
        c = np.array(c)
        used[c[:, 1], c[:, 0]] = 1
        x, z = c[:, 0] * CELL + X0, c[:, 1] * CELL + Z0
        x, z = H.resample([x.astype(float), z.astype(float)], 5)
        # Which of its points lie on a road that is there.
        cat = lambda k: np.concatenate([l[k] for l in lines]) if lines else np.zeros(0)
        px, pz, pl = cat('x'), cat('z'), cat('level')
        pf, pn = cat('flag'), np.concatenate([np.full(len(l['x']), i) for i, l in enumerate(lines)]) if lines else np.zeros(0)

        def ashore(k, to):
            """Nobody turns off on a bridge: from there on along its road to that end of it which is nearer to where one means to go, and which points one comes by."""
            if k < 0 or pf[k] != 2:
                return k, []
            ends = []
            for step in (-1, 1):
                j, past, by = k, 0, []
                while past < 2 and 0 <= j + step < len(px) and pn[j + step] == pn[k]:
                    j += step
                    by.append(j)
                    past += pf[j] != 2
                if past:
                    ends.append((float(np.hypot(px[j] - to[0], pz[j] - to[1])), j, by))
            return min(ends)[1:] if ends else (k, [])
        near = np.array([int(np.argmin(np.hypot(px - u, pz - v))) if len(px) else -1 for u, v in zip(x, z)])
        flat = np.array([len(px) > 0 and np.hypot(px[n] - u, pz[n] - v) < 9 for n, u, v in zip(near, x, z)])
        runs = lambda: [list(v) for _k, v in itertools.groupby(range(len(x)), key=lambda i: flat[i])]
        for r in runs()[1:-1]:
            if len(r) < 7:
                flat[r] = not flat[r[0]]
        chain, all_ = [], runs()
        for q, r in enumerate(all_):
            if flat[r[0]]:
                chain += [(px[k], pz[k]) for k in dict.fromkeys(near[r])]
                continue
            X, Z, lo, hi = x[r], z[r], near[r[0] - 1] if q else -1, near[r[-1] + 1] if q < len(all_) - 1 else -1
            (lo, on), (hi, off) = ashore(lo, (X[min(6, len(X) - 1)], Z[min(6, len(X) - 1)])), ashore(hi, (X[max(len(X) - 7, 0)], Z[max(len(X) - 7, 0)]))
            for by in (on, off):
                # What of its own way still ran beside that bridge is left out.
                if by:
                    deck = [k for k in np.flatnonzero((pf == 2) & (pn == pn[by[0]])) if np.hypot(px[k] - px[by[0]], pz[k] - pz[by[0]]) < 70]
                    clear_ = np.min([np.hypot(X - px[k], Z - pz[k]) for k in deck], 0) > 13
                    if clear_.sum() > 3:
                        X, Z = X[clear_], Z[clear_]
            chain += [(px[k], pz[k]) for k in on]
            if q:
                X, Z = np.r_[px[lo], X], np.r_[pz[lo], Z]
            if q < len(all_) - 1:
                X, Z = np.r_[X, px[hi]], np.r_[Z, pz[hi]]
            l = line_of(X, Z, pl[lo] if q else PLACE[a][3], pl[hi] if q < len(all_) - 1 else PLACE[b][3], rivers, h, len(lines), (a, b) in P.PAVED)
            lines.append(l)
            chain += list(zip(l['x'], l['z']))
            chain += [(px[k], pz[k]) for k in off[::-1]]
        cx, cz = np.array(chain, float).T
        keep = np.r_[True, np.hypot(np.diff(cx), np.diff(cz)) > 2]
        cx, cz = H.resample([cx[keep], cz[keep]], 6)
        X, Z = H.ease(cx, 1.2), H.ease(cz, 1.2)
        X[[0, -1]], Z[[0, -1]] = cx[[0, -1]], cz[[0, -1]]
        # Rounded, but never beside the road: where it bends sharply a wagon would cut the corner through whatever stands there.
        k = np.minimum(1, 1.1 / np.maximum(np.hypot(X - cx, Z - cz), 1e-6))
        X, Z = cx + (X - cx) * k, cz + (Z - cz) * k
        ways.append(dict(x=X, z=Z, ends=(a, b), long=float(H.along(X, Z)[-1]), paved=(a, b) in P.PAVED))
    ways.sort(key=lambda q: LINKS.index(q['ends']))
    return lines, ways


def exits(h, extra, rivers, lines, border, inland):
    """The roads out of the zone: from a place to where the border is, and a little way into it. Returns (name, x, z, yaw, line) of every gate: it stands in the cut, before the edge of the cliff, and looks back into the zone."""
    out, (seen, hard) = [], decked(h, extra)
    for id_, near, gx, gz in S.EXITS:
        px, pz = PLACE[near][1:3]
        # The spot of the border nearest to where the map has it, on dry land, and which way is out there.
        k = (np.abs(border) < 12) & (inland > 25)
        c = np.where(k, np.hypot(xs - gx, zs - gz), 1e9)
        r, q = np.unravel_index(np.argmin(c), c.shape)
        bx, bz = X0 + q * CELL, Z0 + r * CELL
        near_ = (border > 150) & (border < 190) & (inland > 25)
        d = np.where(near_, np.hypot(xs - bx, zs - bz) + 0.02 * np.hypot(xs - px, zs - pz), 1e9)
        r1, q1 = np.unravel_index(np.argmin(d), d.shape)
        ax, az = X0 + q1 * CELL, Z0 + r1 * CELL
        stops, way = [(px, pz), *getattr(S, 'EXIT_VIA', {}).get(id_, []), (ax, az)], []
        win = box(np.array([s_[0] for s_ in stops]), np.array([s_[1] for s_ in stops]), 420)
        oc, or_ = win[1].start, win[0].start
        f = lambda x, z: (int(round((x - X0) / CELL)) - oc, int(round((z - Z0) / CELL)) - or_)
        shut = hard[win] + np.where(border[win] < 125, 1e7, 0)
        for p, q in zip(stops[:-1], stops[1:]):
            leg = road(seen[win], shut, np.zeros(shut.shape, np.uint8), CELL, f(*p), f(*q), 0.13, 1.2)
            assert leg is not None, (id_, p, q)
            way += [tuple(v) for v in leg[1 if way else 0:]]
        x, z = np.array([(v[0] + oc) * CELL + X0 for v in way], float), np.array([(v[1] + or_) * CELL + Z0 for v in way], float)
        # What runs in or beside a road that is there is that road: from its last point on it goes alone.
        lx, lz, lf, ll = (np.concatenate([l[k] for l in lines]) for k in ('x', 'z', 'flag', 'level'))
        dist = np.array([np.hypot(lx - u, lz - v).min() for u, v in zip(x, z)])
        first = max(int(np.flatnonzero(dist < 14)[-1]) if (dist < 14).any() else 0, 0)
        j = int(np.argmin(np.hypot(lx - x[first], lz - z[first]) + 1e6 * (lf == 2)))
        L = np.hypot(bx - ax, bz - az)
        ux, uz = (bx - ax) / L, (bz - az) / L
        x = np.r_[lx[j], x[first + 1:], bx + 90 * ux]
        z = np.r_[lz[j], z[first + 1:], bz + 90 * uz]
        l = line_of(x, z, ll[j], float(at(h, ax, az)) + 6, rivers, h, len(lines), id_ == 'eastgate', getattr(S, 'BENDS', {}).get(id_, ()))
        l['exit'] = id_
        lines.append(l)
        i = int(np.argmin(np.abs(np.interp(l['x'], xs[0] if xs.ndim > 1 else xs, xs[0] if xs.ndim > 1 else xs) * 0 + np.array([float(at(border, u, v)) for u, v in zip(l['x'], l['z'])]) - 96)))
        t = np.arctan2(l['x'][i - 1] - l['x'][min(i + 1, len(l['x']) - 1)], l['z'][i - 1] - l['z'][min(i + 1, len(l['z']) - 1)])
        out.append((id_, round(float(l['x'][i]), 1), round(float(l['z'][i]), 1), round(float(t), 2)))
    return out


def spread(x, z, spots, far=60.0):
    """Where a road turns back on itself (spots: S.BENDS, each with a width), its legs are laid so far apart that each has its whole width and the scarp between them its room, and it turns on a round of that
    width. The rest of the road stays where it is, to the point."""
    for a, b, apart in spots:
        k = np.flatnonzero(np.hypot(x - a, z - b) < far)
        lo, hi = max(int(k[0]), 1), min(int(k[-1]), len(x) - 2)
        p = np.c_[H.resample([x[lo:hi + 1], z[lo:hi + 1]], 2)]
        p = p.T if p.shape[0] == 2 else p
        for turn in range(600):
            s = H.along(p[:, 0], p[:, 1])
            ds = np.abs(s[:, None] - s[None])
            v = p[:, None] - p[None]
            d = np.hypot(v[..., 0], v[..., 1]) + 1e-6
            short = np.where(ds > 5, np.maximum(apart * np.sin(np.minimum(ds / apart, np.pi / 2)) - d, 0), 0)
            if turn % 20 == 19 and short.max() < 0.3:
                break
            push = (v / d[..., None] * (short / np.maximum((short > 0).sum(1, keepdims=True), 1))[..., None]).sum(1)
            soft = np.zeros_like(p)
            soft[1:-1] = (p[:-2] + p[2:]) / 2 - p[1:-1]
            keep = np.clip(np.minimum(s, s[-1] - s) / 12, 0, 1)[:, None]
            p = p + keep * (0.8 * push + 0.35 * soft)
            if turn % 20 == 19:
                p = np.array(H.resample([p[:, 0], p[:, 1]], 2)).T
        q = np.array(H.resample([p[:, 0], p[:, 1]], 4))
        print(f'  bend {a:.0f},{b:.0f}: {hi - lo + 1} points, now {q.shape[1]}; short by {short.max():.1f} m')
        x, z = np.r_[x[:lo], q[0], x[hi + 1:]], np.r_[z[:lo], q[1], z[hi + 1:]]
    return x, z


def line_of(x, z, y0, y1, rivers, h, no, paved, bends=()):
    x, z = H.resample([x.astype(float), z.astype(float)], 8)
    for e in (5.0, 3.6, 2.4):
        X, Z = H.ease(x, e), H.ease(z, e)
        X[[0, -1]], Z[[0, -1]] = x[[0, -1]], z[[0, -1]]
        if len(X) < 3 or np.abs(np.diff(at(h, X, Z))).max() < 3.2:
            break
    # Over a gorge it runs dead straight, as the bridge does.
    for ax, az, bx, bz in S.BRIDGES:
        L = float(np.hypot(bx - ax, bz - az))
        ux, uz = (bx - ax) / L, (bz - az) / L
        t, side = (X - ax) * ux + (Z - az) * uz, (X - ax) * uz - (Z - az) * ux
        k = smooth(24, 6, np.abs(t - L / 2) - L / 2) * (np.abs(side) < 26)
        if (k > 0.9).sum() > 4:
            X, Z = X - k * side * uz, Z + k * side * ux
    x, z = spread(*H.resample([X, Z], 6), bends)
    shared = []
    for c in Dr.Road.crossings(dict(x=x, z=z), rivers):
        near = [e for e in CROSS if np.hypot(e['x'] - c['x'], e['z'] - c['z']) < 16]
        if near:
            e = min(near, key=lambda e: np.hypot(e['x'] - c['x'], e['z'] - c['z']))
            # Metre by metre along with it over the whole length, and only then each its own way.
            ex, ez = H.resample(list(DONE[e['road']][:2]), 1)
            q, p = int(np.argmin(np.hypot(ex - e['x'], ez - e['z']))), int(np.argmin(np.hypot(x - e['x'], z - e['z'])))
            a, b, c_, d_ = max(p - 3, 0), min(p + 3, len(x) - 1), max(q - 18, 0), min(q + 18, len(ex) - 1)
            turn = 1 if (x[b] - x[a]) * (ex[d_] - ex[c_]) + (z[b] - z[a]) * (ez[d_] - ez[c_]) > 0 else -1
            run, full = H.along(x, z) - H.along(x, z)[p], e['reach'] + 8
            for i in np.flatnonzero(np.abs(run) < full + 40):
                o = int(np.clip(q + turn * round(float(run[i])), 0, len(ex) - 1))
                k = float(smooth(full + 40, full, abs(run[i])))
                x[i], z[i] = x[i] + (ex[o] - x[i]) * k, z[i] + (ez[o] - z[i]) * k
            shared.append(e)
    if shared:
        x, z = H.resample([x, z], 6)
    s = H.along(x, z)
    was = at(h, x, z).astype(float)
    lv, half, flag = H.ease(was, 5), np.full(len(x), 2.9 if paved else 2.4), np.zeros(len(x), np.uint8)
    half = half * (1 + 0.2 * fbm(s, np.full(len(s), no * 9.1), SEED + 60, 60, 2) + 0.14 * fbm(s, np.full(len(s), no * 4.7), SEED + 61, 19, 2))
    if bends:
        turn = np.abs(np.gradient(np.unwrap(np.arctan2(np.gradient(x), np.gradient(z))), s))
        half = np.maximum(half, 2.9 * smooth(0.05, 0.11, H.ease(turn, 1.5)))
    fixed = np.zeros(len(x), bool)
    lv[0], lv[-1], fixed[0], fixed[-1] = y0, y1, True, True
    for c in sorted(Dr.Road.crossings(dict(x=x, z=z), rivers), key=lambda c: c['half']):
        t = s[c['i']] + c['t'] * (s[min(c['i'] + 1, len(s) - 1)] - s[c['i']])
        side = [float(np.interp(t + k * (c['half'] + 16), s, was)) for k in (-1, 1)]
        if min(side) - c['level'] > GORGE:
            # From edge to edge: as high as the lower of them, and as long as the gap is.
            deck, f = max(min(min(side), c['level'] + 26) - 0.2, c['level'] + 3), 2
            reach = max([c['half'] + 8] + [abs(q - t) + 3 for q, y in zip(s, was) if abs(q - t) < 42 and y < deck - 0.7])
        elif c['half'] > 3.4:
            reach, deck, f = c['half'] + 8, c['level'] + 2.3 + 0.05 * c['half'], 2
        else:
            reach, deck, f = c['half'] + 2.5, c['level'] - 0.17, 1
        rim = rim_to_rim(c['x'], c['z'])
        if rim:
            t = float(s[int(np.argmin(np.hypot(x - rim['x'], z - rim['z'])))])
            deck, reach, f = min(float(at(h, *e)) for e in rim['ends']) - 0.2, rim['reach'], 2
            c = dict(c, x=rim['x'], z=rim['z'], yaw=rim['yaw'])
        same = next((e for e in shared if np.hypot(e['x'] - c['x'], e['z'] - c['z']) < 16), None)
        if same:
            deck, reach, f = same['deck'], same['reach'], 2 if same['bridge'] else 1
        k = np.abs(s - t) <= max(reach, 5)
        lv[k], flag[k], fixed[k] = deck, f, True
        CROSS.append(dict(same, road=no, again=True) if same else dict(c, road=no, deck=deck, reach=reach, bridge=f == 2))
    if shared and os.environ.get('SHARED'):
        print('  shared', no, [(round(e['x']), round(e['z']), e['road'], round(e['deck'], 1)) for e in shared], [(round(float(c['x'])), round(float(c['z']))) for c in Dr.Road.crossings(dict(x=x, z=z), rivers)], [(int(a), int(b), round(float(l), 1), int(f)) for a, b, l, f in zip(x, z, lv, flag) if min(np.hypot(a - e['x'], b - e['z']) for e in shared) < 30])
    # Where it runs into an earlier road, or along with it, it is as high as that one is: no step where two of them meet.
    for ox, oz, ol in DONE.values():
        d = np.hypot(x[:, None] - ox[None], z[:, None] - oz[None])
        k = (d.min(1) < 4.5) & ~fixed
        lv[k], fixed[k] = ol[d.argmin(1)[k]], True
    level = Dr.Road.limit(lv, s, 0.2, fixed, 300)
    DONE[no] = (x.copy(), z.copy(), level.copy())
    return dict(x=x, z=z, level=level, half=half, flag=flag, paved=paved, dug=True)


def paths(h, rivers, lines, shut):
    """What feet have worn (trails.py), as roads of a man's width that carry no wagon. Where one runs in a road it is that road."""
    for no, p in enumerate(saltshape.PATHS):
        x, z, lv = trails.found(h, p, shut, no)
        lx, lz, ly = (np.concatenate([l[k] for l in lines if not l.get('path')]) for k in ('x', 'z', 'level'))
        d = np.array([np.hypot(lx - a, lz - b).min() for a, b in zip(x, z)])
        free = d > 5
        flag = np.zeros(len(x), np.uint8)
        for c in Dr.Road.crossings(dict(x=x, z=z), rivers):
            # Stones to step on, or a shallow place: nobody has built a bridge here.
            k = np.hypot(x - c['x'], z - c['z']) < c['half'] + 5
            lv[k], flag[k] = c['level'] - 0.3, 1
        half = trails.wide(x, z, lv, no, p.get('ledge'))
        for run in np.split(np.arange(len(x)), np.flatnonzero(np.diff(free.astype(int))) + 1):
            if free[run[0]] and len(run) > 3:
                r = slice(max(run[0] - 1, 0), run[-1] + 2)
                y = lv[r].copy()
                for e in (0, -1):
                    # It leaves a road as high as that one is.
                    q = r.start if e == 0 else min(r.stop, len(x)) - 1
                    if d[q] < 8:
                        y[e] = ly[int(np.argmin(np.hypot(lx - x[q], lz - z[q])))]
                lines.append(dict(x=x[r], z=z[r], level=y, half=half[r], flag=flag[r], paved=False, dug=True, path=True, kind='path'))
        s = H.along(x, z)
        print(f"  path {p['name']}: {s[-1]:.0f} m, {lv[0]:.0f} to {lv[-1]:.0f}, steepest {np.abs(np.diff(lv) / np.diff(s)).max():.2f}")


def pickets(h, roads_, ways, d_road, dry, outside, marks, free):
    """Guards between the places: beside the road, on ground from which one sees it, and a few on hills off it. First every road between two places, then what a place still lacks."""
    out, taken = [], [(np.interp(t, [0, 1], [n[1][0], n[2][0]]), np.interp(t, [0, 1], [n[1][1], n[2][1]]), 60) for n in P.NARROWS for t in np.linspace(0, 1, 9)] + [(x, z, 40) for l in outside.values() for x, z in l] + [(m[0], m[1], P.MARKS[k][0] + 26) for k, m in marks.items()]
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep, wide = blur(np.hypot(gx, gz).astype(np.float32), 12, CELL), blur(h, 60, CELL)

    def put(x, z, near, way, far, least, most):
        win = box(x, z, far)
        X, Z = xs[win], zs[win]
        ok = free[win] & (np.hypot(X - x, Z - z) < far) & (d_road[win] > least) & (d_road[win] < most) & (dry[win] > 34) & (steep[win] < 0.34)
        for n in NODES:
            ok &= np.hypot(X - n[1], Z - n[2]) > P.ROOM[n[0]] + (90 if n is not HOME else 520)
        for a, b, r in taken:
            ok &= np.hypot(X - a, Z - b) > r + 26
        if not ok.any():
            return False
        cost = np.where(ok, 0.5 * np.hypot(X - x, Z - z) + 150 * steep[win] - 2.2 * np.clip(h[win] - wide[win], -8, 12), 1e9)
        r, c = np.unravel_index(int(np.argmin(cost)), cost.shape)
        px, pz = float(X[r, c]), float(Z[r, c])
        taken.append((px, pz, 230))
        # It looks towards the portal's side of its road.
        q = min(((k, v) for k in ways for v in range(len(k['x']))), key=lambda o: np.hypot(o[0]['x'][o[1]] - px, o[0]['z'][o[1]] - pz))
        rx, rz = q[0]['x'][q[1]], q[0]['z'][q[1]]
        out.append(dict(x=px, z=pz, yaw=round(float(np.arctan2(rx - px, rz - pz)), 2), near=near, way=way))
        return True

    for w_ in ways:
        a, b = w_['ends']
        if LAND_OF[a] != LAND_OF[b] or LAND_OF[a] not in P.SHUT:
            continue
        s = H.along(w_['x'], w_['z'])
        # Between two of theirs in the middle, towards the portal well before theirs.
        want = s[-1] * 0.5 if a != HOME[0] else s[-1] - P.ROOM[b] - 190
        i = int(np.argmin(np.abs(s - want)))
        near = b if a == HOME[0] or P.ROOM[b] >= P.ROOM[a] else a
        if not any(put(float(w_['x'][i]), float(w_['z'][i]), near, (a, b), f, 27, m) for f, m in ((90, 40), (150, 46), (220, 60))):
            print('  no picket on', a, b)
    for x, z, near in P.HILLS:
        if not put(x, z, near, None, 90, 60, 1e9):
            print('  no picket on the hill at', x, z)
    return out


def spine(h, core, d_road, inland):
    """The rock between two countries stands higher than the ground on either side of it, all along: nobody finds a place where it can be stepped over."""
    disc = lambda m: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(m / CELL) + 1,) * 2)
    beside = cv2.dilate(np.where(core > 0.12, -1e3, blur(h, 6, CELL)), disc(75))
    want = beside + 9 + 4 * w.noise(71, 60, 2)
    clear = smooth(5, 13, d_road) * smooth(6, 14, inland) * (beside > -100)
    h = h + np.maximum(want - h, 0) * smooth(0.22, 0.30, core) * clear
    # And its flank does not lean against it as a ramp, where it is no mountain.
    low = smooth(24, 14, cv2.dilate(h.astype(np.float32), disc(16)) - want) * smooth(0.02, 0.05, core) * smooth(0.24, 0.20, core)
    h = h + np.minimum(want - 10 - h, 0) * low * clear
    for x, z, r in P.TORS:
        win = box(x, z, r + 10)
        h[win] += 10 * smooth(r, 0.45 * r, np.hypot(xs[win] - x, zs[win] - z)) * smooth(0.08, 0.2, core[win])
    return h.astype(np.float32)


def gaps(h, core):
    """From the middle of every narrow to where the rock begins, on both sides."""
    steep, out = np.hypot(*np.gradient(h, CELL)), []
    for id_, a, b, way in P.NARROWS:
        a, b = np.array(a, float), np.array(b, float)
        mid, l = (a + b) / 2, np.hypot(*(b - a))
        ends = []
        for u in ((a - b) / l, (b - a) / l):
            t = np.arange(0, 0.5 * l + 46, 2.5)
            p = mid + u * t[:, None]
            hit = (at(core, p[:, 0], p[:, 1]) > 0.34) & (t > 0.25 * l)
            ends.append(p[int(np.argmax(hit)) if hit.any() else int(np.searchsorted(t, 0.5 * l))])
            if not hit.any():
                print(f'  {id_}: no rock at the end by', np.round(ends[-1]))
        out.append(dict(id=id_, a=ends[0], b=ends[1], way=way, long=float(np.hypot(*(ends[1] - ends[0])))))
    return out


def doors(h, posts, d_road, dry, outside, marks, free, lines):
    """Level ground for the doors of the halls (shared/src/frontline/halls): a stone's throw from a road, which they look at, and in nobody's way."""
    out = {}
    gz, gx = np.gradient(blur(h, 6, CELL), CELL)
    steep = blur(np.hypot(gx, gz).astype(np.float32), 13, CELL)
    px, pz = np.concatenate([l['x'] for l in lines]), np.concatenate([l['z'] for l in lines])
    for id_, (x, z) in P.DOORS.items():
        for far in (160, 260, 380):
            win = box(x, z, far)
            X, Z = xs[win], zs[win]
            ok = free[win] & (d_road[win] > 32) & (d_road[win] < 52) & (dry[win] > 40)
            for a, b, r in [(q['x'], q['z'], 26) for q in posts] + [(a, b, ALL_WILDS[k][2] if k in ALL_WILDS else 14) for k, l in outside.items() for a, b in l] + [(m_[0], m_[1], P.MARKS[k][0]) for k, m_ in marks.items()] + [(n[1], n[2], P.ROOM[n[0]]) for n in NODES] + [(np.mean([n[1][0], n[2][0]]), np.mean([n[1][1], n[2][1]]), 130) for n in P.NARROWS]:
                ok &= np.hypot(X - a, Z - b) > r + 40
            if ok.any():
                break
        assert ok.any(), id_
        cost = np.where(ok, np.hypot(X - x, Z - z) + 320 * steep[win], 1e9)
        r, c = np.unravel_index(int(np.argmin(cost)), cost.shape)
        a, b = float(X[r, c]), float(Z[r, c])
        i = int(np.argmin(np.hypot(px - a, pz - b)))
        d = np.hypot(X - a, Z - b)
        h[win] += (float(np.median(h[win][d < 22])) - h[win]) * smooth(38, 22, d) * smooth(2, 9, d_road[win])
        out[id_] = (a, b, round(float(np.arctan2(px[i] - a, pz[i] - b)), 2))
    return out


def roads(m, say):
    h, inland, calm, rivers, wet, outside = [m[k] for k in ('h', 'inland', 'calm', 'rivers', 'wet', 'outside')]
    extra = np.zeros(h.shape, np.float32)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        extra[win] += np.where(d < hf + 4, 5 + 1.5 * hf, 1.8 * np.clip(1 - (d - hf) / 26, 0, 1)).astype(np.float32)
    lake = cv2.dilate((m['lake'] > 0).astype(np.uint8), np.ones((3, 3))) > 0
    extra[(inland < 12) | lake] = 1e7
    gz, gx = np.gradient(h, CELL)
    extra += 6 * smooth(0.5, 1.0, cv2.dilate(np.hypot(gx, gz).astype(np.float32), np.ones((5, 5))))
    extra = np.where(extra > 1e6, 1e7, np.maximum(extra + 0.35 * w.noise(50, 120, 2), 0)).astype(np.float32)
    for id_, l in outside.items():
        for x, z in l:
            win = box(x, z, 50)
            extra[win] += 30 * smooth(32, 22, np.hypot(xs[win] - x, zs[win] - z))
    lines, ways = lay(h, extra, rivers)
    outs = exits(h, extra, rivers, lines, m['border'], inland) if hasattr(S, 'EXITS') else []
    shut = np.where((inland < 7) | lake, 1e7, 0).astype(np.float32)
    for r in rivers:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 40)
        shut[win] += np.where(d < hf + 2, 7, 0).astype(np.float32)
    paths(h, rivers, lines, shut)
    say('roads')
    rocky = smooth(0.85, 1.2, np.hypot(*np.gradient(blur(h, 4, CELL), CELL)))
    for no, r in enumerate(lines):
        if r.get('path'):
            trails.cut(h, r)
            continue
        win, d, _s, (lv, hf) = Dr.lie(w, r['x'], r['z'], [r['level'], r['half']], 60)
        diff = np.abs(h[win] - lv).clip(0, 14)
        k = 1 - smooth(hf + 2, hf + 13 + 1.2 * diff, d)
        # Where it goes through a narrow the rock beside it stays as it stands.
        k *= 1 - rocky[win] * smooth(hf + 2.5, hf + 5.5, d)
        over = np.zeros(d.shape, bool)
        for c in CROSS:
            if c['road'] == no:
                over |= np.hypot(xs[win] - c['x'], zs[win] - c['z']) < (c['reach'] - 2 if c['bridge'] and c['reach'] > c['half'] + 9 else c['half'] + 5)
        h[win] = np.where(over | wet[win] & (d > hf + 3), h[win], h[win] + (lv - h[win]) * k)
    # The outer camps once more, now that the rock and the roads are there.
    d_road = np.full(h.shape, 1e3, np.float32)
    for r in lines:
        win, d, _s, (hf,) = Dr.lie(w, r['x'], r['z'], [r['half']], 60)
        d_road[win] = np.minimum(d_road[win], np.where(d > 59, 1e3, d - hf))
    for id_, l in outside.items():
        for x, z in l:
            win = box(x, z, 60)
            r = ALL_WILDS[id_][2] if id_ in ALL_WILDS else 14
            d = np.hypot(xs[win] - x, zs[win] - z) - r
            h[win] += (lying(h, win, d, 0.04 if id_.startswith('cave') else 0.08) - h[win]) * smooth(7 if id_.startswith('cave') else 16, 1, d) * smooth(2, 9, d_road[win])
    dry = far_from(wet | (inland < 10))
    marks = {}
    for id_, (room, lo, hi, way) in P.MARKS.items():
        x, z = PLACE[id_][1:3]
        win = box(x, z, hi + 10)
        X, Z, H_ = xs[win], zs[win], h[win]
        rough = cv2.dilate(H_, np.ones((5, 5))) - cv2.erode(H_, np.ones((5, 5)))
        d = np.hypot(X - x, Z - z)
        ok = (d > lo) & (d < hi) & (d_road[win] > room + 3) & (dry[win] > room) & (cv2.dilate(rough, np.ones((2 * int(room / 10) + 1,) * 2)) < 5)
        for q, l in outside.items():
            for cx, cz in l:
                ok &= np.hypot(X - cx, Z - cz) > room + (ALL_WILDS[q][2] if q in ALL_WILDS else 14) + 5
        cost = -0.5 * H_ + 3 * rough
        if way is not None:
            cost = cost + 14 * np.abs(np.angle(np.exp(1j * (np.arctan2(X - x, Z - z) - np.radians(way)))))
        cost = np.where(ok, cost, 1e9)
        r, c = np.unravel_index(int(np.argmin(cost)), cost.shape)
        assert cost[r, c] < 1e8, id_
        mx, mz = float(X[r, c]), float(Z[r, c])
        k = np.hypot(X - mx, Z - mz) - room
        h[win] += (lying(h, win, k, 0.05) - H_) * smooth(14, 0, k) * smooth(1, 6, d_road[win])
        marks[id_] = (mx, mz, round(float(np.arctan2(x - mx, z - mz)), 2))
    from frontline import no_traps
    from native import reach as walk
    feet = walk(h, inland < 2, CELL, (int((HOME[1] - X0) / CELL), int((HOME[2] - Z0) / CELL)), 0.7) > 0
    posts = pickets(h, lines, ways, d_road, np.minimum(dry, 1e3), outside, marks, feet & (calm < 0.3))
    for q in posts:
        win = box(q['x'], q['z'], 70)
        d = np.hypot(xs[win] - q['x'], zs[win] - q['z']) - 26
        h[win] += (lying(h, win, d, 0.11) - h[win]) * smooth(18, 1, d) * smooth(2, 9, d_road[win])
    say(len(posts), 'pickets')
    gates = doors(h, posts, d_road, np.minimum(dry, 1e3), outside, marks, feet & (calm < 0.3), lines)
    h = spine(h, m['core'], d_road, inland)
    # A band of cliff goes along the mountains, half-way up and all the way round, and the land behind stays as high: there is nowhere to step over it.
    b = m['border'] + 15 * w.noise(72, 210, 2) + 13 * w.noise(74, 64, 3)
    # From one point of the map to the next, with none in between: over a half-way point one could go up along it as on a ramp.
    foot = blur(h, 25, CELL)
    band = (b < 116) & (inland > -8)
    # Measured from the highest ground before it, so that no knoll reaches up to the edge.
    before = cv2.dilate(np.where(band, -50, h).astype(np.float32), np.ones((7, 7), np.uint8))
    h = np.where(band, np.maximum(np.maximum(h, foot), before) + 25 + 9 * w.noise(73, 90, 3), h)
    # The cuts of the four roads out: rock to the left and right of them, as high as the cliff is there.
    for r in lines:
        if r.get('exit'):
            win, d, _s, (lv,) = Dr.lie(w, r['x'], r['z'], [r['level']], 40)
            h[win] = np.where((d < 9) & (b[win] < 135), lv, h[win])
    narrows = gaps(h, m['core'])
    for n in narrows:
        print(f"  narrow {n['id']}: {n['long']:.0f} m")
    return dict(m, h=h.astype(np.float32), roads=lines, ways=ways, marks=marks, pickets=posts, doors=gates, narrows=narrows, feet=feet, cross=CROSS, exits=outs)
