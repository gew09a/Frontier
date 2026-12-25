import { CELL_M, PLACES, realmCell } from '@frontier/shared';
import { halfOf, type Keep } from '@frontier/shared/settlements';

/**
 * What the authors of the regions have put down, as settlements see it. A town grows around graves, camps and
 * other people's fences, never over them. Only the server asks: it knows every region at any time, and tells the
 * clients with the news about a place, so that both sides plan around the same things.
 */
const SIGHT_M = 262, GRAIN_M = 6;

function* thingsNear(x: number, z: number, r: number): Iterable<Keep> {
  for (let cx = Math.floor((x - r) / CELL_M); cx <= Math.floor((x + r) / CELL_M); cx++) for (let cz = Math.floor((z - r) / CELL_M); cz <= Math.floor((z + r) / CELL_M); cz++) {
    const c = realmCell(cx, cz);
    for (const s of c.structures) { const { hx, hz } = halfOf(s.kind); yield { x: s.x, z: s.z, r: Math.hypot(hx, hz) * s.s }; }
    for (const t of c.things) yield { x: t.x, z: t.z, r: 1.2 };
    for (const v of c.villagers) yield { x: v.x, z: v.z, r: 1 };
  }
}
/** A circle for everything that stands there, but none for what lies within a larger one beside it: a gibbet by a fence is still a gibbet. */
export function keepsNear(x: number, z: number): Keep[] {
  const found = new Map<string, Keep[]>();
  for (const k of thingsNear(x, z, SIGHT_M)) {
    if (Math.hypot(k.x - x, k.z - z) > SIGHT_M) continue;
    const at = `${Math.round(k.x / GRAIN_M)},${Math.round(k.z / GRAIN_M)}`, one: Keep = { x: Math.round(k.x), z: Math.round(k.z), r: Math.round((k.r + 0.5) * 2) / 2 }, here = found.get(at) ?? [], holds = (a: Keep, b: Keep): boolean => Math.hypot(a.x - b.x, a.z - b.z) + b.r <= a.r + 0.5;
    if (here.some((o) => holds(o, one))) continue; found.set(at, [...here.filter((o) => !holds(one, o)), one]);
  }
  return [...found.values()].flat();
}

/** Why nobody may plant a charter here, if it is because of a region. */
export function heldByRegion(x: number, z: number): string | null {
  for (const p of Object.values(PLACES)) {
    if (p.region === null) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (p.hub && d < p.r + 160) return `This is ${p.name}'s ground. They would have words with you.`;
    if (!p.hub && p.levels && d < p.r * 0.6) return `Not in the middle of ${p.name}. Nobody would sleep.`;
  }
  for (const k of thingsNear(x, z, 46)) if (Math.hypot(k.x - x, k.z - z) < 40 + k.r) return 'Somebody has left something here. Find clear ground.';
  return null;
}
