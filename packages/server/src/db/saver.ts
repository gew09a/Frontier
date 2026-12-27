import { performance } from 'node:perf_hooks';
import type { PlayerEntity } from '../sim/entities.ts';
import type { CharacterSave, CharacterStore, SaveCircle } from './characters.ts';
import { DatabaseUnavailable, reason, type Database } from './database.ts';
import { diffQuests } from './quests.ts';
import { diffTales } from './tales.ts';
import type { NewTrade } from './trades.ts';
import type { SaveOutcome } from './world.ts';
import { captureState, diffItems, hasChanged, type CharacterState, type LoadedCharacter } from './state.ts';

/**
 * Write-behind saving. The simulation never waits for the database: after each tick the saver looks
 * at every played character, copies what changed and stores it in the background.
 *
 * What a crash (kill -9, power cut) can cost, with the database reachable:
 *  - items, equipment, levels and quest progress: saved right after the tick in which they changed, the same tick
 *    that tells the player. In practice a few milliseconds, well under a second under load.
 *  - experience, position, health: at most SAVE_EVERY_MS plus one save, about 5 seconds.
 * A clean shutdown or disconnect costs nothing. While the database is unreachable nothing can be
 * promised, which is why the server stops itself when that lasts (DB_DOWN_LIMIT_MS).
 *
 * Order: each character has at most one save under way and at most one waiting, which is always the
 * newest state. Versions only go up, and the row refuses anything that is not newer (see
 * CharacterStore.save), so a write that was held up somewhere can never undo a later one.
 *
 * Together with the world: some moments change a character and the map at once (turning in a quest).
 * Such a character is LINKED: it is not saved on its own until the world saver has taken it along in
 * the transaction that stores the map. See worldSaver.ts.
 *
 * Together with each other: whoever has exchanged something is BOUND to the other one, from the moment the two bags have changed
 * until that is in the database. For so long none of them is saved alone, and neither is anybody they exchange something with in the
 * meantime: all of them, as they are at one moment, and what they have exchanged are one transaction. So whatever happens, and
 * whenever, a thing is in the bag of one of the two. If one of them can no longer be saved, the others cannot either, because the
 * database still has with him what they are carrying: they leave the world as well, and find what was there before.
 */
export const SAVE_EVERY_MS = 5000;

export type LossReason = 'superseded' | 'refused';

export interface SaverOptions {
  db: Database;
  store: CharacterStore;
  log(line: string): void;
  saveEveryMs?: number;
  /** After this long, a character whose saves the database refuses is given up. */
  giveUpMs: number;
}

export interface Saver {
  /** Start watching a character that has just entered the world. */
  attach(p: PlayerEntity, loaded: LoadedCharacter): void;
  /** It left the world: store its final state. Continues in the background until that is done. */
  detach(p: PlayerEntity): void;
  /** Call after every tick, also after a failed one. */
  afterTick(): void;
  /** Resolves when everything captured so far is in the database; throws DatabaseUnavailable if that will take a while. */
  settled(characterId: string): Promise<void>;
  /** Wait until everything is stored, or time is up. Returns the names of those that are not. */
  drain(timeoutMs: number): Promise<string[]>;
  /** Drop all timers. Nothing is saved after this. */
  stop(): void;
  /** The world is somebody else's: nothing here will ever be stored, and nobody should wait for it. */
  abandon(): void;
  /** Characters with changes the database does not have yet. */
  readonly unsaved: number;
  /** How long saving has been failing for reasons that are not the data's fault. */
  readonly stuckForMs: number;
  /** A character can no longer be saved and must leave the world. */
  onLost: ((characterId: string, why: LossReason) => void) | null;

  /** Can these be saved at the moment, as far as anybody knows? Nothing should change hands that may have to be taken back. */
  ready(characterIds: readonly string[]): boolean;
  /**
   * Two characters exchange something, now: the caller changes both bags in the same breath. False, and then nothing may change:
   * one of them is not played here any more.
   */
  bind(trade: NewTrade): boolean;

