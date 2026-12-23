"""The pictures a geographer would ask for, into $WORLDGEN_PICTURES (/tmp/w-logs/worldgen)."""
import os

import cv2
import numpy as np

import countries as C
import places as P
from pictures import field, relief, shade, tint
from relief import HALF, resize

OUT = os.environ.get('WORLDGEN_PICTURES', '/tmp/w-logs/worldgen')
COLOUR = dict(meadow=(110, 160, 80), downs=(150, 180, 100), broadleaf=(60, 120, 50), oldgrowth=(25, 85, 45), marsh=(95, 120, 85), mangrove=(50, 105, 80), beach=(235, 220, 165), seacliff=(150, 145, 130), heath=(150, 120, 130),
              alpine=(140, 185, 120), conifer=(45, 95, 70), taiga=(75, 115, 100), tundra=(165, 170, 145), glacier=(225, 240, 250), scree=(140, 135, 130), snowpeak=(250, 250, 255), steppe=(215, 190, 95), scrub=(185, 165, 105), savanna=(190, 180, 80),
              dunes=(240, 210, 130), mesa=(200, 125, 75), saltflat=(245, 240, 230), oasis=(80, 170, 90), jungle=(20, 120, 40), gloam=(60, 50, 80), blight=(105, 90, 95), ashland=(80, 75, 75), lavafield=(190, 60, 20), stormrock=(95, 105, 130), badlands=(175, 85, 65), rift=(120, 70, 130))


def colours(maps):
    pal = np.array([COLOUR[b] for b in C.BIOMES], np.float32)[:, ::-1]
    w = maps['biomeW'][..., None].astype(np.float32) / 255
    return pal[maps['biomeA']] * w + pal[maps['biomeB']] * (1 - w)


def world(g, w, p, k, size, box=(-5120, -5120, 5120, 5120), biomes=True, names=True, path='map.png'):
    """One picture of everything, or of a part."""
    h = p['h']
    n = h.shape[0]
    m = size / (box[2] - box[0])
    H2 = int(round((box[3] - box[1]) * m))
    px = (np.arange(size) + .5) / m + box[0]
    pz = (np.arange(H2) + .5) / m + box[1]
    mx, mz = np.meshgrid(((px + HALF) / 5).astype(np.float32), ((pz + HALF) / 5).astype(np.float32))
    hh = cv2.remap(h, mx, mz, cv2.INTER_CUBIC if m > .2 else cv2.INTER_AREA if False else cv2.INTER_LINEAR)
    im = cv2.remap(colours(k['maps']), mx / 2, mz / 2, cv2.INTER_LINEAR) if biomes else tint(hh)
    im = im * (0.25 + 0.95 * shade(hh, 1 / m, exaggerate=1.5))[..., None]
    sea = hh < 0
    depth = np.clip(-hh / 45, 0, 1)[..., None]
    im = np.where(sea[..., None], np.array((165, 130, 70)) * (1 - depth) + np.array((95, 55, 25)) * depth, im)
    under = cv2.remap(w['under'], mx, mz, cv2.INTER_NEAREST)
    im[under > 0] = (170, 120, 60)
    hot = np.isin(under, [i + 1 for i, l in enumerate(w['lakes']) if l['kind'] == 'lava'])
    im[hot] = (30, 90, 250)
    pool, lv = cv2.remap(w['pool'], mx, mz, cv2.INTER_NEAREST), np.array([-99.0] + [l['level'] for l in w['lakes']], np.float32)
    im[(hh < lv[pool]) & (pool > 0)] = (120, 105, 60)
    im = np.clip(im, 0, 255).astype(np.uint8)
    q = lambda l: np.stack([(l['x'] - box[0]) * m * 8, (l['z'] - box[1]) * m * 8], 1).astype(np.int32)
    for r in w['rivers']:
        pts = q(r)
        for i in range(len(pts) - 1):
            cv2.line(im, tuple(map(int, pts[i])), tuple(map(int, pts[i + 1])), (30, 80, 240) if r['kind'] == 'lava' else (190, 130, 60), max(1, int(round(r['half'][i] * 2 * m))), cv2.LINE_AA, 3)
    for l in p['roads']:
        cv2.polylines(im, [q(l)], False, (60, 90, 130) if not l['paved'] else (40, 60, 90), max(1, int(round(l['half'][0] * 2 * m))), cv2.LINE_AA, 3)
    if names:
        look = dict(capital=(9, (0, 0, 220)), town=(6, (0, 0, 220)), village=(4, (30, 30, 240)), dungeon=(4, (200, 0, 160)), gate=(5, (0, 200, 255)), camp=(2, (0, 140, 255)), ruin=(2, (90, 90, 90)), landmark=(3, (255, 255, 255)), founding=(3, (0, 230, 0)), waystone=(1, (255, 255, 0)), bridge=(2, (0, 0, 0)), harbour=(3, (255, 120, 0)))
        for s in p['sites']:
            c = int((s['x'] - box[0]) * m), int((s['z'] - box[1]) * m)
            if not (0 <= c[0] < size and 0 <= c[1] < H2):
                continue
            r, col = look[s['kind']]
            cv2.circle(im, c, r, (0, 0, 0), -1, cv2.LINE_AA)
            cv2.circle(im, c, max(1, r - 1), col, -1, cv2.LINE_AA)
            if s.get('name') and (s['kind'] in ('capital', 'town') or (m > .25 and s['kind'] not in ('camp',))):
                cv2.putText(im, s['name'], (c[0] + r + 2, c[1] + 4), cv2.FONT_HERSHEY_SIMPLEX, .42, (0, 0, 0), 3, cv2.LINE_AA)
                cv2.putText(im, s['name'], (c[0] + r + 2, c[1] + 4), cv2.FONT_HERSHEY_SIMPLEX, .42, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(os.path.join(OUT, path), im)
    return im


def all(g, w, p, k):
    world(g, w, p, k, 1600, path='map.png')
    lab = p['region']
    rng = np.random.default_rng(4)
    pal = np.r_[[[60, 40, 20]], rng.integers(70, 240, (len(P.REGIONS), 3))].astype(np.uint8)
    im = (pal[lab] * (0.4 + 0.7 * shade(p['h'][::2, ::2], 10))[..., None]).clip(0, 255).astype(np.uint8)
    for i, r in enumerate(P.REGIONS):
        z, x = np.nonzero(lab == i + 1)
        cv2.putText(im, f'{r} {len(x) * 1e-4:.1f}', (int(x.mean()) - 40, int(z.mean())), cv2.FONT_HERSHEY_SIMPLEX, .42, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(os.path.join(OUT, 'regions.png'), im)
    field(k['wet'], os.path.join(OUT, 'wet.png'), 700, 0, 1)
    field(k['warm'], os.path.join(OUT, 'warm.png'), 700, -20, 28, cv2.COLORMAP_INFERNO)
