import { HOLD_RULES, REGIONS, backing, comeback, type HoldStrength, type ServerMsg } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { addLife } from '../../sim/regions.ts';
import { removeEntity, type SpawnSlot, type Zone } from '../../sim/zone.ts';
import type { LivingWorld } from '../living.ts';
import type { WorldSnapshot, WorldStore } from '../types.ts';
import { layColumns, rollCarts, runColumns, sendParty, soldierFell, tendStragglers } from './columns.ts';
import { creditHolds } from './goals.ts';
import { runHoldFolk, thankSoon, walkHome } from './hands.ts';
import { holdSpawn, raiseHold, raiseHolds, warLife } from './life.ts';
import { tellMarches, tellWar } from './tell.ts';
import type { War } from './types.ts';
import { clockOf, createWar, loseHold, ownerIn, saveWar, settledOn, struck, tellRegion, tendHolds, touch } from './war.ts';

/** The occupation as a system of the continent: decisions once a second, walls and news as soon as something has changed. */
const STEP_MS = 1000, SAVE_MS = 5000, MARCHES_MS = 5000;

export function settleWar(zone: Zone, o: { store?: WorldStore | undefined; snapshot?: WorldSnapshot | null | undefined; living: LivingWorld | null; zones?: () => Iterable<Zone> }): War {
  const { living, store, snapshot } = o, everybody = o.zones;
  const tell = (msg: ServerMsg): void => { if (living) living.announcements.push(msg); else for (const p of zone.players.values()) p.outbox.push(msg); };
  const w = createWar(zone, {
    snapshot: snapshot?.war ? { ...snapshot.war, marches: snapshot.war.marches ?? [], clockMs: snapshot.clockMs } : null, clock: living ? () => living.clockMs : null,
    ...(store?.saveWar ? { save: (c) => store.saveWar!(c) } : {}), cry: (text) => tell({ t: 'chat', from: 'Town Crier', text, ch: 'crier' }),
    everybody: everybody ? function* () { for (const z of everybody()) yield* z.players.values(); } : null,
  });
  layColumns(w);
  for (const m of snapshot?.war?.marches ?? []) sendParty(w, m.from, m.to, m.strength, m);
  w.marchesDirty = false;
  addLife(zone, warLife(w));
  return w;
}

/** Who has been here when: whoever was somewhere else in between is told everything. */
const here = new WeakMap<PlayerEntity, number>();
/** A new connection knows nothing. */
export const forgetWar = (p: PlayerEntity): void => { here.delete(p); };

/** Zone system. */
export function runWar(zone: Zone): void {
  const w = zone.war;
  if (!w) return;
  const dt = zone.now - w.lastAt;
  w.lastAt = zone.now;
  w.clockMs += dt;
  for (const p of zone.players.values()) { if (here.get(p) !== zone.tick - 1) tellWar(w, p); here.set(p, zone.tick); }
  if (zone.now >= w.stepAt) {
    const ms = w.stepAt === 0 ? STEP_MS : Math.min(5000, zone.now - w.stepAt + STEP_MS);
    w.stepAt = zone.now + STEP_MS;
    tendHolds(w, ms);
    decide(w);
    runColumns(w, ms);
    for (const t of w.taken.splice(0)) loseHold(w, t.hold, Math.min(3, t.strength) as HoldStrength);
    tendStragglers(w);
    if (w.carts.length) w.carts = w.carts.filter((c) => { if (zone.now < c.until && zone.npcs.has(c.npc)) return true; removeEntity(zone, c.npc); return false; });
    for (const p of zone.players.values()) if (p.state !== 'dead') creditHolds(w, p);
    if (zone.now >= tellAt(w)) { nextTell.set(w, zone.now + MARCHES_MS); tellMarches(w); }
  }
  rollCarts(w, dt);
  walkHome(w);
  thankSoon(w);
  // What has changed under somebody's eyes goes up or comes down at once, everything else one a tick.
  for (const id of w.dirty) { const h = w.holds.get(id)!; if (h.layout !== null || h.built === 'town') raiseHold(w, h); }
  raiseHolds(w);
  if (w.tellSoon) { w.tellSoon = false; tellWar(w); }
  if (w.saveSoon || zone.now >= w.saveAt) { w.saveAt = zone.now + SAVE_MS; saveWar(w); }
}
const nextTell = new WeakMap<War, number>(), tellAt = (w: War): number => nextTell.get(w) ?? 0;

/** Those whose time has come set out. */
function decide(w: War): void {
  const now = clockOf(w), owner = ownerIn(w);
  for (const h of w.holds.values()) {
    if (h.s.owner !== 'free' || h.backAt === null || now < h.backAt) continue;
    if (settledOn(w, h)) { h.backAt = null; touch(w, h); continue; }
    const c = comeback(h.def.id, owner, (id) => w.holds.get(id)?.s.strength ?? 0, 0.5, h.tries), b = backing(h.def.id, owner);
    // Nobody is left to come. When the Kiln burns again they will remember.
    if (!c || !b) { h.backAt = now + 30 * 60_000; continue; }
    if (sendParty(w, b.from.id, h.def.id, c.strength)) {
      tellRegion(w, h.def.region, `A war party has left ${b.from.name} for ${h.def.name}.`, 'siege');
      if (HOLD_RULES[h.def.kind].weight >= 4) w.cry(`A war party has left ${b.from.name}. They are going to ${h.def.name} in ${REGIONS[h.def.region].name}.`);
    }
    h.backAt = null;
    touch(w, h);
  }
}
/** Dev and tests: they set out now. */
export function marchNow(w: War, id: string): string | null {
  const h = w.holds.get(id), b = backing(id, ownerIn(w));
  if (!h) return 'There is no such hold.';
  if (h.s.owner === 'host') return `${h.def.name} is theirs. Free it first.`;
  if (settledOn(w, h)) return 'People live there now. What comes for them is a raid.';
  if (!b) return 'There is nobody left to come.';
  if (w.columns.some((c) => c.party?.to === h)) return 'They are on their way already.';
  h.backAt = clockOf(w);
  return null;
}

/** Combat reports here, once per enemy (world/events.ts). */
export function onHostDied(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  const w = zone.war;
  if (!w) return;
  soldierFell(w, e, earners);
  const s = holdSpawn(slot?.spawn), h = s && w.holds.get(s.hold);
  if (h && e.summoner === null) struck(w, h, s.captain ? 'captain' : e.def.rank === 'normal' ? 'normal' : 'elite', earners);
}
export { runHoldFolk };
