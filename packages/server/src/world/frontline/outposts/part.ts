import { FRONT_ON, homeOf, measureWays, openFront, type NodeId, type OutpostId } from '@frontier/shared/frontline';
import { createNpc, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addLife } from '../../../sim/regions.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { beginOurs, tendOurs } from '../line/ours.ts';
import { partyFell, rollCarts, tendTraffic } from '../line/traffic.ts';
import type { FrontPart } from '../settle.ts';
import { ON_DEED, act } from '../war/run.ts';
import { giveRole, lendHand, warIn, type Errand, type FrontWar, type Soldier } from '../war/state.ts';
import { rollBands, tendBands, vanish } from './bands.ts';
import { drag, tendOurMen } from './ours/habits.ts';
import { lineLife } from './ours/men.ts';
import { reserveLife, tendReserve } from './ours/reserve.ts';
import { buildWalls, tellLine } from './ours/walls.ts';
import { defendCamps } from './defend.ts';
import { tendBanners, tendFights } from './fight.ts';
import { rollGoing } from './going.ts';
import { frontIn, openIn, outpostSpawn, warOf, type Column, type Front } from './state.ts';
import { look, tellFront, tellNewcomer } from './tell.ts';
import { buildCamps, campLife, leavesPlace, newcomer, tendCamps, walkIn } from './yards.ts';

/**
 * The front as a part of the second world: takes the place of the line (line/part.ts) and of the checkpoints where FRONT is on. The rules let time pass (shared outposts/step.ts, as a part of
 * the war's own step); here is what of it somebody can see, and what he does about it. Who is about on the roads, theirs and ours, goes on as before.
 */
const STEP_MS = 1000;
export const outpostsOfTheShore: FrontPart = {
  id: 'outposts',
  settle(zone) {
    const f = warIn(zone); if (!f || !FRONT_ON) return;
    const { line: _, ...war } = f.war; f.war = { ...war, front: openFront(f.plan, f.war, f.war.front) }; measureWays(f.plan); const o = openIn(zone); look(f, o); addLife(zone, campLife(f)); addLife(zone, lineLife(f, newcomer)); addLife(zone, reserveLife(f)); beginOurs(f);
  },
  run(zone) {
    const f = warIn(zone), o = frontIn(zone); if (!f || !o || !f.war.front) return;
    if (zone.now >= o.stepAt) { const dt = o.stepAt === 0 ? STEP_MS : Math.min(5000, zone.now - o.stepAt + STEP_MS); /* A quarter of a second beside the step of the war itself, from the second time on. */ o.stepAt = zone.now + (o.stepAt === 0 ? STEP_MS * 1.25 : STEP_MS); o.halfAt = zone.now + STEP_MS / 4; tendBanners(f, o, dt * f.fast); look(f, o); tellFront(f, o); tellLine(f); tendTraffic(f); }
    // What of it is flesh and timber, in a step of its own.
    else if (o.halfAt > 0 && zone.now >= o.halfAt) { o.halfAt = 0; tendBands(f, o); tendFights(f, o); tendCamps(f, o); tendOurMen(f); tendReserve(f); }
    defendCamps(f, o, () => { look(f, o); for (const c of o.camps.values()) c.wire = o.wires.get(c.d.id) ?? c.wire; tellFront(f, o); });
    buildCamps(f, o); buildWalls(f); drag(f, 0.05); rollBands(f); rollGoing(f); walkIn(zone, o); rollCarts(f); tendOurs(f);
  },
  arrived(zone, p) { const f = warIn(zone), o = frontIn(zone); if (f && o) tellNewcomer(f, o, p); },
  leave(zone) { const f = warIn(zone), o = frontIn(zone); if (f && o) for (const id of [...o.columns.keys()]) vanish(f, o, id); },
  fell(zone, e, slot, earners) { const f = warIn(zone), o = frontIn(zone); if (!f || !o) return; if (partyFell(f, slot, e, earners)) return; const q = outpostSpawn(slot?.spawn); if (!q) return; leavesPlace(f, q.outpost, q.man); lendHand(f, `post:${q.outpost}`, earners); act(f, { t: 'front', d: { t: 'fell', id: q.outpost, n: 1, ...(q.chief ? { chief: true as const } : {}) } }); cleared(f, q.outpost); },
};
/** Whoever has had a hand in throwing them out hears of it as he did at a checkpoint (quests, learning, gear). */
function cleared(f: FrontWar, id: OutpostId): void {
  const w = warOf(f).posts[id]!; if (w.men >= 0.5 || w.by !== 'theirs') return; for (const k of f.hands.get(`post:${id}`)?.keys() ?? []) { const p = f.zone.players.get(k); if (p) for (const tell of ON_DEED) tell(f.zone, p, 'picket', id); }
}

/** One of theirs who was out for something of ours has fallen (war/run.ts). */
export function errandFell(f: FrontWar, r: Extract<Errand, { t: 'outpost' | 'band' }>, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const o = frontIn(f.zone); if (!o) return;
  if (r.t === 'outpost') { o.camps.get(r.id)?.foes.delete(e.id); lendHand(f, `post:${r.id}`, earners); act(f, { t: 'front', d: { t: 'foe', id: r.id, n: 1 } }); return; }
  lendHand(f, `band:${r.band}`, earners); lessBand(f, o, r.band, e.id);
}
/** A soldier of ours whom nobody has helped up in time. */
export function soldierLost(f: FrontWar, s: Soldier, id: number): void {
  const o = frontIn(f.zone); if (!o) return; if (s.outpost !== undefined) { leavesPlace(f, s.outpost, s.man ?? 0); act(f, { t: 'front', d: { t: 'fell', id: s.outpost, n: 1 } }); } else if (s.band !== undefined) lessBand(f, o, s.band, id);
}
function lessBand(f: FrontWar, o: Front, band: number, id: number): void {
  const c = o.columns.get(band), at = c?.cart === null || c?.cart === undefined ? undefined : f.zone.npcs.get(c.cart); c?.men.delete(id); act(f, { t: 'front', d: { t: 'band', band, n: 1 } });
  if (!c || warOf(f).bands.some((b) => b.id === band)) return; o.columns.delete(band); if (at) { removeEntity(f.zone, at.id); if (c.load >= 1) wreckOf(f, c, at.move); } for (const k of f.hands.get(`band:${band}`)?.keys() ?? []) { const p = f.zone.players.get(k); if (p) for (const tell of ON_DEED) tell(f.zone, p, 'stopped', null); } f.hands.delete(`band:${band}`);
}
/** What was on their wagon lies there for whoever wants it, and goes to the nearest place of ours; ours can be saved in the same way. */
const LIES_MS = 12 * 60_000, PER_LOAD = 2;
function wreckOf(f: FrontWar, c: Column, at: { x: number; z: number; yaw: number }): void {
  const { zone, plan } = f, to = plan.nodes.filter((n) => n.id === homeOf(plan).id || f.war.nodes[n.id].phase === 'front').sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]!.id as NodeId;
  const e = createNpc(zone.nextId(), 'thing', c.side === 'theirs' ? 'Vhar Wagon' : 'Wrecked Wagon', null, at.x, at.z, at.yaw, zone.collision, { body: 'front_wreck' }); e.kind = 'object'; e.wire.k = 'object'; addEntity(zone, giveRole(e, { job: 'wreck', node: to, key: `wreck.band.${e.id}` }));
  f.wrecks.set(e.id, { good: 'timber', n: Math.max(1, Math.round(c.load * PER_LOAD)), to, until: zone.now + LIES_MS });
}
