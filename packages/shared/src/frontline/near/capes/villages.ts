import { contHeight } from '../../../continent/index.ts';
import { cos, hypot, sin } from '../../../exact.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../../../frontier/layout.ts';
import { mulberry32, type Rng } from '../../../rng.ts';
import { capeBridges, LANDING_M, RAMP_M } from './boards.ts';
import { HAMLETS, HEADS, LIGHTS, MILLS, ROCKS, SOUTH_AT } from './south.ts';

/** The houses of the Southwest Cape: in rows over each other as the rock allows, with a way free from every bridge to the middle. The page draws each village as one thing (client render/frontline/capes/south); what stands in its lanes is drawn like anything else that is built. */
export interface House { readonly kind: StructureKind; readonly x: number; readonly z: number; readonly yaw: number; readonly seed: number; /** Its floor, and how far its walls of stone go down under it. */ readonly y: number; readonly foot: number }
export interface Village { readonly id: string; readonly x: number; readonly z: number; readonly y: number; readonly reach: number; /** On a rock in the sea. */ readonly high: boolean; readonly houses: readonly House[]; /** Lanterns on poles along the lanes. */ readonly lamps: readonly (readonly [x: number, y: number, z: number])[]; /** What else stands about: for the common way of drawing it. */ readonly goods: readonly Structure[] }
const KINDS: readonly (readonly [StructureKind, number])[] = [['gable_house', 0.36], ['high_house', 0.56], ['merchant_house', 0.66], ['fine_house', 0.78], ['townhouse', 0.88], ['cottage', 1]];
const LOOSE: readonly StructureKind[] = ['barrels', 'crates', 'fish_rack', 'barrels', 'rowboat', 'log_pile', 'bench', 'wash_line', 'fish_rack', 'crates', 'sack_heap', 'hand_cart'];

