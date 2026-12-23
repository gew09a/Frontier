"""Whose land, what weather, what grows. All on the 10 m grid."""
import cv2
import numpy as np

from native import basins, claim, fbm, flood, gather
from places import CORES, REGIONS
from relief import SEED, blur, grid, resize, smooth, warp

BIOMES = ['meadow', 'downs', 'broadleaf', 'oldgrowth', 'marsh', 'mangrove', 'beach', 'seacliff', 'heath', 'alpine', 'conifer', 'taiga', 'tundra', 'glacier', 'scree', 'snowpeak', 'steppe', 'scrub', 'savanna', 'dunes', 'mesa', 'saltflat', 'oasis', 'jungle', 'gloam', 'blight', 'ashland', 'lavafield', 'stormrock', 'badlands', 'rift']


class Lie:
    """How a point lies: on a top or in a hollow, steep or flat, towards the sun or away from it, how wet its ground."""

    def __init__(self, h, coast, d_river, half, cell=10.0):
        n = h.shape[0]
        self.h, self.coast, self.d, self.half, self.cell = h, coast, d_river, half, cell
        self.xs, self.zs = grid(n)
        gz, gx = np.gradient(blur(h, 14, cell), cell)
        self.slope = np.hypot(gx, gz)
        # Ground that falls to the north (-z) lies in the shade.
        self.shade = np.clip(gz / 0.35, -1, 1)
        near = h - blur(np.maximum(h, 0), 170, cell)
        self.top = np.clip(near / (7 + 0.10 * np.maximum(h, 0)), -1.5, 1.5)
        filled, self.recv, self.order = flood(h, coast <= 0, 1e-3, 0)
        self.area = gather(self.recv, self.order, np.ones_like(h)) * cell * cell / 1e6
        idx = np.log(np.maximum(self.area * 1e6 / cell, 1) / np.maximum(self.slope, 0.02))
        self.damp = blur(smooth(5.5, 11.5, idx), 18, cell)
        self.river = np.exp(-np.maximum(d_river - half, 0) / (30 + 4 * half)) * np.clip(half / 3, 0, 1)

    def noise(self, seed, wave, octaves=4):
        return 2.2 * fbm(self.xs, self.zs, SEED + seed, wave, octaves, 0.55)


def going(lie):
    """What it costs a country to spread: little along a valley, much over a crest, most of all across a river."""
    lab = basins(lie.recv, lie.order, lie.area, 0.55)
    divide = np.zeros(lab.shape, np.uint8)
    divide[:, 1:] |= lab[:, 1:] != lab[:, :-1]
    divide[1:] |= lab[1:] != lab[:-1]
    bold = smooth(0.1, 0.9, blur(np.maximum(lie.top, 0), 30, 10))
    river = (lie.d < lie.half + 7) * np.clip(lie.half / 7, 0, 1)
    return np.clip(1 + 0.5 * lie.noise(200, 420) - 0.35 * lie.damp + divide * (3 + 16 * bold) + 2.2 * np.maximum(lie.top, 0) + 26 * river + 9 * (lie.coast < 0), 0.25, None)


def regions(lie):
    """Each region spreads from its middle until it meets the next: at a watershed, a river, the foot of the mountains."""
    lab = np.zeros(lie.h.shape, np.int32)
    for i, name in enumerate(REGIONS):
        for x, z in CORES[name]:
            lab[np.hypot(lie.xs - x, lie.zs - z) < 60] = i + 1
    cost = going(lie)
    lab, _ = claim(lab, cost)
    votes = np.stack([cv2.GaussianBlur((lab == i + 1).astype(np.float32), (0, 0), 1.6) for i in range(len(REGIONS))])
    lab = votes.argmax(0) + 1
    # No scraps of one country inside another.
    for i in range(len(REGIONS)):
        count, parts, stats, _ = cv2.connectedComponentsWithStats((lab == i + 1).astype(np.uint8), connectivity=4)
        for k in range(1, count):
            if stats[k, cv2.CC_STAT_AREA] < 900 and count > 2:
                lab[parts == k] = 0
    lab, _ = claim(lab, np.ones_like(cost))
    return np.where(lie.coast > -130, lab, 0).astype(np.uint8), cost


