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
        # Stretched so that a third is ordinary ground and everything above a half is a hollow one gets wet feet in.
        self.damp = np.clip(blur(smooth(5.5, 11.5, idx), 18, cell) / 0.45, 0, 1) ** 0.7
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


# From the ice to the warm sea: z, and degrees at the height of the sea.
LATITUDE, DEGREES = [-5120, -4000, -3000, -2200, -1400, 0, 1500, 3000, 4800], [-10, -5.5, -0.5, 3.5, 7.5, 12.5, 16.5, 20.5, 24]
WET = dict(hollowdown=.5, sallowfen=.9, elderwood=.84, skerrow=.6, dawnreach=.54, highmarch=.56, amberveldt=.27, jadewater=.9, sunscar=.04, frostmere=.55, gloamwood=.64, palewaste=.45, cinderlands=.12, stormcrown=.5, wyrmspine=.2, riven=.32)


def climate(lie, soft, rain):
    """Wetness 0..1 and warmth in degrees: where the wind brings rain, how the ground drains, how high it lies and which way it looks."""
    wide = {r: blur(soft[r], 170, 10) for r in REGIONS}
    wide_wet = sum(WET[r] * wide[r] for r in REGIONS)
    wet = wide_wet * (0.80 + 0.34 * smooth(0.2, 1.5, rain))
    wet = wet + 0.16 * (lie.damp - 0.35) + 0.07 * lie.shade * (wet > 0.15) - 0.07 * lie.top * smooth(.15, .4, wet) + 0.20 * lie.river * smooth(.12, .4, wide_wet) + 0.065 * lie.noise(210, 480)
    warm = np.interp(lie.zs + 160 * lie.noise(212, 900), LATITUDE, DEGREES).astype(np.float32) - 0.029 * np.maximum(lie.h, 0) - 1.6 * lie.shade + 0.9 * lie.noise(211, 700) + 9 * wide['cinderlands'] + 3 * wide['sunscar'] - 2.5 * wide['palewaste'] + 3.4 * wide['skerrow'] * np.exp(-np.maximum(lie.coast, 0) / 900)
    return np.clip(wet, 0, 1).astype(np.float32), warm.astype(np.float32)


