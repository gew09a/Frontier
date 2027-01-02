import { ENEMIES, TALES, WORLD_ABILITIES, addThreat, contSlope, resolveCollisions, waterAt, type EnemyId } from '@frontier/shared';
import { HANDLES, JOBS, frontNow, frontOf, isGone, jobId, lotFor, metresOutside, strengthFor, walkAt, walkLength, type HoldJob, type WalkJob } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { createEnemy, createNpc, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';
import { leaveHim } from '../war/road.ts';
import { freshSoldier } from '../war/soldiers.ts';
import { warIn, type FrontWar } from '../war/state.ts';
import { thingEntity } from './hands.ts';
import { askAgain, credit, entityOf, givePart, metresTo, refuse, tell, wants, type Jobs, type Part, type Row, type Run } from './state.ts';

/**
 * A spot that is held, and somebody who walks along a road: both are come for in lots, and whoever is near and has the quest has a part in it, asked or not. It can go
 * wrong, and then nothing is lost but the time: he stands at the beginning again, and the lamp can be lit once more.
 */
const RUN = {
  /** Metres: whoever is this near joins, and counts as being there; so long nobody may be. */ joinM: 34, thereM: 42, aloneMs: 15_000,
  /** Before the first lot, between two of them, longer when everybody is badly hurt, and the longest a lot waits for the one before it. */ firstMs: 3500, breathMs: 4500, restMs: 22_000, lotMs: 45_000, hurt: 0.65,
  /** They come out of the country so far off. */ outM: 25,
  /** A lamp nobody stands by: one of them has it out in so many seconds. */ gnawS: 22, gnawM: 5,
  /** Metres a second on the road; he waits when nobody is nearer than this. */ pace: 2.8, heelM: 20,
  /** Whoever of a lot has stood so long so far from everybody is behind a rock or down a bank: he is set down nearer by, and the next time he has gone home. Whoever walks and does not get back onto the road in so long goes straight to it. */ lateM: 16, lateMs: 18_000, nearerM: 11, offMs: 5000,
  /** He stands about for a moment when it is over, and is at the beginning again after so long. */ staysMs: 6500, againMs: 5000, litMs: 15_000,
} as const;

// ── At the beginning ────────────────────────────────────────────────────────────
const walkerRow = (j: WalkJob): boolean => (j.with ?? []).some((w) => w.body.startsWith('front_team'));
/** Beside the wagon, or alone in the middle of the road. */
const asideOf = (j: WalkJob): number => (walkerRow(j) ? 2.6 : 0);
const place = { x: 0, z: 0, yaw: 0 };
function person(zone: Zone, job: WalkJob, m: number): NpcEntity { const at = walkAt(job, m, asideOf(job), place); return givePart(createNpc(zone.nextId(), 'villager', job.who.name, null, at.x, at.z, at.yaw, zone.collision, { body: job.who.look }), { job, n: 0, what: 'walker' }); }
function company(zone: Zone, job: WalkJob, i: number, m: number): NpcEntity {
  const w = job.with![i]!, at = walkAt(job, m - w.behind, w.aside, place), e = createNpc(zone.nextId(), 'villager', w.name, null, at.x, at.z, at.yaw, zone.collision, { body: w.body });
  e.move.x = at.x; e.move.z = at.z; if (w.body.startsWith('front_')) { e.kind = 'object'; e.wire.k = 'object'; } return givePart(e, { job, n: i, what: 'company' });
}
export function runRows(busy: (zone: Zone, job: string) => boolean): Row[] {
  const out: Row[] = [];
  for (const job of JOBS) {
    if (job.kind === 'hold') { const { spot } = job; out.push({ key: `${job.id}.0`, x: spot.x, z: spot.z, there: () => true, make: (z) => thingEntity(z, job, 0, job.look, spot, busy(z, job.id)) }); }
    if (job.kind === 'walk') { const at = { ...walkAt(job, 0) }, there = (z: Zone): boolean => !busy(z, job.id) && !isGone(frontNow(), jobId(job.id)); out.push({ key: `${job.id}.0`, x: at.x, z: at.z, there, make: (z) => person(z, job, 0) }, ...(job.with ?? []).map((_, i): Row => ({ key: `${job.id}.with${i}`, x: at.x, z: at.z, there, make: (z) => company(z, job, i, 0) }))); }
  }
  return out;
}

// ── Set going ───────────────────────────────────────────────────────────────────
const fresh = (zone: Zone, job: HoldJob | WalkJob, at: { x: number; z: number }): Run => ({ job, crew: new Map(), fell: new Set(), at: { x: at.x, z: at.z }, lots: 0, foes: new Set(), late: new Map(), nextAt: zone.now + RUN.firstMs, sentAt: zone.now, nearAt: zone.now, hurt: 0, text: '', goneAt: null, walker: null });
function say(zone: Zone, r: Run, text: string): void { r.text = text; for (const [id, tale] of r.crew) { const p = zone.players.get(id); if (p) sayTo(p, r, tale); } }
const sayTo = (p: PlayerEntity, r: Run, tale: string): void => { p.outbox.push({ t: 'scene', tale, text: r.text || null, ...(r.text ? { title: TALES[tale]!.name, at: { x: Math.round(r.at.x), z: Math.round(r.at.z), r: RUN.thereM } } : {}) }); };
function join(zone: Zone, r: Run): void {
  for (const id of r.crew.keys()) { const p = zone.players.get(id); if (!p) r.crew.delete(id); else if (!wants(p, r.job.id)) { p.outbox.push({ t: 'scene', tale: r.crew.get(id)!, text: null }); r.crew.delete(id); } }
  for (const id of r.crew.keys()) { const p = zone.players.get(id); if (p?.state === 'dead' && metresTo(p, r.at) < RUN.thereM) r.fell.add(id); }
  for (const p of zone.players.values()) if (!r.crew.has(p.id) && p.state !== 'dead' && metresTo(p, r.at) < RUN.joinM) { const w = wants(p, r.job.id); if (w) { r.crew.set(p.id, w.tale); if (r.text) sayTo(p, r, w.tale); } }
}

/** F at whatever is to be held. */
export function useHoldThing(zone: Zone, j: Jobs, p: PlayerEntity, e: NpcEntity, job: HoldJob, at: number): void {
  const r = j.runs.get(job.id); if (r && wants(p, job.id)) { refuse(p, r.goneAt === null ? 'Stay close and defend it.' : 'Somebody has just defended it. Wait a moment.'); return; }
  if (!wants(p, job.id) || e.state === 'dead') { refuse(p, 'You have no use for that right now.'); return; }
  if (p.casting || p.mods.stunned) return;
  const def = WORLD_ABILITIES[HANDLES[job.look].work];
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, def, e.id, at);
}
export function beginHold(zone: Zone, j: Jobs, p: PlayerEntity, e: NpcEntity, job: HoldJob): boolean {
  if (j.runs.has(job.id) || !wants(p, job.id) || e.state === 'dead') return false;
  const r = fresh(zone, job, job.spot); e.state = 'dead'; j.runs.set(job.id, r); join(zone, r); say(zone, r, 'They are coming');
  for (const id of r.crew.keys()) zone.players.get(id)!.outbox.push({ t: 'notice', kind: 'siege', text: job.begins });
  return true;
}
/** As far as they come at him: where the front moves no further than our gate (shared haunts/theirs.ts). Hardly any of his way lies outside: nobody comes. */
const LEAST_OUT_M = 12, outsideOf = (f: FrontWar, job: WalkJob): number => { const q = frontOf(f.plan, f.war), m = q ? metresOutside(q, job) : walkLength(job); return m < LEAST_OUT_M ? 0 : m; };
/** F at somebody who waits by the road, or at whoever walks already. */
export function askWalker(zone: Zone, j: Jobs, p: PlayerEntity, e: NpcEntity, part: Part): void {
  const { job } = part; if (job.kind !== 'walk' || part.what !== 'walker') return;
  e.move.yaw = j.runs.has(job.id) ? e.move.yaw : Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
  const talks = (text: string): void => { emitAt(zone, { e: 'say', id: e.id, text }, e.move.x, e.move.z, p.id); };
  if (j.runs.has(job.id)) { talks(job.who.asked); return; }
  if (!wants(p, job.id)) { talks('I\'m waiting for somebody to come with me.'); return; }
  if (p.self.combat) { refuse(p, 'You can\'t do that in combat.'); return; }
  const f = warIn(zone); if (!f) return;
  const r = fresh(zone, job, walkAt(job, 0)); j.runs.set(job.id, r); askAgain(zone, r.at.x, r.at.z);
  // A corner of the land is put away when the last one has left it, and whoever belongs to it with it: whoever walks belongs to nothing.
  const who = person(zone, job, 0), others = (job.with ?? []).map((_, i) => company(zone, job, i, 0)); for (const o of [who, ...others]) { o.awakeUntil = Infinity; addEntity(zone, o); }
  const soldier = freshSoldier({ post: { ...walkAt(job, 0, asideOf(job)) }, node: null, convoy: null, job: job.id, strong: job.strong }); f.soldiers.set(who.id, soldier);
  r.walker = { id: who.id, soldier, company: others.map((o) => o.id), gone: 0, outside: outsideOf(f, job), moves: false, offAt: null };
  join(zone, r); say(zone, r, `Stay with ${job.who.name}`); emitAt(zone, { e: 'say', id: who.id, text: job.who.sets }, who.move.x, who.move.z);
}