  // For the world saver.
  /** Runs at the end of afterTick. */
  onTicked: (() => void) | null;
  readonly players: Iterable<PlayerEntity>;
  /** From now on these characters wait for the world to take them along. Unknown ids are ignored. */
  link(characterIds: readonly string[]): void;
  /** Resolves when no save of a linked character is under way; null when that is so already. */
  linkedBusy(): Promise<unknown> | null;
  /** Takes the present state of all linked characters. The answer must be given to `claim.done`. */
  claimLinked(): LinkedClaim;
}

export interface LinkedClaim {
  saves: CharacterSave[];
  circles: SaveCircle[];
  /** One result per save, those of the circles last, or one error for all: `later` waits for the next world save, `alone` saves without it. */
  done(outcome: readonly SaveOutcome[] | { failed: Error; then: 'later' | 'alone' }): void;
}

/** Something exchanged that the database does not have yet. */
interface Bond { trade: NewTrade; between: readonly [Entry, Entry] }
interface Claimed { e: Entry; state: CharacterState; upTo: number; save: CharacterSave }

interface Entry {
  id: string;
  name: string;
  lease: string;
  version: number;
  live: PlayerEntity | null;
  latest: CharacterState;
  /** Waiting to be stored. Replaced by newer states, never queued up. */
  next: CharacterState | null;
  /** What is known to be in the database; null when a save ended without a clear answer. */
  stored: Pick<CharacterState, 'inv' | 'bank' | 'quests' | 'tales' | 'claimed'> | null;
  captured: number;
  confirmed: number;
  periodicAt: number;
  running: boolean;
  /** Set while its own save is under way. */
  work: Promise<void> | null;
  /** Waits for the world saver. */
  linked: boolean;
  /** Nothing of it is ever saved again. */
  lost: boolean;
  /** Not empty: it is not saved without those on the other side. */
  bonds: Set<Bond>;
  failures: number;
  failingSince: number | null;
  refused: boolean;
  retry: NodeJS.Timeout | undefined;
  waiters: { upTo: number; resolve(): void; reject(err: Error): void }[];
  /** How long he had been played when he came, and between which moments he has been here since. `leftAt` null: he still is. */
  playedMs: number; cameAt: number; leftAt: number | null;
}

const RETRY_MIN_MS = 250, RETRY_MAX_MS = 5000;