def biomes(lie, s, wet, warm, d_water, lava, rocky, pan, element):
    """Shares of everything that grows. First what the climate alone would have, then what the strange countries put in its place."""
    h, slope, coast, top, damp, shade = lie.h, lie.slope, lie.coast, lie.top, lie.damp, lie.shade
    n1, n2, n3 = lie.noise(220, 300), lie.noise(221, 190), lie.noise(222, 520)
    dry_land = smooth(.05, .35, s['amberveldt'] + s['sunscar'] + s['wyrmspine'] + 0.5 * s['cinderlands'])
    strange = np.clip(s['gloamwood'] + s['cinderlands'] + s['wyrmspine'] + s['riven'] + 0.6 * s['stormcrown'], 0, 1)
    plain = 1 - 0.95 * smooth(0.3, 0.72, strange + 0.10 * n2)
    w = {}
    mild = smooth(4.5, 8.5, warm)
    flat = 1 - smooth(.22, .5, slope)
    hill = 0.5 * top + 0.35 * n1
    # Mild and wet: open in the valleys and by the rivers, woods on the shaded slopes, heath on the tops.
    open_ = plain * mild * bell(wet, .36, .74, .06) * (1 - smooth(18, 22, warm))
    w['meadow'] = open_ * flat * (0.75 + 0.6 * lie.river + 0.35 * damp - 0.55 * n1) * (1 - 0.75 * s['hollowdown'] * (1 - damp)) * (1 - 0.95 * dry_land) * (1 + 0.9 * s['hollowdown'] * smooth(.25, .6, damp))
    w['downs'] = plain * mild * bell(wet, .32, .66, .06) * (1.35 * s['hollowdown'] + 0.45 * s['dawnreach'] * smooth(-.2, .5, top)) * (0.8 + 0.4 * top)
    w['broadleaf'] = plain * mild * bell(wet, .42, .82, .06) * (0.45 + 1.15 * smooth(-.2, .7, shade + 1.0 * n1 - 0.4 * top)) * (1 - smooth(17, 21, warm)) * (0.7 + 0.6 * smooth(.05, .3, slope))
    w['oldgrowth'] = mild * smooth(.55, .72, wet) * smooth(.3, .62, s['elderwood'] + 0.10 * n2) * (3 - 1.2 * smooth(.3, 1.1, top)) * (1 - 0.8 * smooth(.25, .6, n1 - 0.4 * damp + 0.2))
    w['heath'] = plain * bell(warm, 2, 15, 2) * bell(wet, .28, .70, .07) * (0.12 + 0.85 * smooth(.15, 1.0, hill + 0.35 * smooth(50, 170, h)) + 0.6 * s['skerrow'] + 0.3 * s['hollowdown'] * smooth(.3, 1, top))
    w['marsh'] = plain * smooth(3, 6, warm) * (smooth(.62, .8, wet) * smooth(.3, .65, s['sallowfen']) * bell(h, -99, 9, 3) * 2.4 + smooth(.70, .92, wet) * smooth(.42, .7, damp) * flat * bell(n3, 0.02, 9, .15) * (1 - s['sallowfen']) * 1.3 + smooth(.35, .6, damp) * flat * bell(n3, 0.1, 9, .15) * (0.9 * s['frostmere'] + 1.4 * s['jadewater']))
    w['mangrove'] = smooth(.6, .8, wet) * smooth(13, 16, warm) * bell(coast, -40, 300, 80) * bell(h, -99, 3.4, 1.2) * (s['sallowfen'] + s['jadewater']) * (2.4 + 1.6 * n1)
    # In the fen mangroves stand in clumps before the open sea, with gaps the water comes in by, and not as a belt one never sees over.
    # (Only inside her own border: who makes a neighbour anew gets the same as before.)
    within = (lie.region == REGIONS.index('sallowfen') + 1).astype(np.float32)
    fen = smooth(.35, .65, s['sallowfen']) * within
    w['mangrove'] = w['mangrove'] * (1 - fen * (1 - smooth(.05, .35, 0.42 + 0.9 * n1 + 0.5 * n2 - np.maximum(coast, 0) / 330)))
    # High and cold.
    w['alpine'] = plain * bell(warm, 0.5, 9, 1.3) * smooth(.34, .48, wet) * smooth(95, 170, h) * (0.9 + 0.7 * n1 + 0.5 * flat) * (1 + 0.9 * s['highmarch'])
    w['conifer'] = plain * bell(warm, 1.5, 9.5, 1.4) * smooth(.36, .5, wet) * (0.85 + 0.5 * shade - 0.6 * n1 - 0.35 * np.maximum(top, 0)) * smooth(.02, .2, s['highmarch'] + s['frostmere'] + s['skerrow'] + s['stormcrown'] + s['gloamwood'] + 0.4 * s['elderwood'] + 0.5 * smooth(110, 200, h))
    w['taiga'] = plain * bell(warm, -6, 3.0, 1.2) * smooth(.34, .48, wet) * (1.0 + 0.35 * damp - 0.45 * np.maximum(top, 0) - 0.55 * n1)
    w['tundra'] = plain * bell(warm, -11, 0.5, 1.4) * (0.55 + 0.45 * np.maximum(top, 0) + 0.55 * n1)
    w['glacier'] = (plain * smooth(.32, .6, s['palewaste'] + 0.08 * n2) * 2.4 * (1 - smooth(.55, .95, slope)) * (1 - 0.8 * smooth(.5, .9, n1 - 0.02 * (coast - 60).clip(-20, 40))) + plain * smooth(260, 340, h) * smooth(.2, .7, -top) * (1 - smooth(-5, -3, warm)) * 1.6)
    snow = (1 - smooth(-4, -0.5, warm - 1.5 * n1)) * smooth(230, 330, h)
    w['snowpeak'] = snow * 2.2 * (1 - 0.7 * smooth(.95, 1.4, slope))
    w['scree'] = smooth(.62, .95, slope) * smooth(100, 220, h) * (1 - s['sunscar']) * 1.4 * plain
    # What stands out of the ice, and the snow that never packs down on its heights.
    w['tundra'] = w['tundra'] + plain * s['palewaste'] * 2.2 * smooth(.28, .5, slope + 0.10 * n1)
    w['snowpeak'] = w['snowpeak'] + plain * s['palewaste'] * 2.0 * smooth(128, 165, h + 26 * n1)
    # The Highmarch is grazed, and the wind does the rest: woods stand in the valleys, along the water and in the lee of a scarp; the backs are grass, heath and stone.
    grazed = smooth(.35, .65, s['highmarch'])
    lee = smooth(.42, .98, 0.9 * lie.river + 0.7 * damp + 0.55 * shade + 0.8 * n1 - 0.7 * top)
    for name, stays in (('broadleaf', 0.06), ('conifer', 0.10)):
        w[name] = w[name] * (1 - grazed * (1 - stays - (0.95 - stays) * lee))
    back = grazed * smooth(-.1, .6, top + 0.35 * n2)
    w['heath'] = w['heath'] * (1 + 0.7 * back)
    w['alpine'] = w['alpine'] + 0.75 * back * plain * smooth(45, 110, h) * flat * (0.8 + 0.5 * n1)
    w['meadow'] = w['meadow'] * (1 + 0.5 * grazed * (1 - lee))
    # Hollowdown is sheep country: trees stand by the water, in the bottoms and here and there as a hanger under an edge, and the backs are open grass.
    # Where chalk breaks off it is chalk, and not the rock of whatever grows there.
    sheep = smooth(.35, .65, s['hollowdown'])
    wood = smooth(.55, 1.0, 1.0 * lie.river + 0.75 * damp + 0.9 * n1 - 0.55 * top)
    w['broadleaf'] = w['broadleaf'] * (1 - sheep * (1 - 0.05 - 0.8 * wood))
    w['downs'] = w['downs'] * (1 + 0.7 * sheep * (1 - wood)) + sheep * plain * 2.6 * smooth(.55, .85, slope)
    # The rim over the fen is too high for reed and too wet for the woods of the climate: chalk again, grass before the old shore, and groves away from it.
    rim = within * plain * smooth(8, 12, h)
    wall = smooth(.01, .07, blur(smooth(.3, .55, slope), 55, lie.cell))
    w['broadleaf'] = w['broadleaf'] * (1 - rim) + 1.6 * rim * (1 - wall) * smooth(.10, .40, n1)
    w['downs'] = w['downs'] + rim * (0.6 + 2.6 * smooth(.3, .55, slope))
    w['heath'] = w['heath'] * (1 - 0.55 * sheep)
    # Before an edge and behind it lies grass, but for the woods along a river: an edge is there to be seen.
    beside = sheep * smooth(.02, .16, blur(smooth(.5, .85, slope), 42, lie.cell)) * (1 - smooth(.35, .75, lie.river))
    w['broadleaf'], w['meadow'], w['downs'] = w['broadleaf'] * (1 - 0.95 * beside), w['meadow'] * (1 - 0.7 * beside), w['downs'] + 0.8 * plain * beside
    # Dawnreach feeds the capital: her valley is ploughed and mown as far as one sees. Woods stand along the brooks, on shaded slopes, at the edge of the Elderwood and more of them towards the north.
    fed = smooth(.30, .60, s['dawnreach']) * (lie.region == REGIONS.index('dawnreach') + 1)
    grove = smooth(.22, .62, 0.55 * damp + 0.55 * shade + 1.0 * n1 + 0.35 * smooth(-900, -1900, lie.zs) + 0.5 * s['elderwood'] - 0.35 * np.maximum(top, 0))
    w['broadleaf'] = w['broadleaf'] * (1 - fed * (1 - 0.04 - 0.85 * grove))
    w['meadow'] = w['meadow'] + 0.55 * fed * plain * (1 - grove) * (1 - smooth(.5, .9, slope)) * (1 - 0.85 * smooth(-700, -1500, lie.zs))
    # Skerrow is a coast: heather, bog and bare rock. Woods stand where the wind does not get to, behind Gannet Haven, by the chapels and round the edge of the High Ling.
    coastal = (lie.region == REGIONS.index('skerrow') + 1).astype(np.float32)
    if coastal.any():
        far = lambda x, z: np.hypot(lie.xs - x, lie.zs - z)
        lee = smooth(.62, 1.05, 0.85 * damp + 0.55 * shade + 0.35 * lie.river + 0.8 * n1 - 0.8 * top) * smooth(70, 200, coast)
        haven = np.exp(-(far(-3320, -2520) / 170) ** 2) * smooth(.08, .25, slope)
        ling = np.exp(-((far(-4013, -3244) - 250) / 45) ** 2) * smooth(.05, .35, n1)
        chapels = np.max([np.exp(-((far(x, z) - 75) / 28) ** 2) for x, z in ((-3500, -3490), (-3505, -3265))], 0) * smooth(-.15, .15, n2)
        # What lies open to the sea by name stays open, and so do the ways one looks to the wreck of the Charlotte.
        clear = np.zeros_like(h)
        for line, wide in SEAWARD:
            clear = np.maximum(clear, 1 - smooth(0.85 * wide, 1.7 * wide, along(line, lie.xs, lie.zs) + min(wide, 50) * (0.9 * n1 + 0.7 * n2)))
        wood = np.clip(np.maximum.reduce([0.9 * lee, 0.9 * haven, 0.6 * ling, 0.85 * chapels]), 0, 1) * (1 - clear)
        for name in ('conifer', 'taiga', 'broadleaf'):
            w[name] = w[name] * (1 - coastal * (1 - wood))
        bare = coastal * (1 - wood)
        w['heath'] = w['heath'] + bare * (0.75 + 0.45 * n2) * (1 - 0.7 * smooth(.6, 1.0, slope)) * (1 - 0.6 * clear)
        w['tundra'] = w['tundra'] * (1 - 0.35 * bare) + bare * (0.85 * smooth(.25, 1.0, top + 0.35 * n1) * smooth(35, 110, h) + 0.7 * clear * smooth(6, 14, h))
        w['marsh'] = w['marsh'] + bare * 2.4 * flat * smooth(.30, .62, damp + 0.30 * n1) * smooth(8, 20, h) * (1 - clear)
        strand = bare * 2.2 * clear * (1 - smooth(6, 14, h))
    else:
        strand = 0
    # Warm and dry.
    w['steppe'] = plain * smooth(5, 9, warm) * bell(wet, .16, .40, .045) * (1.15 - 0.3 * n1) * (0.05 + 0.95 * dry_land)
    w['savanna'] = plain * smooth(8, 11, warm) * bell(wet, .24, .60, .05) * (0.95 + 0.8 * n1 + 0.9 * damp) * smooth(.02, .25, s['amberveldt'] + s['jadewater'] + s['sunscar'])
    w['scrub'] = plain * smooth(8, 12, warm) * bell(wet, .075, .24, .03) * (1.0 + 0.45 * np.maximum(top, 0) + 0.4 * n2)
    dry = plain * smooth(11, 15, warm) * (1 - smooth(.075, .13, wet))
    w['dunes'] = dry * (1 - rocky) * 1.5
    w['mesa'] = dry * np.maximum(rocky, smooth(.45, .7, slope)) * 1.5
    w['saltflat'] = smooth(.35, .75, pan) * 5
    w['oasis'] = smooth(12, 16, warm) * np.exp(-(d_water / (38 + 26 * np.clip(n1, -1, 1))) ** 2) * smooth(.35, .7, s['sunscar'] + 0.45 * s['amberveldt'] * smooth(1200, 1900, lie.zs)) * 4 * (1 - pan)
    w['jungle'] = plain * smooth(14.5, 17.5, warm) * smooth(.54, .70, wet) * 2 * smooth(.12, .5, s['jadewater'] + 0.08 * n2) * (1 - 0.75 * smooth(.45, .9, n1 + 0.5 * top))
    # Where something is wrong. The dark lies in the valleys and thins out on the heights; the wind carries the blight east.
    dark = s['gloamwood'] + 0.12 * n2 - 0.10 * top
    near = smooth(.04, .16, s['gloamwood'])
    w['gloam'] = smooth(.42, .72, dark) * 3 * (1 - 0.8 * smooth(.3, .75, n1 + 0.45 * top))
    west = np.roll(blur(s['gloamwood'], 90, 10), 26, axis=1)
    w['marsh'] = w['marsh'] + smooth(.42, .72, dark) * 4.6 * smooth(.40, .62, damp - 0.2 * n1) * (1 - smooth(.15, .32, slope))
    w['blight'] = (np.clip(near * bell(dark, .16, .55, .12) + 0.7 * smooth(.2, .6, west) * (1 - smooth(.5, .8, dark)), 0, 1) * 1.1 + smooth(.42, .72, dark) * 2.4 * smooth(.35, .8, n1 + 0.45 * top)) * (1 - s['skerrow'] * 0.5)
    # Fire country: ash where the wind lays it, black fields where lava ran, and between them old ground, red and yellow, with a little on it.
    cin = smooth(.28, .62, s['cinderlands'] + 0.12 * n2)
    ash = np.clip(1.5 * smooth(.12, .55, lava['plume'] + 0.10 * n1), 0, 1.3)
    w['ashland'] = cin * (0.15 + ash) * 1.9 + 1.3 * smooth(.3, .7, lava['plume']) * (1 - cin)
    w['lavafield'] = lava['field'] * 6
    old = cin * (1 - smooth(.1, .5, lava['plume'])) * (1 - lava['field'])
    w['badlands'] = old * 1.7 * smooth(-.2, .5, hill + 1.2 * slope)
    w['scrub'] = w['scrub'] + old * 1.9 * smooth(-.1, .6, damp - 0.2 + 0.5 * n1)
    w['scree'] = w['scree'] + cin * smooth(.5, .8, slope) * smooth(90, 200, h) * 1.4
    w['stormrock'] = smooth(.35, .65, s['stormcrown'] + 0.08 * n2) * smooth(200, 300, h + 50 * n1) * 1.7 * (1 - 0.8 * snow * (1 - smooth(.95, 1.4, slope)))
    wy = s['wyrmspine'] + 0.12 * n2
    green = smooth(.05, .6, 0.9 * damp + .55 * n1 - 0.25 * top)
    w['badlands'] = w['badlands'] + smooth(.35, .65, wy) * (2.5 - 1.7 * green)
    w['scrub'] = w['scrub'] + smooth(.35, .65, wy) * 2.0 * green * smooth(1, 5, warm)
    w['scree'] = w['scree'] + smooth(.35, .65, wy) * smooth(.75, 1.1, slope) * 1.3
    w['tundra'] = w['tundra'] + smooth(.35, .65, wy) * 2.0 * green * (1 - smooth(-8, -5, warm))
    w['steppe'] = w['steppe'] + smooth(.35, .65, wy) * 2.0 * green * smooth(-8, -5, warm) * (1 - smooth(1, 5, warm))
    # The Riven: every plate has gone over to one of the four, and at the cracks nobody has won.
    r = smooth(.35, .62, s['riven'] + 0.12 * n2)
    inner = smooth(18, 60, element['edge'] + 18 * n2)
    for name, lo, hi in (('ashland', 0, .24), ('stormrock', .24, .5), ('steppe', .5, .76), ('marsh', .76, 1.01)):
        mine = r * inner * 2.6 * ((element['dice'] >= lo) & (element['dice'] < hi))
        if name == 'marsh':
            # Water does not stay on a table: there it has left moor behind.
            wet_one = 1 - smooth(45, 85, h)
            w['heath'] = w['heath'] + mine * (1 - wet_one)
            mine = mine * wet_one
        w[name] = w[name] + mine
    w['rift'] = r * (2.4 * (1 - inner) + 0.7)
    w['beach'] = bell(coast, -70, 34 + 16 * n1, 12) * bell(h, -99, 4.2, 1.4) * (1 - smooth(.3, .5, slope)) * 6 * (1 - 0.7 * s['palewaste']) * (1 - 0.6 * s['sallowfen'])
    w['beach'] = w['beach'] + strand
    w['seacliff'] = bell(coast, -40, 90 + 60 * n1, 40) * np.maximum(smooth(.45, .8, slope), 0.55 * s['skerrow'] * smooth(6, 20, h)) * 4 * plain * (1 - 0.9 * sheep)
    stack = np.stack([np.maximum(w[b], 0) for b in BIOMES]).astype(np.float32) + 1e-6
    stack = np.stack([cv2.GaussianBlur(v, (0, 0), 1.3) for v in stack]) ** 1.4
    return stack / stack.sum(0)


