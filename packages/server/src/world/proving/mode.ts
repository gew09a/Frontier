import { type ProvingClientMsg, type ProvingPerson, type ProvingState } from '@frontier/shared';
import {
  PIT_GATES, USUAL_LINE_UP, createMatch, createMeter, finish, gateOf, isLive, modeOf, placesLeft, properKit, record, sameKit, standIns, startOf, stepMatch, usualKit,
  type BotSkill, type Kit, type LineUp, type Match, type MatchEvent, type Meter, type ModeId, type Side,
} from '@frontier/shared/proving';
import { callHound, dismissHound } from '../../sim/combat/companions.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { despawnPlayer, spawnPlayer, uniqueName, type World } from '../../sim/world.ts';
import type { Zone } from '../../sim/zone.ts';
import { createBot, type Bot } from './bots/bot.ts';
import { createDuel } from './duel.ts';
import { dress } from './kit.ts';
import { clearGround, restore } from './restore.ts';
import { band, disband } from './teams.ts';

/**
 * The match that is played in one pit: all of it belongs to this zone, so there can be as many at once as there are copies. Who is there, on which side, and what each of
 * them fights as; the rules of a match are in shared (proving/match.ts), and here what they say is done to the world. Between
 * ticks, so that nothing changes in the middle of one. Nothing of it is ever saved.
 */
interface Person { p: PlayerEntity; side: Side | null; kit: Kit; /** Chosen in the middle of a round: for the next one. */ next: Kit | null; bot: Bot | null }
export interface Proving {
  /** The one way in, for somebody who stands in this zone already, and the one way out. Whoever lost his line and comes back does both, and fights on from the next round. */
  enter(p: PlayerEntity): void;
  leave(p: PlayerEntity): void;
  /** Done at the end of the next tick. */
  ask(p: PlayerEntity, msg: ProvingClientMsg): void;
  /** At the end of every tick, before anybody is told about it. */
  after(): void;
  readonly match: Match;
  readonly state: ProvingState;
}

/** So long the fallen lie there when it is all over. */
const LIE_MS = 3000;
const NAMES: Readonly<Record<Kit['classId'], string>> = { warrior: 'Bot Warrior', mage: 'Bot Mage', ranger: 'Bot Ranger' };

