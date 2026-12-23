"""Whose land, what weather, what grows. All on the 10 m grid."""
import cv2
import numpy as np

import sketch as S
from native import claim, fbm
from places import CORES, REGIONS
from relief import HALF, SEED, blur, grid, smooth, warp

BIOMES = ['meadow', 'downs', 'broadleaf', 'oldgrowth', 'marsh', 'mangrove', 'beach', 'seacliff', 'heath', 'alpine', 'conifer', 'taiga', 'tundra', 'glacier', 'scree', 'snowpeak', 'steppe', 'scrub', 'savanna', 'dunes', 'mesa', 'saltflat', 'oasis', 'jungle', 'gloam', 'blight', 'ashland', 'lavafield', 'stormrock', 'badlands', 'rift']


def regions(h, coast, d_river, half, cell):
    """Each region spreads from its middle until the next one's; crests and rivers are what they stop at."""
    n = h.shape[0]
    xs, zs = grid(n)
    lab = np.zeros(h.shape, np.int32)
    for i, name in enumerate(REGIONS):
        for x, z in CORES[name]:
            r = np.hypot(xs - x, zs - z) < 60
            lab[r] = i + 1
    crest = np.clip((h - blur(h, 170, cell)) / 26, 0, 1)
    cost = 1 + 5 * crest + 9 * (d_river < half + 8) * np.clip(half / 8, 0, 1) + 14 * (coast < 0) + 0.8 * fbm(xs, zs, SEED + 200, 500, 3)
    lab, _ = claim(lab, np.clip(cost, 0.2, None))
    # Straighten what the grid made ragged.
    votes = np.stack([cv2.GaussianBlur((lab == i + 1).astype(np.float32), (0, 0), 2.2) for i in range(len(REGIONS))])
    lab = votes.argmax(0) + 1
    return np.where(coast > -130, lab, 0).astype(np.uint8)


def bell(v, lo, hi, soft):
    return smooth(lo - soft, lo + soft, v) * (1 - smooth(hi - soft, hi + soft, v))


WET = dict(hollowdown=.5, sallowfen=.95, elderwood=.92, skerrow=.6, dawnreach=.54, highmarch=.58, amberveldt=.28, jadewater=.95, sunscar=.05, frostmere=.55, gloamwood=.66, palewaste=.45, cinderlands=.14, stormcrown=.5, wyrmspine=.2, riven=.3)


def climate(h, lab, rain, d_river, half, cell):
    n = h.shape[0]
    xs, zs = grid(n)
    soft = {}
    total = np.zeros(h.shape, np.float32)
    for i, name in enumerate(REGIONS):
        soft[name] = blur((lab == i + 1).astype(np.float32), 190, cell)
        total += soft[name]
    for name in REGIONS:
        soft[name] = soft[name] / np.maximum(total, 1e-3)
    wet = sum(WET[r] * soft[r] for r in REGIONS)
    wet = np.clip(wet * (0.86 + 0.28 * np.clip(rain / 1.1, 0, 1.5) / 1.5) + 0.07 * fbm(xs, zs, SEED + 210, 520, 4) * 2 + 0.16 * np.exp(-np.maximum(d_river - half, 0) / 70) * np.clip(half / 5, 0, 1), 0, 1)
    warm = -7 + 31 * smooth(-5200, 4300, zs) ** 0.9 - 0.031 * np.maximum(h, 0) + 1.6 * fbm(xs, zs, SEED + 211, 800, 3) + 9 * soft['cinderlands'] + 3 * soft['sunscar']
    return soft, wet.astype(np.float32), warm.astype(np.float32)