# Skerrow's open strands (the Glass Sands, Wreckers' Beach, the Wrack Line, the Egg Ledges) and the three places from which one looks to the Charlotte: along which line, how wide.
SEAWARD = [([(-4115, -1935), (-4115, -1936)], 95), ([(-3701, -2962), (-3701, -2963)], 95), ([(-3770, -2669), (-3770, -2670)], 95), ([(-4000, -2400), (-4000, -2401)], 95),
           ([(-3618, -2646), (-4082, -2778)], 26), ([(-3605, -2891), (-4082, -2778)], 26), ([(-4210, -2950), (-4082, -2778)], 26)]


def along(line, xs, zs):
    """Metres to a line of points."""
    d = np.full(xs.shape, 1e9, np.float32)
    for (x0, z0), (x1, z1) in zip(line, line[1:]):
        t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0)))
    return d


def top_two(stack):
    a, b = np.argsort(-stack, 0, kind='stable')[:2]
    wa, wb = np.take_along_axis(stack, a[None], 0)[0], np.take_along_axis(stack, b[None], 0)[0]
    return a.astype(np.uint8), b.astype(np.uint8), np.round(wa / (wa + wb) * 255).astype(np.uint8)


# Open ground before what one is meant to look at: along which line, and how far to either side of it. What stands behind a wood nobody sees.
LOOKS = [
    # Up the Little Jade to Hest Falls, the shore of the Mirror, a glade before the towers north of the coast road.
    ([(612, 3172), (706, 3132), (795, 3066), (862, 2980), (894, 2930), (912, 2862), (918, 2812)], 37), ([(-128, 3570), (-150, 3440), (-118, 3320)], 34), ([(-330, 4130), (-390, 3990), (-420, 3850)], 46), ([(500, 3440), (380, 3500), (250, 3540)], 34),
    # The great lake from the road between Hearthmere and Elkford, and the Little Mere from the one to Pikestead.
    ([(-120, -2370), (-80, -2480), (-60, -2590)], 48), ([(-1200, -2640), (-1090, -2670), (-1010, -2700)], 40),
    # The Blind Water from above, the Unlit Tree by itself (from its track, and over the water from the western shore), the door of the Abbey.
    ([(-2590, -2560), (-2500, -2550), (-2420, -2560)], 52), ([(-1985, -2470), (-2020, -2580)], 62), ([(-2104, -2446), (-2076, -2506), (-2030, -2564)], 26), ([(-2196, -2596), (-2110, -2588), (-2030, -2580)], 42), ([(-2380, -2800), (-2310, -2890)], 44)]
