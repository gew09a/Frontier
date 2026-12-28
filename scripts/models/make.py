"""Makes the building kit: carves every part finely (forms.py), makes the light version of it, bakes the fine one onto the light one with
Blender's Cycles, finishes the page like a painting, and writes one compressed glTF.
   python3 scripts/models/make.py [page=2048: its breadth, it is two and a half times as high] [only=ashlar,slate: quickly, just these, for a look] [fine=1.0] [out=packages/client/src/render/env/kit/modelled/kit.glb]
Needs `pip install bpy scipy pillow`."""
import bpy, numpy as np, sys, json, time, struct, io, os
from scipy import ndimage as nd
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import forms as f
F = np.float32; arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); PAGE = int(arg.get('page', 2048)); TALL = PAGE * 5 // 2; FINE = float(arg.get('fine', 1)); OUT = arg.get('out', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../packages/client/src/render/env/kit/modelled/kit.glb')); LOOK = arg.get('look', '/tmp/w-logs/models')
t0 = time.time(); say = lambda *a: print(f'{time.time() - t0:7.1f}', *a, flush=True)

parts = []
def part(name, size, shape, paint, lo, cell=0.007, faces='YZyz', caps='Xx', dens=1.0, hard=True, ao=1.0, seed=0, gloss=0.1):
    parts.append(dict(name=name, size=np.array(size, F), shape=shape, paint=paint, lo=lo, cell=cell / FINE, faces=faces, caps=caps, dens=dens, hard=hard, ao=ao, seed=seed))
W = lambda **k: (lambda q, b, s: f.wood(q, b, s, **k)); PW = lambda **k: (lambda q, p, n, cv, m, s: f.paint_wood(q, p, n, cv, m, s, **k)); dark = PW(base='#66513f', grey='#8d8172', dark='#33271e')
for i in range(2): part(f'beam_{i}', (3.0, .28, .28), W(edge=.02, adze=.012, chips=1.3, crook=.016, deep=1.3), dark, (6, 1, 1), .0075, seed=11 + i)
part('brace_0', (1.6, .2, .2), W(edge=.016, adze=.009, chips=1.4, crook=.008, deep=1.1), dark, (6, 1, 1), .006, seed=21)
for i in range(3): part(f'plank_{i}', (2.0, .26, .055), W(edge=.007, chips=1.5, crook=.006), PW(base=['#7b614a', '#6f5a47', '#84694d'][i]), (1, 1, 1), .006, seed=31 + i)
for i in range(2): part(f'post_{i}', (1.2, .14, .14), W(edge=.012, adze=.006, chips=1.6, crook=.006), dark, (1, 1, 1), .005, seed=27 + i)
part('rail_0', (2.4, .13, .09), W(edge=.012, adze=.012, chips=1.2, crook=.03, deep=1.4), PW(base='#75614c', grey='#9b9283'), (5, 1, 1), .006, seed=41)
def log(q, b, s):
    a = np.arctan2(q[:, 1], q[:, 2]); k = np.maximum(np.abs(q[:, 1]) / b[1], np.abs(q[:, 2]) / b[2]); p, m = f.wood(q, b, s, edge=.003, chips=0, crook=.01, deep=1.7); r = b[1] * k * (1 + .05 * f.noise(np.stack([q[:, 0] * 2, np.sin(a), np.cos(a)], 1), s)); p2 = np.stack([p[:, 0], np.sin(a) * r, np.cos(a) * r], 1); side = ~m['ends']; p2[side, 1:] += (np.stack([np.sin(a), np.cos(a)], 1) * (.004 * m['fine'] - .010 * m['split'] + .006 * m['wide'])[:, None])[side]; return p2.astype(F), m
