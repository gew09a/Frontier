import type { RegionId } from '../continent/api.ts';
import { contSlope, regionAt, rimAt, theLand } from '../continent/index.ts';
import { GRID, nodeOf } from './cell.ts';
import { onFoot } from './foot.ts';
import { dry, surveyOf } from './ground.ts';
import { SHAPED } from './pins.ts';

/**
 * Where the dice of the wild layer (cell.ts) would put somebody on level ground that nobody gets up to: the tops and ledges of a country with
 * walls. Known once the country is laid out, because no server has the time to walk over all of it; two numbers for each such square of the dice.
 */
export function aloftIn(region: RegionId): number[] | null {
  if (!SHAPED.includes(region) || !theLand().sampleGrid) return null;
  const s = surveyOf(region)!, f = onFoot(region), out: number[] = [];
  for (let gx = Math.floor(s.minX / GRID) - 8; gx <= Math.ceil(s.maxX / GRID) + 8; gx++) for (let gz = Math.floor(s.minZ / GRID) - 8; gz <= Math.ceil(s.maxZ / GRID) + 8; gz++) {
    const p = nodeOf(gx, gz); if (regionAt(p.x, p.z) === region && dry(p.x, p.z) && contSlope(p.x, p.z, 3) <= 0.6 && !f.reach(p.x, p.z, 3)) out.push(gx, gz);
  }
  return out;
}
/**
 * The same for the open country (open.ts), which throws no dice of its own but tries a dozen spots round about: there it is not enough to know which
 * squares are bad. So the whole country goes with the plan in squares of four metres, row by row, how many one after the other nobody gets to and
 * how many somebody does, in turns. A square counts where three of its four quarters do.
 */
export interface Feet { /** The first square, and how many there are across. */ x: number; z: number; n: number; runs: readonly number[] }
const FOOT = 4;
export function feetIn(region: RegionId): Feet | null {
  if (!SHAPED.includes(region) || !theLand().sampleGrid) return null;
  const s = surveyOf(region)!, f = onFoot(region), x = Math.floor(s.minX / FOOT), z = Math.floor(s.minZ / FOOT), n = Math.ceil(s.maxX / FOOT) - x + 1, rows = Math.ceil(s.maxZ / FOOT) - z + 1, runs: number[] = []; let on = false, long = 0;
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const mx = (x + i + 0.5) * FOOT, mz = (z + k + 0.5) * FOOT; let quarters = 0;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) if (f.reach(mx + dx, mz + dz, 0)) quarters++;
    // Within the rim of a dungeon under the open sky lives nobody but the dungeon.
    if ((quarters >= 3 && !rimAt(mx, mz)) !== on) { runs.push(long); long = 0; on = !on; }
    long++;
  }
  if (on) runs.push(long);
  return { x, z, n, runs };
}
const maps = new WeakMap<Feet, Uint8Array>();
/** Does one get there on foot? Where nobody has asked, everywhere. */
export function afoot(feet: Feet | undefined, x: number, z: number): boolean {
  if (!feet) return true;
  let m = maps.get(feet); if (!m) { m = new Uint8Array(feet.runs.reduce((a, b) => a + b, 0)); let at = 0; feet.runs.forEach((l, i) => { if (i % 2 === 1) m!.fill(1, at, at + l); at += l; }); maps.set(feet, m); }
  const i = Math.floor(x / FOOT) - feet.x, k = Math.floor(z / FOOT) - feet.z;
  return i >= 0 && i < feet.n && k >= 0 && m[k * feet.n + i] === 1;
}
const known = new WeakMap<readonly number[], Set<number>>(), keyOf = (gx: number, gz: number): number => gx * 4096 + gz;
export function isAloft(list: readonly number[] | undefined, gx: number, gz: number): boolean {
  if (!list) return false;
  let s = known.get(list); if (!s) { s = new Set(); for (let i = 0; i < list.length; i += 2) s.add(keyOf(list[i]!, list[i + 1]!)); known.set(list, s); }
  return s.has(keyOf(gx, gz));
}
