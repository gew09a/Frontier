"""The human being under the clothes: MakeHuman's base mesh and targets (CC0), blended by numbers.

A person is a recipe: sex, age, muscle, weight, height, proportions, and single features of the face. What comes out is
the mesh in the pose it was modelled in (arms held away from the body), its joints, and weights for our joints.
"""
import glob, json, os, sys
import numpy as np

DATA = os.environ.get('MH_DATA', '/tmp/w-logs/figures/dl/mh/makehuman/data')
_targets = {}
def target(name):
    """name without .target, relative to targets/"""
    if name not in _targets:
        path = f'{DATA}/targets/{name}.target'
        idx, d = [], []
        with open(path) as f:
            for l in f:
                if l[0] == '#' or not l.strip(): continue
                a = l.split(); idx.append(int(a[0])); d.append((float(a[1]), float(a[2]), float(a[3])))
        _targets[name] = (np.array(idx, int), np.array(d, float).reshape(-1, 3))
    return _targets[name]

class Base:
    def __init__(s):
        v, vt, faces, groups, g = [], [], [], [], None
        for l in open(f'{DATA}/3dobjs/base.obj'):
            a = l.split()
            if not a: continue
            if a[0] == 'v': v.append([float(x) for x in a[1:4]])
            elif a[0] == 'vt': vt.append([float(x) for x in a[1:3]])
            elif a[0] == 'g': g = a[1]
            elif a[0] == 'f':
                q = [tuple(int(x) - 1 if x else -1 for x in (c.split('/') + [''])[:2]) for c in a[1:]]
                faces.append(q); groups.append(g)
        s.v = np.array(v); s.vt = np.array(vt); s.faces = faces; s.groups = np.array(groups)
        s.group = {}
        for f, g in zip(faces, groups): s.group.setdefault(g, []).append(f)
        s.joint = {g[6:]: sorted({c[0] for f in fs for c in f}) for g, fs in s.group.items() if g.startswith('joint-')}
        w = json.load(open(f'{DATA}/rigs/default_weights.mhw'))['weights']
        s.weights = {b: (np.array([p[0] for p in l], int), np.array([p[1] for p in l])) for b, l in w.items() if l}
        s.skel = json.load(open(f'{DATA}/rigs/default.mhskel'))
_base = None
def base():
    global _base
    if _base is None: _base = Base()
    return _base

def tri(x, lo, mid, hi):
    """weights of three stops at x in 0..1"""
    return {lo: max(0, 1 - x * 2), mid: 1 - abs(x - 0.5) * 2, hi: max(0, x * 2 - 1)}

def shape(sex=1.0, age=0.5, muscle=0.5, weight=0.5, height=0.5, ideal=0.5, race=None, more=None):
    """sex 1 male; age 0.5 = 25 years, 1 = 90; muscle, weight, height, ideal proportions 0..1; more: {target: amount}"""
    b = base(); v = b.v.copy()
    def add(name, k):
        if abs(k) < 1e-4: return
        i, d = target(name); v[i] += d * k
    sexes = {'male': sex, 'female': 1 - sex}
    ages = {'young': 1 - max(0, (age - 0.5) * 2), 'old': max(0, (age - 0.5) * 2)}
    mus = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); wei = tri(weight, 'minweight', 'averageweight', 'maxweight')
    race = race or {'caucasian': 1.0}
    for sx, a in sexes.items():
        for ag, c in ages.items():
            for r, k in race.items(): add(f'macrodetails/{r}-{sx}-{ag}', a * c * k)
            for m, d in mus.items():
                for w, e in wei.items():
                    k = a * c * d * e
                    if k < 1e-4: continue
                    add(f'macrodetails/universal-{sx}-{ag}-{m}-{w}', k)
                    h = (height - 0.5) * 2
                    add(f'macrodetails/height/{sx}-{ag}-{m}-{w}-{"maxheight" if h > 0 else "minheight"}', k * abs(h))
                    p = (ideal - 0.5) * 2
                    add(f'macrodetails/proportions/{sx}-{ag}-{m}-{w}-{"idealproportions" if p > 0 else "uncommonproportions"}', k * abs(p))
    for n, k in (more or {}).items():
        for m in ([n.replace('%', 'l'), n.replace('%', 'r')] if '%' in n else [n]): add(m, k)
    return v

