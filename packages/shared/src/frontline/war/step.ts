import { hypot } from '../../exact.ts';
import type { News } from '../news.ts';
import { linkBetween, linksOf, roadsFrom } from '../paths.ts';
import { picketsOn } from '../pickets.ts';
import { isOurs, type ConvoyWar, type NodeWar, type War } from '../state.ts';
import { isSeat, nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import type { FrontPlan, Good, NodeId } from '../types.ts';

/** What the rules of the war (rules.ts) hand to each other, and the small questions all of them ask. */
export interface Acted { /** Of theirs who stand at the banner or the wagon, and how many of ours fight there. */ foes: number; friends: number }
export interface Around {
  now: number; /** People who are playing, wherever they are. The war asks only whether there is anybody. */ online: number;
  /** People at a node. */ near?: Partial<Record<NodeId, number>>; /** People at a picket. */ round?: Readonly<Record<string, number>>;
  /** Fights that are really going on, because somebody can see them. */ acted?: Partial<Record<NodeId, Acted>>; wagons?: Readonly<Record<number, Acted>>; pickets?: Readonly<Record<string, Acted>>;
  /** Convoys that stand still because somebody is fighting there. */ held?: ReadonlySet<number>;
}
export interface Step { plan: FrontPlan; w: War; now: number; dt: number; a: Around; news: News[]; /** Roads from every node to the nearest one that is not ours; reckoned when somebody asks. */ far?: Map<NodeId, number>; /** And from the portal. */ out?: Map<NodeId, number> }
export const HOUR = 3_600_000, DAY = 24 * HOUR;
export const ringOf = (s: { plan: FrontPlan }, id: NodeId): number => nodeOf(s.plan, id).ring;
export const seatAt = (s: { plan: FrontPlan }, id: NodeId): boolean => isSeat(nodeOf(s.plan, id));
/** Metres are for wagons; a front is counted in roads, through gates as through anything else. */
export const farAt = (s: Step, id: NodeId): number => (s.w.behind?.includes(id) ? 1 : (s.far ??= roadsFrom(s.plan, (o) => !isOurs(s.w.nodes[o]))).get(id) ?? Infinity);
const roads = new WeakMap<FrontPlan, Map<NodeId, number>>();
/** Roads from the portal: what everything that is eaten out there has to be carried over. */
export function roadsOut(plan: FrontPlan, id: NodeId): number { let m = roads.get(plan); if (!m) roads.set(plan, m = roadsFrom(plan, (o) => nodeOf(plan, o).ring === 0)); return m.get(id) ?? 0; }

/** Somebody sets out. */
export function send(s: Pick<Step, 'plan' | 'w'>, o: Pick<ConvoyWar, 'kind' | 'ours' | 'from' | 'via' | 'count' | 'guard' | 'load' | 'hostile'> & Partial<Pick<ConvoyWar, 'lead' | 'night' | 'stopAt' | 'picket' | 'engines'>>): ConvoyWar {
  const l = linkBetween(s.plan, o.from, o.via[0]!)!, c: ConvoyWar = { id: s.w.ids++, at: 0, mps: WAR.pace[o.kind], halted: false, way: l.way, length: l.length, ambush: null, hurt: 0, to: o.via.at(-1)!, ...o };
  s.w.convoys.push(c);
  return c;
}
/** How much less firm a banner stands after `sec` seconds of a fight that somebody sees; and with nobody of theirs at it, how much firmer. */
export function shaken(hold: number, a: Acted, sec: number): number { const at = Math.max(0, a.foes - a.friends * WAR.banner.keeps); return at > 0 ? hold - (sec / WAR.banner.downS) * Math.min(1.5, at / WAR.banner.by) : a.foes > 0 ? hold : Math.min(1, hold + sec / WAR.banner.mendS); }
export const gone = (w: War, c: ConvoyWar): void => { w.convoys = w.convoys.filter((o) => o !== c); };
/** A road is no road for them as long as we hold a picket on it, and one on which theirs stands is none for our pioneers. */
export const isCut = (plan: FrontPlan, w: Pick<War, 'pickets'>, way: number): boolean => picketsOn(plan, way).some((p) => w.pickets[p.id]?.by === 'ours');
export const isBarred = (plan: FrontPlan, w: Pick<War, 'pickets'>, way: number): boolean => picketsOn(plan, way).some((p) => w.pickets[p.id]?.by === 'them');

export const total = (g: NodeWar['goods']): number => Object.values(g).reduce((m, v) => m + (v ?? 0), 0);
/** Whatever there is most of goes first. False: there is not enough. */
export function spend(g: NodeWar['goods'], much: number): boolean {
  if (total(g) < much - 1e-9) return false;
  for (let left = much; left > 1e-9;) { const k = (Object.keys(g) as Good[]).sort((a, b) => g[b]! - g[a]!)[0]!, take = Math.min(left, g[k]!); if (take <= 0) break; g[k]! -= take; left -= take; }
  return true;
}
/** So much of whatever there is most of, onto a wagon. */
export function takeOut(g: NodeWar['goods'], much: number): NodeWar['goods'] { const out: NodeWar['goods'] = {}; for (let left = Math.min(much, total(g)); left > 1e-9;) { const k = (Object.keys(g) as Good[]).sort((a, b) => g[b]! - g[a]!)[0]!, take = Math.min(left, g[k]!, Math.max(1, much / 2)); if (take <= 0) break; g[k]! -= take; out[k] = (out[k] ?? 0) + take; left -= take; } return out; }
/** Of ours, next to it. */
export const oursBeside = (plan: FrontPlan, w: War, id: NodeId): ReturnType<typeof linksOf> => linksOf(plan, id).filter((l) => isOurs(w.nodes[l.to])).sort((a, b) => a.length - b.length);
export const farApart = (a: { x: number; z: number }, b: { x: number; z: number }): number => hypot(a.x - b.x, a.z - b.z);
