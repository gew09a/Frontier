import { type ProvingClientMsg, type ProvingPerson, type ProvingState } from '@frontier/shared';
import {
  FIELD_ORDER, PIT_GATES, USUAL_FOES, USUAL_LINE_UP, createMatch, createMeter, fieldLine, finish, gateOf, isLive, modeOf, placesLeft, properFoes, properKit, record, sameKit, SIDE_MOST, standIns, startOf, stepMatch, usualKit,
  type BotSkill, type FoeChoice, type GroundId, type Kit, type LineUp, type Match, type MatchEvent, type Meter, type ModeId, type Side,
} from '@frontier/shared/proving';
import { callHound, dismissHound } from '../../sim/combat/companions.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { despawnPlayer, putInto, spawnPlayer, uniqueName, type World } from '../../sim/world.ts';
import type { Zone } from '../../sim/zone.ts';
import { createBot, type Bot } from './bots/bot.ts';
import { createRaider } from './bots/raider.ts';
import { createDuel } from './duel.ts';
import { createField } from './field/field.ts';
import { dress } from './kit.ts';
import type { Room } from './rooms.ts';
import { clearGround, restore } from './restore.ts';
import { band, disband } from './teams.ts';

/**
 * The match that is played on one of the two grounds, people against people in the pit and people against a boss or a group of enemies on the field: all of it belongs to this zone, so there can be as many at once as there are copies. Who is there, on which side, and what each of
 * them fights as; the rules of a match are in shared (proving/match.ts), and here what they say is done to the world. Between
 * ticks, so that nothing changes in the middle of one. Nothing of it is ever saved.
 */
interface Person { p: PlayerEntity; side: Side | null; kit: Kit; /** Chosen in the middle of a round: for the next one. */ next: Kit | null; bot: Bot | null }
export interface Proving {
  /** The one way in, for somebody who stands in this zone already, and the one way out. Whoever lost his line and comes back does both, and fights on from the next round. */
  enter(p: PlayerEntity, as?: Partial<Pick<Person, 'side' | 'kit'>>): void;
  leave(p: PlayerEntity): void;
  /** Done at the end of the next tick. */
  ask(p: PlayerEntity, msg: ProvingClientMsg): void;
  /** At the end of every tick, before anybody is told about it. */
  after(): void;
  /** He comes from the other ground, and brings what it is for. Whoever is there already goes on with what they have. */
  welcome(p: PlayerEntity, as: Pick<Person, 'side' | 'kit'>, mode: ModeId): void;
  /** Somebody who can play is here. */
  readonly lively: boolean;
  /** Whoever is here and is no bot. */
  readonly humans: readonly PlayerEntity[];
  readonly match: Match;
  readonly state: ProvingState;
}

/** The pit that belongs to this field, or the field that belongs to this pit: with copies of both, the one of the same number. */
const otherGround = (w: World, z: Zone): Zone | undefined => w.zones.get(z.key.startsWith('proving_pit') ? z.key.replace('proving_pit', 'proving_field') : z.key.replace('proving_field', 'proving_pit'));
/** So long the fallen lie there when it is all over. */
const LIE_MS = 3000;
/** After the server was renewed the first is back a little before the others, and the match waits that long for them. */
export const ANEW_MS = 6000;
const NAMES: Readonly<Record<Kit['classId'], string>> = { warrior: 'Bot Warrior', mage: 'Bot Mage', ranger: 'Bot Ranger' };

