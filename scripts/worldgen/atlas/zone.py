"""The map of the Saltmouth Coast, painted from what the game itself knows of the ground (ground.ts): relief, growth, every tree, fields, houses, sea.
Roads, rivers and names are not on it: the window draws them, so they are sharp from near and from afar.
    WORLD=frontline node --import tsx scripts/worldgen/atlas/ground.ts /tmp/atlas-ground && python3 scripts/worldgen/atlas/zone.py /tmp/atlas-ground"""
import json, os, sys
import cv2, numpy as np
from look import DEEP, HAZE, SHELF, SHOAL, blur, grain, mix, relief, rgb, soft

HERE, SRC = os.path.dirname(os.path.abspath(__file__)), sys.argv[1] if len(sys.argv) > 1 else '/tmp/atlas-ground'
G = json.load(open(f'{SRC}/ground.json')); N, S, X0, Z0 = G['n'], G['step'], G['x0'], G['z0']
rd = lambda f, t: np.fromfile(f'{SRC}/{f}', t).reshape(N, N)
px = lambda x, z: ((x - X0) / S, (z - Z0) / S)
f3 = lambda s: np.float32(rgb(s))
H, WET, GROW, BLEND, SHARE = rd('height.f32', np.float32), rd('wet.u8', np.uint8), rd('growth.u8', np.uint8), rd('blend.u8', np.uint8), rd('share.u8', np.uint8)
SEA = WET == 1
# The land that is made ends 4250 m out, in a square; whatever is shown has sunk into the haze before that.
END = 4230.; at = X0 + S * np.arange(N); rim = np.minimum(END - np.abs(at)[None], END - np.abs(at)[:, None]).astype(np.float32)

