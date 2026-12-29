import { clearThreat } from '@frontier/shared';
import { type Good, type NodeId, FAMILY_OF, frontMaterial, linkBetween, nodeOf, pointsFrom, route, whereIs, DEEDS, type ConvoyWar } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { grantXp } from '../../../sim/combat/progression.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { createNpc, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { act } from './run.ts';
import { giveRole, nearestTo, together, type FrontWar } from './state.ts';

/**
 * A wagon that has been lost does not disappear. What is left of it lies on the road, with what nobody could carry off, and the raiders run
 * for home with the rest on their backs, slower than whoever is after them: who catches one has it back.
 */
const LIES_MS = 12 * 60_000, RUN = 4.3, /** Whoever nobody sees any more has got away. */ GONE_M = 130;
/** Of what was on it so much stays in the wreck. */
const LEFT = 0.4;
const say = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', kind: 'info', text }); };
/** One of the crates is his: material of the plainest kind of what was in it. */
function share(f: FrontWar, p: PlayerEntity, good: Good, n: number): void { const m = frontMaterial(FAMILY_OF[good], 0); p.inv = changePurse(p.inv, 0, { [m.id]: n }); sendInventory(p); grantXp(f.zone, p, DEEDS.load * 2, 'objective'); }

/** The rules have just said that it is lost; `c` is what it was a moment ago. */
export function wreck(f: FrontWar, c: ConvoyWar): void {
  const cart = f.carts.get(c.id), load = Object.entries(c.load) as [Good, number][];
  if (!cart || !load.length) return;
  const { zone, plan } = f, at = whereIs(plan, c), to = c.via.at(-1)!, [good, n] = load[0]!, kept = Math.max(1, Math.round(n * LEFT)), taken = n - kept;
  const e = createNpc(zone.nextId(), 'thing', 'Wrecked Wagon', null, at.x, at.z, at.yaw, zone.collision, { body: 'front_wreck' });
  e.kind = 'object'; e.wire.k = 'object';
  addEntity(zone, giveRole(e, { job: 'wreck', node: to, key: `wreck.${c.id}` }));
  f.wrecks.set(e.id, { good, n: kept, to, until: zone.now + LIES_MS });
  const men = [...cart.men].map((id) => zone.enemies.get(id)).filter((m): m is EnemyEntity => !!m && m.state !== 'dead'), from = homeFor(f, c, at);
  // Nowhere left to run to: they stay and fight.
  if (from === null) return;
  men.forEach((m, i) => {
    const has = Math.floor(taken / men.length) + (i < taken % men.length ? 1 : 0);
    f.foes.set(m.id, { t: 'loot', node: from, for: to, good, n: has, fresh: true });
    runHome(f, m, c, from);
  });
}
/** Where they came from, or if that is not theirs any more, the nearest place that is. */
function homeFor(f: FrontWar, c: ConvoyWar, at: { x: number; z: number }): NodeId | null {
  const theirs = (id: NodeId): boolean => f.war.nodes[id].phase === 'enemy';
  if (c.ambush && theirs(c.ambush.from)) return c.ambush.from;
  return f.plan.nodes.filter((n) => theirs(n.id)).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]?.id ?? null;
}
/** A column that has turned round: back along the road it came by. */
export function turnedBack(f: FrontWar, c: ConvoyWar): void {
  const cart = f.carts.get(c.id); if (!cart || f.war.nodes[c.from].phase !== 'enemy') return;
  // The rules have counted them as home already: `n` is nothing, and nobody is sent back in twice.
  for (const id of cart.men) { const m = f.zone.enemies.get(id); if (!m || m.state === 'dead') continue; f.foes.set(id, { t: 'loot', node: c.from, for: c.from, good: 'stone', n: 0, home: true }); runHome(f, m, c, c.from); }
}
/** Along the road, to where they came from. */
function runHome(f: FrontWar, m: EnemyEntity, c: ConvoyWar, from: NodeId): void {
  const { plan } = f, home = nodeOf(plan, from), path = [{ x: m.move.x, z: m.move.z }];
  // To whichever end of this road is on the way, then from node to node.
  const ends = [c.from, c.via[0]!].map((id) => ({ id, way: id === from ? [] : route(plan, id, from, () => true) })).filter((q) => q.way !== null).sort((a, b) => a.way!.length - b.way!.length)[0]!;
  const here = whereIs(plan, c), pts = pointsFrom(plan, c.way, ends.id === c.from ? c.via[0]! : c.from).map(([x, z]) => ({ x, z }));
  let k = 0, d = Infinity; pts.forEach((p, i) => { const q = Math.hypot(p.x - here.x, p.z - here.z); if (q < d) { d = q; k = i; } });
  path.push(...pts.slice(k + 1).filter((_, i) => i % 2 === 1));
  let at = ends.id; for (const id of ends.way!) { const l = linkBetween(plan, at, id); if (l) path.push(...pointsFrom(plan, l.way, at).filter((_, i) => i % 2 === 1).map(([x, z]) => ({ x, z }))); at = id; }
  path.push({ x: home.banner.x, z: home.banner.z });
  m.march = { path, next: 1, aside: ((m.id % 3) - 1) * 1.6, arrived: false, siege: `loot:${c.id}`, patrol: false, run: RUN, gate: 0, yard: null, prowlAt: 0 };
  // Whoever has somebody on his heels fights him first; the others run.
  if (m.threat.entries.size === 0) requestState(m, 'march');
}
/** Once a second: who has got away with it, and which wreck has lain there long enough. */
export function tendWrecks(f: FrontWar): void {
  const { zone, plan } = f;
  for (const [id, w] of f.wrecks) if (zone.now >= w.until || w.n <= 0) { f.wrecks.delete(id); removeEntity(zone, id); }
  for (const [id, r] of f.foes) {
    if (r.t !== 'loot') continue;
    const e = zone.enemies.get(id), d = nodeOf(plan, r.node);
    if (!e || e.state === 'dead') { if (!e) f.foes.delete(id); continue; }
    // They came for the wagon and they have it: whoever is still at blows breaks off and runs. Hit once more, he turns and fights.
    if (r.fresh && !e.casting) { r.fresh = undefined; clearThreat(e.threat); e.target = null; if (e.duel) e.duel.until = zone.now; e.state = 'idle'; requestState(e, 'march'); }
    if (e.threat.entries.size > 0 || (nearestTo(zone, e.move.x, e.move.z) < GONE_M && Math.hypot(e.move.x - d.x, e.move.z - d.z) > d.r * 0.6)) continue;
    f.foes.delete(id); removeEntity(zone, id); if (!r.home) act(f, { t: 'sally', node: r.node, men: -1 });
  }
}
/** One of them has been caught: what he had on his back goes to where it was meant to go, and whoever has caught him keeps a little of it. */
export function caught(f: FrontWar, r: { for: NodeId; good: Good; n: number }, earners: readonly PlayerEntity[]): void {
  if (r.n < 1) return;
  act(f, { t: 'give', node: r.for, good: r.good, n: r.n }); together(f, earners);
  for (const p of earners) { share(f, p, r.good, 2); say(p, `He had ${r.n} ${r.good} on his back. It goes on to ${nodeOf(f.plan, r.for).name}, and some of it stays with you.`); }
}
/** Somebody has gone through the wreck. False: there is nothing left in it. */
export function salvage(f: FrontWar, p: PlayerEntity, e: NpcEntity): boolean {
  const w = f.wrecks.get(e.id); if (!w || w.n <= 0) return false;
  const n = Math.min(2, w.n); w.n -= n;
  act(f, { t: 'give', node: w.to, good: w.good, n }); share(f, p, w.good, 1); together(f, [p]);
  say(p, w.n > 0 ? `${n} ${w.good} saved for ${nodeOf(f.plan, w.to).name}. There is more in it.` : `The last of it: ${n} ${w.good} for ${nodeOf(f.plan, w.to).name}.`);
  return true;
}
