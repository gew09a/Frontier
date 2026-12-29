import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import {
  BARTER_ASK_MS, BARTER_M, BARTER_PAUSE_MS, GOODS, NOTHING, coinText, exchange, offerProblem, otherwise, sameOffer, shown, stillThere, trueDx, worthOfHalf,
  type BarterCommand, type InventoryState, type Offer, type WireHalf, type WireThing,
} from '@frontier/shared';
import type { TradedHalf } from '@frontier/shared/admin';
import { nameKey } from '@frontier/shared/validation';
import type { Saver } from '../db/saver.ts';
import type { NewTrade } from '../db/trades.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { emitAt } from '../sim/zone.ts';
import { whoIs } from '../world/party/parties.ts';
import { closeShop } from '../world/vale/trade.ts';

/**
 * Two players exchange things. Until both have agreed to the very same two halves, nothing moves: what lies on the table is still in
 * the bags, and only named here. Then both bags change in one breath, between two ticks, and from that moment the two characters are
 * stored together or not at all (db/saver.ts). So there is no moment, on either side of the database, at which a thing is with both
 * or with neither.
 */
export interface Barter {
  command(p: PlayerEntity, cmd: BarterCommand): void;
  /** Goes, or comes back on another connection that knows nothing of the table. */
  leave(p: PlayerEntity): void;
  /** Every tick: who has walked off, been hit, or used up what he had offered. */
  tend(): void;
  /** The server closes. Nothing has changed hands, and nothing will. */
  close(): void;
}
export interface BarterOptions {
  world: World;
  /** Null: nothing is saved here. */
  saver: Pick<Saver, 'ready' | 'bind'> | null;
  log(line: string): void;
  /** Of the limits on requests. */
  scale: number;
}

interface Side { p: PlayerEntity; offer: Offer; /** The bag it was checked against. */ inv: InventoryState; locked: boolean; accepted: boolean; /** His last offer that has been looked at. */ n: number }
interface Table { sides: readonly [Side, Side]; rev: number; openAt: number }
interface Ask { from: PlayerEntity; until: number; /** Whoever is asked has blocked him: he is not told, and neither is he. */ mute: boolean }

/** So many requests in a minute, whoever they are for. */
const ASKS_A_MINUTE = 8;
/** Somebody who has said no, or nothing, is left alone by the same one for so long. */
const LEFT_ALONE_MS = 30_000;
/** Clocks do not agree to the millisecond. */
const EARLY_MS = 40;