part('log_0', (1.1, .22, .22), log, PW(base='#5f4d3c', grey='#7f7565'), (2, 2, 2), .006, hard='round', seed=51)
for i, s in enumerate([(.62, .34, .36), (.50, .30, .34), (.42, .35, .34), (.36, .26, .32), (.30, .29, .30), (.70, .27, .34), (.46, .24, .32)]): part(f'stone_{i}', s, f.stone, f.paint_stone, (2, 2, 1), .0055, faces='YZ', hard=False, dens=1.0, seed=61 + i)
part('slab_0', (1.2, .17, .52), lambda q, b, s: f.stone(q, b, s, cuts=44, r0=.35), f.paint_stone, (3, 1, 2), .007, faces='YZyz', hard=False, dens=.8, seed=71)
for i in range(6): part(f'shingle_{i}', (.62, .05, [.36, .32, .40, .34, .30, .38][i]), f.shingle, f.paint_shingle, (1, 1, 3), .005, faces='zYZ', caps='X', seed=81 + i)
for i in range(4): part(f'sheaf_{i}', (.95, .17, [.62, .70, .56, .66][i]), f.sheaf, f.paint_sheaf, (2, 1, 3), .005, faces='zYZ', caps='X', hard=False, seed=91 + i)
part('staves_0', (.95, .05, .76), f.staves, f.paint_staves, (4, 1, 4), .005, faces='Y', caps='Xx', seed=101, dens=1.05, hard=False)
part('lid_0', (.56, .03, .56), f.lid, PW(base='#7d5f42', grey='#8d7d68'), (2, 1, 2), .005, faces='Y', caps='', seed=102, dens=1.0)
part('iron_0', (1.0, .012, .06), f.strip, lambda q, p, n, cv, m, s: f.paint_iron(q, p, s, cv), (2, 1, 1), .0035, faces='zYZ', caps='', seed=111, dens=1.9)
part('rope_0', (1.0, .036, .036), f.rope, f.paint_rope, (3, 1, 1), .004, caps='', seed=112, dens=1.6, hard=False)
part('sack_0', (.80, .36, .50), f.sack, f.paint_sack, (3, 2, 3), .007, seed=113, dens=.7, hard=False)
part('cap_0', (.36, .22, .36), f.cap, lambda q, p, n, cv, m, s: f.paint_iron(q, p, s, cv), (2, 4, 2), .004, faces='YZyz', seed=114, dens=1.0, hard=True)
part('pane_0', (.62, .78, .02), f.pane, f.paint_pane, (1, 1, 1), .004, faces='Z', caps='', seed=115, dens=1.45)

