import { cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, contSlope } from '../../continent/index.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { hashString } from '../../rng.ts';
import { FOOTHOLDS } from '../line/whose.ts';
import { linkBetween, pointOn } from '../paths.ts';
import { FRONT_PLAN } from '../plan.ts';
import { standing } from '../install.ts';
import { KEPT_FREE } from '../taken.ts';
import { nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import type { FrontPlan, NodeId, PicketDef } from '../types.ts';
import type { WireNode, WirePicket } from '../wire.ts';

/**
 * What one sees of a picket and of our siege camp: whose it is, and how far it has got. Server and page both ask this, or they would bump into different walls;
 * so it knows only what is on the wire. A `look` is its name: another look, other things.
 */
type Thing = readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number];
export interface WarYard { readonly id: string; readonly look: string; readonly x: number; readonly z: number; readonly structures: readonly Structure[]; readonly clears: readonly { x: number; z: number; r: number }[] }
export const YARD_REACH = 30;
/** Where one lends a hand in our siege camp and wakes up there: beside the fire, before the flag. */
export const siegeHands = (at: { x: number; z: number; yaw: number }): { x: number; z: number; yaw: number } => ({ x: at.x + sin(at.yaw) * 3.2, z: at.z + cos(at.yaw) * 3.2, yaw: at.yaw });
const put = (id: string, at: { x: number; z: number; yaw: number }, list: readonly Thing[]): Structure[] => { const s = sin(at.yaw), c = cos(at.yaw); return list.map(([kind, dx, dz, turn = 0, size = 1], i) => ({ kind, x: at.x + dx * c + dz * s, z: at.z - dx * s + dz * c, yaw: at.yaw + turn, s: size, seed: hashString(`${id} ${i} ${kind}`) })).filter((q) => contRoadDistance(q.x, q.z) > 1.6 && contSlope(q.x, q.z, 2) < 0.5); };

// ── Pickets. They look along the road by which we come ──────────────────────────
const THEIRS: readonly Thing[] = [['campfire', 0, 0], ['war_tent', -6.4, -5.2, 0.9], ['war_tent', 0.4, -8.2, 0], ['war_tent', 6.8, -5, -0.9], ['vhar_banner', -3.4, 5.2], ['vhar_mast', 9.6, -1.6], ['vhar_torch', 3.2, 9.6], ['vhar_torch', -3.2, 9.8], ['vhar_mask', 4.6, 3.6, 0.5], ['vhar_cages', -10.4, -2.6, 1.3], ['vhar_hide', 7.8, 2.4, -1.2], ['bone_pile', -7.4, 1.6], ['field_stakes', -8, 11.6, 0.25], ['field_barricade', 0, 13.2], ['field_stakes', 8, 11.6, -0.25], ['field_lookout', 10.6, -10.6, -0.7], ['field_stumps', -11.4, -8.6], ['field_stumps', -9.8, -11.2, 1]];
const OURS: readonly Thing[] = [['campfire', 0, 0], ['tent', -5.6, -4.8, 0.8], ['tent', 5.6, -4.8, -0.8], ['banner', 0, 3.4], ['crates', -6.6, 1.8, 0.4], ['weapon_rack', 6.4, 1.2, -1], ['barricade', -7, 10.6, 0.2], ['barricade', 0, 12], ['barricade', 7, 10.6, -0.2]];
/** On the old paved road there was a checkpoint of stone long before the war. Whoever holds it now has his tents behind its wall; it stands whatever becomes of him. */
const STONE: readonly Thing[] = [['old_watchtower', 10.4, 9.4, -0.3], ['old_wall', 5.4, 11.7, -0.12], ['old_wall', 0.6, 12.2, -0.04], ['old_wall', -4.3, 12.1, 0.08], ['old_tower', -8.4, 11.4]];
/** What of timber stands where the wall is, is left out there. */
const behind = (list: readonly Thing[]): readonly Thing[] => list.filter(([kind, , dz]) => dz < 9 && !/^(field_lookout|host_tower)/.test(kind));
const onStone = (p: PicketDef): boolean => FRONT_PLAN.ways.some((w) => w.paved && p.way && ((w.a === p.way[0] && w.b === p.way[1]) || (w.a === p.way[1] && w.b === p.way[0])));
const BURNT: readonly Thing[] = [['char_ring', 0, 0], ['vhar_burnt_banner', -3.4, 5.2], ['host_tent_burnt', -6.4, -5.2, 0.9], ['host_tent_burnt', 6.8, -5, -0.9], ['bone_pile', -7.4, 1.6], ['host_tower_burnt', 10.6, -10.6, -0.7, 0.9]];
export const picketYard = (p: PicketDef, by: WirePicket['by']): WarYard => ({ id: `picket:${p.id}`, look: by, x: p.x, z: p.z, structures: ((list) => put(p.id, p, onStone(p) ? [...STONE, ...behind(list)] : list))(by === 'them' ? THEIRS : by === 'ours' ? OURS : by === 'none' ? BURNT : []), clears: [] });

