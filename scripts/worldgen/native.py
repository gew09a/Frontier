"""The C half of the generator, compiled when its sources change, called with numpy arrays."""
import ctypes, hashlib, os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('WORLDGEN_CACHE', '/tmp/worldgen-cache')
os.makedirs(CACHE, exist_ok=True)


def _build():
    src = sorted(os.path.join(HERE, 'native', f) for f in os.listdir(os.path.join(HERE, 'native')))
    key = hashlib.sha1(b''.join(open(f, 'rb').read() for f in src)).hexdigest()[:12]
    lib = os.path.join(CACHE, f'native-{key}.so')
    if not os.path.exists(lib):
        subprocess.check_call(['gcc', '-O3', '-march=x86-64-v3', '-ffp-contract=off', '-shared', '-fPIC', '-Wall', '-o', lib, *[f for f in src if f.endswith('.c')], '-lm'])
    return ctypes.CDLL(lib)


LIB = _build()
_D, _F, _I, _U, _L = ctypes.c_double, ctypes.c_float, ctypes.c_int, ctypes.c_uint32, ctypes.c_int64


def call(name, *args, ret=None):
    """Arrays by pointer, everything else wrapped by the caller: D(1.5), I(3) ..."""
    f = getattr(LIB, name)
    f.restype = ret
    return f(*[a.ctypes.data_as(ctypes.c_void_p) if isinstance(a, np.ndarray) else a for a in args])


D, F, I, U, L = _D, _F, _I, _U, _L


def f32(a):
    return np.ascontiguousarray(a, dtype=np.float32)


def u8(a):
    return np.ascontiguousarray(a, dtype=np.uint8)


def fbm(xs, zs, seed, wave, octaves=5, gain=0.5, lac=2.03, mode='plain'):
    xs, zs = f32(xs), f32(zs)
    out = np.empty(xs.shape, np.float32)
    call('fbm_at', out, xs, zs, L(xs.size), U(seed), D(wave), I(octaves), D(gain), D(lac), I({'plain': 0, 'ridged': 1, 'billow': 2}[mode]))
    return out


def segments(lines):
    """[(x, z, v), ...] lines into rows ax az av bx bz bv."""
    rows = [(*a[:3], *b[:3]) for line in lines for a, b in zip(line[:-1], line[1:])]
    return np.array(rows, np.float32).reshape(-1, 6)


def line_field(xs, zs, lines, far=1e5):
    """Distance to the nearest line, and the value that line carries there."""
    xs, zs = f32(xs), f32(zs)
    d, v, segs = np.empty(xs.shape, np.float32), np.empty(xs.shape, np.float32), segments(lines)
    call('seg_field', d, v, xs, zs, L(xs.size), segs, I(len(segs)), F(far))
    return d, v


def pins(xs, zs, rows, soft):
    xs, zs, p = f32(xs), f32(zs), np.array(rows, np.float32)
    k = p.shape[1] - 2
    out = np.empty((*xs.shape, k), np.float32)
    call('pins_field', out, xs, zs, L(xs.size), p, I(len(p)), I(k), D(soft))
    return [out[..., q] for q in range(k)]


def flood(h, base, tilt=1e-3, seed=0):
    h, base = f32(h), u8(base)
    nz, nx = h.shape
    filled, recv, order = np.empty_like(h), np.empty(h.shape, np.int32), np.empty(h.size, np.int32)
    k = call('flood', h, I(nx), I(nz), base, filled, recv, order, F(tilt), U(seed), ret=_L)
    return filled, recv, order[:k]


def gather(recv, order, rain):
    area = np.zeros(recv.shape, np.float32)
    call('gather', recv, order, L(len(order)), f32(rain), area)
    return area


def carve(h, cell, uplift, k, rain, base, creep, m, dt, steps, silt, seed):
    h = f32(h).copy()
    nz, nx = h.shape
    call('carve', h, I(nx), I(nz), F(cell), f32(uplift), f32(k), f32(rain), u8(base), f32(creep), D(m), D(dt), I(steps), D(silt), U(seed))
    return h


def slump(h, cell, talus, base, rounds, rate=0.25):
    h = f32(h).copy()
    nz, nx = h.shape
    call('slump', h, I(nx), I(nz), F(cell), f32(np.broadcast_to(talus, h.shape)), u8(base), I(rounds), F(rate))
    return h


def drops(h, cell, rain, soft, base, count, seed, life=48, cap=3.0, take=0.35, drop=0.3, evap=0.02, inertia=0.12, radius=2):
    h = f32(h).copy()
    nz, nx = h.shape
    call('drops', h, I(nx), I(nz), F(cell), f32(rain), f32(soft), u8(base), L(count), U(seed), I(life), F(cap), F(take), F(drop), F(evap), F(inertia), I(radius))
    return h


def claim(labels, cost):
    lab = np.ascontiguousarray(labels, np.int32).copy()
    dist = np.empty(lab.shape, np.float32)
    call('claim', lab, dist, f32(cost), I(lab.shape[1]), I(lab.shape[0]))
    return lab, dist


def road(h, extra, used, cell, a, b, grade, cheap=0.35):
    """a, b as (col, row). The way as an array of (col, row), or None."""
    nz, nx = h.shape
    out = np.empty(h.size, np.int32)
    k = call('road', f32(h), f32(extra), u8(used), I(nx), I(nz), F(cell), I(int(a[1]) * nx + int(a[0])), I(int(b[1]) * nx + int(b[0])), F(grade), F(cheap), out, ret=_I)
    way = out[:k][::-1]
    return np.stack([way % nx, way // nx], 1) if k else None


def reach(h, closed, cell, start, climb):
    nz, nx = h.shape
    seen = np.zeros(h.shape, np.uint8)
    call('reach', f32(h), u8(closed), seen, I(nx), I(nz), F(cell), I(int(start[1]) * nx + int(start[0])), F(climb), ret=_L)
    return seen


def cells(xs, zs, seed, size, shake=0.9):
    """Nearest and second nearest of scattered points: d1, d2, a dice per point, its place."""
    xs, zs = f32(xs), f32(zs)
    out = [np.empty(xs.shape, np.float32) for _ in range(5)]
    call('cells_at', *out, xs, zs, L(xs.size), U(seed), D(size), D(shake))
    return out


def dunes(n, seed, sand=9, rounds=260, hop=4, steepest=3):
    """A square of blown sand, heights in slabs; its edges fit together."""
    rng = np.random.default_rng(seed)
    a = np.ascontiguousarray(rng.integers(0, 2 * sand + 1, (n, n)), np.int32)
    call('dunes', a, I(n), I(n), I(rounds), I(hop), D(0.6), D(0.4), D(1.2), I(steepest), U(seed))
    return a


def basins(recv, order, area, least):
    lab = np.zeros(recv.shape, np.int32)
    call('basins', lab, L(lab.size), recv, order, L(len(order)), f32(area), F(least), ret=_I)
    return lab


def trail(h, extra, cell, a, b, grade):
    """The way feet find from a to b, both (col, row), as an array of (col, row); None: there is none."""
    nz, nx = h.shape
    out = np.empty(h.size * 2, np.int32)
    k = call('trail', f32(h), f32(extra), I(nx), I(nz), F(cell), I(int(a[1]) * nx + int(a[0])), I(int(b[1]) * nx + int(b[0])), F(grade), out, ret=_I)
    way = out[:k][::-1]
    return np.stack([way % nx, way // nx], 1) if k else None