export function createSaver(o: SaverOptions): Saver {
  const { db, store, log } = o;
  const every = o.saveEveryMs ?? SAVE_EVERY_MS;
  const entries = new Map<string, Entry>();
  let stopped = false, abandoned = false;
  /** Shutting down: somebody is waiting, so failures are repeated quickly. */
  let hurry = false;

  const capture = (e: Entry, state: CharacterState): void => {
    e.latest = e.next = state;
    e.captured++;
    pump(e);
  };

  const forget = (e: Entry): void => {
    clearTimeout(e.retry);
    // The same character may have come back under a new entry already.
    if (entries.get(e.id) === e) entries.delete(e.id);
  };

  /** Everybody who has to be stored with this one: whoever it has exchanged something with, and whoever they have. */
  const circleOf = (e: Entry): Entry[] => {
    const all = new Set([e]);
    // A set can grow while one walks through it.
    for (const m of all) for (const b of m.bonds) for (const o of b.between) all.add(o);
    return [...all];
  };
  /** Whoever waits for the world, and whoever they are bound to. */
  const linked = (): Entry[] => [...new Set([...entries.values()].flatMap((e) => (e.linked ? circleOf(e) : [])))];

  const lose = (e: Entry, why: LossReason): void => {
    // Somebody else has taken it along already.
    if (e.lost) return;
    const circle = circleOf(e);
    for (const m of circle) {
      if (m !== e) log(`${m.name} (${m.id}) has exchanged something with ${e.name}, who can no longer be saved, and leaves the world with them`);
      m.lost = true;
      m.next = null;
      m.live = null;
      m.linked = false;
      m.bonds.clear();
      forget(m);
      for (const w of m.waiters.splice(0)) w.reject(new DatabaseUnavailable('this can no longer be saved'));
    }
    for (const m of circle) saver.onLost?.(m.id, m === e ? why : 'refused');
  };

  const failed = (e: Entry, state: CharacterState, err: unknown): void => {
    if (e.lost) return;
    e.next ??= state;
    // It may or may not have been stored. The next save writes every item, which is right either way.
    e.stored = null;
    e.failures++;
    e.failingSince ??= performance.now();
    e.refused = !(err instanceof DatabaseUnavailable);
    if (e.refused) {
      log(`saving ${e.name} (${e.id}) was refused, attempt ${e.failures}: ${reason(err)}`);
      if (performance.now() - e.failingSince > o.giveUpMs) {
        log(`giving up on ${e.name} (${e.id}), last state: ${JSON.stringify(e.next)}`);
        return lose(e, 'refused');
      }
    }
    if (stopped) return;
    e.retry = setTimeout(() => { e.retry = undefined; pump(e); }, hurry ? RETRY_MIN_MS : Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** (e.failures - 1)));
  };

  const playedBy = (e: Entry): number => Math.round(e.playedMs + (e.leftAt ?? performance.now()) - e.cameAt);
  const toSave = (e: Entry, state: CharacterState): CharacterSave => ({
    id: e.id, lease: e.lease, version: ++e.version, state, items: diffItems(e.stored, state), quests: diffQuests(e.stored?.quests ?? null, state.quests), tales: diffTales(e.stored?.tales ?? null, state.tales),
    claims: e.stored?.claimed === state.claimed ? [] : state.claimed, playedMs: playedBy(e),
  });
  const confirm = (e: Entry, state: CharacterState, upTo: number): void => {
    e.stored = state;
    e.confirmed = upTo;
    e.failures = 0;
    e.failingSince = null;
    e.waiters = e.waiters.filter((w) => { if (w.upTo > upTo) return true; w.resolve(); return false; });
  };
  const superseded = (e: Entry): void => {
    log(`${e.name} (${e.id}) was taken over elsewhere; this server no longer saves it`);
    lose(e, 'superseded');
  };
  /** A save has ended, one way or the other. */
  const finish = (e: Entry): void => {
    e.running = false;
    e.work = null;
    if (e.waiters.length > 0 && (e.failingSince !== null || !db.up || !entries.has(e.id))) {
      for (const w of e.waiters.splice(0)) w.reject(new DatabaseUnavailable('a save is waiting for the database'));
    }
    if (!e.live && !e.next && !e.linked && e.bonds.size === 0) forget(e);
    // Something may have arrived between the last look and this moment, and found us still busy.
    else pump(e);
  };

  /** Stores whatever is waiting, one save after the other. Never throws. */
  const pump = (e: Entry): void => {
    if (e.bonds.size > 0) return pumpCircle(e);
    if (e.running || e.linked || e.retry || stopped || !e.next || !db.up) return;
    e.running = true;
    e.work = work(e).finally(() => finish(e));
  };

  /** Takes the present state of all of these, at one moment: from here on they are being saved. */
  const claim = (list: readonly Entry[]): Claimed[] => list.map((e) => {
    // The present, not the last capture: what the others have seen by now, this one has too.
    if (e.live) { e.latest = e.next = captureState(e.live); e.captured++; }
    const state = e.next ?? e.latest;
    clearTimeout(e.retry);
    e.retry = undefined;
    e.next = null;
    e.linked = false;
    e.running = true;
    return { e, state, upTo: e.captured, save: toSave(e, state) };
  });
  const bondsOf = (list: readonly Claimed[]): Set<Bond> => new Set(list.flatMap(({ e }) => [...e.bonds]));
  /** In the database: they are free of each other again, unless they have exchanged something since. */
  const untie = (bonds: Iterable<Bond>): void => { for (const b of bonds) for (const o of b.between) o.bonds.delete(b); };

  const pumpCircle = (one: Entry): void => {
    const circle = circleOf(one);
    // Whoever is still being saved, waits for the world, or for the next try, starts this again when that is over.
    if (stopped || !db.up || circle.some((e) => e.running || e.linked || e.retry)) return;
    const claimed = claim(circle), bonds = bondsOf(claimed);
    const run = async (): Promise<void> => {
      try {
        const lost = await store.saveCircle({ saves: claimed.map((c) => c.save), trades: [...bonds].map((b) => b.trade) });
        if (lost.length > 0) { for (const { e } of claimed) if (lost.includes(e.id) && !e.lost) superseded(e); return; }
        untie(bonds);
        for (const { e, state, upTo } of claimed) confirm(e, state, upTo);
      } catch (err) {
        for (const { e, state } of claimed) failed(e, state, err);
      }
    };
    const work = run().finally(() => { for (const { e } of claimed) finish(e); });
    for (const { e } of claimed) e.work = work;
  };

  const work = async (e: Entry): Promise<void> => {
    while (e.next && !e.linked && e.bonds.size === 0 && db.up && !stopped) {
      const state = e.next, upTo = e.captured;
      e.next = null;
      try {
        if (!(await store.save(toSave(e, state)))) return superseded(e);
        confirm(e, state, upTo);
      } catch (err) {
        return failed(e, state, err);
      }
    }
  };

  db.onChange((up) => {
    if (!up) return;
    for (const e of entries.values()) {
      if (!e.next) continue;
      // After an outage, at once. If the database answers but keeps failing saves, keep the slower pace.
      if (e.failures <= 1) { clearTimeout(e.retry); e.retry = undefined; }
      pump(e);
    }
  });

  const isUnsaved = (e: Entry): boolean => !abandoned && (e.next !== null || e.running || e.linked);

  const saver: Saver = {
    onLost: null,
    onTicked: null,
    get players() { return [...entries.values()].flatMap((e) => (e.live ? [e.live] : [])); },
    attach(player, c) {
      entries.set(c.id, {
        id: c.id, name: c.name, lease: c.lease, version: c.version, live: player,
        // Not what was loaded but what is there now: entering may have moved, revived or levelled them.
        latest: { ...c.state, inv: player.inv, bank: player.bank, skills: c.state.skills, claimed: player.claimedRewards.length === 0 ? player.claimedRewards : c.state.claimed }, next: null, stored: c.gaps ? null : c.state, captured: 0, confirmed: 0, periodicAt: performance.now() + every,
        running: false, work: null, linked: false, lost: false, bonds: new Set(), failures: 0, failingSince: null, refused: false, retry: undefined, waiters: [], playedMs: c.playedMs ?? 0, cameAt: performance.now(), leftAt: null,
      });
    },
    detach(player) {
      const e = player.characterId === null ? undefined : entries.get(player.characterId);
      if (!e?.live || e.live !== player) return;
      const state = captureState(player);
      e.live = null;
      e.leftAt = performance.now();
      if (hasChanged(state, e.latest)) capture(e, state);
      else if (!isUnsaved(e)) forget(e);
    },
    afterTick() {
      const now = performance.now();
      for (const e of entries.values()) {
        if (!e.live) continue;
        const p = e.live;
        const milestone = p.saveNow || p.inv !== e.latest.inv || p.bank !== e.latest.bank || p.quests !== e.latest.quests || p.tales !== e.latest.tales || p.skills !== e.latest.skills || p.seen !== e.latest.seen || p.ways !== e.latest.ways || p.finds !== e.latest.finds || p.crafts !== e.latest.crafts || p.talents !== e.latest.talents || (p.barSaved && p.self.bar !== e.latest.bar) || p.claimedRewards !== e.latest.claimed || p.level !== e.latest.level;
        if (!milestone && now < e.periodicAt) continue;
        e.periodicAt = now + every;
        p.saveNow = false;
        const state = captureState(p);
        if (milestone || hasChanged(state, e.latest)) capture(e, state);
      }
      saver.onTicked?.();
    },
    link(ids) {
      for (const id of ids) {
        const e = entries.get(id);
        if (!e?.live) continue;
        e.linked = true;
        // Captured at the end of this tick, when everything that belongs together has happened.
        e.live.saveNow = true;
      }
    },
    ready(ids) {
      return db.up && !stopped && ids.every((id) => { const e = entries.get(id); return !!e?.live && e.failingSince === null; });
    },
    bind(trade) {
      const a = entries.get(trade.a.character), b = entries.get(trade.b.character);
      if (stopped || !a?.live || !b?.live || a === b) return false;
      const bond: Bond = { trade, between: [a, b] };
      for (const e of bond.between) { e.bonds.add(bond); e.live!.saveNow = true; }
      return true;
    },
    linkedBusy() {
      const busy = linked().filter((e) => e.running);
      return busy.length > 0 ? Promise.all(busy.map((e) => e.work)) : null;
    },
    claimLinked() {
      const all = linked(), alone = claim(all.filter((e) => e.bonds.size === 0)), circles: Claimed[][] = [], seen = new Set<Entry>();
      for (const e of all) {
        if (e.bonds.size === 0 || seen.has(e)) continue;
        const circle = circleOf(e);
        for (const m of circle) seen.add(m);
        circles.push(claim(circle));
      }
      const bonds = circles.map(bondsOf), claimed = [...alone, ...circles.flat()];
      return {
        saves: alone.map((c) => c.save),
        circles: circles.map((c, i) => ({ saves: c.map((x) => x.save), trades: [...bonds[i]!].map((b) => b.trade) })),
        done(outcome) {
          if (!('failed' in outcome)) for (const [i, c] of circles.entries()) if (outcome[claimed.indexOf(c[0]!)] === 'stored') untie(bonds[i]!);
          claimed.forEach(({ e, state, upTo }, i) => {
            const mine = 'failed' in outcome ? outcome : outcome[i]!;
            // Gone with somebody else already.
            if (e.lost) { /* nothing is left of it */ } else if (mine === 'stored') confirm(e, state, upTo);
            else if (mine === 'superseded') superseded(e);
            else if (mine === 'torn') { /* whoever is gone takes this one along, in his own turn */ }
            else if ('refused' in mine) failed(e, state, mine.refused);
            else {
              e.next ??= state;
              e.stored = null;
              e.failingSince ??= performance.now();
              if (mine.then === 'later') e.linked = true;
            }
            finish(e);
          });
        },
      };
    },
    settled(id) {
      const e = entries.get(id);
      if (!e || e.confirmed === e.captured) return Promise.resolve();
      if (abandoned || !db.up || e.failingSince !== null) return Promise.reject(new DatabaseUnavailable('a save is waiting for the database'));
      return new Promise((resolve, reject) => { e.waiters.push({ upTo: e.captured, resolve, reject }); });
    },
    async drain(timeoutMs) {
      const until = performance.now() + timeoutMs;
      hurry = true;
      for (const e of entries.values()) { clearTimeout(e.retry); e.retry = undefined; pump(e); }
      while (performance.now() < until && [...entries.values()].some(isUnsaved)) await new Promise((resolve) => { setTimeout(resolve, 10); });
      return [...entries.values()].filter(isUnsaved).map((e) => e.name);
    },
    stop() {
      stopped = true;
      for (const e of entries.values()) clearTimeout(e.retry);
    },
    abandon() {
      const late = [...entries.values()].filter(isUnsaved).length;
      if (late > 0) log(`the latest changes of ${late} characters are not stored: they belong to another server now`);
      abandoned = true;
      saver.stop();
      for (const e of entries.values()) for (const w of e.waiters.splice(0)) w.reject(new DatabaseUnavailable('another server runs this world now'));
    },
    get unsaved() { let n = 0; for (const e of entries.values()) if (isUnsaved(e)) n++; return n; },
    get stuckForMs() {
      let since = Infinity;
      for (const e of entries.values()) if (e.failingSince !== null && !e.refused) since = Math.min(since, e.failingSince);
      return since === Infinity ? 0 : performance.now() - since;
    },
  };
  return saver;
}