export function createBarter({ world, saver, log, scale }: BarterOptions): Barter {
  const tables = new Map<PlayerEntity, Table>(), asks = new Map<PlayerEntity, Ask[]>();
  /** Who has asked how often, and who wants to be left alone by whom until when. */
  const asked = new Map<string, number[]>(), alone = new Map<string, number>();
  // Beginning somewhere else at every start: an old number means nothing to a new server.
  let rev = Math.floor(Math.random() * 2 ** 24), closed = false;

  const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'error'): void => { p.outbox.push({ t: 'notice', text, kind }); };
  const line = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'chat', from: '', text, ch: 'system' }); };

  // ── Who may, and for how long ──────────────────────────────────────────────────

  /** Why these two cannot trade right now, in words for the first of them. Null: they can. */
  const between = (p: PlayerEntity, o: PlayerEntity): string | null => {
    if (p.state === 'dead') return 'You are dead.';
    if (o.state === 'dead') return `${o.name} is dead.`;
    if (p.zoneKey !== o.zoneKey || Math.hypot(trueDx(p.move.x, o.move.x), p.move.y - o.move.y, p.move.z - o.move.z) > BARTER_M) return `${o.name} is too far away.`;
    if (fights(p)) return 'You are in a fight.';
    if (fights(o)) return `${o.name} is in a fight.`;
    return null;
  };
  const fights = (p: PlayerEntity): boolean => p.self.combat || p.engaged;

  const tell = (t: Table): void => {
    const half = (s: Side): WireHalf => ({ things: shown(s.p.inv, s.offer), coins: s.offer.coins, locked: s.locked, accepted: s.accepted });
    const [a, b] = t.sides, ha = half(a), hb = half(b);
    for (const [s, o, mine, theirs] of [[a, b, ha, hb], [b, a, hb, ha]] as const) {
      s.p.outbox.push({ t: 'barter', barter: { name: o.p.name, classId: o.p.classId, level: o.p.level, rev: t.rev, openAt: t.openAt, mine, theirs, n: s.n } });
    }
  };
  /** The table is cleared. Whatever lay on it has never left its bag. */
  const end = (t: Table, words: (s: Side, o: Side) => string | null): void => {
    const [a, b] = t.sides;
    for (const [s, o] of [[a, b], [b, a]] as const) {
      tables.delete(s.p);
      s.p.outbox.push({ t: 'barter', barter: null });
      const text = words(s, o);
      if (text) note(s.p, text, 'info');
    }
  };
  /** Something on it is different: nobody has agreed to that yet. */
  const changed = (t: Table): void => {
    t.rev = ++rev;
    t.openAt = performance.now() + BARTER_PAUSE_MS;
    for (const s of t.sides) s.accepted = false;
  };

  // ── Asking ─────────────────────────────────────────────────────────────────────

  /** Shows the request that is next in line, or none. */
  const showAsk = (o: PlayerEntity): void => {
    const next = asks.get(o)?.find((a) => !a.mute);
    o.outbox.push({ t: 'barterAsk', from: next?.from.name ?? null, until: next?.until ?? 0 });
  };
  const drop = (o: PlayerEntity, a: Ask): void => {
    const left = (asks.get(o) ?? []).filter((x) => x !== a);
    if (left.length > 0) asks.set(o, left); else asks.delete(o);
    if (!a.mute) showAsk(o);
  };
  const askOf = (p: PlayerEntity): { o: PlayerEntity; a: Ask } | null => { for (const [o, list] of asks) for (const a of list) if (a.from === p) return { o, a }; return null; };
  const tooOften = (p: PlayerEntity): boolean => {
    const now = performance.now(), who = whoIs(p), had = (asked.get(who) ?? []).filter((t) => now - t < 60_000);
    if (asked.size > 1000) for (const [k, l] of asked) if (now - l.at(-1)! >= 60_000) asked.delete(k);
    if (had.length >= ASKS_A_MINUTE * scale) return true;
    asked.set(who, [...had, now]);
    return false;
  };
  const pair = (from: PlayerEntity, to: PlayerEntity): string => `${whoIs(from)}|${whoIs(to)}`;

  const ask = (p: PlayerEntity, name: string | undefined, id: number | undefined): void => {
    const now = performance.now(), wanted = name === undefined ? null : nameKey(name);
    let o: PlayerEntity | null = null;
    // Whoever trades has to be near anyway, so nobody farther away is looked for, or told of.
    if (id !== undefined || wanted !== null) for (const x of zoneOf(world, p).players.values()) if (id !== undefined ? x.id === id : nameKey(x.name) === wanted) { o = x; break; }
    if (id === undefined && wanted === null) return yes(p);
    if (!o || world.parties.manner(p, o, id === undefined) === 'away') return note(p, name ? `Nobody called ${name} is near you.` : 'There is nobody there.');
    if (o === p) return note(p, 'You would only cheat yourself.');
    if (tables.has(p)) return note(p, 'You are trading already.');
    if (world.parties.manner(o, p, false) === 'mute') return note(p, `You have blocked ${o.name}.`);
    const why = between(p, o);
    if (why) return note(p, why);
    // Both want the same: that is an answer.
    const back = asks.get(p)?.find((a) => a.from === o && !a.mute);
    if (back) return open(p, back);
    const mine = askOf(p);
    if (mine?.o === o) return note(p, `You have asked ${o.name} already.`, 'info');
    if (tables.has(o)) return note(p, `${o.name} is trading with somebody else.`);
    if (now < (alone.get(pair(p, o)) ?? 0)) return note(p, `Give ${o.name} a moment before you ask again.`);
    if (tooOften(p)) return note(p, 'You have asked a lot of people just now. Wait a minute.');
    if (mine) drop(mine.o, mine.a);
    const a: Ask = { from: p, until: now + BARTER_ASK_MS, mute: world.parties.manner(p, o, false) === 'mute' };
    asks.set(o, [...(asks.get(o) ?? []), a]);
    note(p, `You have asked ${o.name} to trade.`, 'info');
    if (!a.mute) showAsk(o);
  };
  const leaveAlone = (from: PlayerEntity, by: PlayerEntity): void => {
    if (alone.size > 1000) for (const [k, t] of alone) if (t <= performance.now()) alone.delete(k);
    // A test in a hurry has no time for manners.
    alone.set(pair(from, by), performance.now() + LEFT_ALONE_MS / scale);
  };
  const yes = (p: PlayerEntity): void => {
    const a = asks.get(p)?.find((x) => !x.mute);
    if (!a) { p.outbox.push({ t: 'barterAsk', from: null, until: 0 }); return note(p, 'Nobody has asked you to trade.'); }
    open(p, a);
  };
  const no = (p: PlayerEntity): void => {
    const a = asks.get(p)?.find((x) => !x.mute);
    if (!a) return;
    leaveAlone(a.from, p);
    drop(p, a);
    note(a.from, `${p.name} would rather not trade.`, 'info');
  };
  const open = (p: PlayerEntity, a: Ask): void => {
    const { from } = a, busy = tables.has(p) ? 'You are trading already.' : tables.has(from) ? `${from.name} is trading with somebody else by now.` : between(p, from);
    drop(p, a);
    if (busy) return note(p, busy);
    for (const x of [p, from]) {
      const own = askOf(x);
      if (own) drop(own.o, own.a);
      // One counter at a time: what one sells here cannot lie on the table there.
      closeShop(x);
      if (x.bankOpen !== null) { x.bankOpen = null; x.outbox.push({ t: 'bank', items: null, size: 0 }); }
    }
    const side = (x: PlayerEntity): Side => ({ p: x, offer: NOTHING, inv: x.inv, locked: false, accepted: false, n: 0 }), t: Table = { sides: [side(from), side(p)], rev: ++rev, openAt: 0 };
    tables.set(from, t);
    tables.set(p, t);
    tell(t);
  };

  // ── At the table ───────────────────────────────────────────────────────────────

  const offer = (t: Table, s: Side, n: number, next: Offer): void => {
    // An echo from before the last one: what counts is the newest.
    if (n <= s.n) return;
    s.n = n;
    const why = offerProblem(s.p.inv, next);
    if (why) note(s.p, why);
    else if (!sameOffer(s.offer, next)) {
      s.offer = { things: next.things.map((x) => ({ ...x })), coins: next.coins };
      s.inv = s.p.inv;
      s.locked = false;
      changed(t);
    }
    tell(t);
  };

  const half = (s: Side): TradedHalf => {
    const things = shown(s.p.inv, s.offer);
    return {
      character: s.p.characterId ?? '', name: s.p.name, level: Math.round(s.p.level), coins: s.offer.coins, worth: worthOfHalf({ things, coins: s.offer.coins }),
      items: things.flatMap((x) => ('item' in x ? [{ uid: x.item.uid, name: x.item.name, rarity: x.item.rarity, ilvl: x.item.ilvl }] : [])),
      goods: Object.fromEntries(things.flatMap((x) => ('good' in x ? [[x.good, x.n]] : []))),
    };
  };
  const inWords = (h: TradedHalf): string => [...h.items.map((i) => `${i.name} (${i.rarity} ${i.ilvl}, ${i.uid})`), ...Object.entries(h.goods).map(([id, n]) => `${n} ${GOODS[id]!.name}`), ...(h.coins > 0 ? [coinText(h.coins)] : [])].join(', ') || 'nothing';

  const settle = (t: Table): void => {
    const [a, b] = t.sides;
    /** Not like this. Nobody has agreed to anything, and both can put it right. */
    const undo = (whose: Side, why: string, other: string): void => { for (const s of t.sides) { s.accepted = s.locked = false; note(s.p, s === whose ? why : other); } tell(t); };
    // Looked at a tick ago, but this is the moment that counts.
    const apart = between(a.p, b.p);
    if (apart) return end(t, (s, o) => between(s.p, o.p));
    const r = exchange(a.p.inv, a.offer, b.p.inv, b.offer);
    if (!r.ok) return undo(r.who === 'a' ? a : b, r.why, r.other);
    const trade: NewTrade = { id: randomUUID(), zone: a.p.zoneId, a: half(a), b: half(b) };
    if (saver) {
      const sorry = 'That cannot be written down at the moment, so nothing has changed hands. Try again shortly.';
      const ids = [trade.a.character, trade.b.character];
      if (!saver.ready(ids) || !saver.bind(trade)) return undo(a, sorry, sorry);
    }
    // From the line above to the last one here nothing else runs, and nothing can fail.
    const got = [shown(b.p.inv, b.offer), shown(a.p.inv, a.offer)] as const, coins = [b.offer.coins, a.offer.coins] as const;
    a.p.inv = r.a;
    b.p.inv = r.b;
    log(`trade ${trade.id}: ${trade.a.name} gave ${inWords(trade.a)}; ${trade.b.name} gave ${inWords(trade.b)}`);
    end(t, () => null);
    t.sides.forEach((s, i) => { received(s.p, got[i]!, coins[i]!); line(s.p, `You traded with ${t.sides[1 - i]!.p.name}.`); });
  };
  const received = (p: PlayerEntity, things: readonly WireThing[], coins: number): void => {
    const items = things.flatMap((x) => ('item' in x ? [x.item] : [])), goods = Object.fromEntries(things.flatMap((x) => ('good' in x ? [[x.good, x.n]] : [])));
    if (items.length > 0 || coins > 0 || Object.keys(goods).length > 0) emitAt(zoneOf(world, p), { e: 'loot', items, ...(coins > 0 ? { coins } : {}), ...(Object.keys(goods).length > 0 ? { goods } : {}), from: 'barter' }, p.move.x, p.move.z, p.id);
    sendInventory(p);
  };

  const command: Barter['command'] = (p, cmd) => {
    if (closed) return;
    if (cmd.k === 'ask') return ask(p, cmd.name, cmd.id);
    if (cmd.k === 'yes') return yes(p);
    if (cmd.k === 'no') return no(p);
    const t = tables.get(p);
    // Late, or sent twice: the table is cleared, and whoever says something about it has been told so.
    if (!t) return;
    const me = t.sides.find((s) => s.p === p)!;
    switch (cmd.k) {
      case 'end': return end(t, (s, o) => (s === me ? 'You have ended the trade. Nothing has changed hands.' : `${o.p.name} has ended the trade. Nothing has changed hands.`));
      case 'offer': return offer(t, me, cmd.n, { things: cmd.things, coins: cmd.coins });
      case 'lock':
        if (me.locked === cmd.on) return;
        me.locked = cmd.on;
        // Whoever opens his half again agrees to nothing, and what the other one has agreed to is no longer certain.
        if (!cmd.on) for (const s of t.sides) s.accepted = false;
        return tell(t);
      case 'accept':
        if (me.accepted) return;
        if (cmd.rev !== t.rev) return note(p, 'Something has changed. Look at it once more.');
        if (!t.sides.every((s) => s.locked)) return note(p, 'Both of you have to lock your side first.');
        if (performance.now() < t.openAt - EARLY_MS) return note(p, 'Something has just changed. Look at it first.');
        me.accepted = true;
        if (t.sides.every((s) => s.accepted)) return settle(t);
        return tell(t);
    }
  };

  return {
    command,
    leave(p) {
      const t = tables.get(p);
      if (t) end(t, (s, o) => (s.p === p ? null : `${o.p.name} is gone. Nothing has changed hands.`));
      const own = askOf(p);
      if (own) drop(own.o, own.a);
      for (const a of asks.get(p) ?? []) if (!a.mute) note(a.from, `${p.name} is gone.`, 'info');
      asks.delete(p);
    },
    tend() {
      const now = performance.now();
      for (const [o, list] of [...asks]) for (const a of list) {
        const why = a.until <= now ? `${o.name} has not answered.` : between(a.from, o);
        if (!why) continue;
        if (a.until <= now) leaveAlone(a.from, o);
        drop(o, a);
        note(a.from, why, 'info');
      }
      const seen = new Set<Table>();
      for (const t of [...tables.values()]) {
        if (seen.has(t)) continue;
        seen.add(t);
        const [a, b] = t.sides;
        if (between(a.p, b.p)) { end(t, (s, o) => `${between(s.p, o.p)} The trade is off, and nothing has changed hands.`); continue; }
        const busy = t.sides.find((s) => s.p.shop !== null || s.p.bankOpen !== null);
        if (busy) { end(t, (s, o) => (s === busy ? 'You have turned to something else. The trade is off.' : `${o.p.name} has turned to something else. The trade is off.`)); continue; }
        let news = false;
        for (const s of t.sides) {
          if (s.inv === s.p.inv) continue;
          const other = otherwise(s.inv, s.p.inv, s.offer);
          s.inv = s.p.inv;
          const left = stillThere(s.inv, s.offer);
          if (left === s.offer && !other) continue;
          s.offer = left;
          s.locked = false;
          news = true;
        }
        if (news) { changed(t); tell(t); }
      }
    },
    close() {
      closed = true;
      for (const t of new Set(tables.values())) end(t, () => 'The server is closing. Nothing has changed hands.');
      asks.clear();
    },
  };
}