# The same for a country that is finished: the last hundred metres of the way in, and round the middle. Jadewater's falls, the Sunken Courts, the Temple Yard.
LATE = [([(752, 3045), (790, 2998), (824, 2948), (858, 2892), (905, 2825)], 34), ([(868, 2862), (868, 2863)], 55), ([(400, 3440), (345, 3420), (290, 3400)], 32), ([(290, 3400), (290, 3401)], 58),
        ([(944, 3699), (888, 3722), (866, 3756), (870, 3790)], 32), ([(870, 3790), (870, 3791)], 58)]
OPEN = {'jungle': 'meadow', 'mangrove': 'beach', 'oldgrowth': 'meadow', 'broadleaf': 'meadow', 'conifer': 'heath', 'taiga': 'tundra', 'gloam': 'blight'}


# Sand and shingle where a place has its name from it: a line, how wide to both sides, and how closed (1 all sand, 0.5 banks of shingle with heath between).
STRANDS = {'skerrow': [([(-4150, -1985), (-4115, -1935), (-4070, -1890)], 62, 1.0), ([(-4075, -1960), (-4010, -1945), (-3950, -1925)], 34, 1.0), ([(-4135, -1900), (-4150, -1855)], 40, 1.0),
                       ([(-3705, -2968), (-3730, -2938), (-3752, -2918)], 40, 0.55), ([(-3752, -2672), (-3725, -2660), (-3690, -2648), (-3664, -2636)], 13, 1.0)]}


