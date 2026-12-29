import { ENEMY_ABILITIES, countForPlayers, trueX, turnShare, type Act, type EnemyAbilityDef, type PanDef } from '@frontier/shared';
import { beganCast } from '../../sim/ai/abilities.ts';
import { requestState } from '../../sim/ai/types.ts';
import { applyAura, removeAuras } from '../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import { warnAt } from '../../sim/combat/telegraphs.ts';
import { round2, type EnemyEntity } from '../../sim/entities.ts';
import { emitAt, removeEntity } from '../../sim/zone.ts';
import { askGate, bossAway, entityOf, fighters, makePeace, placeBoss, type BossRun } from './bosses.ts';
import { rousePacks } from './calls.ts';
import { callUp, dropPack, makeTruce, placePack } from './foes.ts';
import { placeFixture, takeFixture } from './fixtures.ts';
import { remember } from './guise.ts';
import { startHazards } from './hazards.ts';
import type { DungeonLife } from './life.ts';
import { pullCord, sendLift } from './lifts.ts';
import { isCalm, turnClock } from './pulse.ts';
import { facePacks, followOf, livingOf, sendPack } from './rounds.ts';
import { startFlood, turnWater } from './waters.ts';

/** What follows from what: events set rules off, rules are lists of acts, and a list may wait in the middle. */
export interface Pending {
  at: number;
  acts: readonly Act[];
  next: number;
  /** The boss whose doing it is, and which of its fights. A list dies with the fight it belongs to. */
  by: BossRun | null;
  attempt: number;
}

/** These come again, with every attempt, every stroke, every step over them. Everything else happens once. */
const AGAIN = /^(adds:|beside:|guise:|clock:|line:|round:|ride:|lift:|boss:[^:]+:(start|reset)$)/;

/** `again`: something one may do as often as one likes, a sack one can always push on once more. The rules hear of it each time, everybody else only once. */
export function happen(life: DungeonLife, event: string, by: BossRun | null = null, again = false): void {
  const news = AGAIN.test(event) || !life.done.has(event);
  if (!news && !again) return;
  if (!AGAIN.test(event)) life.done.add(event);
  if (news && life.def.winds?.some((w) => w.until === event)) life.version++;
  const met = (on: string | undefined): boolean => { const all = on?.split('+') ?? []; return all.includes(event) && all.every((e) => e === event || life.done.has(e)); };
  for (const r of life.def.rules) if (met(r.on)) perform(life, r.do, by);
  if (!news) return;
  for (const p of life.def.packs) if (met(p.waits)) placePack(life, p);
  for (const f of life.def.fixtures) { if (met(f.waits)) placeFixture(life, f); if (f.until === event) takeFixture(life, f.id); }
  if (life.def.leaves?.on === event) for (const p of life.zone.players.values()) remember(p, life.def.leaves.mark);
  for (const b of life.def.bosses) if (met(b.waits)) placeBoss(life, life.bosses.get(b.id)!);
  for (const fn of dungeonListeners) fn(life, event);
}

/** Quests and the like listen here: every event of every dungeon, with the people who were there. See docs/party.md. */
export const dungeonListeners: ((life: DungeonLife, event: string) => void)[] = [];

export function perform(life: DungeonLife, acts: readonly Act[], by: BossRun | null): void {
  life.pending.push({ at: life.zone.now, acts, next: 0, by, attempt: by?.attempt ?? 0 });
}

export function runPending(life: DungeonLife): void {
  const { pending, zone } = life;
  // Lists may add lists while they run.
  for (let i = 0; i < pending.length; i++) {
    const p = pending[i]!;
    while (p.next < p.acts.length && p.at <= zone.now && !(p.by && p.by.attempt !== p.attempt)) {
      const act = p.acts[p.next]!;
      if (act.t === 'wait') { p.at = zone.now + act.ms; p.next++; continue; }
      if (!doAct(life, act, p.by)) { p.at = zone.now + BUSY_MS; break; }
      p.next++;
    }
  }
  for (let i = pending.length - 1; i >= 0; i--) { const p = pending[i]!; if (p.next >= p.acts.length || (p.by && p.by.attempt !== p.attempt)) pending.splice(i, 1); }
}
/** The boss has his hands full: ask again after this long. */
const BUSY_MS = 150;

export const tellAll = (life: DungeonLife, text: string, kind: 'info' | 'zone' = 'info'): void => { for (const p of life.zone.players.values()) p.outbox.push({ t: 'notice', text, kind }); };

