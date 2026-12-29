import { MOUTH_REACH, UNDER_M, buildNav, cellAt, navField, sheetOf, straightWay, theMouths, trueX, wayPoint, xFor, type Cave, type Mouth, type NavField, type NavGrid } from '@frontier/shared';
import type { Zone } from '../zone.ts';

/**
 * The way through a cave: corners, pillars, and the mouth. Whoever is after somebody on the other side of the line goes to the line
 * first; stepping over it he is on the other side as well (shared/caves/under.ts). One sheet of ways for each cave, made when the
 * first of its beasts wants to go anywhere, and a few goals remembered: a pack has one and the same.
 */
interface Ways { grid: NavGrid; fields: Map<number, NavField> }
const known = new WeakMap<Cave, Ways>();
const GOALS = 24, REACH_M = 600;
/** So far behind the line it has to go to be over it. */
const OVER_M = 1.2;
const to = { x: 0, z: 0 };

function waysOf(zone: Zone, cave: Cave): Ways {
  let w = known.get(cave);
  if (!w) {
    const { sheet, def } = cave, off = def.sheet * UNDER_M, { collision: c } = zone;
    const box = { minX: sheet.minX + off, minZ: sheet.minZ, maxX: sheet.minX + off + sheet.cols / 2, maxZ: sheet.minZ + sheet.rows / 2 };
    const world = { bounds: box, height: c.height, query: c.query, ...(c.climb === undefined ? {} : { climb: c.climb }) };
    known.set(cave, w = { grid: buildNav(world, (x, z) => !(c.rock?.(x, z) ?? false)), fields: new Map() });
  }
  return w;
}
/** Worked out while the server starts: a tenth of a second is two ticks for everybody on the continent. */
export const knowCave = (zone: Zone, c: Cave): void => { waysOf(zone, c); };
export const knowCaves = (zone: Zone): void => { for (const c of zone.underland?.caves ?? []) waysOf(zone, c); };
/** The mouth to take from this sheet to that one, nearest to here. */
function mouthTo(x: number, z: number, sheet: number): Mouth | null {
  const at = sheetOf(x), tx = trueX(x);
  let best: Mouth | null = null, near = Infinity;
  for (const m of theMouths()) {
    if (!((m.from === at && m.to === sheet) || (m.to === at && m.from === sheet))) continue;
    const d = Math.hypot(m.x - tx, m.z - z);
    if (d < near) { near = d; best = m; }
  }
  return best;
}
/** Where to head for on the way from (x, z) to there, or null: straight on. One object, overwritten by every call. */
export function caveWay(zone: Zone, x: number, z: number, gx: number, gz: number): { x: number; z: number } | null {
  const { underland } = zone;
  if (!underland) return null;
  const at = sheetOf(x), goal = sheetOf(gx);
  if (at === 0 && goal === 0) return null;
  let tx = gx, tz = gz, across = false;
  if (at !== goal) {
    // More than one line between them: the next one first.
    const m = mouthTo(x, z, goal) ?? mouthTo(x, z, at === 0 ? 1 : at - 1);
    if (!m || (at === 0 && Math.hypot(m.x - x, m.z - z) > MOUTH_REACH * 2)) return null;
    const k = m.from === at ? OVER_M : -OVER_M;
    tx = m.x + Math.sin(m.yaw) * k + at * UNDER_M; tz = m.z + Math.cos(m.yaw) * k; across = true;
  }
  if (at === 0) { to.x = tx; to.z = tz; return to; }
  const cave = underland.caveAt(x, z);
  if (cave) {
    const w = waysOf(zone, cave), from = cellAt(w.grid, x, z), end = cellAt(w.grid, tx, tz);
    if (from >= 0 && end >= 0 && from !== end && !straightWay(w.grid, from, end)) {
      let f = w.fields.get(end);
      if (!f) { if (w.fields.size >= GOALS) w.fields.delete(w.fields.keys().next().value!); w.fields.set(end, f = navField(w.grid, tx, tz, REACH_M)); }
      const p = wayPoint(f, x, z);
      if (p) return p;
    }
  }
  if (!across) return null;
  to.x = tx; to.z = tz;
  return to;
}
/** Where a place lies for this one, and which way to go there: past corners, through the mouth. */
export const goalFor = (zone: Zone, x: number, z: number, gx: number, gz: number): { x: number; z: number } => zone.dungeon ? { x: gx, z: gz } : caveWay(zone, x, z, gx, gz) ?? { x: xFor(x, gx), z: gz };