def strewn(maps, half, region, on):
    """Blown sand and old shingle over what has grown there; no height changes."""
    n = maps['biomeA'].shape[0]
    xs, zs = np.meshgrid(np.linspace(-half, half, n, dtype=np.float32), np.linspace(-half, half, n, dtype=np.float32))
    sand, k = BIOMES.index('beach'), np.zeros((n, n), np.float32)
    for line, wide, closed in STRANDS[on]:
        d = np.full((n, n), 1e9, np.float32)
        for (x0, z0), (x1, z1) in zip(line, line[1:]):
            t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
            d = np.minimum(d, np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0)))
        near = d < wide * 2
        rough = fbm(xs[near], zs[near], SEED + 247, 46, 2)
        k[near] = np.maximum(k[near], (1 - smooth(0.72, 1.35, d[near] / wide - 0.7 * rough)) * np.clip(closed + 2.2 * (1 - closed) * (fbm(xs[near], zs[near], SEED + 248, 21, 2) + 0.2), 0, 1))
    k *= region == on
    out, a, w = dict(maps), maps['biomeA'], maps['biomeW']
    most, some = (k > 0.5) & (a != sand), (k > 0.12) & (k <= 0.5) & (a != sand)
    out['biomeA'] = np.where(most, sand, a).astype(np.uint8)
    out['biomeB'] = np.where(most, a, np.where(some, sand, maps['biomeB'])).astype(np.uint8)
    out['biomeW'] = np.where(most, np.round(255 * k), np.where(some, np.round(255 * (1 - k)), w)).astype(np.uint8)
    return out


def opened(maps, half, looks=None):
    """The woods step back from those lines, with a ragged edge."""
    n = maps['biomeA'].shape[0]
    xs, zs = np.meshgrid(np.linspace(-half, half, n, dtype=np.float32), np.linspace(-half, half, n, dtype=np.float32))
    free = np.zeros((n, n), bool)
    for line, wide in LOOKS if looks is None else looks:
        d = np.full((n, n), 1e9, np.float32)
        for (x0, z0), (x1, z1) in zip(line, line[1:]):
            t = np.clip(((xs - x0) * (x1 - x0) + (zs - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
            d = np.minimum(d, np.hypot(xs - x0 - t * (x1 - x0), zs - z0 - t * (z1 - z0)))
        near = d < wide * 1.7
        free[near] |= d[near] < wide * (1 + 1.1 * fbm(xs[near], zs[near], SEED + 243, 70, 2))
    out = dict(maps)
    for q in ('biomeA', 'biomeB'):
        a = maps[q].copy()
        for wood, plain in OPEN.items():
            a[free & (maps[q] == BIOMES.index(wood))] = BIOMES.index(plain)
        out[q] = a
    return out