export function openProving(world: World, zone: Zone): Proving {
  const people = new Map<number, Person>(), asked: { p: PlayerEntity; msg: ProvingClientMsg }[] = [];
  let mode: ModeId = 'pit_1', match = createMatch(mode, world.now), meter: Meter | null = null, shut = true, dirty = true, upAgainAt = Infinity;
  // Whoever comes here for the first time meets somebody he can beat.
  let fill = true, skill: BotSkill = 'new', lineUp: LineUp = USUAL_LINE_UP, state: ProvingState;

  const fighter = (id: number) => match.fighters.find((f) => f.id === id), sideOf = (id: number): Side | null => fighter(id)?.side ?? null;
  const duel = zone.duel = createDuel(sideOf, () => isLive(match), (id) => people.get(id)?.kit ?? null);
  const note = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
  const gates = (to: boolean): void => { if (shut === to) return; shut = to; if (to) zone.collision.swap([], PIT_GATES); else zone.collision.swap(PIT_GATES, []); dirty = true; };
  const humans = (): Person[] => [...people.values()].filter((o) => !o.bot);
  const heel = (p: PlayerEntity): void => { if (p.hound) callHound(zone, p); };

  /** What he is now, and who: with another class he is a new one in the same place, because nobody can change that in the middle of his life. */
  const become = (o: Person, kit: Kit): void => {
    const old = o.p; o.kit = kit; o.next = null; dirty = true;
    if (old.classId !== kit.classId) {
      const now = spawnPlayer(zone, old.name, kit.classId), { x, z, yaw } = old.move;
      disband(world, [old]); if (old.hound) dismissHound(zone, old); despawnPlayer(zone, old);
      people.delete(old.id); people.set(now.id, o); o.p = now;
      if (fighter(old.id)) match = stepMatch(match, { t: 'became', id: old.id, to: now.id }, world.now);
      world.onBecame?.(old, now);
      teleportPlayer(zone, now, x, z, yaw);
    }
    dress(zone, o.p, kit); restore(zone, o.p, null); heel(o.p); bandAll();
  };
  const bandAll = (): void => { for (const side of [0, 1] as const) band(world, match.fighters.filter((f) => f.side === side).map((f) => people.get(f.id)?.p).filter((p) => p !== undefined)); };
  const dropBot = (id: number): void => { const { p } = people.get(id)!; disband(world, [p]); if (p.hound) dismissHound(zone, p); despawnPlayer(zone, p); people.delete(id); };
  const dropBots = (): void => { for (const [id, o] of [...people]) if (o.bot) dropBot(id); dirty = true; };

  /** Everybody to his side, and somebody for every empty place. */
  const seat = (): void => {
    dropBots(); match = createMatch(mode, world.now);
    const places = modeOf(mode).people, join = (id: number, side: Side): void => { match = stepMatch(match, { t: 'join', id, side }, world.now); };
    for (const side of [0, 1] as const) {
      const mine = humans().filter((o) => o.side === side).slice(0, places);
      for (const o of mine) join(o.p.id, side);
      if (fill) for (const kit of standIns(lineUp[side], places, mine.map((o) => o.next ?? o.kit))) {
        const p = spawnPlayer(zone, uniqueName(world, NAMES[kit.classId]), kit.classId);
        people.set(p.id, { p, side, kit, next: null, bot: createBot(world, zone, p, skill) }); dress(zone, p, kit); join(p.id, side);
      }
    }
    bandAll();
  };
  /** Whoever has come since the last round, if there is a place on his side, or a bot who can go. */
  const letIn = (): void => {
    for (const o of humans()) {
      const { side } = o;
      if (side === null || fighter(o.p.id)) continue;
      const bot = placesLeft(match, side) > 0 ? undefined : match.fighters.find((f) => f.side === side && people.get(f.id)?.bot);
      match = stepMatch(match, bot ? { t: 'became', id: bot.id, to: o.p.id } : { t: 'join', id: o.p.id, side }, world.now);
      if (bot) dropBot(bot.id);
      dirty = true;
    }
    bandAll();
  };
  /** To their gates, as good as new. */
  const lineThemUp = (): void => {
    letIn();
    for (const o of [...people.values()]) if (o.next) become(o, o.next);
    clearGround(zone); gates(true); duel.forget();
    const n: [number, number] = [0, 0];
    for (const f of match.fighters) { const o = people.get(f.id); if (!o) continue; const gate = gateOf(match, f.side); restore(zone, o.p, startOf('pit', gate, n[gate]++)); heel(o.p); o.bot?.begin(); }
  };
  const report = (): void => {
    const end = match.rounds.at(-1);
    if (!meter || !end) return;
    const reports = finish(meter, world.now); meter = null;
    const msg = { t: 'provingReport' as const, round: match.rounds.length, end, reports, people: reports.flatMap((r) => { const o = people.get(r.id), side = sideOf(r.id); return o && side !== null ? [{ id: r.id, name: o.p.name, side, classId: o.p.classId }] : []; }) };
    for (const o of humans()) o.p.outbox.push(msg);
  };
  /** One step of the match, and whatever comes of it. */
  const step = (ev: MatchEvent): void => {
    const before = match; match = stepMatch(match, ev, world.now);
    if (match === before) return;
    dirty = true;
    if (match.phase === before.phase && match.since === before.since) return;
    if (before.phase === 'fighting') report();
    upAgainAt = match.phase === 'over' ? world.now + LIE_MS : Infinity;
    if (match.phase === 'countdown') lineThemUp();
    else if (match.phase === 'fighting') { gates(false); meter = createMeter(match.fighters.map((f) => f.id), world.now, (id) => zone.npcs.get(id)?.pack?.owner ?? id); }
    else if (match.phase === 'waiting') peace();
  };
  /** Nobody fights: the gates are open, and everybody is on his feet. */
  const peace = (): void => {
    meter = null; clearGround(zone); gates(false); dirty = true; upAgainAt = Infinity;
    for (const o of [...people.values()]) { if (o.next) become(o, o.next); restore(zone, o.p, null); }
  };
  const stop = (): void => { dropBots(); match = createMatch(mode, world.now); bandAll(); peace(); };

  const answer = (o: Person, m: ProvingClientMsg): void => {
    switch (m.do) {
      case 'kit': {
        const kit = properKit(m.kit); dirty = true;
        if (match.phase !== 'fighting' || !fighter(o.p.id)) { if (!sameKit(kit, o.kit)) become(o, kit); return; }
        o.next = sameKit(kit, o.kit) ? null : kit;
        if (o.next) o.p.outbox.push({ t: 'notice', text: 'That counts from the next round.', kind: 'info' });
        return;
      }
      case 'side': o.side = m.side; dirty = true; return;
      case 'mode': if (modeOf(m.mode).ground !== 'pit') return note(o.p, 'That one is not built yet.'); mode = m.mode; return stop();
      case 'bots': fill = m.fill; skill = m.skill; lineUp = [m.lineUp[0].map(properKit), m.lineUp[1].map(properKit)]; dirty = true; return;
      case 'stop': return stop();
      case 'start': {
        if (match.phase === 'fighting') meter = null;
        seat();
        step({ t: 'start' });
        if (match.phase !== 'countdown') { note(o.p, 'There is nobody on the other side. Let bots fill the empty places, or wait for somebody.'); stop(); }
      }
    }
  };

  const tell = (): void => {
    dirty = false;
    const list: ProvingPerson[] = [...people.values()].map((o) => ({ id: o.p.id, name: o.p.name, bot: o.bot !== null, side: sideOf(o.p.id) ?? o.side, kit: o.next ?? o.kit, in: fighter(o.p.id) !== undefined }));
    state = { mode, phase: match.phase, since: match.since, until: Number.isFinite(match.until) ? match.until : null, round: match.round, won: match.won, rounds: match.rounds, result: match.result, shut, people: list, fill, skill, lineUp };
    for (const o of humans()) o.p.outbox.push({ t: 'proving', s: state });
  };

  const proving: Proving = {
    get match() { return match; },
    get state() { return state; },
    enter(p) {
      const on = (side: Side): number => humans().filter((o) => o.side === side).length, side: Side = on(0) <= on(1) ? 0 : 1;
      const o: Person = { p, side, kit: usualKit(p.classId), next: null, bot: null };
      people.set(p.id, o); dress(zone, p, o.kit); dirty = true;
    },
    leave(p) {
      if (!people.delete(p.id)) return;
      if (p.hound) dismissHound(zone, p);
      step({ t: 'leave', id: p.id }); dirty = true;
      // With nobody to see it there is nothing to play.
      if (humans().length === 0) stop();
    },
    ask(p, msg) { asked.push({ p, msg }); },
    after() {
      if (meter) for (const e of zone.events) if (e.to === null) record(meter, e.ev, world.now);
      for (const f of match.fighters) if (f.up && people.get(f.id)?.p.state === 'dead') step({ t: 'down', id: f.id });
      step({ t: 'tick' });
      if (world.now >= upAgainAt) { upAgainAt = Infinity; clearGround(zone); for (const o of people.values()) restore(zone, o.p, null); }
      for (const { p, msg } of asked.splice(0)) { const o = people.get(p.id); if (o) answer(o, msg); }
      for (const o of people.values()) o.bot?.think(isLive(match) && fighter(o.p.id)?.up === true);
      if (dirty) tell();
    },
  };
  peace(); tell();
  return zone.proving = proving;
}
