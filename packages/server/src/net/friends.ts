import { createHmac, randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { ASKS_MAX, ASKS_MINUTES, FRIENDS_MAX, NODES, PLACES, REGIONS, nodeAt, placeAt, regionAt, trueX, type FriendCommand, type ServerMsg, type WireFriend, type WireKnown, type WirePerson } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';
import { DatabaseUnavailable } from '../db/database.ts';
import type { Face, FriendRows, Relations } from '../db/friends.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import type { World } from '../sim/world.ts';
import { spoken } from './spoken.ts';

/**
 * Who is on, who hears of it, and what one whispers to whom. Everything goes by account; what others get to see is the character
 * somebody plays, and never anything about the account. That somebody is on is known here, from the gateway: the database is only
 * asked when he comes, and when something between two people changes.
 */
export interface Friends {
  /** Into the world, or back to it. `account` null: nothing is saved here. `away`: seconds since his last save, null if he has never played. */
  enter(p: PlayerEntity, account: string | null, away: number | null): void;
  /** The connection is gone. */
  leave(p: PlayerEntity): void;
  command(p: PlayerEntity, cmd: FriendCommand): void;
  whisper(p: PlayerEntity, to: string | null, text: string): void;
  /** Every tick: who has really gone, and what open windows show. */
  tend(): void;
  /** The server closes: nobody has gone anywhere. */
  close(): void;
}
export interface FriendsOptions {
  world: World;
  rows: FriendRows | null;
  log(line: string): void;
  /** Of the limits on requests. */
  scale: number;
  /** So long somebody may be away before his friends hear that he has gone. Defaults to GRACE_MS. */
  graceMs?: number;
}

/** A tunnel, a page loaded again. */
const GRACE_MS = 12_000;
/** Back within this after the server has started anew: he has not come on, the server has. */
const RENEWED_S = 180;
const TEND_MS = 250, LOOK_MS = 2000, RETRY_MS = 5000, SAY_MAX = 200;

interface Book {
  account: string;
  /** Characters of this account that are being played: nearly always one. The last one came last, and is the one others see. */
  players: PlayerEntity[];
  shown: PlayerEntity;
  /** Since when nobody plays; 0 while somebody does. */
  goneAt: number;
  rel: Relations;
  /** Until then nobody can reach him: whom he has blocked is not known yet. */
  loaded: boolean;
  announced: boolean; quiet: boolean;
  look: 'friends' | 'world' | null;
  /** Accounts he has whispered to: they may answer, even if he does not want to be seen. */
  wrote: Set<string>;
  /** What his clients were last told. */
  told: string; toldAround: string;
  /** Which reading of the tables is the newest, and when to try again after one that failed. */
  turn: number; again: number;
  /** One command after the other. */
  tail: Promise<void>;
}

const nobody = (): Relations => ({ friends: new Map(), asks: new Map(), asked: new Map(), blocked: new Map(), listed: true });

export function createFriends({ world, rows, log, scale, graceMs = GRACE_MS }: FriendsOptions): Friends {
  const books = new Map<string, Book>(), bookOf = new WeakMap<PlayerEntity, Book>();
  const asks = new Map<string, number[]>();
  const secret = randomBytes(32), startedAt = performance.now();
  let closed = false, nextTend = 0, nextLook = 0;

  const push = (b: Book, msg: ServerMsg): void => { for (const p of b.players) p.outbox.push(msg); };
  const line = (b: Book, text: string): void => push(b, { t: 'chat', from: '', text, ch: 'system' });
  const word = (p: PlayerEntity, ok: boolean, text: string): void => { p.outbox.push({ t: 'friendWord', ok, text }); };
  /** What stands for `other` towards `me`: says nothing about the account, and is worth nothing to anybody else. */
  const handle = (me: string, other: string): string => createHmac('sha256', secret).update(`${me} ${other}`).digest('hex').slice(0, 16);

  const country = (p: PlayerEntity): string => {
    const zone = world.zones.get(p.zoneKey)?.def, land = zone?.id === 'continent' ? regionAt(trueX(p.move.x), p.move.z) : null;
    return land ? REGIONS[land].name : zone?.name ?? 'on the way';
  };
  const place = (p: PlayerEntity): string => {
    const x = trueX(p.move.x), z = p.move.z, spot = placeAt(p.zoneId, x, z), node = p.zoneId === 'frontier' ? nodeAt(x, z) : null;
    const name = spot ? PLACES[spot].name : node ? NODES[node].name : null, land = country(p);
    return name && name !== land ? `${name}, ${land}` : land;
  };

  // ── What a client is told ──────────────────────────────────────────────────────

  const tell = (b: Book): void => {
    if (!b.loaded || b.players.length === 0) return;
    const known = (faces: ReadonlyMap<string, Face>): WireKnown[] => [...faces].map(([id, f]) => ({ who: handle(b.account, id), name: f.name, classId: f.classId, level: f.level }));
    const friends = [...b.rel.friends].map(([id, f]) => {
      const o = books.get(id), p = o?.loaded ? o.shown : null;
      return { seen: p ? null : f.seen, wire: { who: handle(b.account, id), name: p?.name ?? f.name, classId: p?.classId ?? f.classId, level: p?.level ?? f.level, at: p ? place(p) : null } };
    });
    const rest = { asks: known(b.rel.asks), asked: known(b.rel.asked), blocked: known(b.rel.blocked), listed: b.rel.listed, kept: rows !== null };
    // How long somebody has been gone changes all the time, and is no news.
    const now = JSON.stringify([friends, rest]);
    if (now === b.told) return;
    b.told = now;
    push(b, { t: 'friends', friends: friends.map(({ wire, seen }): WireFriend => ({ ...wire, gone: seen === null ? null : Math.max(0, Math.round((Date.now() - seen) / 1000)) })), ...rest });
  };

  /** Everybody who can be seen, for all who look. */
  const crowd = (): { b: Book; p: PlayerEntity; at: string }[] => [...books.values()].filter((b) => b.loaded && b.rel.listed && b.players.length > 0)
    .map((b) => ({ b, p: b.shown, at: country(b.shown) })).sort((x, y) => (x.p.name < y.p.name ? -1 : 1));
  const tellAround = (b: Book, all: ReturnType<typeof crowd>): void => {
    if (!b.loaded || b.players.length === 0) return;
    const { friends, asked, asks: asking, blocked } = b.rel;
    // By another of his names nobody is recognised, except by his friends.
    const is = (id: string, name: string): WirePerson['is'] => (friends.has(id) ? 'friend' : blocked.get(id)?.name === name ? 'blocked' : asking.get(id)?.name === name ? 'asks' : asked.get(id)?.name === name ? 'asked' : null);
    const people = all.filter((o) => o.b !== b).map(({ b: o, p, at }): WirePerson => ({ name: p.name, classId: p.classId, level: p.level, at, is: is(o.account, p.name) }));
    const now = JSON.stringify(people);
    if (now === b.toldAround) return;
    b.toldAround = now;
    push(b, { t: 'around', people });
  };

  const tellFriendsOf = (b: Book, text: string | null): void => {
    for (const id of b.rel.friends.keys()) {
      const o = books.get(id);
      if (!o) continue;
      if (text) line(o, text);
      tell(o);
    }
  };

  // ── What is known ──────────────────────────────────────────────────────────────

  const trouble = (err: unknown): void => { if (!closed && !(err instanceof DatabaseUnavailable)) log(`friends: ${err instanceof Error ? err.stack : String(err)}`); };
  const read = async (b: Book | undefined): Promise<void> => {
    if (!b || !rows) return;
    const turn = ++b.turn;
    try {
      const rel = await rows.load(b.account);
      if (turn !== b.turn || closed) return;
      b.rel = rel; b.loaded = true; b.again = 0;
    } catch (err) {
      if (turn === b.turn) b.again = performance.now() + RETRY_MS;
      return trouble(err);
    }
    if (b.look === 'world') tellAround(b, crowd());
    tell(b);
    if (b.announced) return;
    b.announced = true;
    tellFriendsOf(b, b.quiet ? null : `${b.shown.name} has come on.`);
  };

  const enter: Friends['enter'] = (p, account, away) => {
    if (closed) return;
    const key = account ?? `#${p.id}`;
    let b = books.get(key);
    if (!b) {
      const up = (performance.now() - startedAt) / 1000;
      books.set(key, b = {
        account: key, players: [], shown: p, goneAt: 0, rel: nobody(), loaded: rows === null, announced: rows === null, quiet: away !== null && away > up && away < RENEWED_S,
        look: null, wrote: new Set(), told: '', toldAround: '', turn: 0, again: 0, tail: Promise.resolve(),
      });
    }
    b.players = [...b.players.filter((x) => x !== p), p];
    b.shown = p; b.goneAt = 0; b.told = ''; b.toldAround = ''; b.look = null;
    bookOf.set(p, b);
    if (rows) void read(b); else tell(b);
    if (b.announced) tellFriendsOf(b, null);
  };

  const leave: Friends['leave'] = (p) => {
    const b = bookOf.get(p);
    if (!b || closed || !b.players.includes(p)) return;
    b.players = b.players.filter((x) => x !== p);
    if (b.players.length > 0) { b.shown = b.players.at(-1)!; return tellFriendsOf(b, null); }
    b.look = null;
    b.goneAt = performance.now();
    if (!rows) books.delete(b.account);
  };
  const gone = (b: Book): void => {
    books.delete(b.account);
    const { name, classId, level, characterId } = b.shown;
    for (const id of b.rel.friends.keys()) books.get(id)?.rel.friends.set(b.account, { character: characterId!, name, classId, level, seen: Date.now() });
    rows?.gone(b.account).catch(trouble);
    tellFriendsOf(b, `${name} has gone.`);
  };

  // ── Reaching somebody ──────────────────────────────────────────────────────────

  /** May `b` hear that `o` is here? Whoever does not want to be seen is only found by those who know it anyway. */
  const reaches = (b: Book, o: Book): boolean => o.loaded && (o === b || o.rel.listed || b.rel.friends.has(o.account) || o.wrote.has(b.account) || o.players.some((p) => p.party !== null && b.players.some((x) => x.party === p.party)));
  const people = function* (b: Book): Generator<[PlayerEntity, Book]> { for (const o of books.values()) if (reaches(b, o)) for (const p of o.players) yield [p, o]; };
  const called = (b: Book, name: string): [PlayerEntity, Book] | null => { const key = nameKey(name); for (const x of people(b)) if (nameKey(x[0].name) === key) return x; return null; };
  const notHere = (name: string): string => `Nobody called ${name} is here at the moment.`;

  world.parties.manner = (p, other, byName) => {
    const b = bookOf.get(p), o = bookOf.get(other);
    if (!b || !o) return null;
    return !o.loaded ? 'away' : byName && !reaches(b, o) ? 'away' : o.rel.blocked.has(b.account) ? 'mute' : null;
  };

  const whisper: Friends['whisper'] = (p, to, raw) => {
    const b = bookOf.get(p), said = spoken(raw);
    if (!b || !said) return;
    let who = to === null ? null : called(b, to), text = said;
    // The longest name the line begins with: "Una Mae" is here as well as "Una".
    if (to === null) for (const x of people(b)) { const n = x[0].name.length; if ((!who || n > who[0].name.length) && nameKey(said.slice(0, n)) === nameKey(x[0].name) && !/\S/.test(said[n] ?? '')) { who = x; text = said.slice(n).trim(); } }
    if (!who) return word(p, false, notHere(to ?? said.split(' ')[0]!.slice(0, 32)));
    const [other, o] = who;
    if (other === p) return word(p, false, 'You are talking to yourself.');
    if (!text) return word(p, false, `What do you want to say to ${other.name}?`);
    if (b.rel.blocked.has(o.account)) return word(p, false, `You have blocked ${other.name}.`);
    text = text.slice(0, SAY_MAX);
    b.wrote.add(o.account);
    p.outbox.push({ t: 'whisper', name: other.name, text, out: true });
    // Whoever is blocked is not told, and must not be able to tell.
    if (!o.rel.blocked.has(b.account)) other.outbox.push({ t: 'whisper', name: p.name, text, out: false });
  };

  // ── Commands ───────────────────────────────────────────────────────────────────

  /** Minutes to wait before asking again; 0: go ahead, it has been counted. */
  const askLimit = (account: string): number => {
    const now = performance.now(), span = ASKS_MINUTES * 60_000, had = (asks.get(account) ?? []).filter((t) => now - t < span);
    if (asks.size > 1000) for (const [k, l] of asks) if (now - l.at(-1)! >= span) asks.delete(k);
    if (had.length >= ASKS_MAX * scale) return Math.ceil((had[0]! + span - now) / 60_000);
    asks.set(account, [...had, now]);
    return 0;
  };
  const byHandle = (b: Book, who: string): [string, Face] | null => { for (const l of [b.rel.friends, b.rel.asks, b.rel.asked, b.rel.blocked]) for (const x of l) if (handle(b.account, x[0]) === who) return x; return null; };

  const ask = async (b: Book, p: PlayerEntity, r: FriendRows, name: string): Promise<void> => {
    const wait = askLimit(b.account);
    if (wait > 0) return word(p, false, `You have asked for a lot of people just now. Try again in ${wait === 1 ? 'a minute' : `${wait} minutes`}.`);
    const other = await r.find(name);
    if (!other) return word(p, false, `Nobody goes by the name of ${spoken(name)}.`);
    if (other.account === b.account) return word(p, false, 'That is you.');
    const how = await r.ask({ account: b.account, character: p.characterId! }, other), o = books.get(other.account);
    if (how === 'asked' || how === 'friends') await Promise.all([read(b), read(o)]);
    if (how === 'friends' && o) line(o, `${p.name} is your friend now.`);
    word(p, how === 'asked' || how === 'friends', {
      asked: `You have asked ${other.name} to be your friend.`, again: `You have asked ${other.name} already. There is no answer yet.`, friends: `You and ${other.name} are friends now.`,
      already: `${other.name} is your friend already.`, blocked: `You have blocked ${other.name}. Take that back first.`, full: `Your list holds ${FRIENDS_MAX} friends, and it is full.`, many: 'Too many people still owe you an answer. Take back a few of your requests first.',
    }[how]);
  };

  const act = async (b: Book, p: PlayerEntity, r: FriendRows, cmd: Exclude<FriendCommand, { k: 'look' | 'listed' }>): Promise<void> => {
    if (cmd.k === 'ask') return ask(b, p, r, cmd.name);
    const here = cmd.k === 'block' && cmd.name !== undefined ? called(b, cmd.name) : null;
    const found: [string, { name: string; character: string }] | null = here ? [here[1].account, { name: here[0].name, character: here[0].characterId! }] : cmd.who !== undefined ? byHandle(b, cmd.who) : null;
    if (!found) { await read(b); return word(p, false, cmd.k === 'block' && cmd.name !== undefined ? notHere(spoken(cmd.name)) : 'That is no longer on your list.'); }
    const [other, { name, character }] = found, o = books.get(other);
    if (other === b.account) return word(p, false, 'That is you.');
    let ok = true, text = '';
    switch (cmd.k) {
      case 'accept': {
        const how = await r.accept(b.account, other);
        ok = how === 'friends';
        text = { friends: `You and ${name} are friends now.`, gone: `${name} has taken that back.`, full: `Your list holds ${FRIENDS_MAX} friends, and it is full.`, theirs: `The list of ${name} is full.` }[how];
        if (ok && o) line(o, `${p.name} is your friend now.`);
        break;
      }
      case 'refuse': await r.forget(other, b.account); text = `You have refused ${name}, who is not told.`; break;
      case 'withdraw': await r.forget(b.account, other); text = `You have taken back what you asked of ${name}.`; break;
      case 'remove': await r.part(b.account, other); text = `${name} is off your list, and you are off theirs.`; break;
      case 'block': ok = await r.block(b.account, other, character) === 'blocked'; text = ok ? `Nothing from ${name} reaches you any more. They are not told.` : 'You have blocked as many people as one can.'; break;
      case 'unblock': await r.unblock(b.account, other); text = `${name} can reach you again.`; break;
    }
    await Promise.all([read(b), read(o)]);
    word(p, ok, text);
  };

  const command: Friends['command'] = (p, cmd) => {
    const b = bookOf.get(p);
    if (!b) return;
    if (cmd.k === 'look') {
      b.look = cmd.at;
      b.toldAround = '';
      if (cmd.at === 'world') tellAround(b, crowd()); else if (cmd.at) tell(b);
      return;
    }
    if (!rows && cmd.k !== 'listed') return word(p, false, 'Nothing is kept in this world, and friends are not either.');
    b.tail = b.tail.then(async () => {
      if (cmd.k !== 'listed') return act(b, p, rows!, cmd);
      await rows?.setListed(b.account, cmd.on);
      b.rel.listed = cmd.on;
      tell(b);
    }).catch((err: unknown) => { trouble(err); word(p, false, 'That did not work just now. Try again in a moment.'); });
  };

  return {
    enter, leave, command, whisper,
    tend() {
      const now = performance.now();
      if (now < nextTend) return;
      nextTend = now + TEND_MS;
      for (const b of [...books.values()]) {
        if (b.goneAt > 0 && now - b.goneAt >= graceMs) gone(b);
        else if (b.again > 0 && now >= b.again) { b.again = 0; void read(b); }
      }
      if (now < nextLook) return;
      nextLook = now + LOOK_MS;
      let all: ReturnType<typeof crowd> | null = null;
      for (const b of books.values()) if (b.look === 'friends') tell(b); else if (b.look === 'world') tellAround(b, all ??= crowd());
    },
    close() { closed = true; books.clear(); },
  };
}
