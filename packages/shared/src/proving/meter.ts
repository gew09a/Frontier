import { GCD_MS } from '../constants.ts';
import { ABILITIES } from '../data/abilities.ts';
import { AURAS } from '../data/auras.ts';
import type { GameEvent } from '../protocol.ts';

/**
 * What everybody did in a round, and what was done to him, out of the same events the page draws. It only listens: nothing in a
 * fight depends on it. The server keeps one for each round and sends the report; bots read the same report.
 */
/** What one of his abilities did. A blow of the weapon has no ability: ''. */
export interface Deed { readonly abil: string; damage: number; healing: number; /** Healing nobody needed. */ over: number; /** Went off so often, landed so often, and so many of those were critical. */ uses: number; hits: number; crits: number; largest: number }
/** Whom it came from (a companion counts as his owner), with what, how much of it, a ward's share left out. */
export interface Blow { readonly from: number; readonly abil: string; amount: number; hits: number; largest: number }
export interface Report {
  readonly id: number;
  /** In ms: how long he was in it and on his feet. */
  liveMs: number;
  /** Could not do anything; could not walk; walked slower. What happens at the same time counts in each of them. */
  stunnedMs: number; rootedMs: number; slowedMs: number;
  /** On his feet, free, and with no ability in hand: neither casting nor waiting for the next one. */
  idleMs: number;
  damage: number; healing: number; over: number; taken: number; /** Swallowed by wards of his. */ absorbed: number;
  /** Casts of others he has broken off. */
  interrupts: number;
  readonly deeds: Deed[];
  readonly blows: Blow[];
  /** When, ms from the beginning, and to what. */
  fell: { readonly at: number; readonly by: number | null; readonly abil: string } | null;
}

type Hold = 'stunned' | 'rooted' | 'slowed';
interface Track { readonly r: Report; readonly held: Map<string, { readonly what: Hold; readonly since: number }>; /** Of how many that hold him this way, and since when. */ readonly on: Record<Hold, { n: number; since: number }>; /** Until then he has something in hand, or cannot have. */ busy: number; casting: string | null; last: { by: number; abil: string } | null; done: boolean }
export interface Meter { readonly began: number; readonly people: ReadonlyMap<number, Track>; readonly ownerOf: (id: number) => number }

const HOLDS = ['stunned', 'rooted', 'slowed'] as const;
/** Slower than this nobody gets anywhere. */
const ROOTED = 0.05;
function holdOf(aura: string): Hold | null {
  const a = AURAS[aura];
  return !a?.harmful ? null : a.stun ? 'stunned' : a.speedMult === undefined || a.speedMult >= 1 ? null : a.speedMult <= ROOTED ? 'rooted' : 'slowed';
}

/** `ownerOf`: whose companion somebody is; himself for everybody else. */
export function createMeter(ids: readonly number[], now: number, ownerOf: (id: number) => number = (id) => id): Meter {
  const track = (id: number): Track => ({
    r: { id, liveMs: 0, stunnedMs: 0, rootedMs: 0, slowedMs: 0, idleMs: 0, damage: 0, healing: 0, over: 0, taken: 0, absorbed: 0, interrupts: 0, deeds: [], blows: [], fell: null },
    held: new Map(), on: { stunned: { n: 0, since: 0 }, rooted: { n: 0, since: 0 }, slowed: { n: 0, since: 0 } }, busy: now, casting: null, last: null, done: false,
  });
  return { began: now, people: new Map(ids.map((id) => [id, track(id)])), ownerOf };
}

function deed(r: Report, abil: string): Deed {
  let d = r.deeds.find((o) => o.abil === abil);
  if (!d) r.deeds.push(d = { abil, damage: 0, healing: 0, over: 0, uses: 0, hits: 0, crits: 0, largest: 0 });
  return d;
}
/** From `from` to `to` he has something in hand. Whatever lies between that and the last time was time without. */
function inHand(t: Track, from: number, to: number): void {
  if (from > t.busy) t.r.idleMs += from - t.busy;
  t.busy = Math.max(t.busy, to);
}
function letGo(t: Track, what: Hold, now: number): void {
  const on = t.on[what];
  if (--on.n > 0) return;
  t.r[`${what}Ms`] += now - on.since;
  // Nobody is blamed for doing nothing while he could not.
  if (what === 'stunned') inHand(t, on.since, now);
}
function close(m: Meter, t: Track, now: number): void {
  if (t.done) return;
  for (const what of HOLDS) if (t.on[what].n > 0) { t.on[what].n = 1; letGo(t, what, now); }
  t.held.clear(); inHand(t, now, now);
  t.r.liveMs = now - m.began; t.done = true;
}

