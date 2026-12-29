import { linkBetween, linksOf, pointsFrom } from '../paths.ts';
import { LAID_BRIDGES } from '../laid.ts';
import { FRONT_PLAN } from '../plan.ts';
import { depthOf, roomOf } from '../theatre.ts';
import type { NodeDef, NodeId, Spot } from '../types.ts';
import type { PersonDef, PersonId } from '../../vale/people.ts';
import { saysOfWar, type Moods } from './mood.ts';
import { frontNow, isHeld, isNear, type FrontNow } from './view.ts';
import { atan2, cos, hypot, sin } from '../../exact.ts';

/**
 * Who has a name in the second world, and where he is to be found as the war goes. To a node belong a scout, who lies in the grass before it
 * while it is theirs and comes in as soon as the banner has held, and settlers, who come with the wagons and are there as long as it is ours.
 * Who they are is written down land by land (shore/people.ts); here is only what holds for all of them.
 */
/** Where a settler stands in a node of ours, whichever it is. */
type Corner = 'banner' | 'board' | 'workshop' | 'shrine' | 'barracks' | 'yard' | /** In front of what is pinned up. */ 'notices';
export interface PersonRow {
  id: string; name: string; title: string; look: string; node: NodeId;
  /** A corner of the node, or a spot of his own; `shift`: so many metres to the right of it and ahead. */ at: Corner | Spot; shift?: readonly [right: number, ahead: number];
  /** He was there before it was ours. */ scout?: true;
  /** He has the say there. */ leads?: true;
  board?: true;
  /** Only for some (PersonDef.seen). */ seen?: PersonDef['seen'];
  lines: readonly string[]; after?: PersonDef['after'];
  /** What he says instead, `after` included, as the war goes (mood.ts). */ says?: Moods;
}
interface Home { node: NodeId; in: Spot; out: Spot | null; /** Out there still, but no longer in hiding. */ up: Spot | null; board: boolean }
const homes = new Map<string, Home>(), ofWar = new Set<string>();
/** What he says changes with the war (mood.ts): whoever comes back wants to hear that first. */
export const speaksOfWar = (id: string): boolean => ofWar.has(id);
const nodeDef = (id: NodeId): NodeDef => FRONT_PLAN.nodes.find((n) => n.id === id)!;

/** `right` and `ahead` of a spot, in metres, for somebody who looks the way it does. */
const by = (o: Spot, right: number, ahead: number): Spot => { const c = cos(o.yaw), s = sin(o.yaw); return { x: o.x + c * right + s * ahead, z: o.z - s * right + c * ahead, yaw: o.yaw }; };
const plot = (d: NodeDef, kind: string): Spot => d.plots.find((p) => p.kind === kind) ?? d.banner;
const CORNERS: Readonly<Record<Corner, (d: NodeDef) => Spot>> = { banner: (d) => by(d.banner, -3.4, 3.6), board: (d) => by(plot(d, 'board'), 2.6, 4.6), workshop: (d) => by(plot(d, 'workshop'), 2.8, 7), shrine: (d) => by(plot(d, 'shrine'), -3, 5), barracks: (d) => by(plot(d, 'barracks'), -3, 6.4), yard: (d) => by(d.yard, -13, 3), notices: (d) => by(plot(d, 'board'), 0, 2.6) };

/** Beside the road by which we come, out of sight of the nearest camp. */
const FAR_M = 78, /** Beyond the last of its ground. */ OUTSIDE_M = 36, ASIDE_M = 5;
export function lookout(id: NodeId): Spot {
  const d = nodeDef(id), back = [...linksOf(FRONT_PLAN, id)].sort((a, b) => depthOf(FRONT_PLAN, a.to) - depthOf(FRONT_PLAN, b.to) || a.length - b.length)[0]!, pts = pointsFrom(FRONT_PLAN, linkBetween(FRONT_PLAN, id, back.to)!.way, id);
  const out = roomOf(d) + OUTSIDE_M; let i = pts.length - 1;
  while (i > 1 && hypot(pts[i - 1]![0] - d.x, pts[i - 1]![1] - d.z) > out && d.camps.every((c) => hypot(pts[i - 1]![0] - c.x, pts[i - 1]![1] - c.z) > FAR_M)) i--;
  const [x, z] = pts[i]!, [a, b] = pts[i - 1]!, n = hypot(a - x, b - z) || 1, dx = (a - x) / n, dz = (b - z) / n;
  return { x: x - dz * ASIDE_M, z: z + dx * ASIDE_M, yaw: atan2(dx, dz) };
}

