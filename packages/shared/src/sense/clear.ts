import { cos, hypot, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { REACH, SPREAD } from './reach.ts';
import { STANDS } from './stand.ts';
import { PART_OF, THROUGH, VERGE, HOUSE_M, isHouse } from './roads.ts';

/** What comes in pieces: a piece that crosses a road is left out, because that is where one goes through. */
const ROWS = /wall|fence|hedge$|_rail|barricade|stakes|red_thread|web_veil|hurdle/;
/** Points round what a structure fills as it is drawn, with its middle. */
export function rimOf(s: Structure, step = 0.5): [number, number][] {
  const b = REACH[s.kind] ?? [-0.5, 0.5, -0.5, 0.5], f = FOOTPRINTS[s.kind].k, kx = f === 'gate' ? 1 : s.s, kz = f === 'gate' || f === 'box' ? 1 : s.s, x0 = b[0] * kx, x1 = b[1] * kx, z0 = b[2] * kz, z1 = b[3] * kz, c = cos(s.yaw), n = sin(s.yaw), out: [number, number][] = [], add = (u: number, v: number): void => { out.push([s.x + u * c + v * n, s.z - u * n + v * c]); };
  const nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
  for (let i = 0; i <= nx; i++) { const u = x0 + ((x1 - x0) * i) / nx; add(u, z0); add(u, z1); } for (let i = 1; i < nz; i++) { const v = z0 + ((z1 - z0) * i) / nz; add(x0, v); add(x1, v); } add((x0 + x1) / 2, (z0 + z1) / 2);
  return out;
}
/**
 * Whatever was laid too close to a road steps back from it, as far as it has to and no farther; pieces of walls and fences
 * that cross one are gone. Houses stay: moving one is a decision, so the check says it (inRoads) and somebody makes it.
 */
export function besideRoads(list: readonly Structure[], road: (x: number, z: number) => number, stays: (s: Structure) => boolean = () => false): Structure[] {
  const far = (s: Structure): number => { const b = REACH[s.kind] ?? [-0.5, 0.5, -0.5, 0.5]; return Math.max(...b.map(Math.abs)) * 1.42 * Math.max(1, s.s); };
  return list.flatMap((s): Structure[] => {
    if (THROUGH.test(s.kind) || PART_OF.test(s.kind) || isHouse(s.kind) || stays(s) || road(s.x, s.z) > far(s) + VERGE) return [s];
    let x = s.x, z = s.z, moved = 0;
    for (let i = 0; i < 14; i++) {
      let least = Infinity, px = x, pz = z; for (const [u, v] of rimOf({ ...s, x, z })) { const d = road(u, v); if (d < least) { least = d; px = u; pz = v; } }
      const short = VERGE + (STANDS[s.kind] === 'lies' ? 0.13 : 0.06) - least; if (short <= 0) return [moved ? { ...s, x, z } : s];
      if (ROWS.test(s.kind) && moved + short > 1.1) return [];
      // Away from the road, seen from where it reaches in, unless that point lies on the far side of it.
      const e = 0.25; let gx = road(x + e, z) - road(x - e, z), gz = road(x, z + e) - road(x, z - e); if (hypot(gx, gz) < 0.05) { gx = road(px + e, pz) - road(px - e, pz); gz = road(px, pz + e) - road(px, pz - e); } const l = hypot(gx, gz) || 1;
      x += (gx / l) * Math.min(short, 1); z += (gz / l) * Math.min(short, 1); moved += Math.min(short, 1);
    }
    return [{ ...s, x, z }];
  });
}
/** Room beside a road for something that grows or lies there, whichever way it is turned. */
export const clearOf = (kind: string, s: number, road: number): boolean => road >= (SPREAD[kind] ?? Math.max(...(REACH[kind as StructureKind] ?? [0.6]).map(Math.abs))) * s + VERGE;
/** A circle round a structure that nothing of it leaves by much: for whoever scatters things between. */
export const roundOf = (s: Structure): number => { const b = reachOf(s.kind), f = FOOTPRINTS[s.kind], k = f.k === 'box' ? 1 : s.s; return Math.max(f.k === 'none' ? 1.5 : 0, hypot(Math.max(-b[0], b[1]) * s.s, Math.max(-b[2], b[3]) * k) * 0.92); };
export const reachOf = (kind: StructureKind): readonly [number, number, number, number] => REACH[kind] ?? [-0.5, 0.5, -0.5, 0.5];

/** What only makes sense in a row. */
const FENCES = /^(fence|iron_fence|low_wall|fold_wall|palisade|spike_wall|stone_wall|castle_wall|host_palisade|obsidian_wall|host_wall)$/;
/** Metres from a point to the outline of a structure. */
const offIt = (s: Structure, x: number, z: number): number => { const b = reachOf(s.kind), k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw), dx = x - s.x, dz = z - s.z, u = dx * c - dz * n, v = dx * n + dz * c; return hypot(Math.max(b[0] * s.s - u, 0, u - b[1] * s.s), Math.max(b[2] * k - v, 0, v - b[3] * k)); };
/** Pieces of fences and walls that stand all by themselves, with nothing at either end: they fence nothing, so nobody has put them there. */
export function lonePieces(list: readonly Structure[]): Structure[] {
  return list.filter((s) => {
    if (!FENCES.test(s.kind)) return false; const b = reachOf(s.kind), c = cos(s.yaw), n = sin(s.yaw);
    return !list.some((o) => o !== s && Math.abs(o.x - s.x) < 14 && Math.abs(o.z - s.z) < 14 && [b[0], b[1]].some((u) => offIt(o, s.x + u * s.s * c, s.z - u * s.s * n) < 1.2));
  });
}