// ── As it goes ──────────────────────────────────────────────────────────────────
const near = (zone: Zone, r: Run): PlayerEntity[] => [...r.crew.keys()].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => p !== undefined && p.state !== 'dead' && metresTo(p, r.at) < RUN.thereM);
/** On foot from there to here, without a bank, a pond or a rock in the way. */
function straight(zone: Zone, x: number, z: number, to: { x: number; z: number }): boolean {
  const l = Math.hypot(to.x - x, to.z - z), n = Math.max(1, Math.floor(l / 3));
  for (let i = 0; i < n; i++) { const px = x + ((to.x - x) * i) / n, pz = z + ((to.z - z) * i) / n, at = resolveCollisions(zone.collision, px, pz, 0.7); if (contSlope(px, pz) > 0.65 || (waterAt(px, pz)?.depth ?? 0) > 0.7 || Math.hypot(at.x - px, at.z - pz) > 0.6) return false; }
  return true;
}
function sendLot(zone: Zone, r: Run, crew: readonly PlayerEntity[]): void {
  const lot = lotFor(r.job.waves[r.lots]!, r.job.made, crew.length); r.lots++; r.sentAt = zone.now; r.nextAt = zone.now + RUN.breathMs;
  // At whoever walks they come from outside, and not from where our gate is.
  const home = r.job.kind === 'walk' ? walkAt(r.job, walkLength(r.job), 0, { x: 0, z: 0, yaw: 0 }) : null; let turn = zone.rng() * Math.PI * 2; for (let tries = 0; tries < 30; tries++, turn += 0.61) if (straight(zone, r.at.x + Math.sin(turn) * RUN.outM, r.at.z + Math.cos(turn) * RUN.outM, r.at) && (!home || tries > 20 || Math.sin(turn) * (r.at.x - home.x) + Math.cos(turn) * (r.at.z - home.z) > 0)) break;
  lot.forEach((enemy, k) => {
    // Two groups when there are many, from both sides of the road.
    const a = turn + ((k % 5) - 2) * 0.13, d = RUN.outM + Math.floor(k / 5) * 3 + (k % 2) * 1.6, at = resolveCollisions(zone.collision, r.at.x + Math.sin(a) * d, r.at.z + Math.cos(a) * d, 0.6);
    const e = createEnemy(zone.nextId(), ENEMIES[enemy as EnemyId], strengthFor(r.job.power), at.x, at.z, a + Math.PI, 0, null, zone.collision);
    // They came for whoever is here, and they do not go home.
    e.home.x = r.at.x; e.home.z = r.at.z; for (const c of crew) { addThreat(e.threat, c.id, 1 + zone.rng()); e.credit.add(c.id); }
    e.ai.reactAt = zone.now + 250 + k * 150; e.awakeUntil = zone.now + 5000; requestState(e, 'alert'); addEntity(zone, e); r.foes.add(e.id);
  });
}
/** A lot is over when the last of it is down, so nobody may stand somewhere for ever where nobody gets to him. True: he has just been moved, or is gone. */
function isLate(zone: Zone, r: Run, e: EnemyEntity, crew: readonly PlayerEntity[]): boolean {
  const far = Math.hypot(e.move.x - r.at.x, e.move.z - r.at.z) > RUN.lateM && !crew.some((p) => metresTo(p, e.move) < RUN.lateM) && !(e.duel && e.duel.until > zone.now), l = r.late.get(e.id);
  if (!far || !crew.length) { if (l) l.since = zone.now; return false; }
  if (!l) { r.late.set(e.id, { since: zone.now, brought: false }); return false; }
  if (zone.now - l.since < RUN.lateMs) return false;
  l.since = zone.now; if (l.brought) { r.foes.delete(e.id); removeEntity(zone, e.id); return true; }
  l.brought = true; const from = Math.atan2(e.move.x - r.at.x, e.move.z - r.at.z);
  for (let i = 0; i < 14; i++) { const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45, x = r.at.x + Math.sin(a) * RUN.nearerM, z = r.at.z + Math.cos(a) * RUN.nearerM; if (!straight(zone, x, z, r.at)) continue; e.move.x = x; e.move.z = z; e.move.y = zone.collision.height(x, z); zone.grid.update(e); return true; }
  return true;
}
/** Four times a second. True: there is nothing left of it. */
function step(zone: Zone, j: Jobs, r: Run): boolean {
  if (r.goneAt !== null) return zone.now >= r.goneAt;
  join(zone, r); const crew = near(zone, r), { walker: w, job } = r;
  if (crew.length) r.nearAt = zone.now; else if (zone.now - r.nearAt > RUN.aloneMs || (r.crew.size === 0 && r.foes.size === 0)) return fail(zone, j, r);
  let gnaws = 0;
  for (const id of r.foes) {
    const e = zone.enemies.get(id); if (!e || e.state === 'dead') { r.foes.delete(id); continue; }
    e.awakeUntil = zone.now + 5000; e.home.x = r.at.x; e.home.z = r.at.z;
    if (isLate(zone, r, e, crew)) continue;
    if (e.threat.entries.size > 0 || e.duel && e.duel.until > zone.now) continue;
    if (e.state === 'idle' && crew.length) { addThreat(e.threat, crew[e.id % crew.length]!.id, 1); requestState(e, 'alert'); } else if (Math.hypot(e.move.x - r.at.x, e.move.z - r.at.z) < RUN.gnawM) gnaws++;
  }
  const who = w && zone.npcs.get(w.id);
  if (w) { if (!who || who.state === 'dead') return fail(zone, j, r); who.hp = Math.max(1, Math.round(100 * (1 - w.soldier.hurt))); } else { r.hurt = gnaws ? r.hurt + (gnaws * 0.25) / RUN.gnawS : Math.max(0, r.hurt - 0.01); if (r.hurt >= 1) return fail(zone, j, r); }
  if (r.foes.size > 0) { r.nextAt = zone.now + (crew.every((p) => p.hp < p.stats.maxHp * RUN.hurt) ? RUN.restMs : RUN.breathMs); if (w) w.moves = false; }
  const left = job.waves.length - r.lots;
  if (job.kind === 'hold') {
    if (r.foes.size === 0 && left === 0) return succeed(zone, r);
    if (left > 0 && crew.length && (zone.now >= r.nextAt || zone.now - r.sentAt > RUN.lotMs)) { sendLot(zone, r, crew); say(zone, r, `Wave ${r.lots} of ${job.waves.length}`); } else if (r.foes.size === 0 && r.lots > 0 && left > 0) quiet(zone, r);
    return false;
  }
  if (r.foes.size > 0 || !w || !who) return false;
  if (w.gone >= walkLength(job) - 0.5) return succeed(zone, r);
  // Set upon after equal parts of the way outside our line, and never behind it.
  if (left > 0 && crew.length && w.outside > 0 && w.gone > (w.outside * (r.lots + 1)) / (job.waves.length + 1)) { sendLot(zone, r, crew); say(zone, r, `${job.who.name} is under attack`); w.moves = false; return false; }
  if (zone.now < r.nextAt) { if (r.lots > 0) quiet(zone, r); w.moves = false; return false; }
  w.moves = crew.some((p) => metresTo(p, r.at) < RUN.heelM); sayNew(zone, r, w.moves ? `Stay with ${job.who.name}` : `${job.who.name} is waiting for you`);
  return false;
}
/** Only what is new. */
const sayNew = (zone: Zone, r: Run, text: string): void => { if (r.text !== text) say(zone, r, text); };
const quiet = (zone: Zone, r: Run): void => { if (r.nextAt - zone.now > RUN.breathMs) sayNew(zone, r, 'Take a moment to rest'); };