def joints(v):
    return {n: v[i].mean(0) for n, i in base().joint.items()}

# ── Our joints ──────────────────────────────────────────────────────────────────

BONES = ['fx', 'root', 'hips', 'spine', 'chest', 'head', 'padR', 'armR', 'foreR', 'handR', 'padL', 'armL', 'foreL', 'handL',
         'legR', 'shinR', 'footR', 'legL', 'shinL', 'footL', 'glowR', 'glowL', 'twistR', 'twistL', 'fingR', 'fingL', 'cape0', 'cape1', 'cape2']
BI = {n: i for i, n in enumerate(BONES)}
def ours(b):
    """Which of our joints a joint of theirs goes with: [(ours, share)]"""
    n, _, sd = b.partition('.')
    if n in ('root', 'pelvis'): return [('hips', 1)]
    if n == 'spine05': return [('hips', .7), ('spine', .3)]
    if n == 'spine04': return [('hips', .25), ('spine', .75)]
    if n == 'spine03': return [('spine', .8), ('chest', .2)]
    if n == 'spine02': return [('spine', .3), ('chest', .7)]
    if n in ('spine01', 'breast', 'clavicle'): return [('chest', 1)]
    if n == 'shoulder01': return [('chest', .45), ('pad' + sd, .55)]
    if n == 'upperarm01': return [('arm' + sd, .8), ('pad' + sd, .2)]
    if n == 'upperarm02': return [('arm' + sd, 1)]
    if n == 'lowerarm01': return [('fore' + sd, 1)]
    if n == 'lowerarm02': return [('twist' + sd, 1)]
    if n == 'wrist' or n.startswith('metacarpal') or n.startswith('finger'): return [('hand' + sd, 1)]
    if n.startswith('upperleg'): return [('leg' + sd, 1)]
    if n.startswith('lowerleg'): return [('shin' + sd, 1)]
    if n == 'foot' or n.startswith('toe'): return [('foot' + sd, 1)]
    if n == 'neck01': return [('chest', .8), ('head', .2)]
    if n == 'neck02': return [('chest', .5), ('head', .5)]
    if n == 'neck03': return [('chest', .15), ('head', .85)]
    return [('head', 1)]

unit = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
def turn(axis, a):
    x, y, z = unit(np.asarray(axis, float)); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[x * x * C + c, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, y * y * C + c, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, z * z * C + c]])