# ---- metres to the border of the zone, positive within (from the cut of the continent)
T = np.load(os.path.join(HERE, '..', 'continent', 'salt.npz')); C, O = float(T['CELL']), float(T['X0'])
k = ((X0 + S * np.arange(N) - O) / C).astype(np.float32)
IN = cv2.remap(blur(T['d_in'].astype(np.float32), 2), np.tile(k, (N, 1)), np.tile(k[:, None], (1, N)), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

# ---- what grows
WASH = dict(meadow='#83924f', broadleaf='#66793f', oldgrowth='#566b38', marsh='#67794f', beach='#cdbb8b', seacliff='#8f9164', heath='#858353', alpine='#80895a', conifer='#5d7049', scree='#8d877a', snowpeak='#a9a8a2', tundra='#8c8a68', steppe='#a39a5c', savanna='#a08c55')
PAL = np.array([rgb(WASH.get(n, '#77766a')) for n in G['biomes']], np.float32)
w = (SHARE.astype(np.float32) / 255)[..., None]
col = PAL[GROW] * w + PAL[BLEND] * (1 - w)
col = np.dstack([blur(col[..., i], 5) for i in range(3)])
# Broad drifts of drier and greener grass, so that no meadow is one flat colour.
drift, fine = grain(N, 260, 3), grain(N, 34, 4)
col *= (1 + .07 * drift + .035 * fine)[..., None]
col[..., 0] += 7 * drift; col[..., 2] -= 4 * drift

# ---- fields: each its own crop, hedges between them
crop, hedge = rd('crop.u8', np.uint8), rd('hedge.u8', np.uint8).astype(np.float32) / 8
dice = (crop // 5).astype(np.float32) / 40
tint = np.array([rgb(c) for c in ('#808060', '#8d9c55', '#b3a45c', '#c2ae66', '#94805a')], np.float32)[crop % 5] * (.92 + .16 * ((dice * 7.3) % 1))[..., None]
xx, yy = np.meshgrid(np.arange(N, dtype=np.float32), np.arange(N, dtype=np.float32)); a = np.floor(dice * 11) * .57
tint *= (1 + .035 * np.sin((xx * np.cos(a) + yy * np.sin(a)) * 1.9))[..., None]
del xx, yy, a
col = mix(col, tint, blur((crop > 0).astype(np.float32), .8) * .82)
col = mix(col, f3('#4f5f36'), np.where(crop > 0, soft(3.2, 1.2, hedge), 0) * .62)
del tint, dice

# ---- rock where it is steep, pale tops high up
gy, gx = np.gradient(blur(H, 1.6), S); slope = np.hypot(gx, gy)
col = mix(col, f3('#8d8679') * (1 + .08 * fine)[..., None], soft(.62, 1.05, blur(slope, 1.5) + .1 * fine) * .85)
col = mix(col, f3('#c9c7c1'), soft(330, 560, H + 60 * drift + 30 * fine) * soft(1.5, .7, slope) * .75)

# ---- every tree there is, as a crown
t = np.fromfile(f'{SRC}/trees.f32', np.float32).reshape(-1, 4); t = t[np.argsort(t[:, 1])]
crown, leaf = np.zeros((N, N), np.float32), np.zeros((N, N), np.uint8)
size = np.clip(t[:, 2] * np.where(t[:, 3] == 1, .2, .3), 1.9, 5.2) / S; dye = np.random.default_rng(5).integers(0, 4, len(t))
for (x, z, h, f), q, d in zip(t, size, dye):
    i, j = px(x, z)
    if not (4 < i < N - 5 and 4 < j < N - 5): continue
    at, r = (int(i * 8), int(j * 8)), int(q * 8) + 4
    cv2.circle(crown, at, r, float(h) * .55, -1, cv2.LINE_8, 3); cv2.circle(leaf, at, r, int(1 + d + (4 if f == 1 else 0)), -1, cv2.LINE_8, 3)
crown[SEA] = 0; leaf[SEA] = 0
wood = blur((leaf > 0).astype(np.float32), .7)
LEAF = np.array([rgb(c) for c in ('#000000', '#4c6233', '#566d38', '#44592f', '#61753d', '#3d5539', '#466040', '#354b34', '#4d6644')], np.float32)
# The floor of a wood is dark as well, or it falls apart into dots.
col = mix(col, f3('#465a35'), soft(.12, .5, blur((leaf > 0).astype(np.float32), 9)) * (1 - wood) * .7)
col = mix(col, LEAF[leaf], wood * (.42 + .46 * soft(.10, .42, blur((leaf > 0).astype(np.float32), 9))))

# ---- where people live: trodden ground, and houses as large as they are
yard = np.zeros((N, N), np.float32)
for x, z, q in G['places']:
    i, j = px(x, z); cv2.circle(yard, (int(i), int(j)), int(q / S), 1, -1)
yard = soft(.25, .8, blur(yard, 7) + .12 * fine)
col = mix(col, f3('#a08f66'), yard * .6 * (1 - wood))
roof = np.zeros((N, N), np.uint8)
ROOFS = {**dict.fromkeys(('hide_hut', 'vhar_hall', 'vhar_loft', 'vhar_row', 'vhar_great', 'byre', 'burrow_hut', 'host_pavilion', 'host_forge', 'vhar_seat', 'vhar_furnace'), 1), **dict.fromkeys(('old_tower', 'old_wall', 'old_gate'), 2), **dict.fromkeys(('field_palisade', 'war_tent', 'tent', 'free_shelter'), 3)}
for kind, x, z, yaw, hx, hz in (q for l in G['built'].values() for q in l):
    if kind not in ROOFS: continue
    c, s = np.cos(yaw), np.sin(yaw)
    p = np.array([px(x + c * a + s * b, z - s * a + c * b) for a, b in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))])
    cv2.fillPoly(roof, [(p * 16).astype(np.int32)], ROOFS[kind], cv2.LINE_8, 4)
col = np.where((roof > 0)[..., None], np.array([[0, 0, 0], rgb('#6d4d35'), rgb('#8f8c84'), rgb('#8a7350')], np.float32)[roof], col)

# ---- light over ground, crowns and roofs; shadows are cool, light is warm
lit = relief(H, S, 1.35) * .62 + relief(blur(H, 5), S, 1.5) * .38
near = relief(blur(H, .6) + blur(crown, .7) * .9 + (roof > 0) * 5, S, 1.1)
hollow = np.clip((blur(H, 24) - blur(H, 2)) / 42, -1, 1)
shade = (lit - 1) * 1.0 + (near - 1) * (.30 + .20 * wood) - .20 * hollow
# Mountains must not shout: the steeper it gets the less light and dark still grow.
shade = np.where(shade < 0, -.46 * np.tanh(-shade / .46), .34 * np.tanh(shade / .34))
col *= (1 + shade)[..., None]
col += np.clip(-shade, 0, 1)[..., None] * np.float32([-10, -2, 14]) + np.clip(shade, 0, 1)[..., None] * np.float32([10, 6, -8])

