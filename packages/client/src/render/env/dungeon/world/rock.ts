import { clamp, dice, step, swell } from './dice.ts';
import { outward, type Box3, type Solid } from './field.ts';

/**
 * How stone breaks. A smooth shape goes in, cliffs come out: great planes that meet in edges, because rock splits along the few directions it
 * has always split along; beds of it lying on each other, some of them washed out and some standing forward; and chips at the edges of all of that.
 * No noise anywhere: noise makes porridge, at five metres and at two hundred.
 */
export interface RockKind {
  /** How large the great planes are, metres: along the wall and up it. */
  plane: readonly [number, number];
  /** How far they stand before or behind each other, and how much they lean, radians. */
  rough: number; lean: number;
  /** The directions it splits along, radians, and how strictly: 0 not at all, 1 always. */
  joints: readonly number[]; strict: number;
  /** Beds: how thick, at least and at most; how deep the soft ones are washed out; how much they slope, metres per metre to the east and to the south. */
  beds: { thick: readonly [number, number]; deep: number; dip: readonly [number, number] };
  /** Smaller breaks: size, how far in and out, and how much they lean. */
  chip: readonly [number, number, number];
}
export const ROCKS = {
  /** Limestone of a valley: thick beds, ledges one could sleep on, corners like cupboards. */
  lime: { plane: [13, 10], rough: 1.8, lean: 0.17, joints: [0.35, 1.45], strict: 0.75, beds: { thick: [2.4, 7], deep: 1.8, dip: [0.07, -0.05] }, chip: [4.4, 0.32, 0.15] },
  /** A cavern: heavier, more hangs over, roof in plates. */
  vault: { plane: [11, 8], rough: 2.0, lean: 0.3, joints: [0.2, 1.3, 2.3], strict: 0.6, beds: { thick: [2.2, 6.5], deep: 1.5, dip: [-0.10, 0.06] }, chip: [3.0, 0.5, 0.28] },
  /** Slate: thin beds standing on edge, everything a blade. */
  slate: { plane: [6, 12], rough: 1.6, lean: 0.14, joints: [0.9], strict: 0.95, beds: { thick: [0.9, 2.4], deep: 0.8, dip: [0.45, 0.2] }, chip: [2.0, 0.5, 0.3] },
} as const satisfies Record<string, RockKind>;

/** For every site of a lattice: the plane that belongs to it. */
interface Lattice { x0: number; y0: number; z0: number; nx: number; ny: number; nz: number; sx: number; sy: number }
const SITE = 7, JITTER = 0.36;