/** False: not now, try again. */
function doAct(life: DungeonLife, act: Act, by: BossRun | null): boolean {
  const { zone, def } = life, boss = by ? entityOf(life, by) : null;
  switch (act.t) {
    case 'gate': { const run = act.open || !act.spares ? undefined : life.packs.get(act.spares); if (!run || livingOf(zone, run).every(isCalm)) askGate(life, act.id, act.open); return true; }
    case 'water': turnWater(life, act.pool, act.level, act.seconds); return true;
    case 'flood': return !boss || (boss.casting === null && !boss.mods.stunned && startFlood(life, by!, boss, act));
    case 'say': { const e = act.by ? speaker(life, act.by, act.last === true) : boss; if (e) emitAt(zone, { e: 'say', id: e.id, text: act.text }, e.move.x, e.move.z); return true; }
    case 'voice': { if (act.by && life.bosses.get(act.by)!.state !== 'up') return true; const m = def.marks[act.at]!; for (const p of zone.players.values()) if (Math.hypot(trueX(p.move.x) - trueX(m.x), p.move.z - m.z) <= act.m) p.outbox.push({ t: 'notice', text: act.text, kind: 'heard' }); return true; }
    case 'banner': tellAll(life, act.text, 'zone'); return true;
    case 'checkpoint': {
      const c = def.checkpoints.find((x) => x.id === act.id)!;
      life.reached.add(c.id);
      // Never back to an earlier one.
      if (def.checkpoints.indexOf(c) <= def.checkpoints.indexOf(life.point)) return true;
      life.point = c;
      life.version++;
      return true;
    }
    case 'pack': placePack(life, def.packs.find((p) => p.id === act.id)!); return true;
    case 'summon': if (by && boss) callUp(life, by, boss, act.enemy, countForPlayers(act.count, by.fight.size), act.at, act.idle === true); return true;
    case 'cast': return !boss || (boss.casting === null && !boss.mods.stunned && forceCast(life, boss, ENEMY_ABILITIES[act.abil]!));
    case 'warn': {
      if (!boss || !by) return true;
      const abil = ENEMY_ABILITIES[act.abil]!, all = act.at === 'players' ? fighters(life, by).map((p) => p.move) : act.at.map((m) => def.marks[m]!), n = act.count === undefined ? all.length : countForPlayers(act.count, by.fight.size);
      for (const at of all.slice(0, n)) warnAt(zone, boss, abil, at.x, at.z, 'yaw' in at && act.at !== 'players' ? at.yaw ?? 0 : 0);
      return true;
    }
    case 'hazard': if (by && boss) startHazards(life, by, boss, act.runs); return true;
    case 'oneOf': perform(life, act.acts[Math.floor(zone.rng() * act.acts.length)]!, by); return true;
    case 'aura': {
      if (!boss || !by) return true;
      for (const e of act.on === 'boss' ? [boss] : fighters(life, by)) applyAura(zone, e, act.aura, snapshotAttacker(boss), zone.now);
      return true;
    }
    case 'unaura': if (act.on === 'players') { for (const p of zone.players.values()) removeAuras(zone, p, (a) => a.def.id === act.aura); return true; } if (boss) removeAuras(zone, boss, (a) => a.def.id === act.aura); return true;
    case 'go': if (by) { const m = def.marks[act.mark]!; by.going = { x: m.x, z: m.z, yaw: m.yaw ?? null, until: zone.now + act.ms }; } return true;
    case 'dismiss': for (const e of [...zone.enemies.values()]) if (e.def.id === act.enemy && e.state !== 'dead') removeEntity(zone, e.id); return true;
    case 'turn': turnFloor(life, act.floor, act.speed, act.seconds); return true;
    case 'load': life.loads.set(act.pan, (life.loads.get(act.pan) ?? 0) + act.n); return true;
    case 'weigh': return !boss || !by || (boss.casting === null && !boss.mods.stunned && weigh(life, by, boss, act));
    case 'wait': return true;
    case 'lift': sendLift(life, act.lift, act.to, act.seconds); return true;
    case 'cord': pullCord(life, act); return true;
    case 'clock': turnClock(life, act); return true;
    case 'senses': if (act.on) life.hands.set(act.id, zone.now + (act.ms ?? Infinity)); else life.hands.delete(act.id); return true;
    case 'send': sendPack(life, act.pack, act.to, act.ms, act.breaks); return true;
    case 'rouse': rousePacks(life, act.packs); return true;
    case 'face': facePacks(life, act.packs, def.marks[act.mark]!, act.ms); return true;
    case 'peace': makePeace(life, act.boss); return true;
    case 'truce': makeTruce(life); return true;
    case 'gone': dropPack(life, act.pack, act.unseen === true); return true;
    case 'follow': followOf(life, act.pack, act.who); return true;
    case 'if': { const been = (e: string): boolean => life.done.has(e), yes = (act.has?.split('+').every(been) ?? true) && !act.not?.split('+').some(been), next = yes ? act.do : act.else; if (next) perform(life, next, by); return true; }
    case 'word': happen(life, act.word, by); return true;
    case 'away': if (by) bossAway(life, by); return true;
  }
}

