"""Wreckers' Deep: a cove in the cliffs of Skerrow, a cleft that leads into it and a gully down to the cleft (numbers in holes/wreckers_deep.json)."""
import cv2
import numpy as np

import water as H
from holes import Part, dense, numbers, raised, weathered
from native import fbm
from relief import SEED, smooth


def cut(h, water, roads, say, _still=None):
    n = numbers('wreckers_deep')
    # Its maker's points are up to seventy metres apart; between them the edge bends in and out by some metres.
    p = dense(n['rim'], closed=False)
    s, line = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))], p[:, :2].copy()
    side = np.c_[-np.gradient(p[:, 1]), np.gradient(p[:, 0])] / np.hypot(np.gradient(p[:, 0]), np.gradient(p[:, 1]))[:, None]
    corner = np.array([q[:2] for q in n['crack']['line']])
    calm = np.minimum(1, np.minimum(s, s[-1] - s) / 40) * smooth(8, 34, np.min(np.hypot(p[:, :1] - corner[:, 0], p[:, 1:2] - corner[:, 1]), 1))
    p[:, :2] += side * (calm * (7.5 * fbm(s, s * 0 + 8.7, SEED + 1521, 62, 2) + 3 * fbm(s, s * 0 + 1.3, SEED + 1522, 19, 2)))[:, None]
    w = Part(h, p[:, :2].tolist() + [n['stack'][:2], n['gully']['line'][0][:2], n['moves']['skerrow_founding_2']])
    was = w.h.copy()
    # The heights wanted along the cliff; at both ends it comes down to the water. Between his points the land keeps its own form: what is carried
    # on from one to the next is by how much it changes, or on the flank of the hill the edge would stand up in spikes.
    q = np.array(n['rim'])
    k = np.array([int(np.argmin(np.hypot(line[:, 0] - x, line[:, 1] - z))) for x, z, _y in q])
    p[:, 2] = w.at(p[:, 0], p[:, 1]) + np.interp(s, s[k], q[:, 2] - w.at(q[:, 0], q[:, 1])) + 1.2 * fbm(s, s * 0 + 3.1, SEED + 1520, 34, 2) * np.minimum(1, np.minimum(s, s[-1] - s) / 30)
    rim = p[::4].round(1).tolist()
    raised(w, p, None, 62, np.where(was > 0, 1.0, np.exp(-w.line(rim)[0] / 9)), True)
    # The bite: the floor of the harbour, the foot of the cliff four to nine metres further in, out in the west the bed of the sea.
    e = w.inside(rim)
    d, (top,), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(p))
    foot = 6.5 + 4.5 * w.noise(11, 26)
    seawall = [*(q[:2] for q in n['seawall']), (-4870, -2260), (-4560, -2260), (-4560, -1960), (-4860, -1960)]
    dry = w.inside(seawall) > 0
    x, z, r, y = n['dock']
    dock = np.hypot(w.xs - x, w.zs - z)
    floor = np.where(dry, n['floor'] + 0.3 * w.noise(12, 14), -7.6 + 1.4 * w.noise(13, 40))
    floor = np.where(dry, np.minimum(floor, y + np.maximum(dock - r, 0) * 1.5), floor)
    wall = floor + (top - floor) * (1 - smooth(0, 1, np.clip(d / np.maximum(foot, 3), 0, 1)))
    w.h = np.where(e > 0, np.where(dry | (d < foot), wall, np.minimum(floor, w.h)), w.h)
    # Outside the ends nothing of the old cliff is left standing in the mouth.
    mouth = [rim[0][:2], rim[-1][:2]]
    m, _v, s = w.line(mouth)
    w.h = np.where((e <= 0) & (m < 26) & (s > 4) & (s < np.hypot(*np.subtract(*mouth)) - 4), np.minimum(w.h, -7.5 - 0.25 * m), w.h)
    # Terraces in the cliff, from the first ledge down to the ships.
    d, (lies,), _s = min(((lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(l)) for l in n['ways'][:1]), key=lambda q: q[0].min())
    for l in n['ways'][1:]:
        a = w.line(l)
        lies, d = np.where(a[0] < d, a[1][..., 0], lies), np.minimum(a[0], d)
    near, level = np.full(w.xs.shape, -1e9), np.zeros(w.xs.shape)
    for q in n['ledges']:
        k = w.inside(q['p'])
        level = np.where(k > near, np.clip(lies, min(q['a'], q['b']), max(q['a'], q['b'])), level)
        near = np.maximum(near, k)
    # Nothing gapes between a terrace and the cliff it is part of, nor between two of them.
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    whole = cv2.morphologyEx(((near > -0.5) | (e <= 0)).astype(np.uint8), cv2.MORPH_CLOSE, disc) > 0
    w.h = np.where((near > -0.5) | whole & (e > 0) & (near > -22), np.where(near > -0.5, level, np.maximum(w.h, level)), w.h)
    # What keeps the sea out of the harbour, which lies seven metres lower: a sill of rock from cliff to cliff. What stands on it is the dungeon's.
    d, (sill,), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(n['seawall']))
    w.h = np.where((e > 0) & (d < 16), np.maximum(w.h, np.maximum(sill - 0.4, 0.8) + 0.8 * w.noise(20, 9) * (sill > 4) - 2.2 * np.maximum(d - 3.8, 0)), w.h)
    # The Bar, with rocks that show, and the stack before it.
    d, _v, s = w.line(n['bar']['line'])
    rocks = n['bar']['top'] + 3.4 * np.maximum(w.noise(14, 13, 2) + 0.05, 0)
    w.h = np.maximum(w.h, np.where(d < 24, rocks - 0.9 * np.maximum(d - n['bar']['width'] / 2, 0), -99))
    x, z, r, y = n['stack']
    d = np.hypot(w.xs - x, w.zs - z) + 2.2 * w.noise(15, 14)
    w.h = np.maximum(w.h, np.where(d < 24, y - 4.2 * np.maximum(d - r * 0.55, 0) + 2 * w.noise(16, 8), -99))

    # From the garden of the Widowhouse a gully goes down to the door, and from there a cleft to the first ledge.
    d, (lv,), s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(n['gully']['line'] + [[n['door']['x'] + 6, n['door']['z'] - 1, n['door']['y']]]))
    half = n['gully']['width'] / 2 + 1.2 * w.noise(17, 22)
    w.h = np.where(d < 40, np.minimum(w.h, lv + 0.12 * np.minimum(d, 3) + (1.7 + 0.7 * w.noise(18, 28)) * np.maximum(d - half, 0)), w.h)
    door = n['door']
    d = np.hypot(w.xs - door['x'], w.zs - door['z'])
    w.h = np.where(d < 60, np.minimum(w.h, door['y'] + (2.1 + 0.8 * w.noise(19, 24)) * np.maximum(d - door['r'] - 1.5, 0)), w.h)
    d, (lv,), _s = (lambda q: (q[0], np.moveaxis(q[1], -1, 0), q[2]))(w.line(n['crack']['line']))
    # Four metres wide on a map of five: every cell a corner of which the way needs, or the walls stand in it.
    w.h = np.where((d < 5.3) & (np.hypot(w.xs - door['x'], w.zs - door['z']) > door['r'] - 2), np.minimum(w.h, lv), w.h)

    w.h = weathered(w, (e > 0) | (np.hypot(w.xs - door['x'], w.zs - door['z']) < door['r']) | (d < 5.3))
    # The founding ground goes south, off the edge.
    (x, z), r = n['moves']['skerrow_founding_2'], 64
    d = np.hypot(w.xs - x, w.zs - z)
    # Level as far as it can be: a tenth of the slope that lies there stays.
    m = d < r
    a = np.linalg.lstsq(np.c_[w.xs[m] - x, w.zs[m] - z, np.ones(m.sum())], w.h[m], rcond=None)[0]
    grade = min(1.0, 0.085 / (np.hypot(a[0], a[1]) + 1e-9))
    flat = a[2] + grade * (a[0] * (w.xs - x) + a[1] * (w.zs - z))
    say(f'  founding ground at {x}, {z}: {a[2]:.1f} m, slope {np.hypot(a[0], a[1]):.2f} made {np.hypot(a[0], a[1]) * grade:.2f}, at most {np.abs(w.h - flat)[m].max():.1f} m cut or filled')
    w.h += (flat - w.h) * (1 - smooth(r - 4, r + 26, d)) * (e <= 0) * smooth(3, 12, w.line(rim)[0])
    line = np.array([q[:2] for q in n['crack']['line']])
    side = np.gradient(line, axis=0)
    side = np.c_[-side[:, 1], side[:, 0]] / np.hypot(side[:, 0], side[:, 1])[:, None] * 3
    cleft = np.r_[line + side, (line - side)[::-1]].round(1).tolist()
    return w.back(h), water, dict(rim=[[q[:2] for q in rim], cleft], bare='seacliff', floor=('beach', 1.0), sea=[*(q[:2] for q in n['seawall']), n['rim'][-1][:2], (-4950, -2150), (-4950, -2034), n['rim'][0][:2]], open=[(n['gully']['line'], 9), (n['crack']['line'], 11), ([[door['x'], door['z']]] * 2, door['r'] + 4)], view=None)