// Nothing grows on such a spot, whoever holds it.
standing('front pickets', () => ({ structures: [], clears: FRONT_PLAN.pickets.map((p) => ({ x: p.x, z: p.z, r: 15 })) }));

// No outpost where a siege camp of ours would come: at both ends of every road.
KEPT_FREE.push((plan) => plan.ways.flatMap((w) => [siegeSpot(plan, w.a, w.b), siegeSpot(plan, w.b, w.a)].flatMap((q) => (q ? [{ x: q.x, z: q.z, r: 52 }] : []))));

// ── Our siege camp, down the road from the place it is meant for ────────────────
/** Beside the road from `from`, on the more level side of it, looking at the place. */
export function siegeSpot(plan: FrontPlan, id: NodeId, from: NodeId): { x: number; z: number; yaw: number } | null {
  const l = linkBetween(plan, from, id); if (!l) return null; const n = nodeOf(plan, id), out = n.r + WAR.siege.outM;
  // Outside is meant as the crow flies: a road that winds up to a place is long before it is away from it.
  let m = l.length - out, p = pointOn(plan, l.way, from, Math.max(l.length * 0.5, m)); while (m > l.length * 0.5 && hypot(p.x - n.x, p.z - n.z) < out - 6) p = pointOn(plan, l.way, from, Math.max(l.length * 0.5, m -= 8));
  const side = (k: number): { x: number; z: number } => ({ x: p.x + cos(p.yaw) * 17 * k, z: p.z - sin(p.yaw) * 17 * k }), a = side(1), b = side(-1);
  return { ...(contSlope(a.x, a.z, 8) <= contSlope(b.x, b.z, 8) ? a : b), yaw: p.yaw };
}
/** Behind their line, and all the same not cut off from us. The page has the camp as `siege`, the rules as `before`. */
FOOTHOLDS.push((plan, of) => plan.nodes.flatMap((d) => { const n = of(d.id) as { phase: string; before?: { from: NodeId; built: number }; siege?: { from: NodeId; built: number } } | undefined, b = n?.before ?? n?.siege, at = b && n!.phase !== 'front' && n!.phase !== 'pacified' ? siegeSpot(plan, d.id, b.from) : null; return at ? [{ x: at.x, z: at.z, r: 45 }] : []; }));
const MARKED: readonly Thing[] = [['banner', 0, 6], ['log_pile', -5, -3, 0.5], ['campfire', 0, 0]], STORES: readonly Thing[] = [['crates', 6, -3, -0.3], ['sack_heap', 8, 0.6], ['hand_cart', 8.6, 5, 0.9], ['cord_wood', -7.6, 0.6, 0.4]], TENTS: readonly Thing[] = [['tent', -7, -7, 0.5], ['tent', 0, -9.4], ['worksite', 7.4, -8.4, -0.5]];
const FULL: readonly Thing[] = [['banner', 0, 6], ['campfire', 0, 0], ['tent', -8, -4.4, 1], ['tent', -5.4, -9.6, 0.4], ['tent', 1, -11.4], ['tent', 7.2, -9.4, -0.4], ['war_table', 3.4, -4.4, 0.3], ['crates', 9.4, -3.6, -0.3], ['sack_heap', 10, 0.4], ['weapon_rack', -9.4, 1.2, 1], ['horse_line', 12.6, -7.4, -0.8], ['barricade', -8, 10.4, 0.2], ['barricade', 8, 10.4, -0.2], ['field_stakes', -13, 7.4, 0.6], ['field_stakes', 13, 7.4, -0.6]];
/** The rams stand side by side at the front of it, ready to go. */
const RAMS: readonly Thing[] = [['host_engine', -4.4, 13, 0, 0.8], ['host_engine', 4.4, 13, 0, 0.8], ['host_engine', -4.4, 19.4, 0, 0.8], ['host_engine', 4.4, 19.4, 0, 0.8]];
export function siegeYard(plan: FrontPlan, n: Pick<WireNode, 'id' | 'phase' | 'siege'>): WarYard | null {
  const q = n.siege, at = q && (n.phase === 'enemy' || n.phase === 'contested' || n.phase === 'staging') ? siegeSpot(plan, n.id, q.from) : null; if (!q || !at) return null;
  const step = q.built >= 1 ? 3 : q.built >= 0.4 ? 2 : q.goods >= q.need * 0.3 ? 1 : 0, rams = Math.min(4, q.rams), list = step === 3 ? [...FULL, ...RAMS.slice(0, rams)] : [...MARKED, ...(step >= 1 ? STORES : []), ...(step >= 2 ? TENTS : [])];
  return { id: `siege:${n.id}`, look: `${q.from}.${step}.${rams}`, x: at.x, z: at.z, structures: put(n.id, at, list), clears: [{ x: at.x, z: at.z, r: 16 }] };
}
