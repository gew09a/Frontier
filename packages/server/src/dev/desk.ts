import { performance } from 'node:perf_hooks';
import { ENEMIES, isDungeon, isUnder, removeThreat, trueX, type AccountQuestion, type DevHealth, type DevLetter, type DevPerson, type EnemyId, type OwnSwitch, type OwnerDevCommand, type ServerMsg } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { setXpRate, xpRateOf } from '../sim/combat/progression.ts';
import { sureGround } from '../sim/footing.ts';
import { respawnPoint } from '../sim/spawnPoint.ts';
import { teleportPlayer } from '../sim/teleport.ts';
import { movePlayer, putInto, zoneOf, type World } from '../sim/world.ts';
import { setOut, type Zone } from '../sim/zone.ts';
import { tellTowns } from '../world/settlements/book.ts';
import { forgetTowns } from '../world/settlements/run.ts';
import { forgetWar } from '../world/war/run.ts';
import { tellWar } from '../world/war/tell.ts';
import { spotOf } from '../world/whereabouts.ts';
import { spoken } from '../net/spoken.ts';
import { forgetTale } from '../world/vale/tales.ts';
import { Called, removeFoe, renewDungeon } from './foes.ts';
import { restore } from './restore.ts';
import type { Roll } from '../db/roll.ts';
import { callRoll } from './accounts.ts';
import { giveSkyBack, holdWeather, setHour, skyHeld, skyMsg } from './sky.ts';

/**
 * The desk of the one who runs the game: who is playing and where, going to somebody, looking over his shoulder, helping him out,
 * and keeping him quiet. Who may sit at it is asked at every command (net/intents.ts) and once more, by the connection, before
 * every list that goes out (`seats`). Nothing of it is saved, and all of it is over when he leaves.
 */

/** What he has switched on for himself. Null in everybody else (PlayerEntity.own). */
export interface OwnTools extends Record<OwnSwitch, boolean> {
  /** Hears of everybody who is playing. */
  people: boolean;
  /** Whose shoulder he looks over. His own body stays where it is meanwhile. */
  watching: PlayerEntity | null;
  /** Where those eyes were a tick ago, and what was switched on before. */
  eye: { key: string; x: number; z: number } | null;
  before: { god: boolean; unnoticed: boolean; unseen: boolean } | null;
  /** What his client was last told. */
  told: string;
  /** A question about the accounts is with the database, and the one that comes after it: never two at once, and only the newest counts. */
  asking: boolean; next: AccountQuestion | null;
}
/** One connection that is in the world. `owner`: may sit at the desk. */
export interface Seat { player: PlayerEntity; account: string | null; owner: boolean; since: number; rttMs: number }

export interface Desk {
  /** The owner has come in, or come back: a clean desk. */
  enter(p: PlayerEntity): void;
  /** His connection is gone. Before he is saved. */
  leave(p: PlayerEntity): void;
  run(p: PlayerEntity, cmd: OwnerDevCommand): void;
  /** Something has been switched, or he is on his way somewhere: his client should know. */
  tell(p: PlayerEntity): void;
  stopWatching(p: PlayerEntity): void;
  /** For the log, and only for it: which character a command is about. */
  whom(cmd: { k: string }): string;
  /** Minutes this one has to keep quiet, 0: he may write. */
  quiet(p: PlayerEntity): number;
  /** Every tick, before the snapshots. */
  tend(): void;
}
export interface DeskOptions {
  world: World; seats(): Iterable<Seat>; kick(p: PlayerEntity): void;
  /** To everybody who is playing. */
  toAll(msg: ServerMsg): void;
  health(): DevHealth | null;
  /** What players have written since then, newest first. Null: nothing is kept here. */
  letters: ((since: Date) => Promise<DevLetter[]>) | null;
  /** Every account there is. Null: nothing is kept here. */
  roll: Roll | null;
  log(line: string): void;
}

