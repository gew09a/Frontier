import { CELL_M, type Land } from '../../continent/api.ts';
import { askedOf, endRoads, landFrom, theLand, type LandData } from '../../continent/index.ts';
import { forgetCellsIn } from '../../continent/ground.ts';
import { BLEND_M, joinLands, withinArea, type JoinedLand, type NearLines } from '../../continent/joined.ts';
import { NEAR_LANDS, metersTo, type NearLand } from './lands.ts';

/** The neighbors as this process, page or helper thread has them. */
let joined: JoinedLand | null = null;
/** The coast with its roads whole, as it is without neighbors. */
let whole: Land | null = null;
/** The coast out of its file. Its roads run on over its border for a hundred metres, down into nothing: where there is a neighbor they end where his ground has taken over (`BLEND_M`), and are his from there. */
export function coastFrom(data: LandData): Land { if (NEAR_LANDS.length === 0) return landFrom(data); whole = landFrom(data); return landFrom(endRoads(data, (x, z) => NEAR_LANDS.some((n) => withinArea(n.area, x, z) > BLEND_M))); }
/** The coast with the lines of all of its neighbors: what is installed in the place of the coast alone. */
export function joinNeighbors(coast: Land, lines: (id: string) => NearLines): Land { return NEAR_LANDS.length === 0 ? coast : joined = joinLands(coast, NEAR_LANDS.map((place) => ({ place, lines: lines(place.id) }))); }
/** The coast's own land, whether a neighbor's ground is here or not: whoever works out something that server and page have to agree on asks this one, and gets what he would get without neighbors. */
export const theCoast = (): Land => (joined && (whole ?? joined.first)) ?? theLand();
/** Everything that is asked of the land in `f` is asked of the coast alone. The net of the outposts is worked out so: its key has to be the same with neighbors and without, or a saved front would begin anew. */
export const onCoast = <T>(f: () => T): T => { const c = theCoast(); return c === theLand() ? f() : askedOf(c, f); };
export const neighborHere = (id: string): boolean => joined?.has(id) ?? false;

export type Touches = (x0: number, z0: number, x1: number, z1: number) => boolean;
const heard = new Set<(touches: Touches, n: NearLand) => void>();
/** Told when a neighbor's ground has come or gone here: whoever keeps what he has worked out from the land gives up what `touches` a square. Gives back how to stop it. */
export function onNear(f: (touches: Touches, n: NearLand) => void): () => void { if (NEAR_LANDS.length === 0) return () => {}; heard.add(f); return () => { heard.delete(f); }; }
/** The square round its area; with it a cell is told in no time, and what is forgotten without need is worked out again. */
const touching = (n: NearLand): Touches => { const xs = n.area.map((p) => p[0]), zs = n.area.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs); return (x0, z0, x1, z1) => x1 >= a && x0 <= b && z1 >= c && z0 <= d && (x1 - x0 > 256 || metersTo(n, (x0 + x1) / 2, (z0 + z1) / 2) <= (x1 - x0) * 0.75); };
function tell(n: NearLand): void { const t = touching(n); forgetCellsIn((cx, cz) => t(cx * CELL_M, cz * CELL_M, (cx + 1) * CELL_M, (cz + 1) * CELL_M)); for (const f of heard) f(t, n); }
export function nearArrives(id: string, land: Land): void { const n = NEAR_LANDS.find((q) => q.id === id); if (!n || !joined || joined.has(id)) return; joined.arrive(id, land); tell(n); }
export function nearLeaves(id: string): void { const n = NEAR_LANDS.find((q) => q.id === id); if (!n || !joined?.has(id)) return; joined.leave(id); tell(n); }
