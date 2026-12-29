import { DOORSTEP_M, DUNGEONS, dungeonDoors, isDungeon } from '@frontier/shared';
import { HALL, HALLS, builtOf, hallYard, hallYardKey, lookOf, clearHall, dayOf, giftsNow, hallById, hallOf, hallsFrom, hallsGist, lifeOf, sayHall, tellOfHalls, tendHalls, wireHalls, type HallDef, type HallNews } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { grantXp } from '../../../sim/combat/progression.ts';
import { createNpc, type PlayerEntity } from '../../../sim/entities.ts';
import { setSafe } from '../../../sim/safe.ts';
import { addEntity, setOut, type Zone } from '../../../sim/zone.ts';
import type { Copy } from '../../instances/copies.ts';
import { runArms } from '../gear/arms.ts';
import { runMarks } from '../gear/marks.ts';
import { runWear } from '../gear/wear.ts';
import { INSIDE } from '../playing.ts';
import type { FrontPart } from '../settle.ts';
import { STAYS_UP, act, manFell } from '../war/run.ts';
import { warIn } from '../war/state.ts';
import { runMending, staysUp } from './mend.ts';
import { ON_HALL, hallsIn, setHalls, type HallsHere } from './state.ts';

/**
 * The halls as a part of the second world (settle.ts): their doors in the land, and what a clear means to the war. Inside they are dungeons like any
 * other (instances/); this looks into the copies there are and sees which of them has come to its end.
 */
const STEP_MS = 1000, /** Whoever comes out, or stands before the door, has this much ground nobody follows him onto. */ STEP_SAFE_M = 9;
/** How many people have been about within a week. */
export function aboutIn(h: HallsHere, day = dayOf(Date.now())): number { let n = 0; for (const d of h.seen.values()) if (day - d < HALL.days) n++; return Math.max(1, n); }
const clockOf = (h: HallsHere): number => warIn(h.zone)?.war.now ?? h.zone.now;
/** Those who play in this world, wherever they are: in the land, or inside a hall. */
function* everybody(h: HallsHere): Generator<PlayerEntity> { yield* h.zone.players.values(); if (h.copies) for (const c of h.copies.all.values()) yield* c.zone.players.values(); }

export function tellHalls(h: HallsHere, only?: PlayerEntity): void {
  const list = wireHalls(h.q, aboutIn(h), clockOf(h));
  for (const w of list) { const look = lookOf(w); if (h.yards.get(w.id) !== look && h.zone.land) { h.yards.set(w.id, look); buildOn(h.zone, hallYardKey(w.id), builtOf(hallYard(hallById(w.id)!, look))); } }
  if (only) { only.outbox.push({ t: 'halls', list }); return; }
  const gist = hallsGist(list);
  if (gist === h.told) return;
  h.told = gist; tellOfHalls(list);
  for (const p of everybody(h)) p.outbox.push({ t: 'halls', list });
}
/** Something is different with one of them: the war hears of it, everybody reads it, the door leads somewhere else. */
export function takeHalls(h: HallsHere, q: HallsHere['q'], news: readonly HallNews[]): void {
  if (q === h.q) return;
  h.q = q; h.changed = true;
  const f = warIn(h.zone);
  for (const n of news) {
    const s = f && sayHall(f.plan, n), hall = hallById(n.hall);
    if (!s || !hall) continue;
    for (const p of everybody(h)) p.outbox.push({ t: 'notice', kind: s.bad ? 'siege' : 'zone', text: s.text });
    if (f.save) f.history.push({ node: hall.near, kind: `hall.${n.t}`, text: s.text });
  }
  giveGifts(h); tellHalls(h);
  if (f) f.saveAt = Math.min(f.saveAt, h.zone.now + 500);
}
function giveGifts(h: HallsHere): void {
  const f = warIn(h.zone); if (!f) return;
  const gifts = giftsNow(h.q, f.war.now);
  // The war forgets them when it begins anew.
  if (JSON.stringify(f.war.gifts ?? null) !== JSON.stringify(gifts)) act(f, { t: 'gifts', gifts });
}

