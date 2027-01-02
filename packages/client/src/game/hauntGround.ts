import { CELL_M, type Structure } from '@frontier/shared';
import { HAUNTS, builtOf, frontNow, handSolids, isGone, tellGone, thingsOfTheirs, type Haunt } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/** What stands in the places of theirs besides what stands there for good: their tents, fires and banners, and the cages (shared/src/frontline/haunts). They take it with them when our line has come to them (haunts/theirs.ts); the server says which these are, and builds the same. */
const cellOf = (v: number): number => Math.floor(v / CELL_M), keyOf = (x: number, z: number): string => `${cellOf(x)},${cellOf(z)}`, watching = new Set<(x: number, z: number, r: number) => void>();
let cells: Map<string, Structure[]> | null = null, built = false;
const sort = (): Map<string, Structure[]> => { const m = new Map<string, Structure[]>(); for (const h of HAUNTS) if (!h.dead && !isGone(frontNow(), h.id)) for (const q of thingsOfTheirs(h)) { const k = keyOf(q.x, q.z), l = m.get(k); if (l) l.push(q); else m.set(k, [q]); } return m; };
const put = (h: Haunt): void => { if (h.dead) return; const b = builtOf(thingsOfTheirs(h)); landBuilt(`haunt:${h.id}`, isGone(frontNow(), h.id) ? null : { ...b, colliders: [...b.colliders, ...handSolids(h.id)] }); };
export const hauntGround = {
  /** Once the land is there: the walls of all of them. */
  begin(): void { if (built) return; built = true; for (const h of HAUNTS) put(h); },
  /** Those they have given up, all of them. */
  take(gone: readonly string[]): void { const was = new Set(frontNow().gone); tellGone(gone); cells = null; for (const h of HAUNTS) if (was.has(h.id) !== gone.includes(h.id)) { if (built) put(h); for (const tell of watching) tell(h.x, h.z, h.r + 10); } },
  cell: (cx: number, cz: number): readonly Structure[] => (cells ??= sort()).get(`${cx},${cz}`) ?? [],
  clears: (): readonly { x: number; z: number; r: number }[] => [],
  watch(fn: (x: number, z: number, r: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
