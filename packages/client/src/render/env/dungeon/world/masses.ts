import { hasCrag } from './crag.ts';
import { type DungeonGround, type FloorPiece, type Pt } from '@frontier/shared';
import type { Surface } from '../../../materials/surfaces.ts';
import { boxOf, cut, overlap, type Shape } from '../flat.ts';
import { ownParts } from '../floors.ts';
import { mixLay, type Lay } from '../mesh.ts';
import { dice } from './dice.ts';
import type { V3 } from './field.ts';
import { ashlar, trimmed, type Stone } from './gothic.ts';
import type { Mason } from './mason.ts';
import { footed } from './rooms.ts';

/** Floors, sides and walls as the shared data has them: what somebody has built with a straight edge. */
type Tier = DungeonGround['tiers'][number];
export interface Paving { /** What it is made of, and two shades of it. */ surf: Surface; c: readonly [string, string]; /** Metres across a slab or a board; 0: soft ground without joints. */ slab: number; /** How much of it still lies there. */ keep: number }
export const PAVINGS: Readonly<Record<string, Paving>> = {
  earth: { surf: 'earth', c: ['#6d6048', '#54493a'], slab: 0, keep: 1 }, silt: { surf: 'mud', c: ['#5f594a', '#474438'], slab: 0, keep: 1 }, mud: { surf: 'mud', c: ['#514a3a', '#3d392e'], slab: 0, keep: 1 }, vineyard: { surf: 'earth', c: ['#75674b', '#5c5a3b'], slab: 0, keep: 1 }, trodden: { surf: 'earth', c: ['#8b7a5a', '#6d6048'], slab: 0, keep: 1 },
  rubble: { surf: 'scree', c: ['#8a8371', '#6a665a'], slab: 0, keep: 1 }, cobble: { surf: 'cobble', c: ['#857c69', '#65604f'], slab: 0, keep: 1 }, pit: { surf: 'mud', c: ['#3e4542', '#2c3331'], slab: 0, keep: 1 },
  boards: { surf: 'timber', c: ['#7a6246', '#55442f'], slab: 0.46, keep: 0.98 }, quay: { surf: 'mud', c: ['#827b6b', '#5f5b50'], slab: 1.5, keep: 0.97 }, pilgrims: { surf: 'mud', c: ['#a09680', '#78705f'], slab: 1.35, keep: 0.95 }, flags: { surf: 'mud', c: ['#938a76', '#6c6657'], slab: 1.1, keep: 0.96 }, church: { surf: 'mud', c: ['#9a9282', '#716c60'], slab: 1.4, keep: 0.985 }, gutter: { surf: 'mud', c: ['#6e6c60', '#4d4d45'], slab: 0.9, keep: 1 }, plinth: { surf: 'mud', c: ['#7d8179', '#5f645e'], slab: 1.5, keep: 1 },
};
const given = (id: string | null | undefined): Paving => PAVINGS[id ?? 'flags'] ?? PAVINGS.flags!;
/** Silt is no hewn stone, though both have the same picture as long as nothing is carved (stone.ts). */
export const pavingOf: typeof given = (...a) => { const p = given(...a); return hasCrag() && p.surf === 'mud' && p.slab === 0 ? { ...p, surf: 'earth' } : p; };
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };

/** Which way a piece climbs, if it does: a step that way, and metres up for each along. */
function climb(p: FloorPiece, t: Tier): { ux: number; uz: number; by: number } | null {
  let from: Pt, to: Pt;
  if (p.ramp) { from = p.ramp.from; to = p.ramp.to; } else if (p.rise !== undefined && p.shape.length === 4) { const m = (i: number, j: number): Pt => [(p.shape[i]![0] + p.shape[j]![0]) / 2, (p.shape[i]![1] + p.shape[j]![1]) / 2]; from = m(0, 1); to = m(2, 3); } else return null;
  const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz) || 1, y1 = p.ramp ? p.ramp.y : p.rise!, by = (y1 - p.y) / l; void t;
  return Math.abs(by) > 0.13 ? { ux: dx / l, uz: dz / l, by } : null;
}
/** A flat many-sided face that looks up, each corner on the height `h` gives it. */
function flat(m: Mason, s: Shape, h: (x: number, z: number) => number, lay: Lay, up = true): void {
  const c = s.map(([x, z]): V3 => [x, h(x, z), z]);
  let area = 0; for (let i = 0; i < s.length; i++) { const a = s[i]!, b = s[(i + 1) % s.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  const q = area > 0 === up ? [...c].reverse() : c; if (q.length === 4) { m.quad(q[0]!, q[1]!, q[2]!, q[3]!, lay, { pane: 9 }); return; }
  for (let i = 1; i + 1 < q.length; i++) m.facet(q[0]!, q[i]!, q[i + 1]!, lay);
}
/** The floors of one tier, of those rooms that are asked for. */
export function layFloors(m: Mason, t: Tier, which: (room: string) => boolean): void {
  const list = t.pieces, own = ownParts(list);
  for (const [i, p] of list.entries()) {
    if (!which(p.room)) continue;
    const kind = pavingOf(p.paving), up = climb(p, t), middle: [number, number] = [0, 0],
      // Right on the outline there may be no floor any more, only the deep: asked a finger's breadth inside this very part (the middle of the whole piece may lie in a hole).
      h = (x: number, z: number): number => { const dx = middle[0] - x, dz = middle[1] - z, l = Math.hypot(dx, dz) || 1, e = Math.min(1, 0.03 / l), s = t.at(x + dx * e, z + dz * e) ?? t.at(x + dx * e * 5, z + dz * e * 5); return s ? s.y : p.y; }, thick = t.sheet > 0 ? 0.55 : 0;
    const e = p.shape[0]!, f = p.shape[1]!, el = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, ux = up ? up.ux : (f[0] - e[0]) / el, uz = up ? up.uz : (f[1] - e[1]) / el;
    for (const part of own[i]!) {
      middle[0] = part.reduce((s, q) => s + q[0], 0) / part.length; middle[1] = part.reduce((s, q) => s + q[1], 0) / part.length;
      // From afar a floor is one plane in the colour of its slabs.
      if (m.plain && !up) { flat(m, part, (x, z) => h(x, z), mixLay(kind.c[0], kind.c[1], 0.5, 0.97, kind.surf, L)); if (thick) flat(m, part, (x, z) => h(x, z) - thick, mixLay('#5b4630', '#3f3022', 0.5, 0.7, 'timber', L), false); continue; }
      if (up) {
        // Steps, their middles on the slope; and what they lie on, or one would see through the joints into the deep.
        flat(m, part, (x, z) => h(x, z) - 0.16 - Math.abs(up.by) * 0.3, mixLay('#5a5040', '#454336', 0.5, 0.7, 'earth', L));
        const at = part.map(([x, z]) => x * ux + z * uz), lo = Math.min(...at), hi = Math.max(...at), run = Math.max(0.34, Math.min(0.95, 0.19 / Math.abs(up.by)));
        for (let a = Math.floor(lo / run) * run; a < hi; a += run) {
          const s = cut(cut(part, ux * a, uz * a, -ux, -uz), ux * (a + run), uz * (a + run), ux, uz); if (s.length < 3) continue;
          const mx = s.reduce((n, q) => n + q[0], 0) / s.length, mz = s.reduce((n, q) => n + q[1], 0) / s.length, y = h(mx, mz) + 0.02, l = mixLay(kind.c[0], kind.c[1], dice(Math.round(a * 9), i, 1), 0.85 + 0.25 * dice(Math.round(a * 9), i, 2), kind.surf === 'cobble' ? 'mud' : kind.surf, L);
          flat(m, s, () => y, l);
          const edge = up.by > 0 ? a : a + run, on = s.filter(([x, z]) => Math.abs(x * ux + z * uz - edge) < 0.02); if (on.length === 2) { const d = Math.abs(up.by) * run + 0.08, sx = up.by > 0 ? -ux : ux, sz = up.by > 0 ? -uz : uz, [p0, p1] = (on[1]![0] - on[0]![0]) * sz - (on[1]![1] - on[0]![1]) * sx > 0 ? [on[0]!, on[1]!] : [on[1]!, on[0]!]; m.quad([p0[0], y - d, p0[1]], [p1[0], y - d, p1[1]], [p1[0], y, p1[1]], [p0[0], y, p0[1]], l, { k: [0.6, 0.6, 1, 1], pane: 9 }); }
        }
      } else if (kind.slab === 0) { const b = boxOf(part); for (let x = Math.floor(b.x0 / 1.5) * 1.5; x < b.x1; x += 1.5) for (let z = Math.floor(b.z0 / 1.5) * 1.5; z < b.z1; z += 1.5) { const s = overlap(part, [[x, z], [x + 1.5, z], [x + 1.5, z + 1.5], [x, z + 1.5]]); if (s.length > 2) flat(m, s, (a, c) => h(a, c) + 0.01, mixLay(kind.c[0], kind.c[1], 0.5, 1, kind.surf, L)); } }
      else {
        const wide = kind.slab, long = kind.surf === 'timber' ? 3.4 : wide * 1.15, vx = -uz, vz = ux, a = part.map(([x, z]) => x * ux + z * uz), c = part.map(([x, z]) => x * vx + z * vz), a0 = Math.min(...a), a1 = Math.max(...a), c0 = Math.min(...c), c1 = Math.max(...c);
        flat(m, part, (x, z) => h(x, z) - 0.05, mixLay('#5a5040', '#454336', 0.5, 0.9, 'earth', L));
        for (let r = Math.floor(a0 / wide); r * wide < a1; r++) { const shift = kind.surf === 'timber' ? dice(r, 3, i) * long : r % 2 ? long / 2 : 0; for (let q = Math.floor((c0 - shift) / long); q * long + shift < c1; q++) {
          const d = dice(r, q, i, 4); if (d > kind.keep) continue;
          const g = 0.022, u0 = r * wide + g, u1 = (r + 1) * wide - g, w0 = q * long + shift + g, w1 = (q + 1) * long + shift - g, s = overlap(part, [[ux * u0 + vx * w0, uz * u0 + vz * w0], [ux * u1 + vx * w0, uz * u1 + vz * w0], [ux * u1 + vx * w1, uz * u1 + vz * w1], [ux * u0 + vx * w1, uz * u0 + vz * w1]]);
          if (s.length < 3) continue; const sink = (dice(r, q, i, 5) - 0.7) * 0.03, tip = (dice(r, q, i, 6) - 0.5) * 0.02;
          flat(m, s, (x, z) => h(x, z) + sink + tip * ((x * ux + z * uz) - u0), mixLay(kind.c[0], kind.c[1], dice(r, q, i, 7), 0.82 + 0.32 * dice(r, q, i, 8), kind.surf, L));
        } }
      }
      if (thick) flat(m, part, (x, z) => h(x, z) - thick, mixLay('#5b4630', '#3f3022', 0.5, 0.7, 'timber', L), false);
    }
  }
}
/** Where one floor ends over another: courses of stone, each a little out of line. */
/** `made`: somebody has built by hand what one would see there. */
export function layLedges(m: Mason, t: Tier, s: Stone, made: (x: number, z: number) => boolean = () => false): void {
  for (const l of [...t.ledges, ...(t.sheet > 0 ? t.drops : [])]) {
    const len = Math.hypot(l.bx - l.ax, l.bz - l.az); if (len < 0.05 || made((l.ax + l.bx) / 2 + l.nx * 0.6, (l.az + l.bz) / 2 + l.nz * 0.6)) continue;
    const lift = t.sheet > 0, loA = lift ? l.hiA - 0.55 : l.loA - 0.4, loB = lift ? l.hiB - 0.55 : l.loB - 0.4;
    // The normal looks to the lower side; whoever stands there has a on his … whichever hand: turned so that the face looks at him.
    const flip = (l.bx - l.ax) * l.nz - (l.bz - l.az) * l.nx > 0, A: V3 = [l.ax, l.hiA, l.az], B: V3 = [l.bx, l.hiB, l.bz], a: V3 = [l.ax, loA, l.az], b: V3 = [l.bx, loB, l.bz], lay = lift ? mixLay('#5b4630', '#3f3022', dice(Math.round(l.ax * 3), Math.round(l.az * 3), 1), 0.8, 'timber', L) : ashlar(s, l.ax + l.az, l.hiA, 0.92);
    if (flip) m.quad(a, b, B, A, lay, { k: [0.7, 0.7, 1, 1] }); else m.quad(b, a, A, B, lay, { k: [0.7, 0.7, 1, 1] });
  }
}
/** What stands along the outline and one looks over. Walls are in rooms.ts. */
export function layWalls(m: Mason, t: Tier, s: Stone): void {
  for (const w of footed(t)) {
    if (w.kind !== 'parapet' && w.kind !== 'kerb') continue;
    const len = Math.hypot(w.bx - w.ax, w.bz - w.az); if (len < 0.05) continue;
    const dx = (w.bx - w.ax) / len, dz = (w.bz - w.az) / len, right = dx * w.nz - dz * w.nx > 0, thick = w.kind === 'parapet' ? 0.42 : 0.6, tall = w.kind === 'parapet' ? 1.1 : 0.5;
    // In a frame of its own: x along it, z into the room.
    const ox = right ? w.ax : w.bx, oz = right ? w.az : w.bz, yaw = Math.atan2(w.nx, w.nz), ya = right ? w.ya : w.yb, yb = right ? w.yb : w.ya;
    m.at(ox, 0, oz, yaw, () => {
      const n = Math.max(1, Math.round(len / 1.25)); for (let i = 0; i < n; i++) { const a = (i / n) * len, b = ((i + 1) / n) * len, y = ya + (yb - ya) * ((i + 0.5) / n), q = dice(Math.round((ox + a) * 3), Math.round(oz * 3), 2), h = tall - (q > 0.9 ? tall * 0.35 : 0); m.box(a + 0.01, y - 0.6, -thick, b - 0.01, y + h - 0.16, 0, ashlar(s, a + ox, i), 'b'); m.box(a, y + h - 0.16, -thick - 0.06, b, y + h, 0.06, trimmed(s, q), 'b'); }
    });
  }
}
