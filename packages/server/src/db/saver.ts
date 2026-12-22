import { performance } from 'node:perf_hooks';
import type { PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import type { CharacterStore } from './characters.ts';
import { DatabaseUnavailable, reason, type Database } from './database.ts';
import { captureState, diffItems, hasChanged, type CharacterState, type LoadedCharacter } from './state.ts';

/**
 * Write-behind saving. The simulation never waits for the database: after each tick the saver looks
 * at every played character, copies what changed and stores it in the background.
 *
 * What a crash (kill -9, power cut) can cost, with the database reachable:
 *  - items, equipment and levels: saved right after the tick in which they changed, the same tick
 *    that tells the player. In practice a few milliseconds, well under a second under load.
 *  - experience, position, health: at most SAVE_EVERY_MS plus one save, about 5 seconds.
 * A clean shutdown or disconnect costs nothing. While the database is unreachable nothing can be
 * promised, which is why the server stops itself when that lasts (DB_DOWN_LIMIT_MS).
 *
 * Order: each character has at most one save under way and at most one waiting, which is always the
 * newest state. Versions only go up, and the row refuses anything that is not newer (see
 * CharacterStore.save), so a write that was held up somewhere can never undo a later one.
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
  attach(p: PlayerEntity, zone: Zone, loaded: LoadedCharacter): void;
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
  /** Characters with changes the database does not have yet. */
  readonly unsaved: number;
  /** How long saving has been failing for reasons that are not the data's fault. */
  readonly stuckForMs: number;
  /** A character can no longer be saved and must leave the world. */
  onLost: ((characterId: string, why: LossReason) => void) | null;
}

interface Entry {
  id: string;
  name: string;
  lease: string;
  version: number;
  live: { player: PlayerEntity; zone: Zone } | null;
  latest: CharacterState;
  /** Waiting to be stored. Replaced by newer states, never queued up. */
  next: CharacterState | null;
  /** Inventory known to be in the database; null when a save ended without a clear answer. */
  stored: CharacterState['inv'] | null;
  captured: number;
  confirmed: number;
  periodicAt: number;
  running: boolean;
  failures: number;
  failingSince: number | null;
  refused: boolean;
  retry: NodeJS.Timeout | undefined;
  waiters: { upTo: number; resolve(): void; reject(err: Error): void }[];
}

const RETRY_MIN_MS = 250, RETRY_MAX_MS = 5000;

export function createSaver(o: SaverOptions): Saver {
  const { db, store, log } = o;
  const every = o.saveEveryMs ?? SAVE_EVERY_MS;
  const entries = new Map<string, Entry>();
  let stopped = false;

  const capture = (e: Entry, state: CharacterState): void => {
    e.latest = e.next = state;
    e.captured++;
    void pump(e);
  };

  const forget = (e: Entry): void => {
    clearTimeout(e.retry);
    // The same character may have come back under a new entry already.
    if (entries.get(e.id) === e) entries.delete(e.id);
  };

  const lose = (e: Entry, why: LossReason): void => {
    e.next = null;
    e.live = null;
    forget(e);
    saver.onLost?.(e.id, why);
  };

  const failed = (e: Entry, state: CharacterState, err: unknown): void => {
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
    e.retry = setTimeout(() => { e.retry = undefined; void pump(e); }, Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** (e.failures - 1)));
  };

  /** Stores whatever is waiting, one save after the other. Never throws. */
  const pump = async (e: Entry): Promise<void> => {
    if (e.running || e.retry || stopped) return;
    e.running = true;
    while (e.next && db.up && !stopped) {
      const state = e.next, upTo = e.captured;
      e.next = null;
      try {
        if (!(await store.save({ id: e.id, lease: e.lease, version: ++e.version, state, items: diffItems(e.stored, state.inv) }))) {
          log(`${e.name} (${e.id}) was taken over elsewhere; this server no longer saves it`);
          e.next = null;
          lose(e, 'superseded');
          break;
        }
        e.stored = state.inv;
        e.confirmed = upTo;
        e.failures = 0;
        e.failingSince = null;
        e.waiters = e.waiters.filter((w) => { if (w.upTo > upTo) return true; w.resolve(); return false; });
      } catch (err) {
        failed(e, state, err);
        break;
      }
    }
    e.running = false;
    if (e.waiters.length > 0 && (e.next || !entries.has(e.id))) {
      for (const w of e.waiters.splice(0)) w.reject(new DatabaseUnavailable('a save is waiting for the database'));
    }
    if (!e.live && !e.next) forget(e);
  };

  db.onChange((up) => {
    if (!up) return;
    for (const e of entries.values()) {
      if (!e.next) continue;
      // After an outage, at once. If the database answers but keeps failing saves, keep the slower pace.
      if (e.failures <= 1) { clearTimeout(e.retry); e.retry = undefined; }
      void pump(e);
    }
  });

  const isUnsaved = (e: Entry): boolean => e.next !== null || e.running;

  const saver: Saver = {
    onLost: null,
    attach(player, zone, c) {
      entries.set(c.id, {
        id: c.id, name: c.name, lease: c.lease, version: c.version, live: { player, zone },
        // Not what was loaded but what is there now: entering may have moved, revived or levelled them.
        latest: { ...c.state, inv: player.inv }, next: null, stored: c.state.inv, captured: 0, confirmed: 0, periodicAt: performance.now() + every,
        running: false, failures: 0, failingSince: null, refused: false, retry: undefined, waiters: [],
      });
    },
    detach(player) {
      const e = player.characterId === null ? undefined : entries.get(player.characterId);
      if (!e?.live || e.live.player !== player) return;
      const state = captureState(player, e.live.zone.def.id);
      e.live = null;
      if (hasChanged(state, e.latest)) capture(e, state);
      else if (!isUnsaved(e)) forget(e);
    },
    afterTick() {
      const now = performance.now();
      for (const e of entries.values()) {
        if (!e.live) continue;
        const { player: p, zone } = e.live;
        const milestone = p.saveNow || p.inv !== e.latest.inv || p.level !== e.latest.level;
        if (!milestone && now < e.periodicAt) continue;
        e.periodicAt = now + every;
        p.saveNow = false;
        const state = captureState(p, zone.def.id);
        if (milestone || hasChanged(state, e.latest)) capture(e, state);
      }
    },
    settled(id) {
      const e = entries.get(id);
      if (!e || e.confirmed === e.captured) return Promise.resolve();
      if (!db.up || e.failingSince !== null) return Promise.reject(new DatabaseUnavailable('a save is waiting for the database'));
      return new Promise((resolve, reject) => { e.waiters.push({ upTo: e.captured, resolve, reject }); });
    },
    async drain(timeoutMs) {
      const until = performance.now() + timeoutMs;
      while (performance.now() < until && [...entries.values()].some(isUnsaved)) await new Promise((resolve) => { setTimeout(resolve, 10); });
      return [...entries.values()].filter(isUnsaved).map((e) => e.name);
    },
    stop() {
      stopped = true;
      for (const e of entries.values()) clearTimeout(e.retry);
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