AS = f.paint_ashlar; IR = lambda q, p, n, cv, m, s: f.paint_iron(q, p, s, cv)
for i, s in enumerate([(.80, .42, .34), (.62, .40, .34), (1.02, .44, .34), (.50, .38, .34)]): part(f'ashlar_{i}', s, f.ashlar, AS, (2, 1, 1), .0055, faces='YZy', caps='Xx', dens=.86, seed=121 + i)
for i in range(2): part(f'block_{i}', [(.62, .52, .50), (.52, .56, .46)][i], f.ashlar, AS, (2, 1, 1), .006, faces='YZyz', caps='Xx', dens=.66, seed=126 + i)
for i in range(4): part(f'slate_{i}', (.56, .03, [.34, .28, .40, .31][i]), f.slate, f.paint_slate, (1, 1, 2), .005, faces='zYZ', caps='X', dens=.92, seed=131 + i)
part('frieze_0', (2.0, .34, .16), f.frieze, f.paint_frieze, (4, 1, 1), .006, faces='YZy', caps='', seed=141, dens=.95)
part('fret_0', (1.6, .26, .06), lambda q, b, s: f.frieze(q, b, s, True), lambda *a: f.paint_frieze(*a, True), (4, 1, 1), .005, faces='YZy', caps='Xx', seed=142)
part('corbel_0', (.52, .50, .26), f.corbel, f.paint_corbel, (4, 1, 2), .006, faces='YZyz', caps='X', seed=143, dens=.8)
part('drum_0', (.60, .80, .80), f.drum, AS, (1, 3, 3), .008, caps='X', seed=144, hard='round', dens=.62)
part('founder_0', (.98, 2.70, .60), f.founder, f.paint_figure, (8, 16, 1), .008, faces='YZz', caps='', hard=False, seed=149, dens=.70)
part('arm_0', (.95, .24, .24), f.arm, f.paint_corbel, (12, 2, 2), .006, caps='X', hard=False, seed=150, dens=.7)
part('capital_0', (.52, .90, .90), f.capital, f.paint_corbel, (5, 2, 2), .008, caps='X', seed=145, hard=False, dens=.62)
part('stele_0', (.80, 1.50, .20), f.stele, f.paint_stele, (4, 3, 1), .007, faces='Z', caps='', seed=146, dens=.9)
part('steleback_0', (.80, 1.50, .20), f.stele, f.paint_stele, (4, 3, 1), .009, faces='Yyz', caps='Xx', seed=146, dens=.5)
part('pole_0', (2.4, .20, .20), f.pole, PW(base='#7b6853', grey='#97907f'), (2, 2, 2), .006, hard='round', seed=151, dens=.9)
for i in range(3): part(f'mat_{i}', (1.15, .09, [.86, .98, .76][i]), f.straw, f.paint_straw, (3, 1, 2), .005, faces='zYZ', caps='', hard=False, dens=.95, seed=161 + i)
part('wattle_0', (1.74, .84, .10), f.wattle, f.paint_wattle, (4, 2, 1), .006, faces='YZ', caps='', hard=False, dens=.72, seed=171)
part('plate_0', (.78, .78, .03), f.plate, IR, (2, 2, 1), .005, faces='YZy', caps='Xx', dens=.7, seed=172)
part('spike_0', (.90, .15, .15), f.spike, IR, (3, 1, 1), .005, caps='', seed=173, dens=.8)
for i in range(3): part(f'shinglerow_{i}', (2.1, .05, .62), f.tilerow, f.paint_tilerow, (7, 1, 1), .0055, faces='ZY', caps='', hard=False, dens=.90, seed=181 + i)
for i in range(3): part(f'slaterow_{i}', (2.1, .035, .56), lambda q, b, s: f.tilerow(q, b, s, 'slate'), lambda *a: f.paint_tilerow(*a, 'slate'), (7, 1, 1), .0055, faces='ZY', caps='', hard=False, dens=.90, seed=185 + i)
part('scalerow_0', (2.1, .06, .52), lambda q, b, s: f.tilerow(q, b, s, 'scale'), lambda *a: f.paint_tilerow(*a, 'scale'), (14, 1, 1), .0055, faces='ZY', caps='', hard=False, dens=.90, seed=189)
for i in range(2): part(f'turf_{i}', (1.10, .14, [.92, .80][i]), f.turf, f.paint_turf, (3, 1, 2), .006, faces='zYZ', caps='', hard=False, dens=.8, seed=191 + i)
part('seam_0', (1.70, .03, .66), f.seam, f.paint_seam, (2, 1, 4), .006, faces='zYZ', caps='X', dens=.7, seed=194)
for i, k in enumerate(('dragon', 'horse')): part(f'{k}_0', (1.5, .44, .16), (lambda k: lambda q, b, s: f.beast(q, b, s, k))(k), f.paint_beast, (16, 2, 1), .005, faces='YZyz', caps='Xx', hard=False, dens=.9, seed=196 + i)
part('tusk_0', (1.0, .16, .16), f.tusk, f.paint_tusk, (4, 2, 2), .005, caps='x', hard=False, dens=.8, seed=201)
part('bone_0', (.90, .15, .15), f.bone, f.paint_bone, (5, 1, 1), .005, hard=False, dens=.75, seed=202)
part('cane_0', (2.2, .12, .12), f.cane, f.paint_cane, (1, 2, 2), .006, hard='round', dens=.75, seed=203)
part('hide_0', (1.5, 1.2, .05), f.hide, f.paint_hide, (3, 3, 1), .007, faces='YZyz', caps='Xx', hard=False, dens=.62, seed=204)
for i in range(2): part(f'shard_{i}', (1.5, .42, .42), f.shard, f.paint_shard, (3, 2, 2), .007, caps='', dens=.62, seed=205 + i)
part('panel_0', (.80, .80, .05), f.panel, f.paint_panel, (1, 1, 1), .005, faces='YZyz', caps='Xx', dens=1.0, seed=211)
part('turned_0', (1.0, .13, .13), f.turned, PW(base='#7d5f45', grey='#8a7760'), (8, 2, 2), .004, faces='YZyz', caps='Xx', hard='round', dens=1.0, seed=212)
part('pot_0', (.50, .42, .42), f.pot, f.paint_pot, (7, 2, 2), .005, caps='X', hard='round', dens=.85, seed=213)
part('books_0', (.72, .30, .20), f.books, f.paint_books, (1, 1, 1), .0035, faces='YZ', caps='Xx', dens=1.5, seed=214)
part('cushion_0', (.56, .22, .50), f.cushion, f.paint_cushion, (3, 2, 3), .006, faces='YZyz', caps='Xx', hard=False, dens=.8, seed=215)
part('cloth_0', (1.3, .02, .90), f.blanket, f.paint_blanket, (6, 1, 5), .006, faces='zYZ', caps='Xx', hard=False, dens=.85, seed=216)
part('bowl_0', (.12, .34, .34), f.bowl, f.paint_bowl, (2, 3, 3), .004, caps='X', hard=False, dens=.9, seed=217)
if arg.get('only'): parts = [p for p in parts if p['name'].split('_')[0] in arg['only'].split(',')]

