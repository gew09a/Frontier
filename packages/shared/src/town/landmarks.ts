import type { StructureKind } from '../frontier/layout.ts';
import { over } from './market.ts';
import type { Ground } from './furnish.ts';
import { far, from, seenFrom, within, type Line, type Pt } from './shape.ts';
import type { Market, Plot, TownStage } from './types.ts';

/**
 * By what one tells from afar how much a place has become, whoever stands on its green and whoever comes up the road. It belongs to
 * nobody, costs nobody anything, and takes nothing from the ground that is kept for the steward: a town has a belfry on its hall; a city pulls
 * down the lord's old barn and builds its minster there, and begins a tower on the nearest of its small squares; the largest have both, houses of
 * five and six storeys round the market, the colours out all over it, and a gate on every high road that nobody forgets.
 */
export const HALL: Readonly<Record<TownStage, StructureKind | null>> = { 1: null, 2: null, 3: null, 4: null, 5: 'town_hall', 6: 'town_hall', 7: 'town_hall' };
/** The smallest corner a tower with thick walls fits on. */
const TOWER = { w: 9.6, d: 7.8 } as const;

/** So far to the side of the middle of its plot a great church may stand: in the middle if it can, and otherwise wherever the ground is wide enough, for a plot between two old lanes is seldom a square. */
export const ASIDE: readonly number[] = [0, -1.2, 1.2, -2.4, 2.4, -3.6, 3.6, -4.8, 4.8];

export interface Sign { kind: StructureKind; state?: 'works' }
/** How high the roofs are that a tower has to look over, by where they stand. */
const ROOFS: Readonly<Record<Plot['address'], number>> = { market: 15, main: 12, side: 9, lane: 7.5 }, TOP_M = 22;
/** From how much of the market one would see the upper part of a tower on this plot, over the houses that stand at the front of theirs. */
function shows(c: Plot, plots: readonly Plot[], rim: readonly Pt[], ground: (x: number, z: number) => number): number {
  const to = from(c, 0, -c.d / 2), xs = rim.map((p) => p.x), zs = rim.map((p) => p.z), x1 = Math.max(...xs), z1 = Math.max(...zs), foot = ground(to.x, to.z); let n = 0, seen = 0;
  const houses = plots.filter((p) => p !== c && p.use !== 'green' && p.use !== 'orchard' && p.use !== 'yard' && p.kind !== 'tree_ring').map((p) => ({ p, roof: ground(p.x, p.z) + ROOFS[p.address] }));
  for (let x = Math.min(...xs) + 3; x < x1; x += 6) for (let z = Math.min(...zs) + 3; z < z1; z += 6) {
    if (!within(rim, x, z)) continue; n++; const l = far({ x, z }, to), eye = ground(x, z) + 1.9; let free = true;
    // Over the roofs between, and over the rise the town lies on.
    for (let q = 2; q < l - 4 && free; q += 2) { const y = eye + ((foot + TOP_M - eye) * q) / l, at = { x: x + ((to.x - x) * q) / l, z: z + ((to.z - z) * q) / l }; if (ground(at.x, at.z) > y) { free = false; break; } for (const { p, roof } of houses) { if (roof < y || Math.abs(p.x - at.x) > 16 || Math.abs(p.z - at.z) > 16) continue; const [u, v] = seenFrom(p, at); if (Math.abs(u) < p.w / 2 - 0.4 && v < 0 && v > -Math.min(p.d, 10)) { free = false; break; } } }
    if (free) seen++;
  }
  return n ? seen / n : 0;
}
/** What stands by now on ground that had something else on it before, plot by plot. `fits`: whether a thing so wide and so deep finds level, dry and free ground on a plot. */
export function signsOf(plots: readonly Plot[], mid: Pt & { rim?: readonly Pt[] }, stage: TownStage, fits: (p: Plot, w: number, d: number) => boolean, ground: (x: number, z: number) => number = () => 0): ReadonlyMap<number, Sign> {
  const out = new Map<number, Sign>(); if (stage < 6) return out;
  const barn = plots.find((p) => p.kind === 'tithe_barn' && fits(p, 10.8, 19.4)); if (barn) out.set(barn.id, { kind: 'minster' });
  // On the edge of a cliff, or where the lanes leave no room, nobody builds a church. There the tower has to do, and a city has it already.
  const corners = plots.filter((p) => p.kind === 'tree_ring' && p.w >= TOWER.w && p.d >= TOWER.d).sort((a, b) => far(a, mid) - far(b, mid)), first = corners[0];
  // The nearest, as long as it shows: a tower that has to be looked for from the market is built on one of the next squares, where the roofs before it leave it free.
  let corner = first; if (first && mid.rim) { let most = shows(first, plots, mid.rim, ground) + 0.12; for (const c of corners.slice(1, 6)) { const v = shows(c, plots, mid.rim, ground); if (v > most) { most = v; corner = c; } } }
  if (corner) out.set(corner.id, stage >= 7 || !barn ? { kind: 'great_tower' } : { kind: 'great_tower', state: 'works' });
  return out;
}
/** Metres from the middle up to which people have money enough to build as high as that. */
const RICH_M = 56;
/** How probable it is that somebody has built five storeys here. */
export const richAt = (p: Plot, mid: Pt, stage: number): number => (stage < 7 || far(p, mid) > RICH_M ? 0 : ({ market: 1, main: 0.75, side: 0.3, lane: 0 })[p.address]);
/** The gate where a high road goes through the wall: of logs like the wall for a town, of stone for a city whatever its wall is made of, and for the largest one that is a building in itself. */
export const gateAt = (kind: StructureKind, at: Pt, roads: readonly Line[], stage: number): StructureKind => (stage < 6 || (kind !== 'palisade_gate' && kind !== 'stone_gate') || !roads.some((l) => l.near(at).d < 4) ? kind : stage >= 7 ? 'great_gate' : 'stone_gate');
/** Poles with the town's colours, all the way round the market. */
export function colours(g: Ground, m: Market, seed: number): void {
  const at = over(m); for (let i = 0; i < 7; i++) for (const f of [0.045, 0.955]) for (const t of [0.13, 0.15, 0.11]) { const p = at(t + i * 0.125, f); if (g.put('banner', p.x, p.z, m.yaw + (f > 0.5 ? Math.PI : 0), { seed: seed + i, gap: 0.35 })) break; }
}
