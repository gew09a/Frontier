import { cos, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';
import { reachOf } from './clear.ts';

/**
 * How a thing stands on ground that is not level: how high its middle, and by how much it rises per metre to its right and
 * to its front. Posts stay upright and feet stay on the ground; a fence runs down a bank as the bank does, and nothing
 * hangs in the air at one end. Houses and whatever is built with a level have a yard levelled for them instead (they get 0, 0).
 */
export interface Stand { readonly y: number; readonly right: number; readonly front: number }
/** Built with a level, or meant to stand like that. */
const LEVEL = /cottage|house|longhouse|lodge|^inn|smithy|^store|armory|guildhall|stables|chapel|barn|mill|tower|crypt|keep|hall|pavilion|tent|burnt|broken|ruin_house|stair|step|cliff|cut_face|entrance|dock|boardwalk|bridge|boat|raft|stilt|spire|crane|statue|shepherd|saint|straw_king|faceless|obelisk|outlook|scaffold|beacon|hut|sail|carpet_roof|hay_cover|market|abbey|castle|throne|silk_tree|fallen_oak|kiln|forge|fountain|clamp/;
/** Comes in rows, and follows whatever it goes over. */
const ROW = /fence|hedge|low_wall|fold_wall|palisade|spike_wall|barricade|stakes|_rail|red_thread|bee_bole|cord_wood|ruin_wall|stone_wall|castle_wall|abbey_wall|gate|_arch/;
/** What the Elderwood is known for and people have set up there: a gate, too, where it has no wall to follow. */
const UPRIGHT = /^(moss_gate|barrel_stack|resin_still|spoon_table|great_spoon|ear_stone|last_lamp)$/;
/** What has grown there: its foot goes along with the ground, as with every tree, and only its trunk is upright (client env/lie.ts). */
export const GROWN = /^(ringed_trunk|named_tree|gold_tree|moth_tree|heart_oak|great_stump)$/;
export const isLevel = (kind: string): boolean => UPRIGHT.test(kind) || GROWN.test(kind) || (LEVEL.test(kind) && !ROW.test(kind));
export function leanOf(s: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>, land: (x: number, z: number) => number, reach: readonly [number, number, number, number] = reachOf(s.kind)): Stand {
  const y = land(s.x, s.z); if (isLevel(s.kind)) return { y, right: 0, front: 0 };
  const f = FOOTPRINTS[s.kind]?.k, k = f === 'box' ? 1 : s.s, u0 = reach[0] * s.s * 0.85, u1 = reach[1] * s.s * 0.85, v0 = reach[2] * k * 0.85, v1 = reach[3] * k * 0.85;
  return leanAt(s.x, s.z, s.yaw, u0, u1, v0, v1, ROW.test(s.kind) ? 0.9 : 0.4, land);
}
export function leanAt(x: number, z: number, yaw: number, u0: number, u1: number, v0: number, v1: number, most: number, land: (x: number, z: number) => number): Stand {
  const c = cos(yaw), n = sin(yaw), at = (u: number, v: number): number => land(x + u * c + v * n, z - u * n + v * c), hold = (v: number): number => Math.max(-most, Math.min(most, v)), y = land(x, z);
  const right = u1 - u0 < 0.5 ? 0 : hold((at(u1, 0) - at(u0, 0)) / (u1 - u0)), front = v1 - v0 < 0.5 ? 0 : hold((at(0, v1) - at(0, v0)) / (v1 - v0));
  // Down until no corner of it hangs; the earth comes up at the others, and hides less than a hand of it.
  let low = 0; for (const u of [u0, 0, u1]) for (const v of [v0, 0, v1]) low = Math.min(low, at(u, v) - y - u * right - v * front);
  return { y: y + Math.max(low, -0.28), right, front };
}
/** So deep the piers under a gate go. */
const PIER_M = 3.9;
/**
 * A gate across a slope: nobody can hang doors in an opening that leans, so it is level, on two piers, and the hill rises beside it.
 * As high as the way is in the middle, and a little lower where the doors would hang in the air on one side.
 */
export function gateSeat(kind: Structure['kind'], x: number, z: number, yaw: number, land: (x: number, z: number) => number): { y: number; foot: number } {
  const f = FOOTPRINTS[kind]; if (f.k !== 'gate') return { y: land(x, z), foot: 0 };
  const c = cos(yaw), n = sin(yaw), at = (u: number, v: number): number => land(x + u * c + v * n, z - u * n + v * c), mid = at(0, 0), door = Math.min(at(f.open, 0), at(-f.open, 0));
  let low = mid; for (const u of [f.open, f.hx]) for (const v of [-f.hz, f.hz]) low = Math.min(low, at(u, v), at(-u, v));
  const y = Math.min(low + PIER_M, mid - Math.min(0.5, Math.max(0, mid - door) * 0.4)); return { y, foot: y - low };
}