BAND = 9.6
# Sheets that go round, one under the other at the foot of the page: how high each is, and how closely it is painted, against its breadth.
SHEETS = [dict(name=n, high=h, k=k, shape=s, paint=p, seed=sd) for n, h, k, s, p, sd in (('plaster', 2.4, 1, f.plaster, f.paint_plaster, 201), ('masonry', 2.4, 1, f.masonry, f.paint_masonry, 202), ('rubble', 2.4, 1, f.rubblework, f.paint_masonry, 203), ('shingled', 2.76, .5, f.shingled, f.paint_shingled, 204), ('thatched', 2.4, .5, f.thatchwork, f.paint_thatchwork, 205), ('felt', 2.4, .6, f.feltwork, f.paint_feltwork, 206))]
band_h = 0
for S_ in reversed(SHEETS): S_['h'] = round(PAGE * S_['high'] / BAND * S_['k']); band_h += S_['h']; S_['y'] = TALL - band_h
# ── where everything lies on the page ───────────────────────────────────────────────
DIMS = dict(Y=2, Z=1, y=2, z=1)
def islands(P):
    L, H, D = P['size']; out = [('strip', L, sum(P['size'][DIMS[c]] for c in P['faces']))] if P['faces'] else []
    return out + [(c, D, H) for c in P['caps']]