const PEOPLE_MS = 1000;
/** Further than this in one tick nobody runs or flies: somewhere else. */
const LEAP_M = 60;
/** Behind somebody one goes to, and beside oneself for whoever is brought. */
const BEHIND_M = 1.8;
/** So far off, to begin with, somebody is put who is stuck. */
const ASIDE_M = 7;

const freshTools = (): OwnTools => ({ oneBlow: false, unnoticed: false, unseen: false, people: true, watching: null, eye: null, before: null, told: '', asking: false, next: null });
/** Whose eyes he looks through: his own, mostly. */
export const eyesOf = (p: PlayerEntity): PlayerEntity => p.own?.watching ?? p;

/** Whatever is after somebody lets go of him. */
function calm(zone: Zone, p: PlayerEntity): void {
  for (const e of zone.awake.values()) if (e.threat.entries.has(p.id)) { removeThreat(e.threat, p.id); if (e.target === p.id) e.target = null; }
  p.lastCombatAt = -Infinity;
  p.engaged = false;
}

export function createDesk({ world, seats, kick, toAll, health, letters, roll, log }: DeskOptions): Desk {
  const called = new Called();
  const EVERYBODY = 'Everybody feels that.';
  /** By account, or by character where there are none: until when somebody may not write. In memory, so it ends with the server at the latest. */
  const muted = new Map<string, number>();
  let nextPeople = 0;
  const say = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };
  const seatOf = (id: number): Seat | null => { for (const s of seats()) if (s.player.id === id) return s; return null; };
  const keyOf = (s: Seat): string => s.account ?? `#${s.player.id}`;
  const minutesOf = (s: Seat, now: number): number => { const until = muted.get(keyOf(s)); if (until === undefined) return 0; if (until <= now) { muted.delete(keyOf(s)); return 0; } return Math.ceil((until - now) / 60_000); };

  /** To a place, in whatever land and whatever copy of a dungeon. In a big land the ground is made ready first, as for everybody who travels. */
  const send = (p: PlayerEntity, zone: Zone, at: { x: number; z: number; yaw: number }): void => {
    const from = zoneOf(world, p);
    if (zone.land && !isUnder(at.x)) return setOut(from, { player: p, to: zone.def.id, at });
    if (zone === from) return teleportPlayer(zone, p, at.x, at.z, at.yaw);
    if (zone.dungeon) putInto(world, p, zone, at); else movePlayer(world, p, zone.def.id, at);
  };
  const beside = (o: PlayerEntity): { x: number; z: number; yaw: number } => ({ x: o.move.x - Math.sin(o.move.yaw) * BEHIND_M, z: o.move.z - Math.cos(o.move.yaw) * BEHIND_M, yaw: o.move.yaw });

  /** Somewhere near from which one gets on by foot. In a dungeon: where the dead wake up. */
  const freeGround = (zone: Zone, p: PlayerEntity): { x: number; z: number; yaw: number } => {
    const { yaw } = p.move, x = trueX(p.move.x), z = p.move.z;
    if (zone.dungeon) return zone.dungeon.checkpoint;
    // Two tries, no more: each of them can walk through a lot of ground, and everybody else waits for it.
    for (const side of [Math.PI, 0]) { const g = sureGround(zone, x + Math.sin(yaw + side) * ASIDE_M, z + Math.cos(yaw + side) * ASIDE_M); if (g) return { ...g, yaw }; }
    return respawnPoint(zone, x, z, zone.players.size, p.ways);
  };

  // ── Looking over somebody's shoulder ───────────────────────────────────────────

  const watch = (p: PlayerEntity, own: OwnTools, o: PlayerEntity): void => {
    own.before ??= { god: p.god, unnoticed: own.unnoticed, unseen: own.unseen };
    own.watching = o;
    own.eye = null;
    // He is not there meanwhile, and nothing is to happen to what he has left standing.
    p.god = own.unnoticed = own.unseen = true;
    calm(zoneOf(world, p), p);
  };
  const stopWatching: Desk['stopWatching'] = (p) => {
    const { own } = p;
    if (!own?.watching) return;
    if (own.before) { p.god = own.before.god; own.unnoticed = own.before.unnoticed; own.unseen = own.before.unseen; }
    own.watching = own.eye = own.before = null;
    showZone(p, p);
    // What a land tells whoever is in it, it tells again.
    forgetTowns(p); forgetWar(p);
    tell(p);
  };
  /** The world as it is around `eye`, from nothing. */
  const showZone = (p: PlayerEntity, eye: PlayerEntity): void => {
    const zone = zoneOf(world, eye), { x, z, yaw } = eye.move;
    p.outbox.push({ t: 'zone', zone: zone.def.id, x, z, yaw });
    zone.dungeon?.show(p);
    p.viewReset = true;
  };
  /** After the tick: whatever he hears of the ground he stands on is not where he looks. */
  const follow = (p: PlayerEntity, own: OwnTools, o: PlayerEntity): void => {
    const zone = zoneOf(world, o), { x, z } = o.move, was = own.eye;
    p.outbox = p.outbox.filter((m) => m.t !== 'dungeon' && m.t !== 'zone');
    own.eye = { key: zone.key, x, z };
    if (was?.key === zone.key && Math.hypot(trueX(x) - trueX(was.x), z - was.z) < LEAP_M) { for (const m of o.outbox) if (m.t === 'dungeon') zone.dungeon?.show(p); return; }
    showZone(p, o);
    if (was?.key === zone.key) return;
    if (zone.towns) tellTowns(zone.towns, p);
    if (zone.war) tellWar(zone.war, p);
  };

  // ── What his client is told ────────────────────────────────────────────────────

  const tell: Desk['tell'] = (p) => {
    const { own } = p;
    if (!own) return;
    const msg: ServerMsg = { t: 'devSelf', god: p.god, oneBlow: own.oneBlow, unnoticed: own.unnoticed, unseen: own.unseen, speed: p.haste, xp: xpRateOf(p), people: own.people, called: called.alive, watching: own.watching && { id: own.watching.id, name: own.watching.name } }, text = JSON.stringify(msg);
    if (text === own.told) return;
    own.told = text;
    p.outbox.push(msg);
  };
  const people = (now: number): Omit<DevPerson & { key: string }, 'here'>[] => {
    const all = [];
    for (const s of seats()) {
      const { player: p } = s;
      all.push({ id: p.id, name: p.name, classId: p.classId, level: p.level, zone: p.zoneId, key: p.zoneKey, x: Math.round(trueX(p.move.x) * 10) / 10, z: Math.round(p.move.z * 10) / 10, at: spotOf(world, p), since: Math.round((now - s.since) / 1000), ping: Math.round(s.rttMs), dead: p.state === 'dead', muted: minutesOf(s, now) });
    }
    return all.sort((a, b) => (a.name < b.name ? -1 : 1));
  };

  /** He looks at the accounts. The game does not wait for it, and he may have gone, or no longer be the one, by the time it is there. */
  const look = async (p: PlayerEntity, own: OwnTools, first: AccountQuestion, rows: Roll): Promise<void> => {
    own.asking = true;
    for (let to: AccountQuestion | null = first; to && p.own === own; to = own.next) {
      own.next = null;
      const list = await callRoll(world, rows, to, [...seats()], p).catch((err: unknown) => { log(`desk: accounts: ${err instanceof Error ? err.message : String(err)}`); return null; });
      if (p.own === own && [...seats()].some((s) => s.owner && s.player === p)) p.outbox.push({ t: 'devAccounts', to, list });
    }
    own.asking = false;
  };

  const clean = (p: PlayerEntity): void => {
    if (p.own?.before) p.god = p.own.before.god;
    p.own = null;
    p.god = false; p.haste = 1;
    setXpRate(p, 1);
  };

  return {
    stopWatching, tell,
    enter(p) { clean(p); p.own = freshTools(); tell(p); },
    leave(p) {
      if (p.own) {
        clean(p);
        // What everybody feels does not outlast him: nobody else could take it back.
        if (![...seats()].some((s) => s.owner && s.player !== p)) { called.dismiss(); if (skyHeld()) { giveSkyBack(); toAll(skyMsg()); } }
      }
      // Nobody is left to look at.
      for (const s of seats()) if (s.player.own?.watching === p) { say(s.player, `${p.name} has gone.`); stopWatching(s.player); }
    },
    whom(cmd) { const s = 'id' in cmd && typeof cmd.id === 'number' ? seatOf(cmd.id) : null; return s ? ` character=${s.player.characterId ?? '-'}` : ''; },
    quiet(p) { const now = performance.now(); if (muted.size === 0) return 0; const s = seatOf(p.id); return s ? minutesOf(s, now) : 0; },
    run(p, cmd) {
      const { own } = p;
      if (!own) return;
      if (cmd.k === 'self') {
        // While he watches, all of it is on; afterwards it is as he wants it now.
        if (own.before && cmd.what !== 'oneBlow') own.before[cmd.what] = cmd.on; else own[cmd.what] = cmd.on;
        if (own.unnoticed) calm(zoneOf(world, p), p);
        return say(p, { oneBlow: ['One blow is enough.', 'Your blows are your own again.'], unnoticed: ['No enemy notices you.', 'Enemies notice you again.'], unseen: ['No player sees you.', 'Players see you again.'] }[cmd.what][cmd.on ? 0 : 1]!);
      }
      if (cmd.k === 'people') { own.people = cmd.on; nextPeople = 0; return; }
      if (cmd.k === 'unwatch') return stopWatching(p);
      if (cmd.k === 'toPoint') {
        const zone = isDungeon(cmd.zone) ? zoneOf(world, p) : world.zones.get(cmd.zone);
        if (!zone || zone.def.id !== cmd.zone) return say(p, 'There is no way there from here.', 'error');
        const { minX, maxX, minZ, maxZ } = zone.def.bounds, x = trueX(cmd.x);
        if (x < minX || x > maxX || cmd.z < minZ || cmd.z > maxZ) return say(p, 'That is beyond the edge of the map.', 'error');
        if (p.state === 'dead') restore(zoneOf(world, p), p);
        return send(p, zone, { x: cmd.x, z: cmd.z, yaw: p.move.yaw });
      }
      if (cmd.k === 'untale') return forgetTale(p, cmd.id) ? say(p, 'As if you had never heard of it.') : say(p, 'You have never had that quest.', 'error');
      if (cmd.k === 'spawn') {
        if (!Object.hasOwn(ENEMIES, cmd.id)) return say(p, 'There is no such enemy.', 'error');
        const n = called.call(zoneOf(world, p), p, cmd.id as EnemyId, cmd.n, cmd.level);
        return n === 0 ? say(p, 'Too many of them are about already.', 'error') : say(p, `${ENEMIES[cmd.id as EnemyId].name}${n > 1 ? `, ${n} of them` : ''}. ${EVERYBODY}`);
      }
      if (cmd.k === 'remove') {
        if (cmd.id === undefined) return say(p, `${called.dismiss()} of those you have called are gone.`);
        const name = removeFoe(zoneOf(world, p), cmd.id);
        return name ? say(p, `${name} is gone. ${EVERYBODY}`) : say(p, 'That is no enemy here.', 'error');
      }
      if (cmd.k === 'resetDungeon') { const n = renewDungeon(world, p); return n === null ? say(p, 'Only in a dungeon.', 'error') : say(p, `It begins anew${n > 1 ? `, for all ${n} of you` : ''}.`); }
      if (cmd.k === 'sky') {
        if (cmd.hour === undefined && cmd.weather === undefined) giveSkyBack();
        if (cmd.hour !== undefined) setHour(cmd.hour);
        if (cmd.weather !== undefined) holdWeather(cmd.weather === 'own' ? null : cmd.weather);
        toAll(skyMsg());
        return say(p, skyHeld() ? `The sky is as you want it, over everybody, until you give it back or leave.` : 'The sky does what it likes again.');
      }
      if (cmd.k === 'announce') { const text = spoken(cmd.text); if (text) toAll({ t: 'notice', text, kind: 'info' }); return; }
      if (cmd.k === 'health') { const h = health(); if (h) p.outbox.push({ t: 'devHealth', health: h }); return; }
      if (cmd.k === 'letters') {
        if (!letters) return say(p, 'Nothing is kept on this server.', 'error');
        // He may have gone, or no longer be the one, by the time the database answers.
        letters(new Date(Date.now() - cmd.days * 86_400_000)).then((list) => { if (p.own === own) p.outbox.push({ t: 'devLetters', letters: list }); }, (err: unknown) => { log(`desk: ${err instanceof Error ? err.message : String(err)}`); if (p.own === own) say(p, 'The letters could not be fetched just now.', 'error'); });
        return;
      }
      if (cmd.k === 'accounts') {
        if (!roll) return say(p, 'Nothing is kept on this server.', 'error');
        const to = { q: cmd.q, sort: cmd.sort, filter: cmd.filter, page: cmd.page };
        if (own.asking) own.next = to; else void look(p, own, to, roll);
        return;
      }
      const s = seatOf(cmd.id), o = s?.player;
      if (!s || !o) return say(p, 'Nobody like that is playing any more.', 'error');
      if (o === p) return say(p, 'That is you.', 'error');
      const zone = zoneOf(world, o);
      if (cmd.k === 'mute') {
        if (cmd.minutes === 0) { muted.delete(keyOf(s)); say(o, 'You can write again.'); return say(p, `${o.name} can write again.`); }
        muted.set(keyOf(s), performance.now() + cmd.minutes * 60_000);
        say(o, `You cannot write to anybody for ${cmd.minutes === 1 ? 'a minute' : `${cmd.minutes} minutes`}.`, 'error');
        return say(p, `${o.name} cannot write for ${cmd.minutes === 1 ? 'a minute' : `${cmd.minutes} minutes`}.`);
      }
      switch (cmd.do) {
        case 'watch': return watch(p, own, o);
        case 'goto':
          if (p.state === 'dead') restore(zoneOf(world, p), p);
          send(p, zone, beside(o));
          return say(p, `To ${o.name}.`);
        case 'bring':
          if (o.state === 'dead') return say(p, `${o.name} is dead. Heal first.`, 'error');
          calm(zone, o);
          send(o, zoneOf(world, p), beside(p));
          say(o, 'You have been called away, to another place.');
          return say(p, `${o.name} is on the way.`);
        case 'heal': restore(zone, o); say(o, 'You have been made whole again.'); return say(p, `${o.name} is whole again.`);
        case 'free':
          if (o.state === 'dead') restore(zone, o);
          calm(zone, o);
          teleportPlayer(zone, o, ...xzOf(freeGround(zone, o)));
          say(o, 'You have been put on good ground.');
          return say(p, `${o.name} stands on good ground.`);
        case 'kick': kick(o); return say(p, `${o.name} has been sent out. He can come back in.`);
      }
    },
    tend() {
      const now = performance.now(), due = now >= nextPeople;
      let all: ReturnType<typeof people> | null = null;
      for (const s of seats()) {
        const { player: p } = s, { own } = p;
        // Both of it: that he may, and that he has a desk.
        if (!own || !s.owner) continue;
        if (own.watching) follow(p, own, own.watching);
        tell(p);
        if (!due || !own.people) continue;
        nextPeople = now + PEOPLE_MS;
        const { zoneKey } = eyesOf(p);
        p.outbox.push({ t: 'devPeople', people: (all ??= people(now)).filter((o) => o.id !== p.id).map(({ key, ...o }) => ({ ...o, here: key === zoneKey })) });
      }
    },
  };
}
const xzOf = (g: { x: number; z: number; yaw: number }): [number, number, number] => [g.x, g.z, g.yaw];