function succeed(zone: Zone, r: Run): boolean {
  // Whoever has fallen beside it has done his part as well, wherever he has woken up.
  const all = [...r.crew.keys()].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => p !== undefined && (r.fell.has(p.id) || metresTo(p, r.at) < RUN.thereM));
  say(zone, r, ''); for (const p of all) { credit(p, r.job.id); if (r.job.kind === 'hold') tell(p, r.job.holds); }
  const who = r.walker && zone.npcs.get(r.walker.id); if (who && r.job.kind === 'walk') emitAt(zone, { e: 'say', id: who.id, text: r.job.who.there }, who.move.x, who.move.z);
  if (r.walker) r.walker.moves = false; r.crew.clear();
  r.goneAt = zone.now + (r.job.kind === 'walk' ? RUN.staysMs : RUN.litMs); return false;
}
/** Over, and to be begun again at once. */
function fail(zone: Zone, j: Jobs, r: Run): boolean {
  const { job } = r, fell = r.walker ? zone.npcs.get(r.walker.id)?.state === 'dead' : false; say(zone, r, '');
  for (const id of r.crew.keys()) { const p = zone.players.get(id); if (p) refuse(p, job.kind === 'hold' ? job.lost : fell ? `${job.who.name} was struck down. Go back to the start and try again.` : `You have lost ${job.who.name}. Go back to the start and try again.`); }
  const f = warIn(zone); for (const id of r.foes) { const e = zone.enemies.get(id); if (!e || e.state === 'dead') continue; if (f) leaveHim(f, e); else removeEntity(zone, id); }
  r.foes.clear(); r.crew.clear(); if (fell) { r.goneAt = zone.now + RUN.staysMs / 2; return false; }
  return true;
}
/** Everything as it was. */
function clear(zone: Zone, j: Jobs, r: Run): void {
  j.runs.delete(r.job.id);
  if (r.walker) { warIn(zone)?.soldiers.delete(r.walker.id); for (const id of [r.walker.id, ...r.walker.company]) removeEntity(zone, id); j.restUntil.set(r.job.id, zone.now + RUN.againMs); return; }
  const e = entityOf(zone, j, `${r.job.id}.0`); if (e) e.state = 'idle';
}
export function runRuns(zone: Zone, j: Jobs): void {
  for (const r of j.runs.values()) { if (r.walker && r.job.kind === 'walk') roll(zone, r, r.job); if ((zone.tick + r.lots) % 5 === 0 && step(zone, j, r)) clear(zone, j, r); }
  for (const [id, at] of j.restUntil) if (zone.now >= at) { j.restUntil.delete(id); const job = JOBS.find((q) => q.id === id); if (job?.kind === 'walk') { const p = walkAt(job, 0); askAgain(zone, p.x, p.z); } }
}
/** Every tick: he goes on, and what goes with him as well, all by the metres of the road. */
const TURN = 0.09;
function roll(zone: Zone, r: Run, job: WalkJob): void {
  const w = r.walker!, who = zone.npcs.get(w.id); if (!who) return;
  // Whoever has run after somebody comes back to the road before it goes on.
  const off = Math.hypot(w.soldier.post.x - who.move.x, w.soldier.post.z - who.move.z), back = off < 2.5;
  if (back || w.soldier.foe !== null || who.state === 'dead') w.offAt = null; else w.offAt ??= zone.now;
  // A fence, a trunk, the wagon itself: he does not stand behind it until evening.
  if (w.offAt !== null && zone.now - w.offAt > RUN.offMs) { const k = Math.min(1, (4.9 * 0.05) / off); who.move.x += (w.soldier.post.x - who.move.x) * k; who.move.z += (w.soldier.post.z - who.move.z) * k; who.move.y = zone.collision.height(who.move.x, who.move.z); who.spd = 4.9; }
  const moves = w.moves && back && who.state !== 'dead'; if (moves) w.gone = Math.min(walkLength(job), w.gone + RUN.pace * 0.05);
  const at = walkAt(job, w.gone, asideOf(job), place); w.soldier.post.x = at.x; w.soldier.post.z = at.z; w.soldier.post.yaw = at.yaw; const mid = walkAt(job, w.gone, 0, place); r.at.x = mid.x; r.at.z = mid.z; zone.grid.update(who);
  w.company.forEach((id, i) => {
    const e = zone.npcs.get(id), c = job.with![i]!; if (!e) return; const q = walkAt(job, w.gone - c.behind, c.aside, place), t = Math.atan2(Math.sin(q.yaw - e.move.yaw), Math.cos(q.yaw - e.move.yaw));
    e.move.x = q.x; e.move.z = q.z; e.move.y = zone.collision.height(q.x, q.z); e.move.yaw += Math.max(-TURN, Math.min(TURN, t)); e.spd = moves ? RUN.pace : 0; zone.grid.update(e);
  });
}