class Person:
    """One body: `v` in metres with its soles on the ground, facing +z, its left at +x. `curl` how far the fingers close, 0..1."""
    def __init__(s, tall=1.9, curl=1.0, heads=None, hands=1.07, broad=0., deep=0., **recipe):
        recipe['more'] = {'eyes/%-eye-height2-decr': .45, 'eyes/%-eye-height3-decr': .2, **(recipe.get('more') or {})}; b = base(); v = shape(**recipe); body = np.unique([c[0] for f in b.group['body'] for c in f])
        s.recipe = recipe
        # How many heads high somebody is, is the first thing one sees.
        if heads:
            for _ in range(4):
                j = joints(v); top, low = v[body][:, 1].max(), v[body][:, 1].min(); ch = s.chin_y(v, j); now = (top - low) / (top - ch); k = now / heads
                # Bigger or smaller about the root of the neck, blended out down to the collar bones.
                y0, y1 = j['neck'][1] - .1, j['head'][1] + .1; w = np.clip((v[:, 1] - y0) / (y1 - y0), 0, 1); w = w * w * (3 - 2 * w); c = np.array([0, j['head'][1], j['head'][2]]); near = abs(v[:, 0]) < 1.6
                v = v + ((v - c) * (k - 1)) * (w * near)[:, None]
        low, top = v[body][:, 1].min(), v[body][:, 1].max(); k = tall / (top - low); v = (v - [0, low, 0]) * k; s.scale = k
        s.J = J = joints(v); s.tall = tall; s.chin = s.chin_y(v, J)
        s.v = v; s.body = body
        if broad or deep:
            # Shoulders further out, arms and all that hangs on them along; a deeper chest. Waist and hips stay.
            sx, y0, y1 = abs(J['l-shoulder'][0]), J['spine-3'][1], J['l-shoulder'][1] - .10; ax = abs(v[:, 0]); st = lambda q: (lambda t: t * t * (3 - 2 * t))(np.clip(q, 0, 1)); up = np.where(ax > sx * .92, 1, st((v[:, 1] - y0) / (y1 - y0))) * (v[:, 1] > J['l-upper-leg'][1] - .05 * (ax < sx * .92)) ; hd = st((v[:, 1] - J['neck'][1] + .02) / .05) * (ax < sx * .7)
            v[:, 0] += np.sign(v[:, 0]) * broad * st(ax / sx * 1.05 - .05) * up * (1 - hd); ch = np.exp(-((v[:, 1] - (J['l-shoulder'][1] - .13)) / .15) ** 2) * (ax < sx * 1.02) * (1 - hd); v[:, 2] += (v[:, 2] - J['spine-2'][2]) * deep * ch; J = joints(v)
        for sd, L in (('l', 'L'), ('r', 'R')):
            w = sum((np.bincount(i, k, len(v)) for n, (i, k) in b.weights.items() if n.endswith('.' + L) and (n.startswith(('wrist', 'metacarpal', 'finger')))), np.zeros(len(v)));
            for q in [n for n in b.joint if n.startswith(f'{sd}-finger') or n in (f'{sd}-hand-2', f'{sd}-hand-3')]: w[b.joint[q]] = 1
            v += (v - J[f'{sd}-hand']) * (hands - 1) * np.clip(w, 0, 1)[:, None]
        s.J = J = joints(v); s._fingers(curl)
        s._frames(); s._weights()
        s.faces = [[c[0] for c in f] for f in b.group['body']]; s.uvf = [[c[1] for c in f] for f in b.group['body']]
        s.eyes = [[c[0] for c in f] for g in ('helper-l-eye', 'helper-r-eye') for f in b.group[g]]; s.eyeuv = [[c[1] for c in f] for g in ('helper-l-eye', 'helper-r-eye') for f in b.group[g]]
        s.lashes = [[c[0] for c in f] for g in b.group if 'eyelashes' in g for f in b.group[g]]
    def carve(s, k=.7, n=20):
        """Fewer forms, clearer ones: the small unevenness goes, what a muscle is stands out. Head, hands and feet stay."""
        from wear import relax
        f = s.faces; w = 1 - np.clip(s.w[:, [BI[b] for b in ('head', 'handL', 'handR', 'footL', 'footR')]].sum(1) * 1.4, 0, 1); a = relax(s.v, f, 3, .5); b = relax(a, f, n, .6); d = a - b; L = np.linalg.norm(d, axis=1, keepdims=True); d = d * np.minimum(1, .015 / np.maximum(L, 1e-9)); s.v = np.where(np.isin(np.arange(len(s.v)), s.body)[:, None], s.v + (a + d * k - s.v) * w[:, None], s.v)
    @staticmethod
    def chin_y(v, j):
        """lowest point of the chin: in front of the throat"""
        b = base(); i = np.unique([c[0] for f in b.group['body'] for c in f]); p = v[i]; ex, ey = abs(j['l-eye'][0]), j['l-eye'][1]
        p = p[(abs(p[:, 0]) < ex * .5) & (p[:, 1] > j['neck'][1]) & (p[:, 1] < ey)]; z = (j['l-eye'][2] - j['head'][2]) * .8 + j['head'][2]; p = p[p[:, 2] > z]; return p[:, 1].min()
    def _fingers(s, curl):
        b, v, J = base(), s.v, s.J; W = b.weights
        for sd, L in (('l', 'L'), ('r', 'R')):
            q = lambda n: J[f'{sd}-{n}']; d = unit(q('finger-3-1') - q('hand')); across = unit(q('finger-5-1') - q('finger-2-1')); across = unit(across - d * (across @ d)); palm = unit(np.cross(d, across)) * (1 if sd == 'l' else -1)
            # `palm` must point to where the fingers close: the side the thumb lies on
            if palm @ (q('finger-1-4') - q('hand')) < 0: palm = -palm
            ax = np.cross(d, palm)
            for f in range(2, 6):
                M = np.eye(4); spread = (f - 3.4) * .05 * curl
                for k in range(1, 4):
                    a = curl * (1.12, 1.32, .62)[k - 1] + (1 - curl) * (.12, .16, .1)[k - 1]; a -= (5 - f) * .03 * curl
                    p = (M @ np.r_[q(f'finger-{f}-{k}'), 1])[:3]; axis = M[:3, :3] @ ax
                    R = turn(axis, a) @ (turn(palm, spread * (1 if sd == 'l' else -1)) if k == 1 else np.eye(3)); T = np.eye(4); T[:3, :3] = R; T[:3, 3] = p - R @ p; N = T @ M; s._move(f'finger{f}-{k}.{L}', N, W); M = N
            # the thumb lies over the first two fingers
            M = np.eye(4); tip = unit(q('finger-1-4') - q('finger-1-1'))
            for k, (a, c) in enumerate(((.34, .5), (.42, .1), (.55, 0)), 1):
                p = (M @ np.r_[q(f'finger-1-{k}'), 1])[:3]; R = turn(M[:3, :3] @ np.cross(tip, palm), a * curl) @ turn(M[:3, :3] @ d, c * curl * (-1 if sd == 'l' else 1)); T = np.eye(4); T[:3, :3] = R; T[:3, 3] = p - R @ p; N = T @ M; s._move(f'finger1-{k}.{L}', N, W); M = N
        # some points carry less than a whole weight: they must not stay behind
        t = np.zeros(len(v))
        for i, w in W.values(): t[i] += w
        v += s.__dict__.pop('_d', np.zeros_like(v)) / np.clip(t, .05, None)[:, None]
    def _move(s, bone, M, W):
        if '_d' not in s.__dict__: s._d = np.zeros_like(s.v)
        if bone not in W: return
        i, w = W[bone]; p = s.v[i]; s._d[i] += (p @ M[:3, :3].T + M[:3, 3] - p) * w[:, None]
    def _frames(s):
        J = s.J; s.at = np.zeros((len(BONES), 3)); s.F = np.tile(np.eye(3), (len(BONES), 1, 1)); mid = lambda n: J[n] * [0, 1, 1]
        def put(n, p, y=None, z=None):
            i = BI[n]; s.at[i] = p
            if y is not None: y = unit(y); x = unit(np.cross(y, z)); s.F[i] = np.c_[x, y, np.cross(x, y)]
        hipy = J['l-upper-leg'][1]
        put('hips', [0, hipy + .035, 0]); put('spine', J['spine-3'] * [0, 1, 0]); put('chest', J['spine-2'] * [0, 1, 0]); put('head', [0, J['neck'][1] + (J['head'][1] - J['neck'][1]) * .55, J['neck'][2]])
        for sd, L in (('l', 'L'), ('r', 'R')):
            q = lambda n: J[f'{sd}-{n}']; sh, el, wr, kn = q('shoulder'), q('elbow'), q('hand'), q('finger-3-1'); up, lo = unit(el - sh), unit(wr - el); fw = np.array([0, 0, 1.])
            z = lo - up * (lo @ up); z = unit(z) * .6 + unit(fw - up * (fw @ up)) * .4
            put('pad' + L, sh, -up, z); put('arm' + L, sh, -up, z); z2 = z - lo * (z @ lo); put('fore' + L, el, -lo, z2)
            hd = unit(kn - wr); th = q('finger-2-1') - q('finger-5-1'); th = unit(th - hd * (th @ hd)); put('hand' + L, wr, -hd, th); put('glow' + L, wr, -hd, th); put('fing' + L, wr, -hd, th)
            # half way between forearm and hand
            z3 = unit(z2) + th; z3 = z3 - lo * (z3 @ lo); put('twist' + L, el, -lo, z3)
            hp, k, a, t = q('upper-leg'), q('knee'), q('ankle'), q('foot-2'); y1, y2 = hp - k, k - a; toe = (t - a) * [1, 0, 1]
            put('leg' + L, hp, y1, unit(toe) * .5 + fw * .5); put('shin' + L, k, y2, toe); put('foot' + L, a, [0, 1, 0], toe)
        # Rest pose of our rig: everything hangs straight down.
        n = lambda a, c: float(np.linalg.norm(J[a] - J[c])); r = s.rest = s.at.copy(); r[BI['fx']] = 0; r[BI['root']] = 0
        sx, sy, sz = abs(J['l-shoulder'][0]), J['l-shoulder'][1], J['l-shoulder'][2]; ua, fa = n('l-shoulder', 'l-elbow'), n('l-elbow', 'l-hand'); hw, th, sh, an = abs(J['l-upper-leg'][0]), n('l-upper-leg', 'l-knee'), n('l-knee', 'l-ankle'), J['l-ankle'][1]
        # the ankle joint stands a little behind the middle of the foot; ours is straight below the hip
        for d, L in ((-1, 'R'), (1, 'L')):
            for m, y in (('pad', sy), ('arm', sy), ('fore', sy - ua), ('twist', sy - ua), ('hand', sy - ua - fa), ('glow', sy - ua - fa), ('fing', sy - ua - fa)): r[BI[m + L]] = [d * sx, y, sz]
            for m, y in (('leg', an + sh + th), ('shin', an + sh), ('foot', an)): r[BI[m + L]] = [d * hw, y, 0]
        r[BI['hips'], 1] = an + sh + th + .035; lift = r[BI['hips'], 1] - s.at[BI['hips'], 1]
        for m in ('spine', 'chest', 'head'): r[BI[m]] += [0, lift, 0]
        for L in 'RL':
            for m in ('pad', 'arm', 'fore', 'twist', 'hand', 'glow', 'fing'): r[BI[m + L], 1] += lift
        # the three links of a cloak, as the game lays them (outfits/frames.ts)
        link = (sy + lift - .36) / 3
        for i in range(3): r[BI[f'cape{i}']] = [0, sy + lift + .02 - link * i, -.18]; s.at[BI[f'cape{i}']] = r[BI[f'cape{i}']] - [0, lift, 0]
        toe = J['l-foot-2'][2] - J['l-ankle'][2]; heel = J['l-ankle'][2] - s.v[s.body][s.v[s.body][:, 1] < .05][:, 2].min()
        # Where the middle of a held shaft lies, seen from the wrist, in the frame of the hand.
        kn = np.linalg.norm(J['l-finger-3-1'] - J['l-hand']); s.grip = np.array([.0, -kn * .98, .0]); s.palm = kn * .30
        s.spec = dict(hipY=r[BI['hips'], 1], hipW=hw, thigh=th, shin=sh, ankle=an, toe=toe * .8, heel=heel * .75, spineY=r[BI['spine'], 1], chestY=r[BI['chest'], 1], neckY=r[BI['head'], 1], neckZ=r[BI['head'], 2] - 0, shoulderX=sx, shoulderY=sy + lift, shoulderZ=sz, upperArm=ua, foreArm=fa, spineZ=r[BI['spine'], 2], chestZ=r[BI['chest'], 2])
    def _weights(s):
        b = base(); w = np.zeros((len(s.v), len(BONES)))
        for n, (i, k) in b.weights.items():
            for o, sh in ours(n): w[i, BI[o]] += k * sh
        t = w.sum(1); lone = t < 1e-6; w[lone, BI['head']] = 1; t = w.sum(1); s.w = w / t[:, None]
    def to_rest(s, v, w):
        """What the shader does, standing at attention: for checks."""
        out = np.zeros_like(v)
        for i in range(len(BONES)):
            k = w[:, i]
            if k.max() > 0: out += ((v - s.at[i]) @ s.F[i] + s.rest[i]) * k[:, None]
        return out
