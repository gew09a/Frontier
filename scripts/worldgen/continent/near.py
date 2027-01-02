"""The zones round the Saltmouth Coast, each cut out of the continent as salt.py cuts out the coast: 8.5 km at 10 m, worn on, with metres to the border and to the sea.
python3 near.py [zone ...]   Works on the continent's own files (draw.py, zones.py), which stand in CONTINENT_WORK. Writes near/<zone>.npz.
A zone has a grid of its own: `at` is where its nought lies on the map of the coast, metres; always whole fields of 320, so that the fine unrest of the ground is the same on both sides."""
import ctypes as C, os, sys
import numpy as np
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__))
ZONES = dict(eastwood=('Eastwood Vale', (4800, 0)), moors=('Western Moors', (3520, -4800)), westcape=('Western Cape', (-5120, -4800)), southcape=('Southwest Cape', (1280, 4800)), forest=('Giant Forest', (6400, 3200)))
# The game's square ends 8192 m east of the coast's middle, and this zone goes on for another kilometre: there a ridge shuts it, which the continent has not. East of this line, give or take its unrest, the land is somebody else's.
ENDS = dict(forest=7820)
SC, CX, CY, CELL, N = 32768., .3135, .533, 10., 851
COAST = 7                                                     # the number of the Saltmouth Coast in zones.py


def cut(zone):
    import cont, draw as M
    from cont import L
    name, at = ZONES[zone]
    who = np.load('who.npy')
    names = [z[0] for z in eval([q for q in open('zones.py').read().split('\n') if q.startswith('Z=[')][0][2:])]
    me = names.index(name)
    g = (np.arange(N) - (N - 1) / 2) * CELL
    X, Z = np.meshgrid(g + at[0], g + at[1])
    U, V = X / SC + CX, Z / SC + CY
    # The same unrest as salt.py has, taken from the map and not from the window: pushed about by noise that knows where it is.
    from native_noise import wave
    W = lambda s, m, o=4: wave(X, Z, s, m, o)
    smp = lambda a, u=U, v=V: nd.map_coordinates(a.astype(np.float32), [v * 1024 - .5, u * 1024 - .5], order=1, mode='nearest')
    du, dv = .0042 * W(5, 950), .0042 * W(6, 950)
    H, land = smp(nd.gaussian_filter(M.h, .8), U + du, V + dv), smp(M.land, U + du + .0011 * W(7, 210), V + dv + .0011 * W(8, 210))
    sea = land < 0
    share = lambda m: smp(nd.gaussian_filter(m.astype(np.float32), 2.2), U + du, V + dv)
    mine, others, coast = share(who == me), share((who >= 0) & (who != me)), share(who == COAST)
    if zone in ENDS:
        gone = X + 170 * W(51, 900) + 60 * W(52, 260) > ENDS[zone]; mine, others = np.where(gone, 0, mine), np.where(gone, mine + others, others)
    m0 = (mine > others) & (mine + others > .03)
    far = lambda m: nd.distance_transform_edt(m) * CELL
    inside = far(m0) - far(~m0)
    edge = (nd.binary_dilation(m0) & ~m0) & (others > .12) & (nd.gaussian_filter((~sea).astype(np.float32), 2) > .05)
    wall = far(~edge) if edge.any() else np.full(X.shape, 1e4)
    rough = np.clip(.75 + .45 * W(23, 610), .35, 1.4)
    crest = np.exp(-(wall / (250 * rough + 120)) ** 2) * (.6 + .4 * rough)
    acc = smp(np.log(np.maximum(np.where(M.sea, 0, M.acc), 1)))
    vale = np.exp(-np.maximum(9.6 - acc, 0) / .9)
    up = .012 + .075 * np.clip(H / 300, 0, 1) ** 1.2 + .52 * crest * (1 - .96 * np.clip(vale, 0, 1) ** .5)
    f = lambda a: np.ascontiguousarray(a.astype(np.float32))
    h = f(nd.gaussian_filter(np.where(sea, 0, np.maximum(H, .8)), 2) + np.where(sea, 0, W(9, 330) * 3 + .5)); h[sea] = 0; h = np.maximum(h, 0)
    soft = f(.42 + 1.15 * np.clip(crest * 1.5 - .25, 0, 1))
    L.erode(N, N, h, np.ascontiguousarray(sea.astype(np.uint8)), np.ones((N, N), np.float32), f(up * 8), f(np.exp(.5 * W(11, 530)) * (1 + 3 * vale) * .03), CELL, 1., 46, .45, .03, .6, soft.ctypes.data)
    h = np.where(sea, 0, h).astype(np.float32)
    os.makedirs(os.path.join(HERE, 'near'), exist_ok=True)
    # Heights to half a metre; what is smooth, every twenty metres (nearzone.zone makes them whole again).
    small = lambda a, s=1: np.round(a[::2, ::2] / s).clip(-32000, 32000).astype(np.int16)
    np.savez_compressed(os.path.join(HERE, 'near', zone + '.npz'), h=np.round(h * 2).astype(np.int16), land=small(land * SC), d_in=small(inside), wall=small(wall), coast=np.round(255 * np.clip(coast / np.maximum(mine + others, .03), 0, 1)).astype(np.uint8)[::2, ::2], at=at, X0=g[0], CELL=CELL)
    q = h[m0 & ~sea]
    low = np.argsort(np.where(edge & (nd.maximum_filter(sea, 60) == 0), h, 1e9).ravel())[:1]
    print(zone, 'km2', round(q.size * CELL ** 2 / 1e6, 1), 'heights', [int(np.percentile(q, p)) for p in (5, 25, 50, 75, 95, 100)], 'lowest of its border', [(int(g[i % N]), int(g[i // N]), int(h.ravel()[i])) for i in low])
    return h, sea, m0, edge


def picture(zone, h, sea, m0, edge):
    from PIL import Image, ImageDraw
    gy, gx = np.gradient(nd.gaussian_filter(h, 1), CELL)
    a = np.clip(h / 600, 0, 1)[..., None]
    im = ((1 - a) * np.array([96, 128, 74]) + a * np.array([214, 206, 196])) * np.clip(.8 - .9 * (gx + gy), .3, 1.5)[..., None]
    im[sea] = (52, 80, 120); im[edge] = (255, 90, 30)
    im = Image.fromarray(im.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for k in range(-4000, 4001, 1000):
        p = (k + 4250) / 10
        d.line((p, 0, p, 851), fill=(0, 0, 0)); d.line((0, p, 851, p), fill=(0, 0, 0)); d.text((p + 2, 1), str(k)); d.text((1, p + 1), str(k))
        for q in range(-4000, 4001, 1000):
            d.text((p + 3, (q + 4250) / 10 + 12), str(int(h[int((q + 4250) / 10), int(p)])), fill=(255, 255, 140))
    return im


if __name__ == '__main__':
    sys.path[:0] = [HERE, os.path.dirname(HERE)]
    os.chdir(os.environ.get('CONTINENT_WORK', '/tmp/w-logs/cont'))
    from PIL import Image
    ims = [picture(z, *cut(z)) for z in (sys.argv[1:] or ZONES)]
    out = Image.new('RGB', (851 * min(2, len(ims)), 851 * ((len(ims) + 1) // 2)))
    for i, im in enumerate(ims):
        out.paste(im, (851 * (i % 2), 851 * (i // 2)))
    out.save(os.environ.get('NEAR_PICTURE', '/tmp/w-logs/away/near/raw.jpg'), quality=85)
