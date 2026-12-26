import { BOOKS, FOOTPRINTS, HOLDS, cellKey, cellOf, clips, contHeight, contRoadDistance, contRoads, damp, doorsToRoads, gatesInWalls, homeOf, inRoads, isHouse, onGround, onWater, planOf, regionAt, stranded, toLines, waterAt, type Drawn, type Ground, type RegionId, type Trouble } from '@frontier/shared';
import { KIT, structureScale, type KitId } from '../kit/structures.ts';
import { hasBase } from '../kit/base.ts';
import { modelOf } from '../vale/sense.ts';
import { FOOT_M, seatOfBuilt } from './built.ts';
import { structureFeed, type Built } from './feed.ts';
import { showFinds } from './finds/index.ts';
import { shellOf } from './homes.ts';
import { showRealm } from './realm.ts';
import { showHolds } from './war/feed.ts';

/** Common sense for the continent: the rules of shared/sense, asked about everything that is drawn there (scripts/sense/land.ts). */
export interface OnLand extends Drawn { readonly from: string; readonly b: Built; /** It has a footing under it. */ readonly foot: boolean }
/** The boards lie this much over the origin of every room (homes.ts). */
const BOARDS = 0.06;
let shown = false;
/** Everything of one country that is not land, grass, trees or alive. `towns`: also what stands inside a town. */
export function landDrawn(region: RegionId, towns = false): OnLand[] {
  if (!shown) { shown = true; showRealm(); showHolds(HOLDS, () => ({ owner: 'host', strength: 3 })); showFinds(); }
  const plan = planOf(region)!, squares = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => (p.hub ? [{ ...p.hub.square, r: p.hub.r + 6 }] : []))), cells = new Set<number>(), out: OnLand[] = [];
  const reach = plan.structures.reduce((b, s) => ({ x0: Math.min(b.x0, s.x), x1: Math.max(b.x1, s.x), z0: Math.min(b.z0, s.z), z1: Math.max(b.z1, s.z) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  for (let cx = cellOf(reach.x0) - 1; cx <= cellOf(reach.x1) + 1; cx++) for (let cz = cellOf(reach.z0) - 1; cz <= cellOf(reach.z1) + 1; cz++) {
    if (cells.has(cellKey(cx, cz))) continue; cells.add(cellKey(cx, cz));
    for (const src of structureFeed.all()) for (const b of src.structures(cx, cz)) {
      if (regionAt(b.x, b.z) !== region || (!towns && squares.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < q.r))) continue;
      out.push(drawnBuilt(b, src.id));
    }
  }
  return out;
}
const scale = { x: 1, y: 1, z: 1 };
function drawnBuilt(b: Built, from: string): OnLand {
  structureScale(b, scale); const { x: sx, y: sy, z: sz } = scale, shell = shellOf(b), h = shell ? b.home ?? homeOf(b) : null, kind = (h ? shell! : b.look ?? b.kind) as KitId, f = isHouse(b.kind) ? FOOTPRINTS[b.kind] : null, more = { from, b, sx, sy, sz, yaw: b.yaw, foot: true, model: modelOf(`${kind}:${b.seed % KIT[kind].variants}`), kind: kindOf(b), ...(f?.k === 'box' ? { solid: [f.hx * sx, f.hz * sz, Math.min(f.h, 2.6)] as const } : {}) };
  if (!h) { const { y, right, front, stiff = false, foot } = seatOfBuilt(b, contHeight); return { ...more, x: b.x, y, z: b.z, right, front, stiff, based: hasBase(b.kind), foot: foot > FOOT_M }; }
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw), [ox, oz] = h.room.core ?? [0, 0];
  return { ...more, x: b.x + ox * sx * c + oz * n, y: h.y - BOARDS, z: b.z - ox * sx * n + oz * c };
}
/** Its own name, whatever it looks like in this country. */
const kindOf = (b: Built): string => b.kind;