/** A boss nobody disturbs, or one of a pack that minds its own business. */
function speaker(life: DungeonLife, id: string, last: boolean): EnemyEntity | undefined {
  const run = life.bosses.get(id); if (run) return run.state === 'fight' || run.entity === null ? undefined : life.zone.enemies.get(run.entity);
  const pack = life.packs.get(id), all = pack ? livingOf(life.zone, pack) : []; return all.every(isCalm) ? (last ? all.at(-1) : all[0]) : undefined;
}

export function turnFloor(life: DungeonLife, id: string, speed: number, seconds: number): void {
  const { now } = life.zone, w = life.turning[id];
  life.turning[id] = { from: w ? turnShare(w, now) : 0, to: speed, start: now, end: now + seconds * 1000 };
  life.version++;
}

const onPan = (p: PanDef, x: number, z: number): boolean => {
  const dx = x - p.x, dz = z - p.z;
  if (p.r !== undefined) return Math.hypot(dx, dz) <= p.r;
  const s = Math.sin(p.yaw ?? 0), c = Math.cos(p.yaw ?? 0);
  return Math.abs(dx * c - dz * s) <= (p.hx ?? 0) && Math.abs(dx * s + dz * c) <= (p.hz ?? 0);
};
/** He casts, and when he is done he counts. What follows waits in the list of his doings, and dies with the fight like the rest. */
function weigh(life: DungeonLife, by: BossRun, boss: EnemyEntity, act: Extract<Act, { t: 'weigh' }>): boolean {
  const abil = ENEMY_ABILITIES[act.abil]!, ms = abil.castMs * (abil.interruptible ? life.castScale(boss) : 1);
  forceCast(life, boss, abil, ms);
  life.weighing.push({ act, by, attempt: by.attempt, at: life.zone.now + ms });
  return true;
}
export interface Weighing { act: Extract<Act, { t: 'weigh' }>; by: BossRun; attempt: number; at: number }
export function runWeighing(life: DungeonLife): void {
  if (life.weighing.length === 0) return;
  const all = life.weighing;
  life.weighing = [];
  for (const w of all) {
    const { act, by, attempt, at } = w, boss = entityOf(life, by);
    if (!boss || by.attempt !== attempt) continue;
    if (boss.casting?.def.id === act.abil) { life.weighing.push(w); continue; }
    // Broken off: nothing has been weighed.
    if (life.zone.now < at) continue;
    const pans = act.pans.map((id) => life.def.pans!.find((p) => p.id === id)!), who = fighters(life, by);
    const n = pans.map((p) => who.filter((q) => onPan(p, q.move.x, q.move.z)).length + (life.loads.get(p.id) ?? 0)), most = Math.max(...n);
    for (const p of pans) life.loads.delete(p.id);
    if (most === 0) continue;
    if (n.every((k) => k === most)) { if (act.even) perform(life, act.even, by); continue; }
    pans.forEach((p, i) => { if (n[i] === most) warnAt(life.zone, boss, ENEMY_ABILITIES[act.lands]!, p.x, p.z, p.yaw ?? 0); });
  }
}

/** Begin a cast by order of the script: a bar over his head like any other, but nobody has to be in reach. */
export function forceCast(life: DungeonLife, e: EnemyEntity, def: EnemyAbilityDef, ms = def.castMs): true {
  const { zone } = life, start = zone.now, end = zone.now + ms;
  e.casting = { def, target: null, start, end, leapt: false };
  e.cast = { abil: def.id, start: round2(start), end: round2(end), target: null, interruptible: def.interruptible };
  beganCast(zone, e, start);
  // Standing there and working is not being helpless.
  e.ai.usefulAt = end;
  emitAt(zone, { e: 'castStart', src: e.id, abil: def.id, target: null, start: e.cast.start, end: e.cast.end }, e.move.x, e.move.z);
  requestState(e, 'cast');
  return true;
}