def reach_of(region, cost, lie):
    """How far each country is felt beyond its border: it seeps along the valleys and stops at rivers; the wind helps, or hinders."""
    m = 513
    c = np.minimum(resize(cost.astype(np.float32), m, cv2.INTER_LINEAR), 30)
    small = cv2.resize(region, (m, m), interpolation=cv2.INTER_NEAREST)
    far = {'gloamwood': 210, 'cinderlands': 190, 'sallowfen': 90, 'elderwood': 170, 'sunscar': 230, 'jadewater': 190, 'riven': 120, 'wyrmspine': 170, 'palewaste': 210, 'amberveldt': 220}
    out, total = {}, np.zeros_like(lie.h)
    for i, name in enumerate(REGIONS):
        _, d = claim((small == i + 1).astype(np.int32), c)
        d = resize(d * 20.0, lie.h.shape[0], cv2.INTER_LINEAR)
        edge = np.exp(-d / far.get(name, 150) + 0.9 * np.clip(lie.noise(230 + i, 210), -1.2, 1.2) * smooth(0, 60, d + 40))
        out[name] = blur(np.clip(edge, 0, 1.6), 14, 10)
        total += out[name]
    return {k: v / np.maximum(total, 1e-6) for k, v in out.items()}


def bell(v, lo, hi, soft):
    return smooth(lo - soft, lo + soft, v) * (1 - smooth(hi - soft, hi + soft, v))


WET = dict(hollowdown=.5, sallowfen=.9, elderwood=.84, skerrow=.6, dawnreach=.54, highmarch=.56, amberveldt=.27, jadewater=.9, sunscar=.04, frostmere=.55, gloamwood=.64, palewaste=.45, cinderlands=.12, stormcrown=.5, wyrmspine=.2, riven=.32)


def climate(lie, soft, rain):
    """Wetness 0..1 and warmth in degrees: where the wind brings rain, how the ground drains, how high it lies and which way it looks."""
    wide = {r: blur(soft[r], 170, 10) for r in REGIONS}
    wet = sum(WET[r] * wide[r] for r in REGIONS) * (0.80 + 0.34 * smooth(0.2, 1.5, rain))
    wet = wet + 0.16 * (lie.damp - 0.35) + 0.07 * lie.shade * (wet > 0.15) - 0.07 * lie.top * smooth(.15, .4, wet) + 0.20 * lie.river + 0.10 * lie.noise(210, 480)
    warm = -7 + 31 * smooth(-5200, 4300, lie.zs + 160 * lie.noise(212, 900)) ** 0.9 - 0.031 * np.maximum(lie.h, 0) - 1.6 * lie.shade + 0.9 * lie.noise(211, 700) + 9 * wide['cinderlands'] + 3 * wide['sunscar'] - 2.5 * wide['palewaste']
    return np.clip(wet, 0, 1).astype(np.float32), warm.astype(np.float32)


