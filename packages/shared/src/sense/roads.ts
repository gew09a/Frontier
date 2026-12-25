import { cos, hypot, sin } from '../exact.ts';
import { extentOf, overSurface, type Drawn, type Ground, type Trouble } from './drawn.ts';

/** What a road goes over, under or through. Its posts may stand at the edge, never in the way. */
export const THROUGH = /gate|_arch$|^hedge_arch$|bridge|bunting|washing|horn_arch|barrow_door|tree_lights/;
/** What a road is made of, or what lies flat in it. */
export const PART_OF = /^(rails|duckboard|broad_step|log_step|boardwalk|dock|jetty|gallery_frame|gallery_vault|rosette)$/;
const HOUSE = /cottage|longhouse|lodge|^inn|townhouse|fine_house|smithy|^store|armory|guildhall|storehouse|warehouse|stables|watch_house|harbour_house|chapel|barn(?!_)|windmill|mage_tower|stilt_house|reed_hut|stilt_hut|crypt|keep|host_hall|host_pavilion/;
/** Has somebody built it to go in at a door? A ruin has no front any more. */
export const isHouse = (kind: string): boolean => HOUSE.test(kind) && !INSIDE.test(kind) && !/ruin|burnt/.test(kind);
/** What a house looks like from inside: drawn in the same place, and seen instead of it. */
export const INSIDE = /_in$|_room$/;

/** Metres that stay free beside a road; and before a house, so that whoever steps out of the door does not step under a cart. */
export const VERGE = 0.5, HOUSE_M = 1.5;
/** As high as a rider. Under the other height nobody notices anything; on the floor of a gate or a bridge a stone may lie that one steps over, and under its beam one may have to duck. */
const OVER = 2.5, UNDER = 0.14;
/** A house whose middle is this close to the edge of a road belongs to that road. */
const BESIDE = 8;

/** Nothing reaches into a road as it is drawn, or half a metre beyond, as high as a rider: neither wall nor rock nor signpost. */
export function inRoads(list: readonly Drawn[], g: Ground): Trouble[] {
  const out: Trouble[] = [];
  for (const d of list) {
    if (PART_OF.test(d.kind) || INSIDE.test(d.kind)) continue;
    const e = extentOf(d), mid = hypot(e.x1 - e.x0, e.z1 - e.z0) / 2; if (g.road((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2) > mid + HOUSE_M) continue;
    const home = isHouse(d.kind), gate = THROUGH.test(d.kind), need = gate ? -0.5 : home ? HOUSE_M : VERGE, under = gate ? 0.35 : UNDER, over = gate ? 2.2 : OVER; let least = Infinity, x = 0, z = 0;
    overSurface(d, 0.4, (px, py, pz) => { const r = g.road(px, pz); if (r >= least || r >= need) return; const h = py - g.walk(px, pz); if (h > under && h < over) { least = r; x = px; z = pz; } });
    if (least < need - 0.02) out.push({ rule: home ? 'house' : 'road', what: d.kind, x: d.x, z: d.z, much: need - least, say: least < 0 ? `reaches ${(-least).toFixed(1)} m into the road at ${x.toFixed(1)}, ${z.toFixed(1)}` : `stands ${least.toFixed(1)} m from the road` });
  }
  return out;
}
/** A house beside a road shows it its door or its side, never its back. */
export function doorsToRoads(list: readonly Drawn[], g: Ground): Trouble[] {
  const out: Trouble[] = [];
  for (const d of list) {
    if (!isHouse(d.kind) || g.road(d.x, d.z) > BESIDE) continue;
    const s = sin(d.yaw), c = cos(d.yaw), front = g.road(d.x + s * 2, d.z + c * 2), back = g.road(d.x - s * 2, d.z - c * 2), away = (front - back) / 4;
    if (away > 0.35) out.push({ rule: 'door', what: d.kind, x: d.x, z: d.z, much: away, say: 'turns its back to the road' });
  }
  return out;
}
/** What keeps people out. */
const WALL = /^(palisade|stone_wall|castle_wall|spike_wall|obsidian_wall|host_palisade|host_wall|frozen_wall|temple_wall)$/;
/** Where a road goes through a wall there is a gate; and a gate stands in a wall, a fence or a hedge, or marks where a place begins. `ends`: where a piece of wall ends, both of them. */
export function gatesInWalls(list: readonly Drawn[], ways: readonly { readonly points: readonly { readonly x: number; readonly z: number }[] }[]): Trouble[] {
  const out: Trouble[] = [], walls = list.filter((d) => WALL.test(d.kind)).map((d) => { const { p } = d.model; let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]!); x1 = Math.max(x1, p[i]!); } const c = cos(d.yaw), s = sin(d.yaw); return { d, a: [d.x + x0 * d.sx * c, d.z - x0 * d.sx * s] as const, b: [d.x + x1 * d.sx * c, d.z - x1 * d.sx * s] as const }; }), gates = list.filter((d) => THROUGH.test(d.kind));
  for (const w of ways) for (let i = 0; i + 1 < w.points.length; i++) {
    const p = w.points[i]!, q = w.points[i + 1]!;
    // A road that passes between two ends of walls less than twelve metres apart goes through a wall.
    for (const m of walls) for (const n of walls) {
      if (m === n) continue;
      for (const e of [m.a, m.b]) for (const f of [n.a, n.b]) {
        const gap = hypot(e[0] - f[0], e[1] - f[1]); if (gap > 12 || gap < 1 || e[0] > f[0] || (e[0] === f[0] && e[1] > f[1])) continue;
        const side = (x: number, z: number): number => (f[0] - e[0]) * (z - e[1]) - (f[1] - e[1]) * (x - e[0]), over = (x: number, z: number): number => (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x);
        if (side(p.x, p.z) > 0 === side(q.x, q.z) > 0 || over(e[0], e[1]) > 0 === over(f[0], f[1]) > 0) continue;
        const x = (e[0] + f[0]) / 2, z = (e[1] + f[1]) / 2; if (!gates.some((o) => hypot(o.x - x, o.z - z) < 4.5) && !out.some((o) => hypot(o.x - x, o.z - z) < 6)) out.push({ rule: 'gate', what: m.d.kind, x, z, much: gap, say: `a road goes through a gap of ${gap.toFixed(1)} m without a gate` });
      }
    }
  }
  return out;
}