interface Ground { readonly x: number; readonly z: number; readonly long: number; readonly wide: number; readonly turn: number; readonly least: number; readonly high: boolean; readonly free: readonly (readonly [x0: number, z0: number, x1: number, z1: number, half: number])[] }
function build(id: string, seed: number, g: Ground): Village {
  const r: Rng = mulberry32(seed), a = (g.turn * Math.PI) / 180, s = sin(a), c = cos(a), at = (u: number, v: number): readonly [number, number] => [g.x + u * s + v * c, g.z + u * c - v * s], houses: House[] = [], goods: Structure[] = [], lamps: [number, number, number][] = [];
  const blocked = (x: number, z: number, more: number): boolean => g.free.some(([x0, z0, x1, z1, half]) => { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l)) : 0; return hypot(x - x0 - dx * t, z - z0 - dz * t) < half + more; });
  // Lanes lie along the rock: two rows look at each other over each, and back to back the gardens are hardly wider than a door.
  for (let row = -3; row <= 3; row++) {
    const pair = Math.floor((row + 4) / 2) - 2, face = (row + 4) % 2 ? -1 : 1, v0 = pair * 26 + (face > 0 ? 3.5 : 18.5);
    for (let u = -g.long; u <= g.long; u += 6.6 + r() * 2.4) {
      const dice = r(), pick = r(), kind = KINDS.find(([, to]) => pick < to)![0], f = FOOTPRINTS[kind], v = v0 + (r() - 0.5) * 2.6, turned = (r() - 0.5) * 0.24, [x, z] = at(u, v), look = a + (face > 0 ? Math.PI / 2 : -Math.PI / 2) + turned; if (f.k !== 'box' || dice > (g.high ? 0.93 : 0.8)) continue;
      if (Math.abs(u) > g.long || blocked(x, z, 4.6) || houses.some((h) => hypot(h.x - x, h.z - z) < 6.3)) continue;
      const fx = sin(look), fz = cos(look), at4 = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([p, q]) => contHeight(x + fz * f.hx * p! + fx * f.hz * q!, z - fx * f.hx * p! + fz * f.hz * q!)), low = Math.min(...at4), top = Math.max(...at4); if (low < g.least || top - low > 4.2) continue;
      const door = contHeight(x + fx * (f.hz + 0.7), z + fz * (f.hz + 0.7)); houses.push({ kind, x, z, yaw: look, seed: Math.floor(r() * 1e6), y: Math.max(door, (low + top) / 2) + 0.05, foot: Math.max(1.2, top - low + 1.6) });
      // By the door: a lamp, or what nobody has put away.
      const side = r() < 0.5 ? -1 : 1, px = x + fx * (f.hz + 1.5) + fz * side * (f.hx - 0.2), pz = z + fz * (f.hz + 1.5) - fx * side * (f.hx - 0.2), what = r(); if (blocked(px, pz, 0.6) || contHeight(px, pz) < g.least) continue;
      if (what < 0.34) lamps.push([px, contHeight(px, pz), pz]); else if (what < 0.8) goods.push({ kind: LOOSE[Math.floor(r() * LOOSE.length)]!, x: px, z: pz, yaw: look + (r() - 0.5) * 0.6, s: 1, seed: Math.floor(r() * 1e6) });
    }
  }
  return { id, x: g.x, z: g.z, y: contHeight(g.x, g.z), reach: Math.max(g.long, g.wide) + 8, high: g.high, houses, lamps, goods };
}
let made: readonly Village[] | null = null, by: unknown = null;
/** All of them, once the land is there. */
export function capeVillages(): readonly Village[] {
  const bridges = capeBridges(); if (bridges.length === 0) return []; if (made && by === bridges) return made; by = bridges;
  const ways = (x: number, z: number): (readonly [number, number, number, number, number])[] => bridges.flatMap((b) => ([[b.a, -1], [b.b, 1]] as const).filter(([e]) => hypot(e[0] - x, e[2] - z) < 90).map(([e, s]) => { const ux = sin(b.yaw) * s, uz = cos(b.yaw) * s; return [e[0] - ux * 2, e[2] - uz * 2, x, z, 2.6 + (LANDING_M + RAMP_M) * 0] as const; }));
  return made = [
    ...ROCKS.filter((q) => q.has === 'village').map((q, k) => { const x = q.x + SOUTH_AT[0], z = q.z + SOUTH_AT[1]; return build(q.id, 400 + k * 17, { x, z, long: q.long, wide: q.wide, turn: q.turn, least: q.rim - 5, high: true, free: [...ways(x, z), [x, z, x, z, 6.5]] }); }),
    ...HAMLETS.map((h, k) => { const x = h.x + SOUTH_AT[0], z = h.z + SOUTH_AT[1], f = HEADS.cliff!, road = h.id === 'bridgefoot' ? [[f[0] + SOUTH_AT[0] - 20, f[1] + SOUTH_AT[1] - 200, f[0] + SOUTH_AT[0], f[1] + SOUTH_AT[1], 7] as const] : []; return build(h.id, 900 + k * 31, { x, z, long: h.long, wide: h.wide, turn: h.turn, least: h.id === 'sandhaven' ? 0.8 : 20, high: false, free: [[x, z, x, z, 6], ...road, ...MILLS.map(([mx, mz]) => [mx + SOUTH_AT[0], mz + SOUTH_AT[1], mx + SOUTH_AT[0], mz + SOUTH_AT[1], 9] as const)] }); }),
  ];
}
/** The towers: where one is not to be walked through. Half their width at the foot. */
export const LIGHT_R = 5.6, MILL_R = 4.4;
export const capeTowers = (): readonly { readonly x: number; readonly z: number; readonly r: number; readonly h: number; readonly tag: string }[] => [...LIGHTS.map((l) => ({ x: l.x + SOUTH_AT[0], z: l.z + SOUTH_AT[1], r: LIGHT_R, h: l.high, tag: 'cape_light_tower' })), ...MILLS.map(([x, z, s]) => ({ x: x + SOUTH_AT[0], z: z + SOUTH_AT[1], r: MILL_R * s, h: 16, tag: 'cape_mill' }))];
