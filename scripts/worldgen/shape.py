"""What makes one country look unlike the next: things ice, wind, fire and salt do to a land that rivers have already cut."""
import os

import cv2
import numpy as np

import sketch as S
from native import CACHE, cells, drops, dunes, fbm, flood, gather, slump
from places import CORES, REGIONS
from relief import HALF, SEED, blur, grid, resize, smax, smooth, warp
from water import paint_cells


def whose(n):
    """How much each region has a say here, before anybody has drawn its border: 1 in its heart, nothing far off."""
    m = 513
    xs, zs = grid(m)
    x, z = warp(xs, zs, SEED + 300, 220, 900, 5)
    d = np.stack([np.min([np.hypot(x - a, z - b) for a, b in CORES[r]], 0) for r in REGIONS])
    w = np.exp(-(d - d.min(0)) / 95)
    w /= w.sum(0)
    return {r: resize(w[i], n, cv2.INTER_LINEAR) for i, r in enumerate(REGIONS)}


class Part:
    """The rectangle a mask covers, so that nobody works on ten thousand metres for the sake of two."""

    def __init__(self, mask, xs, zs, least=0.02):
        r, c = np.flatnonzero((mask > least).any(1)), np.flatnonzero((mask > least).any(0))
        self.win = np.s_[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
        self.w, self.x, self.z = mask[self.win], xs[self.win], zs[self.win]

    def put(self, h, new, k=1.0):
        w = np.clip(self.w * k, 0, 1)
        h[self.win] += (new - h[self.win]) * w


def terraces(h, storey, tread=0.22, a=0.55, b=0.85):
    """Hard beds and soft beds: a flat, then a wall."""
    k = h / storey
    f = k - np.floor(k)
    return (np.floor(k) + tread * f + (1 - tread) * smooth(a, b, f)) * storey


def volcano(h, xs, zs, coast, spec, seed):
    _name, x0, z0, top, reach, crater, deep, gap = spec
    far = reach * 1.7
    n = h.shape[0]
    c = [int(np.clip((v + HALF) / (2 * HALF) * (n - 1), 0, n - 1)) for v in (x0 - far, x0 + far, z0 - far, z0 + far)]
    win = np.s_[c[2]:c[3] + 1, c[0]:c[1] + 1]
    x, z = warp(xs[win], zs[win], seed, 46, 300, 4)
    dx, dz = x - x0, z - z0
    # Fed by a crack in the ground, not by a point: longer one way than the other.
    turn = 0.45 + 0.5 * np.sin(seed)
    u, v = dx * np.cos(turn) + dz * np.sin(turn), (dz * np.cos(turn) - dx * np.sin(turn)) * 1.24
    r, ang = np.hypot(u, v), np.arctan2(dx, dz)
    ca, sa = np.cos(ang) * 1.5, np.sin(ang) * 1.5
    r = r * (1 + 0.55 * fbm(ca + seed % 97, sa, SEED + seed, 1.0, 4))
    foot = blur(h, 160, 2 * HALF / (n - 1))[win]
    t = np.clip(r / reach, 0, 1)
    up = 0.72 * (1 - t) ** 2.1 + 0.28 * (1 - t) ** 1.1
    gully = fbm(ca * 7 + 50, sa * 7, SEED + seed + 1, 1.0, 3, mode='ridged') * (1 - t) * t * 4
    rim = 1 + 0.5 * fbm(ca * 2 + 9, sa * 2, SEED + seed + 2, 1.0, 3)
    cone = foot + (top - foot) * up * (1 - 0.13 * gully)
    edge = float(np.median((foot + (top - foot) * (0.72 * (1 - crater / reach) ** 2.1 + 0.28 * (1 - crater / reach) ** 1.1))[np.abs(r - crater) < 20]))
    floor = edge - deep
    rr = r / (crater * rim)
    bowl = floor + (edge * 1.02 - floor) * smooth(0.35, 1.0, rr) + 9 * (1 - np.abs(rr - 1.05) * 3).clip(0, 1)
    cone = np.where(rr < 1.12, np.minimum(cone, bowl), cone)
    # One side of the crater has blown out, and what is left runs down there.
    off = np.angle(np.exp(1j * (ang - gap)))
    slit = (1 - smooth(0.16, 0.42, np.abs(off) * (0.6 + 0.4 * np.clip(rr, 0, 3)))) * smooth(0.2, 0.5, rr) * (1 - smooth(1.6, 3.2, rr))
    cone = cone + (np.minimum(cone, floor + 1 - 0.16 * np.maximum(r - crater * 0.5, 0)) - cone) * slit
    old = h[win]
    grown = old + (smax(old, cone, 16) - old) * (1 - smooth(0.8, 1.05, r / reach))
    inside = 1 - smooth(1.0, 1.5, rr)
    grown = grown + (cone - grown) * np.maximum(inside, slit * 0.9)
    h[win] = np.where((coast[win] > 0) | (np.hypot(dx, dz) < reach * 0.6), grown, old)


def karst(p, h, cell):
    """Limestone eaten away until only its towers stand."""
    x, z = warp(p.x, p.z, SEED + 320, 16, 90, 3)
    d, _, dice, px, pz = cells(x, z, SEED + 321, 125, 0.85)
    stand = fbm(px, pz, SEED + 322, 700, 3) + 0.9 * dice > 0.42
    r = (24 + 34 * ((dice * 7.31) % 1)) * (1 + 0.5 * fbm(p.x, p.z, SEED + 323, 60, 3))
    tall = (26 + 62 * ((dice * 3.77) % 1)) * smooth(14, 40, blur(h, 90, cell)[p.win])
    lump = tall * np.clip(1 - (d / r) ** 5, 0, 1) ** 0.55 * (1 + 0.24 * fbm(p.x, p.z, SEED + 324, 34, 3))
    return h[p.win] + np.where(stand, lump, 0)


def broken_plates(p, h, cell):
    """The Riven: a table dropped once. Every piece lies at a height and an angle of its own; between them it goes down."""
    x, z = warp(p.x, p.z, SEED + 330, 60, 330, 4)
    d1, d2, dice, px, pz = cells(x, z, SEED + 331, 430, 0.95)
    a = dice * 40
    lean = ((x - px) * np.cos(a) + (z - pz) * np.sin(a)) * 0.10
    lift = (((dice * 5.13) % 1) - 0.42) * 74
    base = blur(h, 60, cell)[p.win]
    plate = base * 0.55 + 62 + lift + lean + (h[p.win] - base) * 0.9
    edge = (d2 - d1) * 0.5
    # Cracks are wide here and shut there: where they are shut one can walk across.
    open_ = 26 * np.clip(0.5 + 2.4 * fbm(p.x, p.z, SEED + 332, 420, 3), 0, 2.1)
    crack = (1 - smooth(open_, open_ + 13 + 0.25 * open_, edge)) * smooth(2, 9, open_)
    deep = np.minimum(plate - 30 - 1.5 * open_, 26 + 60 * fbm(p.x, p.z, SEED + 333, 600, 2))
    return plate + (deep - plate) * crack, crack, dice, edge - open_ * (crack > 0.02)


def badlands(p, h, cell):
    """The Wyrmspine: long backs with a row of plates on them, and red terraces between."""
    turn = 0.22
    u, v = p.x * np.cos(turn) + p.z * np.sin(turn), p.z * np.cos(turn) - p.x * np.sin(turn)
    u2, v2 = warp(u, v, SEED + 340, 50, 420, 3)
    back = fbm(u2 / 170 * 100, v2 / 760 * 100, SEED + 341, 100, 3, 0.45, mode='ridged')
    plates = 0.55 + 0.45 * np.abs(np.sin(v2 / 34 + 2 * fbm(u, v, SEED + 342, 300, 2)))
    sharp = smooth(0.55, 0.95, back)
    g = h[p.win] + 46 * (back - 0.42) + 30 * sharp * plates
    bed = 15.0
    wob = 5 * fbm(p.x, p.z, SEED + 343, 260, 4)
    return terraces(g + wob, bed, 0.3, 0.45, 0.8) - wob * 0.8


def ice(p, h, cell, coast):
    """A lid of ice: the hills under it show as swells, its edge breaks off into the sea."""
    lid = blur(h, 130, cell)[p.win]
    top = lid + 16 + 10 * fbm(p.x, p.z, SEED + 350, 700, 3)
    ground = h[p.win]
    peaks = smooth(6, 26, ground - top)
    out = top + (ground - top) * peaks
    # Crevasses where it bends over a step in the ground: long cracks across the way it moves.
    bend = smooth(0.10, 0.24, np.hypot(*np.gradient(lid, cell)))
    crack = fbm(p.x / 150 * 100, p.z / 22 * 100, SEED + 351, 100, 2, mode='ridged')
    out -= 11 * smooth(0.86, 0.97, crack) * bend * (1 - peaks)
    # The shelf: afloat, flat, and as high at its very edge as a house.
    c = coast[p.win]
    bay = np.exp(-(((p.x + 1250) / 520) ** 2)) + 0.7 * np.exp(-(((p.x + 200) / 420) ** 2)) + 0.6 * np.exp(-(((p.x + 2500) / 300) ** 2))
    shelf = smooth(-8, 8, c + 210 * bay - 90 + 330 * fbm(p.x, p.z, SEED + 352, 520, 4)) * (1 - smooth(60, 260, c)) * (np.abs(p.z) < HALF - 90)
    flat = 11 + 3 * fbm(p.x, p.z, SEED + 353, 240, 3) - 9 * smooth(0.9, 0.98, fbm(p.x, p.z, SEED + 354, 260, 3, mode='ridged'))
    keep = shelf > 0.5
    return np.where(keep, np.maximum(flat, np.where(c > 0, np.minimum(out, 13 + 0.12 * np.maximum(c, 0)), flat)), out), keep


def stacks(h, coast, xs, zs, mask):
    """What the sea has left standing in front of a hard shore."""
    p = Part(mask * ((coast < 12) & (coast > -230)), xs, zs)
    x, z = warp(p.x, p.z, SEED + 360, 7, 40, 3)
    d, _, dice, px, pz = cells(x, z, SEED + 361, 74, 0.9)
    r = 6 + 13 * ((dice * 9.7) % 1)
    # In rows, where a headland used to be; most of the shore has none.
    row = (fbm(px, pz, SEED + 362, 420, 3) > 0.13) & (dice > 0.42)
    c = coast[p.win]
    d = d * (1 + 0.5 * fbm(p.x, p.z, SEED + 363, 26, 2)) * (0.72 + 0.5 * np.abs(np.sin(np.arctan2(p.x - px, p.z - pz) + dice * 9)))
    tall = (12 + 44 * ((dice * 4.4) % 1) ** 1.4) * smooth(-230, -60, c)
    rock = np.where(row & (d < r * 1.5), -14 + (tall + 14) * np.clip(1 - (d / (r * 1.25)) ** 4, 0, 1) ** 0.6, -99)
    h[p.win] = np.where((c < 4) & (p.w > 0.3), np.maximum(h[p.win], rock), h[p.win])


def u_valleys(h, mask, coast, cell):
    """Where ice has been: wide floors, walls that stand, and side valleys that end in the air."""
    n = 1025
    small = resize(h, n)
    base = resize(coast, n) <= 0
    filled, recv, order = flood(small, base, 1e-3, 0)
    area = gather(recv, order, np.ones_like(small)) * 1e-4
    ice_ = resize(mask, n)
    chan = (area > 0.10) & (ice_ > 0.1) & ~base
    lev = blur(np.where(chan, small, 0), 18, 10) / np.maximum(blur(chan.astype(np.float32), 18, 10), 1e-4)
    d, (level, a) = paint_cells(chan, [lev, area], 10.0)
    xs, zs = grid(n)
    wide = (34 + 62 * np.sqrt(np.clip(a, 0, 3))) * (1 + 0.6 * fbm(xs, zs, SEED + 370, 260, 3))
    t = np.maximum(d / wide - 0.55, 0)
    lid = level + 1.5 + 0.03 * d + 34 * t ** 1.9
    cut = np.maximum(small - lid, 0) * smooth(0.12, 0.5, ice_) * (d < wide * 5)
    return h - resize(cut, h.shape[0])


def fen(p, h, coast):
    """Hardly land: pools behind low banks one can walk on, a little higher the further from the sea."""
    x, z = warp(p.x, p.z, SEED + 380, 46, 260, 4)
    d1, d2, dice, px, pz = cells(x, z, SEED + 381, 330, 0.95)
    inland = lambda a, b: np.clip((3950 - b) / 900, 0, 1.4) * 1.5 + np.clip((a + 2300) / 900, 0, 1) * 0.8
    level = np.round((0.35 + inland(px, pz) + 0.35 * dice) * 20) / 20
    bank = (1 - smooth(5, 26, (d2 - d1) * 0.5)) * (0.55 + 0.5 * dice)
    lumps = 0.75 * fbm(p.x, p.z, SEED + 382, 130, 4) * 2 + 0.35 * fbm(p.x, p.z, SEED + 383, 34, 3) * 2
    ground = level + 0.06 + lumps * (0.6 + 0.4 * (1 - bank)) + bank
    who = np.round(px * 0.5).astype(np.int64) * 100003 + np.round(pz * 0.5).astype(np.int64)
    return ground, level, who


def blown_sand():
    path = os.path.join(CACHE, 'dunes-5-24-300.npy')
    if not os.path.exists(path):
        np.save(path, dunes(400, 5, 24, 300, hop=5, steepest=2))
    return np.load(path).astype(np.float32)


def shape(h, s, n):
    cell = 2 * HALF / (n - 1)
    xs, zs = grid(n)
    coast, hard = s['coast'], s['hard']
    w = whose(n)
    land = coast > 0
    h = np.where(h > 280, h + 0.30 * (h - 280), h).astype(np.float32)
    part = lambda m: Part(np.where(coast > -40, m, 0), xs, zs)

    # Hollowdown: chalk. Long round backs that break off to the north, dry valleys, nothing sharp.
    p = part(w['hollowdown'])
    round_ = blur(h, 24, cell)[p.win]
    u, v = warp(p.x + 0.35 * p.z, p.z - 0.35 * p.x, SEED + 309, 120, 700, 3)
    back = fbm(u / 820 * 100, v / 300 * 100, SEED + 310, 100, 3, 0.42, mode='ridged')
    p.put(h, round_ + (26 * (back - 0.45) + 8 * fbm(p.x, p.z, SEED + 308, 330, 3)) * smooth(8, 34, round_), 0.95)
    # The steppe, wide and slow, with heaps of old rock in it.
    p = part(w['amberveldt'])
    slow = blur(h, 44, cell)[p.win] + 5 * fbm(p.x, p.z, SEED + 311, 620, 3)
    x, z = warp(p.x, p.z, SEED + 312, 12, 60, 3)
    d, _, dice, px, pz = cells(x, z, SEED + 313, 210, 0.9)
    r = 14 + 34 * ((dice * 5.9) % 1)
    heap = np.where(fbm(px, pz, SEED + 314, 800, 2) + dice > 0.86, (7 + 17 * ((dice * 13.1) % 1)) * np.clip(1 - (d / r) ** 2.6, 0, 1) * (1 + 0.6 * fbm(p.x, p.z, SEED + 315, 22, 2)), 0)
    p.put(h, slow + heap, 0.9)
    # The Elderwood: ground that roots have worked on for a thousand years.
    p = part(w['elderwood'])
    h[p.win] += p.w * (3.4 * fbm(p.x, p.z, SEED + 316, 110, 3) + 5 * smooth(0.55, 0.9, fbm(p.x, p.z, SEED + 317, 240, 3, mode='ridged')))
    # The Gloam: knolls and dells, close together, no view anywhere.
    p = part(w['gloamwood'])
    h[p.win] += p.w * (17 * (np.abs(fbm(p.x, p.z, SEED + 318, 300, 3, 0.42)) * 2 - 0.4) + 1.6 * fbm(p.x, p.z, SEED + 319, 60, 2))

    glacial = np.clip(w['stormcrown'] + 0.75 * w['frostmere'] + 0.7 * w['skerrow'] + 0.55 * w['highmarch'] + 0.4 * w['palewaste'], 0, 1)
    h = u_valleys(h, glacial, coast, cell)
    # Drumlins: what the ice dragged along and left lying in its own direction.
    p = part(w['frostmere'] * (1 - smooth(150, 210, h)))
    turn = 0.35
    u, v = p.x * np.cos(turn) + p.z * np.sin(turn), p.z * np.cos(turn) - p.x * np.sin(turn)
    egg = fbm(u / 88 * 100, v / 300 * 100, SEED + 371, 100, 2)
    h[p.win] += p.w * 15 * np.clip(egg + 0.02, 0, 0.6) ** 1.2 * 2.2
    # Benches of the Highmarch: old shores of old ice.
    p = part(w['highmarch'] * smooth(90, 160, h) * 0.6)
    p.put(h, terraces(h[p.win] + 7 * fbm(p.x, p.z, SEED + 372, 300, 3), 26, 0.55, 0.5, 0.95))

    p = part(w['jadewater'] * smooth(2550, 2800, zs + 200 * fbm(xs, zs, SEED + 325, 600, 3)) * (1 - smooth(3750, 4000, zs)))
    p.put(h, karst(p, h, cell), 1.4)

    # The Sunscar: a pan, sand around it, rock walls around that.
    p = part(w['sunscar'])
    pan = np.zeros_like(p.x)
    for lx, lz, lv, a, b, t in S.SINKS:
        x, z = warp(p.x, p.z, SEED + 380, 70, 420, 4)
        dx, dz = x - lx, z - lz
        r = np.hypot((dx * np.sin(t) + dz * np.cos(t)) / a, (dx * np.cos(t) - dz * np.sin(t)) / b)
        pan = 1 - smooth(0.92, 1.12, r)
    calm = blur(h, 90, cell)[p.win]
    rocky = np.clip(smooth(-0.02, 0.16, fbm(p.x, p.z, SEED + 331, 900, 3) + 0.0045 * (calm - 62)), 0, 1)
    x, z = warp(p.x, p.z, SEED + 332, 40, 240, 4)
    f = fbm(x, z, SEED + 333, 620, 4, 0.36)
    mesa = 44 * smooth(0.015, 0.05, f) + 30 * smooth(0.17, 0.20, f)
    d, _, dice, _px, _pz = cells(x, z, SEED + 334, 300, 0.9)
    r = 18 + 40 * ((dice * 7.7) % 1)
    butte = np.where(dice < 0.4, (24 + 44 * ((dice * 17.3) % 1)) * np.clip(1 - (d / r) ** 6, 0, 1) ** 0.5, 0)
    rock = calm + np.maximum(mesa, butte)
    slabs = blown_sand()
    slabs = cv2.GaussianBlur(slabs, (0, 0), 1.0, borderType=cv2.BORDER_REPLICATE)
    a = 0.2
    wx, wz = warp(p.x, p.z, SEED + 335, 70, 900, 2)
    u, v = (wx * np.cos(a) + wz * np.sin(a)) / 5 % 398, (wz * np.cos(a) - wx * np.sin(a)) / 5 % 398
    blown = cv2.remap(slabs, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR)
    big = 11 * fbm(p.x / 1.0, p.z / 2.2, SEED + 336, 520, 2)
    supply = smooth(-0.28, 0.12, fbm(p.x, p.z, SEED + 337, 700, 3) + 0.05)
    sand = calm - 9 + (blown * 0.95 + big) * (0.25 + 0.75 * supply)
    des = sand + (rock - sand) * rocky
    # The river that dies here still keeps its bed open.
    des = des + (np.minimum(calm, des) - des) * smooth(0.08, 0.5, s['bed'][p.win])
    flat = S.SINKS[0][2] + 0.25 * fbm(p.x, p.z, SEED + 338, 200, 3)
    p.put(h, des + (flat - des) * pan, 1.15)
    desert = dict(win=p.win, rocky=rocky * np.clip(p.w * 1.15, 0, 1), pan=pan * p.w)

    p = part(w['wyrmspine'])
    p.put(h, badlands(p, h, cell), 1.1)

    chasm = np.zeros_like(h)
    p = part(w['riven'])
    broken, crack, dice, edge = broken_plates(p, h, cell)
    p.put(h, broken, 1.3)
    chasm[p.win] = crack * p.w
    plates = dict(win=p.win, dice=dice, edge=edge)

    p = part(w['cinderlands'])
    h[p.win] = h[p.win] + p.w * (blur(h, 40, cell)[p.win] - h[p.win]) * 0.7
    for i, v in enumerate(S.VOLCANOES):
        volcano(h, xs, zs, coast, v, 400 + i * 13)

    p = Part(w['palewaste'] * (coast > -420), xs, zs)
    lid, shelf = ice(p, h, cell, coast)
    p.put(h, np.where(coast[p.win] > 0, lid, np.where(shelf, lid, h[p.win])), 1.5)
    afloat = np.zeros(h.shape, bool)
    afloat[p.win] = shelf & (coast[p.win] <= 0) & (p.w > 0.5)

    # A hard shore stands up out of the sea, a soft one lies down.
    cliff = np.clip(1.25 * w['skerrow'] + 0.8 * w['riven'] + 0.5 * w['elderwood'] + 0.4 * w['cinderlands'] + 0.35 * w['sunscar'], 0, 1)
    rise = (20 + 60 * np.clip(0.4 + 1.3 * fbm(xs, zs, SEED + 361, 620, 3), 0, 1.2)) * (1 - smooth(120, 420, coast)) * smooth(2, 13, coast)
    inlet = smooth(0.55, 0.8, s['bed'])
    h = np.where(land, np.maximum(h, rise * smooth(0.45, 0.85, cliff + 0.5 * fbm(xs, zs, SEED + 362, 500, 3)) * (1 - inlet)), h)
    sea = coast <= 0
    h = np.where(sea & ~afloat, np.where(coast > -300, np.minimum(h, 0), h), h).astype(np.float32)
    stacks(h, coast, xs, zs, np.clip(w['skerrow'] + 0.7 * w['riven'] + 0.35 * w['elderwood'], 0, 1))
    coast = np.where(afloat, 6, coast)
    coast = np.where((coast <= 0) & (h > 0.5), 3, coast)
    h = np.where(coast <= 0, np.minimum(h, np.maximum(-0.6 + 0.06 * coast, -6)), h)

    still = np.clip(w['sunscar'] * 1.2 + w['sallowfen'] * 1.5 + chasm + afloat, 0, 1)
    rest = 0.75 + 0.75 * hard + 0.6 * (w['riven'] + w['wyrmspine'] + w['jadewater'] + w['sunscar'] + w['skerrow'] + w['palewaste'] * 2)
    h = slump(h, cell, rest, coast <= 0, 10)
    raw = h.copy()
    h = drops(h, cell, np.clip(0.9 - still, 0, 1), 0.35 + 0.9 * (1 - hard), coast <= 0, 2_200_000, 7, life=44, cap=2.2, take=0.22, drop=0.25)
    h = raw + (h - raw) * (1 - still)

    # The fen last, over everything: nothing may cut into it.
    p = part(np.clip(w['sallowfen'] * 1.25, 0, 1))
    ground, level, who = fen(p, h, coast)
    low = p.w * (1 - smooth(8, 18, blur(h, 60, cell)[p.win]))
    shore = smooth(0, 60, coast[p.win])
    h[p.win] += (ground * (0.35 + 0.65 * shore) - h[p.win]) * low
    pools = dict(win=p.win, level=level, who=who, share=low * shore)
    return dict(h=h.astype(np.float32), coast=coast.astype(np.float32), hard=hard, chasm=chasm, desert=desert, pools=pools, plates=plates, who={k: (v * 255).astype(np.uint8) for k, v in w.items()})