/** Everything that happens goes through here, in its order. `now`: the time of the tick. */
export function record(m: Meter, ev: GameEvent, now: number): void {
  switch (ev.e) {
    case 'dmg': {
      const by = m.ownerOf(ev.src), src = m.people.get(by)?.r, dst = m.people.get(ev.dst), abil = ev.abil ?? '', whole = ev.amt + (ev.absorbed ?? 0);
      if (src && by !== ev.dst) { const d = deed(src, abil); d.damage += whole; src.damage += whole; d.hits++; if (ev.crit) d.crits++; d.largest = Math.max(d.largest, whole); }
      if (!dst) return;
      dst.r.taken += ev.amt; dst.r.absorbed += ev.absorbed ?? 0;
      let b = dst.r.blows.find((o) => o.from === by && o.abil === abil);
      if (!b) dst.r.blows.push(b = { from: by, abil, amount: 0, hits: 0, largest: 0 });
      b.amount += ev.amt; b.hits++; b.largest = Math.max(b.largest, ev.amt);
      if (ev.amt > 0) dst.last = { by, abil };
      return;
    }
    case 'heal': {
      const src = m.people.get(m.ownerOf(ev.src))?.r;
      if (src) { const d = deed(src, ev.abil ?? ''); d.healing += ev.amt; d.over += ev.over; src.healing += ev.amt; src.over += ev.over; d.hits++; if (ev.crit) d.crits++; d.largest = Math.max(d.largest, ev.amt); }
      return;
    }
    case 'castStart': { const t = m.people.get(ev.src); if (t && !t.done) { t.casting = ev.abil; inHand(t, ev.start, ev.end); } return; }
    case 'castStop': {
      const t = m.people.get(ev.src);
      if (t && !t.done) { t.casting = null; t.busy = Math.min(t.busy, now); }
      if (ev.reason === 'interrupted' && ev.by !== undefined) { const by = m.people.get(m.ownerOf(ev.by)); if (by) by.r.interrupts++; }
      return;
    }
    case 'fire': {
      const t = m.people.get(ev.src);
      if (!t) return;
      deed(t.r, ev.abil ?? '').uses++;
      if (ev.abil === null || t.done) return;
      // What had a bar was in hand from its beginning. What goes off at once leaves one waiting for the next.
      if (t.casting === ev.abil) t.casting = null; else if (ABILITIES[ev.abil]?.gcd) inHand(t, ev.at, ev.at + GCD_MS);
      return;
    }
    case 'aura': {
      const t = m.people.get(ev.dst), what = holdOf(ev.aura), key = `${ev.aura} ${ev.src}`;
      if (!t || t.done || !what) return;
      if (ev.on && !t.held.has(key)) { t.held.set(key, { what, since: now }); if (t.on[what].n++ === 0) t.on[what].since = now; }
      // Whoever puts the same on him again takes it over, and it ends under his name.
      else if (!ev.on) { const k = t.held.has(key) ? key : [...t.held.keys()].find((o) => o.startsWith(`${ev.aura} `)); if (k !== undefined) { t.held.delete(k); letGo(t, what, now); } }
      return;
    }
    case 'death': {
      const t = m.people.get(ev.id);
      if (!t || t.done) return;
      t.r.fell = { at: now - m.began, by: ev.by === null ? null : m.ownerOf(ev.by), abil: t.last?.abil ?? '' };
      close(m, t, now);
      return;
    }
    default:
  }
}

/** The round is over. What did most comes first. */
export function finish(m: Meter, now: number): Report[] {
  return [...m.people.values()].map((t) => {
    close(m, t, now);
    t.r.deeds.sort((a, b) => b.damage + b.healing - a.damage - a.healing || b.uses - a.uses); t.r.blows.sort((a, b) => b.amount - a.amount);
    return t.r;
  });
}