def biomes(lie, s, wet, warm, d_water, lava, rocky, pan, element):
    """Shares of everything that grows. First what the climate alone would have, then what the strange countries put in its place."""
    h, slope, coast, top, damp, shade = lie.h, lie.slope, lie.coast, lie.top, lie.damp, lie.shade
    n1, n2, n3 = lie.noise(220, 300), lie.noise(221, 190), lie.noise(222, 520)
    strange = np.clip(s['gloamwood'] + s['cinderlands'] + s['wyrmspine'] + s['riven'] + 0.6 * s['stormcrown'], 0, 1)
    plain = 1 - 0.95 * smooth(0.3, 0.72, strange + 0.10 * n2)
    w = {}
    mild = smooth(4.5, 8.5, warm)
    flat = 1 - smooth(.22, .5, slope)
    hill = 0.5 * top + 0.35 * n1
    # Mild and wet: open in the valleys and by the rivers, woods on the shaded slopes, heath on the tops.
    open_ = plain * mild * bell(wet, .36, .74, .06) * (1 - smooth(18, 22, warm))
    w['meadow'] = open_ * flat * (0.75 + 0.6 * lie.river + 0.35 * damp - 0.55 * n1) * (1 - 0.75 * s['hollowdown'] * (1 - damp))
    w['downs'] = plain * mild * bell(wet, .32, .66, .06) * (2.0 * s['hollowdown'] + 0.45 * s['dawnreach'] * smooth(-.2, .5, top)) * (0.9 + 0.3 * top)
    w['broadleaf'] = plain * mild * bell(wet, .42, .82, .06) * (0.35 + 0.9 * smooth(-.2, .8, shade + 0.8 * n1 - 0.4 * top)) * (1 - smooth(17, 21, warm)) * (0.7 + 0.6 * smooth(.05, .3, slope))
    w['oldgrowth'] = mild * smooth(.55, .72, wet) * smooth(.3, .62, s['elderwood'] + 0.10 * n2) * (3 - 1.2 * smooth(.3, 1.1, top)) * (1 - 0.8 * smooth(.45, .8, n1 - 0.5 * damp + 0.2))
    w['heath'] = plain * bell(warm, 2, 15, 2) * bell(wet, .28, .70, .07) * (0.12 + 0.85 * smooth(.15, 1.0, hill + 0.35 * smooth(50, 170, h)) + 0.35 * s['skerrow'])
    w['marsh'] = plain * smooth(3, 6, warm) * (smooth(.62, .8, wet) * smooth(.3, .65, s['sallowfen']) * bell(h, -99, 9, 3) * 2.4 + smooth(.70, .92, wet) * smooth(.55, .85, damp) * flat * bell(n3, 0.02, 9, .15) * (1 - s['sallowfen']) * (1 - s['jadewater'] * .5) * 1.3)
    w['mangrove'] = smooth(.6, .8, wet) * smooth(13, 16, warm) * bell(coast, -40, 300, 80) * bell(h, -99, 2.6, 1) * (s['sallowfen'] + 0.8 * s['jadewater']) * (2.4 + 1.6 * n1)
    # High and cold.
    w['alpine'] = plain * bell(warm, 0.5, 7.5, 1.3) * smooth(.34, .48, wet) * smooth(120, 200, h) * (0.8 + 0.7 * n1 + 0.4 * flat)
    w['conifer'] = plain * bell(warm, 1.5, 9.5, 1.4) * smooth(.36, .5, wet) * (0.85 + 0.5 * shade - 0.6 * n1 - 0.35 * np.maximum(top, 0)) * smooth(.02, .2, s['highmarch'] + s['frostmere'] + s['skerrow'] + s['stormcrown'] + s['gloamwood'] + 0.4 * s['elderwood'] + 0.5 * smooth(110, 200, h))
    w['taiga'] = plain * bell(warm, -5, 3.5, 1.2) * smooth(.34, .48, wet) * (1.0 + 0.35 * damp - 0.45 * np.maximum(top, 0) - 0.55 * n1)
    w['tundra'] = plain * bell(warm, -9.5, 1.5, 1.4) * (0.55 + 0.45 * np.maximum(top, 0) + 0.55 * n1)
    w['glacier'] = (plain * smooth(.32, .6, s['palewaste'] + 0.08 * n2) * 2.4 * (1 - smooth(.7, 1.1, slope)) + plain * smooth(260, 340, h) * smooth(.2, .7, -top) * (1 - smooth(-5, -3, warm)) * 1.6)
    w['snowpeak'] = (1 - smooth(-8, -5, warm)) * smooth(330, 430, h + 60 * n1) * 1.6 * (1 - smooth(.9, 1.3, slope) * .6)
    w['scree'] = smooth(.62, .95, slope) * smooth(100, 220, h) * (1 - s['sunscar']) * 1.4 * plain
    # Warm and dry.
    w['steppe'] = plain * smooth(5, 9, warm) * bell(wet, .16, .40, .045) * (1.15 - 0.3 * n1)
    w['savanna'] = plain * smooth(12, 16, warm) * bell(wet, .30, .60, .06) * (0.85 + 0.6 * n1 + 0.5 * damp) * smooth(.02, .25, s['amberveldt'] + s['jadewater'] + s['sunscar'])
    w['scrub'] = plain * smooth(8, 12, warm) * bell(wet, .075, .24, .03) * (1.0 + 0.45 * np.maximum(top, 0) + 0.4 * n2)
    dry = plain * smooth(11, 15, warm) * (1 - smooth(.075, .13, wet))
    w['dunes'] = dry * (1 - rocky) * 1.5
    w['mesa'] = dry * np.maximum(rocky, smooth(.45, .7, slope)) * 1.5
    w['saltflat'] = smooth(.35, .75, pan) * 5
    w['oasis'] = smooth(12, 16, warm) * np.exp(-(d_water / (38 + 26 * np.clip(n1, -1, 1))) ** 2) * smooth(.45, .8, s['sunscar']) * 4 * (1 - pan)
    w['jungle'] = plain * smooth(14.5, 17.5, warm) * smooth(.54, .70, wet) * (0.3 + 1.7 * s['jadewater'])
    # Where something is wrong. The dark lies in the valleys and thins out on the heights; the wind carries the blight east.
    dark = s['gloamwood'] + 0.12 * n2 - 0.10 * top
    w['gloam'] = smooth(.42, .72, dark) * 3 * (1 - 0.8 * smooth(.5, .9, n1 + 0.45 * top))
    west = np.roll(blur(s['gloamwood'], 90, 10), 26, axis=1)
    w['marsh'] = w['marsh'] + smooth(.42, .72, dark) * 2.6 * smooth(.55, .85, damp - 0.2 * n1) * (1 - smooth(.15, .3, slope))
    w['blight'] = (np.clip(bell(dark, .16, .55, .12) + 0.7 * smooth(.2, .6, west) * (1 - smooth(.5, .8, dark)), 0, 1) * 1.1 + smooth(.42, .72, dark) * 2.4 * smooth(.35, .85, n1 + 0.45 * top)) * (1 - s['skerrow'] * 0.5)
    # Fire country: ash where the wind lays it, black fields where lava ran, and between them old ground, red and yellow, with a little on it.
    cin = smooth(.28, .62, s['cinderlands'] + 0.12 * n2)
    ash = np.clip(1.5 * smooth(.12, .55, lava['plume'] + 0.10 * n1), 0, 1.3)
    w['ashland'] = cin * (0.25 + ash) * 2.2 + 1.3 * smooth(.3, .7, lava['plume']) * (1 - cin)
    w['lavafield'] = lava['field'] * 6
    old = cin * (1 - smooth(.1, .5, lava['plume'])) * (1 - lava['field'])
    w['badlands'] = old * 1.7 * smooth(-.2, .5, hill + 1.2 * slope)
    w['scrub'] = w['scrub'] + old * 1.9 * smooth(-.1, .6, damp - 0.2 + 0.5 * n1)
    w['scree'] = w['scree'] + cin * smooth(.5, .8, slope) * smooth(90, 200, h) * 1.4
    w['stormrock'] = smooth(.35, .65, s['stormcrown'] + 0.08 * n2) * smooth(230, 340, h + 50 * n1) * 1.7
    wy = s['wyrmspine'] + 0.12 * n2
    green = smooth(.05, .6, 0.9 * damp + .55 * n1 - 0.25 * top)
    w['badlands'] = w['badlands'] + smooth(.35, .65, wy) * (2.5 - 1.7 * green)
    w['scrub'] = w['scrub'] + smooth(.35, .65, wy) * 2.0 * green * smooth(1, 5, warm)
    w['scree'] = w['scree'] + smooth(.35, .65, wy) * smooth(.75, 1.1, slope) * 1.3
    w['tundra'] = w['tundra'] + smooth(.35, .65, wy) * 2.0 * green * (1 - smooth(1, 5, warm))
    # The Riven: every plate has gone over to one of the four, and at the cracks nobody has won.
    r = smooth(.35, .62, s['riven'] + 0.12 * n2)
    inner = smooth(18, 60, element['edge'] + 18 * n2)
    for name, lo, hi in (('ashland', 0, .24), ('stormrock', .24, .5), ('steppe', .5, .76), ('marsh', .76, 1.01)):
        w[name] = w[name] + r * inner * 2.6 * ((element['dice'] >= lo) & (element['dice'] < hi))
    w['rift'] = r * (2.4 * (1 - inner) + 0.7)
    w['beach'] = bell(coast, -70, 34 + 16 * n1, 12) * bell(h, -99, 4.2, 1.4) * (1 - smooth(.3, .5, slope)) * 6 * (1 - 0.7 * s['palewaste']) * (1 - 0.6 * s['sallowfen'])
    w['seacliff'] = bell(coast, -40, 90 + 60 * n1, 40) * np.maximum(smooth(.45, .8, slope), 0.55 * s['skerrow'] * smooth(6, 20, h)) * 4 * plain
    stack = np.stack([np.maximum(w[b], 0) for b in BIOMES]).astype(np.float32) + 1e-6
    stack = np.stack([cv2.GaussianBlur(v, (0, 0), 1.3) for v in stack]) ** 1.4
    return stack / stack.sum(0)


def top_two(stack):
    a, b = np.argsort(-stack, 0, kind='stable')[:2]
    wa, wb = np.take_along_axis(stack, a[None], 0)[0], np.take_along_axis(stack, b[None], 0)[0]
    return a.astype(np.uint8), b.astype(np.uint8), np.round(wa / (wa + wb) * 255).astype(np.uint8)