# A little quieter than the ground itself: signs and names have to stand on it.
def quiet(c, k=.82):
    grey = c.mean(-1, keepdims=True)
    c = np.maximum(grey + (c - grey) * k, 0)
    return c + 16 * np.exp(-((c - 62) / 46) ** 2)          # deep woods a little lighter: names lie on them too
col = quiet(col)

# ---- the unknown: haze over land, deep water over the sea, and no line between the two. Everything beyond the zone sinks into it, so a sheet has no edge
K, W2, H2 = 5., 16000, 8800                       # metres to a pixel of the sheet, and how much it shows: widescreen, three to two and a bit for wide windows
n0 = int(4200 * 2 / S); q0 = (N - n0) // 2; dry = (~SEA)[q0:q0 + n0, q0:q0 + n0].astype(np.uint8) * 255
small = cv2.resize(dry, (int(8400 / 50),) * 2, interpolation=cv2.INTER_AREA); pad = (int((W2 - 8400) / 100), int((H2 - 8400) / 100))
big = np.pad(small, ((pad[1],) * 2, (pad[0],) * 2), 'edge').astype(np.float32) / 255
VOID = mix(np.broadcast_to(np.float32(DEEP), big.shape + (3,)), np.float32(HAZE), blur(np.pad(big, 40, 'edge'), 11)[40:-40, 40:-40])
def unknown(x, z):
    """Its colour at points of the land."""
    return cv2.remap(VOID, ((x + W2 / 2) / 50 - .5).astype(np.float32), ((z + H2 / 2) / 50 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
at = (X0 + S * np.arange(N)).astype(np.float32); void = unknown(np.tile(at, (N, 1)), np.tile(at[:, None], (1, N)))

# ---- the sea: pale at the shore, deep further out, lines that follow it
D = cv2.distanceTransform(SEA.astype(np.uint8), cv2.DIST_L2, 5) * S
sw = blur(D, 3) + 26 * drift * soft(60, 400, D)
sea = mix(np.broadcast_to(np.float32(SHOAL), col.shape), np.float32(SHELF), soft(0, 210, sw))
for off, wide, k in ((34, 7, .30), (84, 7, .19), (150, 7, .11), (232, 8, .06)): sea += (np.exp(-((sw - off) / wide) ** 2) * k)[..., None] * np.float32([95, 110, 100])
sea = mix(sea, np.float32([226, 226, 206]), np.exp(-(D / 7) ** 2) * .55)
sea = mix(sea, np.float32(DEEP), soft(150, 1300, sw))
# To the nearest coast nobody has been to: near that one the sea is not charted either.
hidden = cv2.distanceTransform((SEA | (IN > -150) | (rim < 0)).astype(np.uint8), cv2.DIST_L2, 5) * S
known = soft(60, 1000, blur(np.minimum(hidden, 2000), 24) + 110 * grain(N, 120, 12)) * soft(20, 700, rim)
sea = mix(void, sea, known)
m = blur(SEA.astype(np.float32), .7)

# ---- beyond the border the land loses its colours, and then itself
ragged = np.minimum(IN, rim * 2.1 - 820) + (150 * grain(N, 90, 9) + 60 * grain(N, 26, 10)) * soft(0, 300, rim)
coast = cv2.distanceTransform((~SEA).astype(np.uint8), cv2.DIST_L2, 5) * S
col = mix(col, f3('#3b3a2c'), np.exp(-(coast / 8) ** 2) * (1 - m) * .55)
grey = col.mean(-1, keepdims=True); col = mix(col, grey * .93, .62 * soft(40, -260, ragged))
col = mix(col, void, soft(70, -740, ragged) ** .72)
col = np.clip(mix(col, sea, m), 0, 255)

# ---- the sheets: all of it, and four pieces of the zone twice as fine
OUT = os.path.join(HERE, '..', '..', '..', 'packages', 'client', 'src', 'ui', 'atlas', 'sheets'); os.makedirs(OUT, exist_ok=True)
def save(name, a, q):
    f = os.path.join(OUT, name)
    cv2.imwrite(f, np.clip(a, 0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
    print(name, a.shape[1], 'x', a.shape[0], round(os.path.getsize(f) / 1024), 'KB')
gx, gz = np.meshgrid(np.arange(int(W2 / K)) * K + K / 2 - W2 / 2, np.arange(int(H2 / K)) * K + K / 2 - H2 / 2)
sheet = unknown(gx, gz); half = cv2.remap(blur(col, .55), ((gx - X0) / S).astype(np.float32), ((gz - Z0) / S).astype(np.float32), cv2.INTER_LINEAR)
sheet = mix(sheet, half, ((np.abs(gx) < 4200) & (np.abs(gz) < 4200)).astype(np.float32))
# A breath of grain: without it still water and haze break into steps when the picture is packed.
sheet += (blur(np.random.default_rng(7).standard_normal(sheet.shape[:2]), .8) * 3.2)[..., None]
save('saltmouth.webp', sheet, 84)
# Where colour may lie that says whose ground it is: on the land of the zone, up into its mountains, ten metres to a pixel.
al = cv2.remap(soft(-190, 60, ragged) * (1 - m), ((np.arange(880) * 10. - 4395 - X0) / S).astype(np.float32)[None].repeat(880, 0), ((np.arange(880) * 10. - 4395 - Z0) / S).astype(np.float32)[:, None].repeat(880, 1), cv2.INTER_AREA) * 255
f = os.path.join(OUT, 'saltmouth-land.webp'); cv2.imwrite(f, np.dstack([np.full((880, 880, 3), 255, np.uint8), np.clip(al, 0, 255).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 60]); print('saltmouth-land.webp', round(os.path.getsize(f) / 1024), 'KB')
FINE = dict(x0=-3500, z0=-4100, w=1520, h=1640)    # pixels of one piece, as fine as the ground was asked
for r in (0, 1):
    for c in (0, 1):
        i, j = int((FINE['x0'] - X0) / S) + c * FINE['w'], int((FINE['z0'] - Z0) / S) + r * FINE['h']
        save(f'saltmouth-{r}{c}.webp', col[j:j + FINE['h'], i:i + FINE['w']], 70)
# Where the name of a kind of country can stand: in the thick of it, and once more where there is a second piece as large.
q, names = G['regions'], []; reg = np.fromfile(f'{SRC}/region.u8', np.uint8).reshape(q['n'], q['n']); at = X0 + q['step'] * np.arange(q['n']); inside = cv2.remap(IN, np.tile(((at - X0) / S).astype(np.float32), (q['n'], 1)), np.tile(((at - Z0) / S).astype(np.float32)[:, None], (1, q['n'])), cv2.INTER_LINEAR) > 0
taken = np.full(reg.shape, 1e9, np.float32); gj, gi = np.indices(reg.shape)
for x, z, r in G['places']: taken = np.minimum(taken, np.hypot((at[gi] - x) * .55, (at[gj] - z) * 1.25) - r)
for i, c in enumerate(G['countries']):
    most = blur((reg == i + 1) & inside, 6); room = np.minimum(cv2.distanceTransform((most > .5).astype(np.uint8), cv2.DIST_L2, 5) * q['step'], np.clip(taken, 0, 700))
    for _ in range(2):
        j, k = np.unravel_index(int(room.argmax()), room.shape)
        if room[j, k] < 170: break
        names.append(dict(id=c, x=int(at[k]), z=int(at[j]), room=int(room[j, k]))); room = np.where(np.hypot(gi - k, gj - j) * q['step'] < 2600, 0, room)
json.dump(dict(land=json.load(open(os.path.join(HERE, '..', '..', '..', 'packages', 'shared', 'assets', 'frontline', 'land.json')))['hash'], names=names), open(os.path.join(OUT, 'zone.json'), 'w')); print(names)
cv2.imwrite(f'{SRC}/sheet.jpg', np.clip(sheet, 0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
cv2.imwrite(f'{SRC}/fine.jpg', col[1900:2700, 1700:2900].astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