/** `room`: which one this ground belongs to. It knows who came first, over both of its grounds. */
export function openProving(world: World, zone: Zone, room: Pick<Room, 'name' | 'came'> = { name: '', came: [] }): Proving {
  const people = new Map<number, Person>(), asked: { p: PlayerEntity; msg: ProvingClientMsg }[] = [], { came } = room;
  const ground: GroundId = zone.def.id === 'proving_field' ? 'field' : 'pit', inPit = ground === 'pit';
  let mode: ModeId = inPit ? 'pit_1' : 'boss_5', match = createMatch(mode, world.now), meter: Meter | null = null, shut = inPit, dirty = true, upAgainAt = Infinity, anewAt = Infinity;
  // Whoever comes here for the first time meets somebody he can beat, and on the field somebody he can rely on.
  let fill = true, skill: BotSkill = inPit ? 'new' : 'good', lineUp: LineUp = inPit ? USUAL_LINE_UP : [FIELD_ORDER, FIELD_ORDER], foes: FoeChoice = USUAL_FOES, state: ProvingState;

  const fighter = (id: number) => match.fighters.find((f) => f.id === id), sideOf = (id: number): Side | null => fighter(id)?.side ?? null;
  const duel = zone.duel = createDuel(sideOf, () => isLive(match), (id) => people.get(id)?.kit ?? null, inPit ? undefined : 1);
  const field = inPit ? null : createField(zone, { join: (id) => { match = stepMatch(match, { t: 'join', id, side: 1 }, world.now); dirty = true; }, down: (id) => step({ t: 'down', id }) });
  // Nobody is safe on the field, or a boss would leave him alone there.
  if (field) zone.safe = [];
  const note = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
  const gates = (to: boolean): void => { if (!inPit || shut === to) return; shut = to; if (to) zone.collision.swap([], PIT_GATES); else zone.collision.swap(PIT_GATES, []); dirty = true; };
  const humans = (): Person[] => [...people.values()].filter((o) => !o.bot);
  const isHost = (o: Person): boolean => came[0] === o.p.id;
  const heel = (p: PlayerEntity): void => { if (p.hound) callHound(zone, p); };

  /** What he is now, and who: with another class he is a new one in the same place, because nobody can change that in the middle of his life. */
  const become = (o: Person, kit: Kit): void => {
    const old = o.p; o.kit = kit; o.next = null; dirty = true;
    if (old.classId !== kit.classId) {
      const now = spawnPlayer(zone, old.name, kit.classId), { x, z, yaw } = old.move;
      disband(world, [old]); if (old.hound) dismissHound(zone, old); despawnPlayer(zone, old);
      people.delete(old.id); people.set(now.id, o); o.p = now;
      const place = came.indexOf(old.id); if (place >= 0) came[place] = now.id;
      // What he has asked for in the same moment he still wants.
      for (const a of asked) if (a.p === old) a.p = now;
      if (fighter(old.id)) match = stepMatch(match, { t: 'became', id: old.id, to: now.id }, world.now);
      world.onBecame?.(old, now);
      teleportPlayer(zone, now, x, z, yaw);
    }
    dress(zone, o.p, kit); restore(zone, o.p, null); heel(o.p); bandAll();
  };
  /** Five to a party, as everywhere: with more there are more parties. */
  const bandAll = (): void => { for (const side of [0, 1] as const) { const all = match.fighters.filter((f) => f.side === side).map((f) => people.get(f.id)?.p).filter((p) => p !== undefined); disband(world, all); for (let i = 0; i < all.length; i += SIDE_MOST) band(world, all.slice(i, i + SIDE_MOST)); } };
  const dropBot = (id: number): void => { const { p } = people.get(id)!; disband(world, [p]); if (p.hound) dismissHound(zone, p); despawnPlayer(zone, p); people.delete(id); };
  const dropBots = (): void => { for (const [id, o] of [...people]) if (o.bot) dropBot(id); dirty = true; };

  /** Everybody to his side, and somebody for every empty place. */
  const seat = (): void => {
    dropBots(); match = createMatch(mode, world.now);
    const places = modeOf(mode).people, join = (id: number, side: Side): void => { match = stepMatch(match, { t: 'join', id, side }, world.now); };
    for (const side of inPit ? [0, 1] as const : [0] as const) {
      const mine = humans().filter((o) => o.side === side).slice(0, places);
      for (const o of mine) join(o.p.id, side);
      if (fill) for (const kit of standIns(inPit ? lineUp[side] : fieldLine(lineUp[0], places), places, mine.map((o) => o.next ?? o.kit))) {
        const p = spawnPlayer(zone, uniqueName(world, NAMES[kit.classId], [zone]), kit.classId);
        people.set(p.id, { p, side, kit, next: null, bot: (inPit ? createBot : createRaider)(world, zone, p, skill) }); dress(zone, p, kit); join(p.id, side);
      }
    }
    bandAll(); field?.place(mode, foes);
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
    for (const f of match.fighters) { const o = people.get(f.id); if (!o) continue; const gate = gateOf(match, f.side); restore(zone, o.p, startOf(ground, gate, n[gate]++)); heel(o.p); o.bot?.begin(); }
  };
  const report = (): void => {
    const end = match.rounds.at(-1);
    if (!meter || !end) return;
    const reports = finish(meter, world.now); meter = null;
    const msg = { t: 'provingReport' as const, round: match.rounds.length, end, reports, foes: [...field?.names ?? []], people: reports.flatMap((r) => { const o = people.get(r.id), side = sideOf(r.id); return o && side !== null ? [{ id: r.id, name: o.p.name, side, classId: o.p.classId }] : []; }) };
    for (const o of humans()) o.p.outbox.push(msg);
  };
  /** One step of the match, and whatever comes of it. */
  const step = (ev: MatchEvent): void => {
    const before = match; match = stepMatch(match, ev, world.now);
    if (match === before) return;
    dirty = true;
    if (match.phase === before.phase && match.since === before.since) return;
    if (before.phase === 'fighting') { report(); field?.rest(); }
    upAgainAt = match.phase === 'over' ? world.now + LIE_MS : Infinity; anewAt = Infinity;
    if (match.phase === 'countdown') lineThemUp();
    else if (match.phase === 'fighting') { gates(false); field?.begin(); meter = createMeter(match.fighters.filter((f) => people.has(f.id)).map((f) => f.id), world.now, (id) => zone.npcs.get(id)?.pack?.owner ?? id); }
    else if (match.phase === 'waiting') peace();
  };
  /** Nobody fights: the gates are open, and everybody is on his feet. */
  const peace = (): void => {
    meter = null; field?.clear(); clearGround(zone); gates(false); dirty = true; upAgainAt = Infinity;
    for (const o of [...people.values()]) { if (o.next) become(o, o.next); restore(zone, o.p, null); }
  };
  const stop = (): void => { anewAt = Infinity; dropBots(); match = createMatch(mode, world.now); bandAll(); peace(); };

  /** All of them to the other ground, each with what he is. */
  const travel = (to: ModeId): void => {
    const there = otherGround(world, zone);
    if (!there?.proving) return;
    // In the order in which they came here, or somebody else would have the say over there.
    for (const o of humans().sort((a, b) => came.indexOf(a.p.id) - came.indexOf(b.p.id))) { const { side } = o, kit = o.next ?? o.kit; goTo(o, there); there.proving.welcome(o.p, { side, kit }, to); }
  };
  const goTo = ({ p }: Person, there: Zone): void => { proving.leave(p); disband(world, [p]); putInto(world, p, there, there.def.spawn); };
  const otherRoom = (o: Person, name: string): void => {
    const there = world.rooms?.open(name);
    if (!there) return;
    if (!there.ok) { note(o.p, there.why); return; }
    if (there.ground === zone) return;
    const kit = o.next ?? o.kit; goTo(o, there.ground); there.ground.proving!.enter(o.p, { kit });
  };
  const begin = (o: Person): void => {
    seat();
    step({ t: 'start' });
    if (match.phase !== 'countdown') { note(o.p, inPit ? 'There is nobody on the other side. Let bots fill the empty places, or wait for somebody.' : 'Nobody is on the field. Join in, or let bots fill the empty places.'); stop(); }
  };
  /** About himself everybody decides, about the match whoever has been here longest. When nothing is being fought anybody may begin. */
  const mayAsk = (o: Person, m: ProvingClientMsg): boolean => m.do === 'kit' || m.do === 'side' || m.do === 'room' || isHost(o) || (m.do === 'start' && (match.phase === 'waiting' || match.phase === 'over'));

  const answer = (o: Person, m: ProvingClientMsg): void => {
    if (!mayAsk(o, m)) { note(o.p, `${people.get(came[0]!)?.p.name ?? 'Somebody else'} has been in this room longest, and decides about the fight.`); return; }
    switch (m.do) {
      case 'kit': {
        const kit = properKit(m.kit); dirty = true;
        if (match.phase !== 'fighting' || !fighter(o.p.id)) { if (!sameKit(kit, o.kit)) become(o, kit); return; }
        o.next = sameKit(kit, o.kit) ? null : kit;
        if (o.next) o.p.outbox.push({ t: 'notice', text: 'That counts from the next round.', kind: 'info' });
        return;
      }
      case 'side': o.side = m.side; dirty = true; return;
      case 'mode': if (modeOf(m.mode).ground !== ground) return travel(m.mode); mode = m.mode; return stop();
      case 'foes': foes = properFoes(m.foes); dirty = true; return;
      case 'bots': fill = m.fill; skill = m.skill; lineUp = [m.lineUp[0].map(properKit), m.lineUp[1].map(properKit)]; dirty = true; return;
      case 'stop': return stop();
      case 'start': if (match.phase === 'fighting') meter = null; return begin(o);
      case 'room': return otherRoom(o, m.room);
      case 'anew': {
        // Only into a room in which nothing has happened yet: whoever comes back into a match takes it as it is.
        if (match.phase !== 'waiting') return;
        if (modeOf(m.mode).ground !== ground) { travel(m.mode); otherGround(world, zone)?.proving?.ask(o.p, m); return; }
        if (m.mode !== mode) { mode = m.mode; stop(); }
        fill = m.fill; skill = m.skill; lineUp = [m.lineUp[0].map(properKit), m.lineUp[1].map(properKit)]; foes = properFoes(m.foes); dirty = true;
        if (!m.go) return;
        anewAt = world.now + ANEW_MS;
        for (const h of humans()) h.p.outbox.push({ t: 'notice', text: 'The server was renewed. The match begins anew in a moment.', kind: 'info' });
      }
    }
  };

  const tell = (): void => {
    dirty = false;
    const list: ProvingPerson[] = [...people.values()].map((o) => ({ id: o.p.id, name: o.p.name, bot: o.bot !== null, side: sideOf(o.p.id) ?? o.side, kit: o.next ?? o.kit, in: fighter(o.p.id) !== undefined }));
    state = { room: room.name, host: came[0] ?? null, mode, phase: match.phase, since: match.since, until: Number.isFinite(match.until) ? match.until : null, round: match.round, won: match.won, rounds: match.rounds, result: match.result, shut, people: list, fill, skill, lineUp, foes, wave: match.phase === 'fighting' ? field?.wave ?? null : null };
    for (const o of humans()) o.p.outbox.push({ t: 'proving', s: state });
  };

  /** Where the others of this room are already. */
  let follow: ModeId | null = null;
  const proving: Proving = {
    get match() { return match; },
    get state() { return state; },
    get humans() { return humans().map((o) => o.p); },
    get lively() { return humans().length > 0; },
    welcome(p, as, to) { if (!proving.lively) { mode = to; stop(); } proving.enter(p, as); },
    enter(p, as) {
      const on = (side: Side): number => humans().filter((o) => o.side === side).length, side = as?.side !== undefined ? (inPit || as.side === null ? as.side : 0) : !inPit || on(0) <= on(1) ? 0 : 1;
      const o: Person = { p, side, kit: as?.kit ?? usualKit(p.classId), next: null, bot: null };
      people.set(p.id, o); if (!came.includes(p.id)) came.push(p.id); dress(zone, p, o.kit); restore(zone, p, null); dirty = true;
      // Whoever comes into an empty place while the others are on the other ground goes to them.
      const there = humans().length === 1 && !as ? otherGround(world, zone)?.proving : undefined;
      if (there?.lively) follow = there.state.mode;
    },
    leave(p) {
      if (!people.delete(p.id)) return;
      const place = came.indexOf(p.id); if (place >= 0) came.splice(place, 1);
      if (p.hound) dismissHound(zone, p);
      step({ t: 'leave', id: p.id }); dirty = true;
      // With nobody to see it there is nothing to play.
      if (humans().length === 0) stop();
    },
    ask(p, msg) { asked.push({ p, msg }); },
    after() {
      if (meter) for (const e of zone.events) if (e.to === null) record(meter, e.ev, world.now);
      if (isLive(match)) field?.tick([...people.values()].flatMap((o) => (fighter(o.p.id)?.up && o.p.state !== 'dead' ? [o.p] : [])));
      for (const f of match.fighters) if (f.up && people.get(f.id)?.p.state === 'dead') step({ t: 'down', id: f.id });
      step({ t: 'tick' });
      if (world.now >= upAgainAt) { upAgainAt = Infinity; field?.clear(); clearGround(zone); for (const o of people.values()) restore(zone, o.p, null); }
      while (asked.length > 0) { const { p, msg } = asked.shift()!, o = people.get(p.id); if (o) answer(o, msg); }
      if (follow !== null) { const to = follow; follow = null; travel(to); }
      if (world.now >= anewAt) { anewAt = Infinity; const host = people.get(came[0]!); if (host) begin(host); }
      // Nobody reads what a bot is told, and it would pile up for as long as he is there.
      for (const o of people.values()) if (o.bot) { o.p.outbox.length = 0; o.bot.think(isLive(match) && fighter(o.p.id)?.up === true); }
      if (dirty) tell();
    },
  };
  peace(); tell();
  return zone.proving = proving;
}