export function broken(base: Solid, box: Box3, k: RockKind, seed = 1): Solid {
  const [wide, tall] = k.plane, L: Lattice = { x0: box.x0 - wide, y0: box.y0 - tall, z0: box.z0 - wide, nx: Math.ceil((box.x1 - box.x0) / wide) + 3, ny: Math.ceil((box.y1 - box.y0) / tall) + 3, nz: Math.ceil((box.z1 - box.z0) / wide) + 3, sx: wide, sy: tall };
  const sites = new Float32Array(L.nx * L.ny * L.nz * SITE), known = new Uint8Array(L.nx * L.ny * L.nz), n = new Float64Array(3), most = k.rough * 1.5 + 0.5;
  /** Metres to where a site is, and the plane through the stone there. */
  const site = (i: number, j: number, l: number): number => {
    const c = (l * L.ny + j) * L.nx + i, at = c * SITE;
    if (known[c]) return at;
    known[c] = 1;
    const x = L.x0 + (i + 0.5 + JITTER * (dice(i, j, l, seed) * 2 - 1)) * L.sx, y = L.y0 + (j + 0.5 + JITTER * (dice(i, j, l, seed + 1) * 2 - 1)) * L.sy, z = L.z0 + (l + 0.5 + JITTER * (dice(i, j, l, seed + 2) * 2 - 1)) * L.sx;
    let d = base(x, y, z); outward(base, x, y, z, 1.4, n);
    let qx = x - n[0]! * d, qy = y - n[1]! * d, qz = z - n[2]! * d;
    if (Math.abs(d) < wide * 2) { d = base(qx, qy, qz); outward(base, qx, qy, qz, 1.4, n); qx -= n[0]! * d; qy -= n[1]! * d; qz -= n[2]! * d; }
    const r1 = dice(i, j, l, seed + 3), r2 = dice(i, j, l, seed + 4), r3 = dice(i, j, l, seed + 5), up = clamp(n[1]!, -1, 1);
    let az = Math.atan2(n[2]!, n[0]!), el = Math.asin(up);
    if (Math.abs(up) < 0.8) {
      let best = Infinity;
      for (const q of k.joints) for (let s = 0; s < 4; s++) { let e = q + (s * Math.PI) / 2 - az; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(e) < Math.abs(best)) best = e; }
      az += best * k.strict + (r1 - 0.5) * k.lean * 0.8; el = el * 0.6 + (r2 - 0.42) * k.lean * 1.6;
    } else { az = r1 * Math.PI * 2; el = Math.sign(up) * (Math.PI / 2 - r2 * r2 * k.lean * (up > 0 ? 0.7 : 1.8)); }
    const c0 = Math.cos(el), mx = Math.cos(az) * c0, my = Math.sin(el), mz = Math.sin(az) * c0, o = (r3 - 0.5) * 2 * k.rough * (Math.abs(up) < 0.8 ? 0.62 : 1);
    sites[at] = x; sites[at + 1] = y; sites[at + 2] = z; sites[at + 3] = mx; sites[at + 4] = my; sites[at + 5] = mz; sites[at + 6] = mx * qx + my * qy + mz * qz + o;
    return at;
  };
  // Beds from bottom to top.
  const lo = box.y0 - 60, hi = box.y1 + 60, seams: number[] = [lo], deep: number[] = [];
  for (let i = 0; seams[i]! < hi; i++) { const a = dice(i, 3, 5, seed), b = dice(i, 7, 1, seed); seams.push(seams[i]! + k.beds.thick[0] + (k.beds.thick[1] - k.beds.thick[0]) * a * a); deep.push(b > 0.62 ? k.beds.deep * (0.5 + 0.5 * a) : b < 0.25 ? -k.beds.deep * 0.35 : k.beds.deep * 0.25 * b); }
  const [size, bump, tip] = k.chip;
  let bed = 0;
  return (x, y, z, out) => {
    const b = base(x, y, z);
    if (!out && (b > most + 2.5 || b < -most - 2.5)) return b;
    // The nearest site of the eight around.
    const u = (x - L.x0) / L.sx - 0.5, v = (y - L.y0) / L.sy - 0.5, w = (z - L.z0) / L.sx - 0.5, i0 = clamp(Math.floor(u), 0, L.nx - 2), j0 = clamp(Math.floor(v), 0, L.ny - 2), l0 = clamp(Math.floor(w), 0, L.nz - 2);
    let at = 0, least = Infinity;
    for (let q = 0; q < 8; q++) { const a = site(i0 + (q & 1), j0 + ((q >> 1) & 1), l0 + (q >> 2)), dx = (sites[a]! - x) / L.sx, dy = (sites[a + 1]! - y) / L.sy, dz = (sites[a + 2]! - z) / L.sx, d = dx * dx + dy * dy + dz * dz; if (d < least) { least = d; at = a; } }
    let mx = sites[at + 3]!, my = sites[at + 4]!, mz = sites[at + 5]!, d = mx * x + my * y + mz * z - sites[at + 6]!;
    d = clamp(d, b - most, b + most);
    // What people may stand beside never rises over the ground it belongs to: up there it is only broken off, never piled on.
    const lies = my > 0.6; if (lies && d < b) d = b;
    // Chips: the same once more, small, on top of the plane.
    const cu = x / size, cv = y / size, cw = z / size, ci = Math.floor(cu - 0.5), cj = Math.floor(cv - 0.5), cl = Math.floor(cw - 0.5);
    let ki = 0, kj = 0, kl = 0, sx = 0, sy = 0, sz = 0; least = Infinity;
    for (let q = 0; q < 8; q++) { const i = ci + (q & 1), j = cj + ((q >> 1) & 1), l = cl + (q >> 2), px = i + 0.5 + JITTER * (dice(i, j, l, seed + 11) * 2 - 1), py = j + 0.5 + JITTER * (dice(i, j, l, seed + 12) * 2 - 1), pz = l + 0.5 + JITTER * (dice(i, j, l, seed + 13) * 2 - 1), e = (px - cu) ** 2 + (py - cv) ** 2 + (pz - cw) ** 2; if (e < least) { least = e; ki = i; kj = j; kl = l; sx = px; sy = py; sz = pz; } }
    const t0 = dice(ki, kj, kl, seed + 14), whole = t0 > 0.45 ? 0 : 1, tx = (dice(ki, kj, kl, seed + 15) - 0.5) * 2 * tip * whole, ty = (dice(ki, kj, kl, seed + 16) - 0.5) * 2 * tip * whole, tz = (dice(ki, kj, kl, seed + 17) - 0.5) * 2 * tip * whole;
    // Most of a plane stays whole.
    d += whole * (t0 / 0.45 - (lies ? 0 : 0.35)) * bump + tx * (x - sx * size) + ty * (y - sy * size) + tz * (z - sz * size);
    mx += tx; my += ty; mz += tz;
    // Beds: only walls show them.
    const wall = step(0.92, 0.5, Math.abs(my)), h = y + k.beds.dip[0] * x + k.beds.dip[1] * z + 1.6 * swell(x / 17, 0.5, z / 17, seed + 21);
    while (bed > 0 && seams[bed]! > h) bed--; while (bed < deep.length - 1 && seams[bed + 1]! <= h) bed++;
    const own = d + deep[bed]! * wall;
    let best = own, flat = 0;
    if (bed + 1 < deep.length) { const up = Math.max(d + deep[bed + 1]! * wall, seams[bed + 1]! - h); if (up < best) { best = up; flat = up > d + deep[bed + 1]! * wall + 1e-9 ? -1 : 0; } }
    if (bed > 0) { const under = Math.max(d + deep[bed - 1]! * wall, h - seams[bed]!); if (under < best) { best = under; flat = under > d + deep[bed - 1]! * wall + 1e-9 ? 1 : 0; } }
    if (out) { if (flat) { out[0] = 0; out[1] = flat; out[2] = 0; } else { const l = Math.sqrt(mx * mx + my * my + mz * mz) || 1; out[0] = mx / l; out[1] = my / l; out[2] = mz / l; } }
    return best;
  };
}