/** Whoever has fought for it to the end: those who did their share of the last fight, and are still there. */
function ended(h: HallsHere, c: Copy, hall: HallDef): void {
  const { crew, who } = h.copies!.winners(c);
  finishHall(h, hall, c.dungeon === hall.lives[1] ? 1 : 0, who, crew, c.zone);
}
/** `crew`: who gets something for it. */
export function finishHall(h: HallsHere, hall: HallDef, life: 0 | 1, who: readonly string[], crew: readonly PlayerEntity[], where: Zone): void {
  const r = clearHall(h.q, hall.id, { who, active: aboutIn(h), now: clockOf(h), life }), worth = r.news.some((n) => n.t === 'broken') ? HALL.deeds.broken : r.news.some((n) => n.t === 'quiet') ? HALL.deeds.quiet : r.news.some((n) => n.t === 'cleared' && n.counted) ? HALL.deeds.counted : HALL.deeds.again;
  takeHalls(h, r.halls, r.news);
  for (const p of crew) { grantXp(where, p, worth, 'objective'); for (const tell of ON_HALL) tell(h.zone, p, hall.id, life); }
}

/** Where its door leads this one to: the place as it is now, or, for whoever is still at it, the one he has begun. */
function insideFor(h: HallsHere, hall: HallDef, p: PlayerEntity): HallDef['lives'][0] {
  const life = lifeOf(h.q[hall.id]!);
  if (life === 1 && h.copies) for (const c of h.copies.all.values()) if (c.dungeon === hall.lives[0] && c.zone.dungeon?.endedAt === null && h.copies.belongs(c, p)) return hall.lives[0];
  return hall.lives[life];
}

function run(zone: Zone): void {
  const h = hallsIn(zone);
  if (!h) return;
  // What gear does outside it does in there: it wears out, a weapon off the field has so many blows and no more, and a rare thing tells what it is for.
  if (h.copies) for (const c of h.copies.all.values()) if (c.zone.players.size > 0) {
    runArms(c.zone); runWear(c.zone); runMarks(c.zone);
    const hall = c.zone.dungeon?.endedAt == null || h.over.has(c) ? undefined : hallOf(c.dungeon);
    if (hall) { h.over.add(c); ended(h, c, hall); }
  }
  runMending(zone, (s) => { const f = warIn(zone); if (f) manFell(f, s); });
  if (zone.now < h.stepAt) return;
  h.stepAt = zone.now + STEP_MS;
  const r = tendHalls(h.q, clockOf(h));
  if (r.halls !== h.q) takeHalls(h, r.halls, r.news); else { giveGifts(h); tellHalls(h); }
}

STAYS_UP.push(staysUp);
INSIDE.push(function* (land) { const h = hallsIn(land); if (h?.copies) for (const c of h.copies.all.values()) for (const p of c.zone.players.values()) yield { zone: c.zone, p }; });

export const hallsOfTheShore: FrontPart = {
  id: 'halls',
  settle(zone, o) {
    const front = o.snapshot?.front, h: HallsHere = { zone, q: hallsFrom(HALLS, front?.halls), copies: o.copies ?? null, doors: new Map(), over: new WeakSet(), seen: new Map((front?.about ?? []).map((a) => [a.character, a.day])), fresh: [], changed: false, told: '', stepAt: 0, yards: new Map() };
    setHalls(zone, h);
    warIn(zone)?.also.push(() => { const out = { ...(h.changed ? { halls: h.q } : {}), ...(h.fresh.length ? { about: h.fresh.splice(0) } : {}) }; h.changed = false; return out; });
    for (const d of dungeonDoors()) {
      const hall = hallOf(d.id); if (!hall) continue;
      zone.land?.put(d.key, d.built);
      const e = createNpc(zone.nextId(), 'waystone', hall.name, null, d.x, d.z, d.yaw, zone.collision, { body: `door_${d.id}`, to: { zone: d.id, at: null, prompt: `Enter ${hall.name}` } });
      e.radius = 2.2; addEntity(zone, e); h.doors.set(e.id, hall);
      setSafe(zone, null, { node: null, x: d.x + Math.sin(d.yaw) * DOORSTEP_M, z: d.z + Math.cos(d.yaw) * DOORSTEP_M, r: STEP_SAFE_M, town: false });
    }
    giveGifts(h); tellHalls(h);
  },
  run,
  arrived(zone, p) {
    const h = hallsIn(zone); if (!h) return;
    const day = dayOf(Date.now()), who = p.characterId ?? p.name;
    if (h.seen.get(who) !== day) { h.seen.set(who, day); if (p.characterId) h.fresh.push({ character: p.characterId, day }); }
    tellHalls(h, p);
  },
  use(zone, p, e) {
    const h = hallsIn(zone), hall = h?.doors.get(e.id);
    if (!h || !hall) return false;
    if (p.self.combat) p.outbox.push({ t: 'notice', kind: 'error', text: 'Not with them on your heels.' }); else { const to = insideFor(h, hall, p); if (isDungeon(to) && DUNGEONS[to]) setOut(zone, { player: p, to, at: null }); }
    return true;
  },
};