def biomes(h, slope, coast, soft, wet, warm, d_water, volcanic, cell):
    n = h.shape[0]
    xs, zs = grid(n)
    drift = fbm(xs, zs, SEED + 220, 380, 4) * 1.6
    s, one = soft, 1.0
    magic = np.clip(s['gloamwood'] + s['cinderlands'] + s['wyrmspine'] + s['riven'] + s['stormcrown'] * 0.7, 0, 1)
    plain = 1 - 0.92 * smooth(0.25, 0.75, magic)
    low = bell(h, -99, 4.5, 1.6)
    w = {}
    mild = smooth(5, 9, warm)
    w['meadow'] = plain * mild * bell(wet, .42, .66, .06) * (0.75 + 0.5 * drift)
    w['downs'] = plain * mild * bell(wet, .36, .62, .06) * s['hollowdown'] * 2.2
    w['broadleaf'] = plain * mild * bell(wet, .52, .86, .07) * (0.8 - 0.9 * drift) * (1 - smooth(17, 21, warm) * 0.8)
    w['oldgrowth'] = mild * smooth(.62, .8, wet) * smooth(.35, .7, s['elderwood']) * 3
    w['marsh'] = smooth(.7, .86, wet) * smooth(.35, .7, s['sallowfen']) * bell(h, -99, 9, 3) * 2.4
    w['mangrove'] = smooth(.7, .86, wet) * smooth(14, 17, warm) * bell(coast, -40, 260, 60) * bell(h, -99, 3.2, 1.2) * (s['sallowfen'] + 0.8 * s['jadewater']) * 3
    w['heath'] = plain * bell(warm, 2, 14, 2) * bell(wet, .32, .6, .07) * (0.45 + 0.7 * smooth(40, 130, h) + 0.6 * drift)
    w['alpine'] = plain * bell(warm, 0.5, 7, 1.5) * smooth(.36, .5, wet) * smooth(110, 200, h) * (1.0 + 0.8 * drift)
    w['conifer'] = plain * bell(warm, 2, 8.5, 1.5) * smooth(.42, .56, wet) * (1.0 - 0.9 * drift)
    w['taiga'] = plain * bell(warm, -4.5, 3, 1.4) * smooth(.36, .5, wet) * (1.1 - 0.7 * drift)
    w['tundra'] = plain * bell(warm, -9, 0, 1.5) * (0.75 + 0.8 * drift)
    w['glacier'] = plain * smooth(-4.5, -7.5, -warm * -1) * 0 + plain * (1 - smooth(-9, -6, warm)) * smooth(.3, .6, s['palewaste'] + 0.6 * s['stormcrown']) * 2
    w['snowpeak'] = (1 - smooth(-9, -5.5, warm)) * smooth(300, 420, h) * 1.8
    w['scree'] = smooth(.62, .95, slope) * smooth(90, 220, h) * (1 - s['sunscar']) * 1.5 * plain
    w['steppe'] = plain * smooth(6, 10, warm) * bell(wet, .17, .40, .05) * 1.2
    w['savanna'] = plain * smooth(13, 17, warm) * bell(wet, .32, .62, .06) * 1.2 * smooth(.02, .25, s['amberveldt'] + s['jadewater'] + s['sunscar'])
    w['scrub'] = plain * smooth(9, 13, warm) * bell(wet, .09, .24, .035) * 1.3
    dry = plain * smooth(12, 16, warm) * (1 - smooth(.08, .14, wet))
    w['dunes'] = dry * (1 - smooth(.35, .6, slope)) * (1 - smooth(80, 105, h)) * 1.4
    w['mesa'] = dry * np.maximum(smooth(.3, .55, slope), smooth(75, 105, h)) * 1.4
    pan = np.zeros_like(h)
    for x, z, lv, a, b, t in S.SINKS:
        dx, dz = xs - x, zs - z
        r = np.hypot((dx * np.sin(t) + dz * np.cos(t)) / a, (dx * np.cos(t) - dz * np.sin(t)) / b) + 0.5 * fbm(xs, zs, SEED + 222, 300, 4)
        pan = np.maximum(pan, 1 - smooth(.9, 1.15, r))
    w['saltflat'] = pan * 5
    w['oasis'] = smooth(12, 16, warm) * np.exp(-(d_water / 55) ** 2) * smooth(.5, .8, s['sunscar']) * 4 * (1 - pan)
    w['jungle'] = smooth(15, 18, warm) * smooth(.62, .78, wet) * (0.3 + 1.6 * s['jadewater'])
    gl = s['gloamwood']
    w['gloam'] = smooth(.4, .75, gl + 0.12 * drift) * 3
    w['blight'] = bell(gl + 0.2 * drift, .22, .5, .12) * 1.6
    w['lavafield'] = smooth(.35, .7, volcanic) * 5
    w['ashland'] = smooth(.3, .65, s['cinderlands'] + 0.1 * drift) * 3
    w['stormrock'] = smooth(.35, .7, s['stormcrown']) * smooth(290, 400, h) * 1.8
    w['badlands'] = smooth(.3, .65, s['wyrmspine'] + 0.1 * drift) * 3
    w['rift'] = smooth(.35, .7, s['riven'] + 0.15 * drift) * 3
    w['beach'] = bell(coast, -60, 34, 12) * low * (1 - smooth(.3, .5, slope)) * 6 * (1 - 0.6 * s['palewaste'])
    w['seacliff'] = bell(coast, -40, 110, 40) * np.maximum(smooth(.45, .8, slope), 0.6 * s['skerrow'] * smooth(6, 20, h)) * 4 * plain
    stack = np.stack([np.maximum(w[b], 0) for b in BIOMES]).astype(np.float32) + 1e-6
    stack = np.stack([cv2.GaussianBlur(v, (0, 0), 1.6) for v in stack]) ** 1.5
    return stack / stack.sum(0)


def top_two(stack):
    order = np.argsort(-stack, 0, kind='stable')[:2]
    a, b = order
    wa, wb = np.take_along_axis(stack, a[None], 0)[0], np.take_along_axis(stack, b[None], 0)[0]
    return a.astype(np.uint8), b.astype(np.uint8), np.round(wa / (wa + wb) * 255).astype(np.uint8)