/**
 * And where he waits when the last camp has fallen and whoever has the say there has come out: by the same road, just before the place. Whoever
 * has broken the camps would else walk all the way back to him, past the man he is about to be sent for.
 */
const BEFORE_M = 28;
export function gotUp(id: NodeId): Spot {
  const d = nodeDef(id), far = lookout(id), back = [...linksOf(FRONT_PLAN, id)].sort((a, b) => depthOf(FRONT_PLAN, a.to) - depthOf(FRONT_PLAN, b.to) || a.length - b.length)[0]!, pts = pointsFrom(FRONT_PLAN, linkBetween(FRONT_PLAN, id, back.to)!.way, id), most = hypot(far.x - d.x, far.z - d.z), before = roomOf(d) + BEFORE_M;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!, long = hypot(bx - ax, bz - az) || 1;
    for (let m = 0; m < long; m += 2) {
      const x = ax + ((bx - ax) * m) / long, z = az + ((bz - az) * m) / long, l = hypot(x - d.x, z - d.z); if (l >= most) return far; if (l < before) continue;
      const dx = (ax - bx) / long, dz = (az - bz) / long, spot = { x: x - dz * ASIDE_M, z: z + dx * ASIDE_M, yaw: atan2(-dx, -dz) };
      // Not on a bridge.
      if (!LAID_BRIDGES.some(([a, b, r]) => hypot(a - spot.x, b - spot.z) < r + 6)) return spot;
    }
  }
  return far;
}

/** The book of everybody (realm/tables.ts) asks where somebody is; that hangs on how the land stands. */
export function settleIn(rows: readonly PersonRow[]): PersonDef[] {
  return rows.map(({ node, at, shift, scout, leads: _leads, says, ...r }) => {
    const d = nodeDef(node), spot = (): Spot => spotOf(r.id, frontNow());
    if (says) ofWar.add(r.id);
    const inside = typeof at === 'string' ? CORNERS[at](d) : at;
    homes.set(r.id, { node, in: shift ? by(inside, shift[0], shift[1]) : inside, out: scout ? lookout(node) : null, up: scout ? gotUp(node) : null, board: r.board ?? false });
    return Object.defineProperties({ ...r, area: placeId(node) } as unknown as PersonDef, { x: { get: () => spot().x, enumerable: true }, z: { get: () => spot().z, enumerable: true }, yaw: { get: () => spot().yaw, enumerable: true },
      ...(says ? { lines: { get: () => saysOfWar(says, frontNow(), node) ?? r.lines, enumerable: true }, after: { get: () => (saysOfWar(says, frontNow(), node) ? undefined : r.after), enumerable: true } } : {}) });
  });
}
/** What a node is called where places are asked for by name (places.ts). */
export const placeId = (node: NodeId, part = ''): string => `front:${node}${part}`;
export const homeOfPerson = (id: PersonId | string): NodeId | null => homes.get(id)?.node ?? null;
/** Where those with a name stand in a place of ours: nothing is put up on their feet. */
export const folkAt = (node: NodeId): Spot[] => [...homes.values()].filter((h) => h.node === node && !h.board).map((h) => h.in);
/** He is still out there: nothing of ours stands in the place yet. */
const isOut = (v: FrontNow, h: Home): boolean => { const n = v.nodes[h.node]; return h.out !== null && (n.phase === 'enemy' || (n.phase === 'contested' && !n.keeping)); };
export function spotOf(id: string, v: FrontNow): Spot { const h = homes.get(id)!; return !isOut(v, h) ? h.in : inHiding(v, h.node) ? h.out! : h.up!; }
const inHiding = (v: FrontNow, id: NodeId): boolean => v.nodes[id].phase === 'enemy' && v.nodes[id].cap !== 'out';
/** Where whoever watches it for us is to be found while it is theirs. */
export const watcherAt = (v: FrontNow, id: NodeId): Spot => (inHiding(v, id) ? lookout(id) : gotUp(id));
/** Is he to be found where he should be? A scout only where one of ours is next door; whoever came with a wagon as long as the place is ours. */
export function isThere(id: string, v: FrontNow): boolean {
  const h = homes.get(id);
  if (!h) return false;
  // A board hangs where one has been built.
  if (h.board) return isHeld(v, h.node) && (v.nodes[h.node].plots.board ?? 0) >= 1;
  return isHeld(v, h.node) || (h.out !== null && (v.nodes[h.node].phase === 'staging' || isNear(v, h.node)));
}