def pack(k):
    pad = max(3, round(6 * PAGE / 2048)); rects = [(i, n, int(np.ceil(w * k * P['dens'])) + 2 * pad, int(np.ceil(h * k * P['dens'])) + 2 * pad) for i, P in enumerate(parts) for n, w, h in islands(P)]
    rects.sort(key=lambda r: (-r[3], -r[2])); sky = np.zeros(PAGE, int); out = {}
    for i, n, w, h in rects:
        if w > PAGE: return None
        top = nd.maximum_filter1d(sky, w, origin=-(w // 2) if w % 2 == 0 else -(w // 2))[:PAGE - w + 1] if w > 1 else sky; x = int(np.argmin(top)); y = int(sky[x:x + w].max())
        if y + h > TALL - band_h - 2 * pad: return None
        sky[x:x + w] = y + h; out[i, n] = (x + pad, y + pad, w - 2 * pad, h - 2 * pad)
    return out
k = (420 if not arg.get('only') else 900) * PAGE / 2048
while True:
    at = pack(k)
    if at: break
    k *= .985
say('pixels a metre', round(k), 'of', len(at), 'islands')

# ── a block of points, and which of them the light version keeps ───────────────────
# A timber that lies straight needs fewer bends than one that may be bowed.
STRAIGHT = {6: 3, 5: 5, 4: 4}; straight = lambda P: P['name'].split('_')[0] in ('beam', 'brace', 'rail', 'frieze', 'fret')
def lattice(P):
    n = [max(1, int(np.ceil(s / P['cell'] / l))) * l for s, l in zip(P['size'], P['lo'])]; ax = [np.linspace(-s / 2, s / 2, c + 1, dtype=F) for s, c in zip(P['size'], n)]; ids = {}; key = lambda i, j, k_: i + (n[0] + 1) * (j + (n[1] + 1) * k_)
    def grid(face, step):
        sx, sy, sz = step; X, Y, Z = (np.arange(0, c + 1, s) for c, s in zip(n, step))
        if face in 'YZyz':
            u = X; v = {'Y': Z, 'Z': Y[::-1], 'y': Z[::-1], 'z': Y}[face]; U, V = np.meshgrid(u, v, indexing='ij'); K = {'Y': lambda: key(U, n[1], V), 'Z': lambda: key(U, V, n[2]), 'y': lambda: key(U, 0, V), 'z': lambda: key(U, V, 0)}[face]()
            before = sum(P['size'][DIMS[c]] for c in P['faces'][:P['faces'].index(face)]); tot = sum(P['size'][DIMS[c]] for c in P['faces']); x, y, w, h = at[P['i'], 'strip']; own = P['size'][DIMS[face]]; cv = n[DIMS[face]]; q = V / cv
            if face in 'Zy': q = 1 - q
            uv = np.stack([x + U / n[0] * w, y + (before + q * own) / tot * h], -1)
        else:
            u = Z[::-1] if face == 'X' else Z; v = Y[::-1]; U, V = np.meshgrid(u, v, indexing='ij'); K = key(n[0] if face == 'X' else 0, V, U); x, y, w, h = at[P['i'], face]; q = U / n[2]; uv = np.stack([x + (1 - q if face == 'X' else q) * w, y + (1 - V / n[1]) * h], -1)
        c = lambda A: np.stack([A[:-1, :-1], A[:-1, 1:], A[1:, 1:], A[1:, :-1]], 2).reshape(-1, 4, *A.shape[2:]); return c(K), c(uv)
    def surface(step):
        g = [grid(c, step) for c in P['faces'] + P['caps']]; return np.concatenate([a for a, _ in g]), np.concatenate([b for _, b in g]), np.concatenate([np.full(len(a), i) for i, (a, _) in enumerate(g)])
    hi = surface((1, 1, 1)); keys = np.unique(hi[0]); q = np.stack([ax[0][keys % (n[0] + 1)], ax[1][keys // (n[0] + 1) % (n[1] + 1)], ax[2][keys // (n[0] + 1) // (n[1] + 1)]], 1)
    step = [c // l for c, l in zip(n, P['lo'])]; one = lambda s: (np.searchsorted(keys, s[0]), s[1], s[2]); plain = tuple([step[0] * STRAIGHT[P['lo'][0]], *step[1:]]) if straight(P) else None; return q, one(hi), one(surface(step)), one(surface(tuple(n))), one(surface(plain)) if plain else None

def normals(p, quads):
    a = np.cross(p[quads[:, 2]] - p[quads[:, 0]], p[quads[:, 3]] - p[quads[:, 1]]); out = np.zeros_like(p)
    for i in range(4):
        for c in range(3): out[:, c] += np.bincount(quads[:, i], a[:, c], len(p))
    return f.unit(out)
def curves(p, quads, n, cell):
    """How far every point stands out from those round it: over a finger's breadth, and over a hand's."""
    a = np.concatenate([quads[:, 0], quads[:, 1], quads[:, 2], quads[:, 3]]); b = np.roll(quads, -1, 1).T.reshape(-1); a, b = np.concatenate([a, b]), np.concatenate([b, a]); num = np.maximum(np.bincount(a, minlength=len(p)), 1); s = p.copy(); out = []; k1 = max(2, round((.007 / cell) ** 2 * 5)); k2 = k1 * 9
    for i in range(1, k2 + 1):
        s = np.stack([np.bincount(a, s[b, c], len(p)) for c in range(3)], 1).astype(F) / num[:, None]
        if i in (k1, k2): out.append(((p - s) * n).sum(1))
    return out

import contextlib
fineOf = []; base = 0; far = lambda i: np.array([(i % 8) * 6.0, (i // 8) * 6.0, 0], F)
for i, P in enumerate(parts):
    P['i'] = i; q, hi, lo, no, mid = lattice(P); p, m = P['shape'](q.copy(), P['size'] / 2, P['seed']); p = p.astype(F); n = normals(p, hi[0]); cv = curves(p, hi[0], n, P['cell']); c = np.clip(P['paint'](q, p, n, cv, m, P['seed']), 0.005, 1).astype(F)
    fineOf.append((p + far(i), hi[0].astype(np.int32), c)); base += len(p); P['lod'] = []
    for l in (lo, no, *([mid] if mid else [])):
        Q, uv, side = l; same = np.where(side < len(P['faces']), 0, side) if P['hard'] == 'round' else side if P['hard'] else np.zeros(len(Q), int); pos, nor, uvs, tri = [], [], [], []
        for s in np.unique(same):
            k_ = same == s; nn = normals(p, Q[k_]); base2 = sum(len(x) for x in pos); pos.append(p[Q[k_]].reshape(-1, 3)); nor.append(nn[Q[k_]].reshape(-1, 3)); uvs.append(uv[k_].reshape(-1, 2)); c4 = np.arange(k_.sum()) * 4 + base2; tri.append(np.concatenate([np.stack([c4, c4 + 1, c4 + 2], 1), np.stack([c4, c4 + 2, c4 + 3], 1)]))
        P['lod'].append((np.concatenate(pos), np.concatenate(nor), np.concatenate(uvs), np.concatenate(tri)))
say('carved', base, 'points')
# what goes round
for i, S_ in enumerate(SHEETS):
    HIGH = S_['high']; bc = .0105 / FINE; nx, ny = round((BAND + .4) / bc), round((HIGH + .1) / bc); X, Y = np.meshgrid(np.linspace(-.2, BAND + .2, nx + 1, dtype=F), np.linspace(-.05, HIGH + .05, ny + 1, dtype=F), indexing='ij'); q = np.stack([X.ravel(), Y.ravel(), 0 * X.ravel()], 1).astype(F); p, m = S_['shape'](q.copy(), BAND, S_['seed']); K = np.arange(len(q)).reshape(nx + 1, ny + 1); Q = np.stack([K[:-1, :-1], K[1:, :-1], K[1:, 1:], K[:-1, 1:]], 2).reshape(-1, 4); n = normals(p, Q); c = np.clip(S_['paint'](q, p, n, curves(p, Q, n, bc), m, S_['seed']), .005, 1).astype(F)
    S_['off'] = np.array([0, -8 - 6 * i, 0], F); fineOf.append((p.astype(F) + S_['off'], Q.astype(np.int32), c)); base += len(p)
say('and the sheets', base)

# ── Blender: the fine one onto the light one ────────────────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.threads_mode = 'AUTO'
def mesh(name, v, loops, n_each, uv=None, nor=None, col=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(F).ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops.astype(np.int32)); k_ = len(loops) // n_each; me.polygons.add(k_); me.polygons.foreach_set('loop_start', np.arange(k_, dtype=np.int32) * n_each); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(k_, bool))
    if uv is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', uv.astype(F).ravel())
    if col is not None: a = me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1), F)], 1).ravel())
    if nor is not None: me.normals_split_custom_set(nor.tolist())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
toUv = lambda px: np.stack([px[:, 0] / PAGE, 1 - px[:, 1] / TALL], 1)
lightOf = []
for i, P in enumerate(parts): a, b, c, t = P['lod'][0]; t = t.ravel(); lightOf.append((a[t] + far(i), b[t], toUv(c)[t]))
for S_ in SHEETS: H1 = S_['high']; quad = np.array([[0, 0], [BAND, 0], [BAND, H1], [0, 0], [BAND, H1], [0, H1]], F); lightOf.append((np.concatenate([quad, np.zeros((6, 1), F)], 1) + S_['off'], np.tile([0, 0, 1], (6, 1)).astype(F), toUv(np.stack([quad[:, 0] / BAND * PAGE, S_['y'] + S_['h'] - quad[:, 1] / H1 * S_['h']], 1))))
fine = bpy.data.materials.new('fine'); fine.use_nodes = True; N = fine.node_tree; N.nodes.clear(); at_ = N.nodes.new('ShaderNodeAttribute'); at_.attribute_name = 'paint'; em = N.nodes.new('ShaderNodeEmission'); o = N.nodes.new('ShaderNodeOutputMaterial'); N.links.new(at_.outputs['Color'], em.inputs[0]); N.links.new(em.outputs[0], o.inputs[0])
light = bpy.data.materials.new('light'); light.use_nodes = True; node = light.node_tree.nodes.new('ShaderNodeTexImage'); light.node_tree.nodes.active = node; world = bpy.data.worlds.new('w'); sc.world = world; world.light_settings.distance = .16
def bake(kind, samples):
    im = bpy.data.images.new(kind, PAGE, TALL, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); node.image = im; sc.cycles.samples = samples; sc.render.bake.use_selected_to_active = True; sc.render.bake.use_cage = True; sc.render.bake.cage_extrusion = .035; sc.render.bake.max_ray_distance = .11; sc.render.bake.margin = 0
    bpy.ops.object.bake(type=kind); a = np.empty(PAGE * TALL * 4, F); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(TALL, PAGE, 4)[::-1]
# Not all at once: the lot of them together would need more memory than there is.
paint, bump, ao = (np.zeros((TALL, PAGE, 4), F) for _ in range(3)); batch, size = [], 0
for i in range(len(fineOf) + 1):
    if batch and (i == len(fineOf) or size + len(fineOf[i][0]) > 700_000):
        at0, vs, qs = 0, [], []
        for j in batch: vs.append(fineOf[j][0]); qs.append(fineOf[j][1] + at0); at0 += len(fineOf[j][0])
        H = mesh('fine', np.concatenate(vs), np.concatenate(qs).ravel(), 4, col=np.concatenate([fineOf[j][2] for j in batch])); H.data.materials.append(fine); P3 = [np.concatenate([lightOf[j][c] for j in batch]) for c in range(3)]; Lw = mesh('light', P3[0], np.arange(len(P3[0])), 3, uv=P3[2], nor=P3[1]); Lw.data.materials.append(light); del vs, qs
        for o in (H, Lw): o.select_set(True)
        bpy.context.view_layer.objects.active = Lw
        for whole, kind, n in ((paint, 'EMIT', 4), (bump, 'NORMAL', 6), (ao, 'AO', int(arg.get('ao', 40)))): b = bake(kind, n); k_ = b[..., 3] > whole[..., 3]; whole[k_] = b[k_]; del b
        for o in (H, Lw): m_ = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m_)
        for j in batch: fineOf[j] = None
        say('baked', len(batch), 'of them'); batch, size = [], 0
    if i < len(fineOf): batch.append(i); size += len(fineOf[i][0])

# ── the page as a painting ──────────────────────────────────────────────────────────
mask = (paint[..., 3] > .5) & (paint[..., :3].sum(-1) > .001)
def spread(a, m):
    idx = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); return a[tuple(idx)]
col, nrm, occ = spread(paint[..., :3], mask), spread(bump[..., :3], mask), spread(ao[..., 0], mask); wrap = ('nearest', 'wrap')
def brush(a, r):
    """Kuwahara: every point takes the colour of the calmest of the four patches round it, and what was noise becomes strokes."""
    s = 2 * r + 1; mean = np.stack([nd.uniform_filter(a[..., c], s, mode=wrap) for c in range(3)], -1); sq = np.stack([nd.uniform_filter(a[..., c] ** 2, s, mode=wrap) for c in range(3)], -1); var = (sq - mean ** 2).sum(-1); best = None
    for dy in (-r, r):
        for dx in (-r, r):
            v = np.roll(var, (dy, dx), (0, 1)); m_ = np.roll(mean, (dy, dx), (0, 1))
            if best is None: best, out = v.copy(), m_.copy()
            else: k_ = v < best; best[k_] = v[k_]; out[k_] = m_[k_]
    return out
occ = nd.gaussian_filter(occ, .8); shade = .42 + .58 * np.clip(occ, 0, 1) ** 1.25; col = col * shade[..., None]; r = max(1, round(2 * PAGE / 2048))
# Cloth, skins and hewn stone are quiet: brush strokes as large as a hand would make a soldier's coat of them.
QUIET = {'sack': .62, 'cushion': .35, 'cloth': .35, 'hide': .45, 'founder': .4, 'arm': .4, 'block': .35, 'stone': .25, 'slab': .3, 'plate': .55}
still = np.zeros(col.shape[:2], F)
for P in parts:
    k_ = QUIET.get(P['name'].rsplit('_', 1)[0])
    if k_:
        for (i_, _), (x, y, w, h) in at.items():
            if i_ == P['i']: still[max(0, int(y) - 3):int(y + h) + 3, max(0, int(x) - 3):int(x + w) + 3] = k_
low = np.stack([nd.gaussian_filter(col[..., c], 11, mode=wrap) for c in range(3)], -1); col = col + (low - col) * still[..., None]; soft = brush(col, r); col = soft * .78 + col * .22; col = np.clip(col + .55 * (col - np.stack([nd.gaussian_filter(col[..., c], 2.2) for c in range(3)], -1)), .004, 1)
# Mortar on the sheets is shade, not ink: whole walls of it are looked at from afar, and there black lines are all one would see.
for S_ in SHEETS:
    if S_['name'] in ('masonry', 'rubble'):
        a_ = slice(S_['y'], S_['y'] + S_['h']); b_ = col[a_]; m_ = np.stack([nd.gaussian_filter(b_[..., c], 30, mode=('nearest', 'wrap')) for c in range(3)], -1); w_ = np.clip((m_.sum(-1) * .72 - b_.sum(-1)) / np.maximum(m_.sum(-1), 1e-4) / .5, 0, 1)[..., None]; col[a_] = b_ + (m_ * .60 - b_) * w_ * .62
nv = nrm * 2 - 1; nv[..., :2] = np.stack([nd.gaussian_filter(nv[..., c], .6) for c in range(2)], -1) * 1.15; nv[..., 2] = np.maximum(nv[..., 2], .25); nv = f.unit(nv)
page = (np.clip(col, 0, 1) * 255 + .5).astype(np.uint8); page2 = (np.clip(np.dstack([nv[..., 0] * .5 + .5, nv[..., 1] * .5 + .5, occ]), 0, 1) * 255 + .5).astype(np.uint8)
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
def mean_of(x, y, w, h): return [round(float(v), 4) for v in lin(col[y:y + h, x:x + w].reshape(-1, 3)).mean(0)]
webp = lambda a, q_: (lambda b: (Image.fromarray(a).save(b, 'WEBP', quality=q_, method=6), b.getvalue())[1])(io.BytesIO())
os.makedirs(LOOK, exist_ok=True); Image.fromarray(page).save(f'{LOOK}/page.png'); Image.fromarray(page2).save(f'{LOOK}/page-bump.png'); say('painted')

# ── one glTF: whole numbers instead of fractions, one page, the parts by name ───────
blob = bytearray(); views, accs, meshes, nodes = [], [], [], []
def view(b, target=None, stride=None):
    while len(blob) % 4: blob.append(0)
    v = dict(buffer=0, byteOffset=len(blob), byteLength=len(b)); blob.extend(b)
    if target: v['target'] = target
    if stride: v['byteStride'] = stride
    views.append(v); return len(views) - 1
def weld(a, n_, u, t):
    k_ = np.concatenate([np.round(a, 5), np.round(n_, 3), np.round(u, 2)], 1); _, first, inv = np.unique(k_, axis=0, return_index=True, return_inverse=True); return a[first], n_[first], u[first], inv.reshape(-1)[t]
ONE = 1.6
for i, P in enumerate(parts):
    for l, tag in enumerate(('', '.far', '.mid')[:len(P['lod'])]):
        a, n_, u, t = weld(*P['lod'][l]); ip = np.concatenate([np.round(np.clip(a / ONE, -1, 1) * 32767).astype('<i2'), np.zeros((len(a), 1), '<i2')], 1); inn = np.concatenate([np.round(n_ * 127).astype('i1'), np.zeros((len(a), 1), 'i1')], 1); iu = np.round(np.clip(u / np.array([PAGE, TALL]), 0, 1) * 65535).astype('<u2'); v0 = len(accs)
        accs += [dict(bufferView=view(ip.tobytes(), 34962, 8), componentType=5122, normalized=True, count=len(a), type='VEC3', min=ip[:, :3].min(0).tolist(), max=ip[:, :3].max(0).tolist()), dict(bufferView=view(inn.tobytes(), 34962, 4), componentType=5120, normalized=True, count=len(a), type='VEC3'), dict(bufferView=view(iu.tobytes(), 34962, 4), componentType=5123, normalized=True, count=len(a), type='VEC2'), dict(bufferView=view(t.astype('<u2').tobytes(), 34963), componentType=5123, count=t.size, type='SCALAR')]
        meshes.append(dict(name=P['name'] + tag, primitives=[dict(attributes=dict(POSITION=v0, NORMAL=v0 + 1, TEXCOORD_0=v0 + 2), indices=v0 + 3, material=0)])); nn = dict(name=P['name'] + tag, mesh=len(meshes) - 1, scale=[ONE] * 3)
        if l == 0: x, y, w, h = at[i, 'strip'] if (i, 'strip') in at else at[i, P['caps'][0]]; nn['extras'] = dict(size=[round(float(s), 3) for s in P['size']], mean=mean_of(x, y, w, h)); print(f"   {P['name']:10s} {t.size // 3:4d} tris, far {P['lod'][1][3].size // 3}")
        nodes.append(nn)
c1, c2 = webp(page, 84), webp(page2, 80); images = [dict(bufferView=view(c1), mimeType='image/webp', name='paint'), dict(bufferView=view(c2), mimeType='image/webp', name='bump')]
tex = lambda s: dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=s)))
g = dict(asset=dict(version='2.0', generator='frontier scripts/models/make.py'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=list(range(len(nodes))), extras=dict(sheets={S_['name']: dict(long=BAND, high=S_['high'], v0=S_['y'] / TALL, v1=(S_['y'] + S_['h']) / TALL, mean=mean_of(0, S_['y'], PAGE, S_['h'])) for S_ in SHEETS}))], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], images=images, textures=[tex(0), tex(1)], materials=[dict(name='kit', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.95), normalTexture=dict(index=1))])
while len(blob) % 4: blob.append(0)
g['buffers'] = [dict(byteLength=len(blob))]; j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(os.path.dirname(OUT), exist_ok=True); open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
say('written', os.path.getsize(OUT) // 1024, 'KB: paint', len(c1) // 1024, 'bumps', len(c2) // 1024, 'shapes', (len(blob) - len(c1) - len(c2)) // 1024)