/** Half a cart track: the grass grows in from both sides. */
const LANE_HALF_M = 2.1;
const groundOf = (region: RegionId): Ground => { const { lanes } = planOf(region)!; return { ...landGround, road: (x, z) => Math.min(contRoadDistance(x, z), lanes.length ? toLines(lanes, x, z, 14) - LANE_HALF_M : Infinity) }; };
const landGround: Ground = {
  height: contHeight, walk: contHeight, road: contRoadDistance,
  water: (x, z) => { const w = waterAt(x, z); return w && w.kind !== 'lava' && w.depth > 0 ? w.level : null; },
};
/** A bar across a road is the toll itself, and somebody's wagon may stand at its edge, and boards on piles are the bridge. A wall, its towers and its posts may stand in a ditch as deep as a man's hip. */
const fine = (t: Trouble): boolean => (t.rule === 'road' && (/^host_(tollbar|gate|board)$/.test(t.what) || (/^(f_|cart$)/.test(t.what) && t.much < 0.3))) || t.what === 'long_pier' || (t.rule === 'wet' && /wall|palisade|post|stakes|fence|bastion|tower/.test(t.what) && t.much < 1.2);
/** How far a model reaches from its middle, at size one. */
const wide = new WeakMap<object, number>();
const reachOfModel = (d: Drawn): number => { let r = wide.get(d.model); if (r === undefined) { r = 0; const { p } = d.model; for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.hypot(p[i]!, p[i + 2]!)); wide.set(d.model, r); } return r * Math.max(d.sx, d.sz); };
/** Metres of land looked at in one go: what the rules work out about a thing is as large as its model, and a country has ten thousand. */
const TILE = 128;
function* tiles(list: readonly OnLand[], margin: number): Iterable<{ here: Drawn[]; mine(t: Trouble): boolean }> {
  const by = new Map<string, OnLand[]>();
  for (const d of list) for (let i = Math.floor((d.x - margin) / TILE); i <= Math.floor((d.x + margin) / TILE); i++) for (let k = Math.floor((d.z - margin) / TILE); k <= Math.floor((d.z + margin) / TILE); k++) { const q = `${i},${k}`, l = by.get(q); if (l) l.push(d); else by.set(q, [d]); }
  for (const [q, l] of by) { const [i, k] = q.split(',').map(Number) as [number, number]; yield { here: l.map((d) => ({ ...d })), mine: (t) => Math.floor(t.x / TILE) === i && Math.floor(t.z / TILE) === k }; }
}
/** Everything of a country that makes no sense, rule by rule. */
export function landTroubles(region: RegionId, list: readonly OnLand[] = landDrawn(region), rules: ReadonlySet<string> | null = null): Trouble[] {
  const g = groundOf(region), plan = planOf(region)!, aground = (d: Drawn): boolean => (/^stilt/.test(d.kind) ? damp(d.x, d.z) : /^(rowboat|boat|boardwalk)$/.test(d.kind) && stranded(plan, d.x, d.z)), out: Trouble[] = [], on = (...r: string[]): boolean => rules === null || r.some((q) => rules.has(q));
  const beside = list.filter((d) => g.road(d.x, d.z) < reachOfModel(d) + 1.6);
  if (on('road', 'house')) for (const { here } of tiles(beside, 0)) out.push(...inRoads(here, g));
  if (on('door')) out.push(...doorsToRoads(list, g));
  if (on('gate')) out.push(...gatesInWalls(list.filter((d) => contRoadDistance(d.x, d.z) < 14), contRoads()));
  if (on('clip')) for (const { here, mine } of tiles(list, 14)) out.push(...clips(here).filter(mine));
  if (on('floats', 'sunk')) for (const { here } of tiles(list.filter((d) => !homeOf(d.b)), 0)) out.push(...onGround(here, g).filter((t) => t.rule !== 'floats' || !here.some((d) => d.x === t.x && d.z === t.z && (d as OnLand).foot)));
  if (on('dry', 'deck', 'posts', 'wet')) for (const { here } of tiles(list, 0)) out.push(...onWater(here, g, aground));
  return out.filter((t) => !fine(t));
}
