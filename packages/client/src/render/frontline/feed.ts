import { CELL_M, cellKey, cellOf, levelSeat, contHeight, type Structure } from '@frontier/shared';
import { frontNow, holds, inAHaunt, isLaid, keepAt, layout, layoutKey, placeOf, type FrontPlan, type LayoutMore, type NodeDef, type NodeId, type NodeLayout, type NodeState } from '@frontier/shared/frontline';
import { outposts } from '../../game/outpostGround.ts';
import { structureFeed } from '../env/continent/feed.ts';
import { BLEAK } from '../env/continent/bleak.ts';
import { marvels } from '../env/continent/marvels.ts';
import { createHorizon, type Pyre } from './horizon.ts';
import { createPortal } from './portal.ts';
import { fireOf } from './templeKit.ts';

/**
 * The nodes of the second world, for the picture. Whoever keeps the war's state says what each node is like; this lays out what somebody can
 * see. Say `changed` whenever a node's state may have: what is new rises while one looks, what is gone sinks, and nothing happens if nothing did.
 */
export interface NodeView { state: NodeState; more?: LayoutMore }
/** So far round their places nothing hops about that belongs into a meadow, metres. */
const BLEAK_M = 30;
/** Is this theirs: the level ground of a place they hold, a camp of it, a yard where they work, a picket on a road, ground on which they raise their gates? */
export function theirGround(plan: FrontPlan, stateOf: (id: NodeId) => NodeView | null, x: number, z: number): boolean {
  const in_ = (ox: number, oz: number, r: number): boolean => (ox - x) ** 2 + (oz - z) ** 2 < (r + BLEAK_M) ** 2;
  if (inAHaunt(x, z, BLEAK_M, frontNow().gone) || plan.pickets.some((p) => in_(p.x, p.z, p.r)) || plan.wilds.some((w) => w.kind === 'rift' && in_(w.x, w.z, w.r))) return true;
  return plan.nodes.some((n) => in_(n.x, n.z, n.r + 60) && !holds(stateOf(n.id)?.state) && ((n.ground ?? [[0, 0, n.r] as const]).some(([a, b, r]) => in_(n.x + a, n.z + b, r)) || n.camps.some((c) => in_(c.x, c.z, c.r))));
}
export interface FrontFeed { changed(id?: NodeId): void; dispose(): void }
export function showFront(plan: FrontPlan, stateOf: (id: NodeId) => NodeView | null, /** Whether a place is to be left out for now, because laying it out would hold up a picture; `changed` says when it can be seen. Left out: never. */ wait?: (id: NodeId) => boolean): FrontFeed {
  // A layout keeps within the reach of its node and of its camps.
  const reach = (n: NodeDef): number => Math.max(n.r + 46, ...n.camps.map((c) => Math.hypot(c.x - n.x, c.z - n.z) + c.r + 8)), near = new Map<number, NodeDef[]>(), shown = new Map<NodeId, string>(), sorted = new Map<string, Map<number, Structure[]>>();
  for (const n of plan.nodes) for (let j = cellOf(n.z - reach(n)); j <= cellOf(n.z + reach(n)); j++) for (let i = cellOf(n.x - reach(n)); i <= cellOf(n.x + reach(n)); i++) { const k = cellKey(i, j), l = near.get(k); if (l) l.push(n); else near.set(k, [n]); }
  const of = (n: NodeDef): NodeLayout | null => { const s = stateOf(n.id); if (!s) return null; return layout(n, s.state, s.more); };
  const cells = (l: NodeLayout): Map<number, Structure[]> => { let m = sorted.get(l.key); if (!m) { m = new Map(); for (const q of l.structures) { const k = cellKey(cellOf(q.x), cellOf(q.z)), a = m.get(k); if (a) a.push(q); else m.set(k, [q]); } if (sorted.size > 40) sorted.delete(sorted.keys().next().value!); sorted.set(l.key, m); } return m; };
  // Laying a node out takes a tenth of a second and more: it is done when somebody first comes near enough to see their ground, one by one, or a dozen lands would be a quarter of a minute. Only where nobody lays them out piece by piece meanwhile (`wait`), those of a land we have a foot in are there from the start.
  const met = new Set<NodeId>(wait ? [] : plan.lands.filter((l) => l.nodes.some((n) => { const s = stateOf(n.id); return s !== null && s.state.growth > 0; })).flatMap((l) => l.nodes.map((n) => n.id)));
  const late = new Set<NodeId>(), meet = (n: NodeDef): void => { met.add(n.id); structureFeed.trodden++; };
  const at = (cx: number, cz: number): readonly NodeDef[] => (near.get(cellKey(cx, cz)) ?? []).filter((n) => { if (met.has(n.id)) return true; if (wait?.(n.id)) { late.add(n.id); return false; } meet(n); return true; });
  structureFeed.add({
    id: 'front',
    structures: (cx, cz) => at(cx, cz).flatMap((n) => { const l = of(n); return l ? cells(l).get(cellKey(cx, cz)) ?? [] : []; }),
    clears: (cx, cz) => { const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M; return at(cx, cz).flatMap((n) => of(n)?.scatterCleared.filter((c) => Math.abs(c.x - x) < CELL_M / 2 + c.r && Math.abs(c.z - z) < CELL_M / 2 + c.r) ?? []); },
    yards: () => plan.nodes.flatMap((n) => (met.has(n.id) ? of(n)?.yards ?? [] : [])),
  });
  const bleak = (x: number, z: number): boolean => theirGround(plan, stateOf, x, z); BLEAK.push(bleak);
  marvels.add(createPortal(plan.portal, levelSeat({ kind: 'front_portal', ...plan.portal, s: 1 }, contHeight).y));
  // Smoke over whatever is theirs, seen from the next country; over what we have taken there is none. A temple stands there whoever has it.
  const horizon = createHorizon(); marvels.add(horizon); const ground = (p: { x: number; z: number }): number => contHeight(p.x, p.z);
  const smoke = (): void => {
    const all: Pyre[] = [], temples: { x: number; y: number; z: number; yaw: number }[] = [];
    for (const n of plan.nodes) { if (n.ring === 0) continue; const s = stateOf(n.id)?.state, kind = placeOf(n), k = kind === 'town' ? keepAt(n) : null; if (k) temples.push({ x: k.x, y: ground(k), z: k.z, yaw: k.yaw }); if (!s || s.phase !== 'enemy') continue; if (k) { const [, y, z] = fireOf('vhar_temple'); all.push({ id: n.id, x: k.x + Math.sin(k.yaw) * z, y: ground(k) + y, z: k.z + Math.cos(k.yaw) * z, size: 'temple' }); } else { /* Out of what burns there, as soon as anybody knows where that is; until then nobody is near enough to ask. */ const at = (met.has(n.id) && isLaid(n) ? of(n)?.structures.find((q) => q.kind === 'vhar_pyre' || q.kind === 'vhar_altar') : undefined) ?? n.banner; all.push({ id: n.id, x: at.x, y: ground(at) + (kind === 'warcamp' ? 12 : 3), z: at.z, size: kind as Exclude<typeof kind, 'town'> }); } }
    for (const f of outposts.fires()) all.push({ id: f.id, x: f.x, y: ground(f), z: f.z, size: f.by === 'theirs' ? 'post' : 'ours' });
    horizon.set(all, temples);
  }; smoke(); const hush = outposts.stoked(smoke);
  // By what the scenery was last told, never by what somebody has asked for: the ground of all nodes is asked for each time one of them changes, and then the next one would count as done.
  const wordOf = (n: NodeDef): string => { const s = stateOf(n.id); return s ? layoutKey(n, s.state, s.more) : ''; }; for (const n of plan.nodes) shown.set(n.id, wordOf(n));
  const look = (n: NodeDef): void => { const word = wordOf(n), now = late.has(n.id) && !wait?.(n.id); if (now) { late.delete(n.id); meet(n); } if (shown.get(n.id) === word && !now) return; shown.set(n.id, word); structureFeed.invalidateAround(n.x, n.z, reach(n)); };
  return { changed(id) { for (const n of plan.nodes) if (id === undefined || n.id === id) look(n); smoke(); }, dispose() { hush(); BLEAK.splice(BLEAK.indexOf(bleak), 1); structureFeed.remove('front'); marvels.remove('portal'); marvels.remove('horizon'); } };
}
