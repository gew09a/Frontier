import { performance } from 'node:perf_hooks';
import { nodeAt, type NodeId, type NodeState } from '@frontier/shared';
import type { WorldStore } from '../world/types.ts';
import { DatabaseUnavailable, reason, type Database } from './database.ts';
import type { Saver } from './saver.ts';
import type { CounterBatch, CounterRow, OpenedWorld, WorldRows } from './world.ts';

/**
 * Write-behind for the living world, with the same guarantees as saver.ts gives characters.
 *
 * What a crash can cost: tiers, owners, strongholds and ruins are stored right after the tick in
 * which they changed. Node experience, growth, pressure and the clock are at most about 5 seconds
 * old, counters about 10. A clean shutdown costs nothing. The clock only runs while a server runs:
 * after an hour of downtime the world continues at the moment it stopped, and so do quest cooldowns.
 *
 * Quests turned in. The reward for the player and the experience for the town are one event, so they
 * are one transaction, together with every node that is waiting to be stored. The rule that makes it
 * airtight: whenever nodes are written, all linked characters are written with them, both as they are
 * at that same moment between two ticks, and until then a linked character is not saved on its own.
 * So the database never shows a town that profited from a quest its player can still turn in, nor a
 * player who was paid for a town that knows nothing about it. After a crash in the milliseconds
 * before that transaction, the quest is simply still there, ready to be turned in.
 * The exception is a defect: if the database refuses the nodes for what they contain, players are
 * saved without them rather than not at all, and the server stops when that lasts.
 */
export interface WorldSaver extends WorldStore {
  /** Wait until everything is stored, or time is up. Returns whether the map was; counters alone are no reason for alarm. */
  drain(timeoutMs: number): Promise<boolean>;
  stop(): void;
  readonly stuckForMs: number;
  /** Another server runs this world now. This one must stop. */
  readonly lost: boolean;
}

export interface WorldSaverOptions { db: Database; rows: WorldRows; saver: Saver; world: OpenedWorld; log(line: string): void; flushCountersMs?: number }

const RETRY_MIN_MS = 250, RETRY_MAX_MS = 5000;
const FLUSH_COUNTERS_MS = 10_000, SAMPLE_PLAYERS_MS = 5000;
const HOUR = 3_600_000;
/** Cannot occur in a node id, a counter name or a detail. */
const SEP = '\u0000';

interface Pending { day: number; clockMs: number; nodes: Map<NodeId, NodeState> }

export function createWorldSaver({ db, rows, saver, world, log, flushCountersMs = FLUSH_COUNTERS_MS }: WorldSaverOptions): WorldSaver {
  const { lease } = world;
  let version = world.version, batchNo = world.counterBatch;
  let pending: Pending | null = null;
  let running = false, stopped = false, lost = false;
  /** Shutting down: somebody is waiting, so failures are repeated quickly. */
  let hurry = false;
  let failures = 0, failingSince: number | null = null;
  let retry: NodeJS.Timeout | undefined;

  let counters = new Map<string, number>();
  let seen = new Map<string, { hour: number; id: string }>(), known = new Set<string>();
  /** Being stored. Kept unchanged until that is certain, or a repeat could add things twice. */
  let batch: CounterBatch | null = null;
  const sampleMs = Math.min(SAMPLE_PLAYERS_MS, flushCountersMs);
  let flushAt = performance.now() + flushCountersMs, sampledAt = performance.now();
  let present = new Set<string>();

  const add = (counter: string, node: NodeId | null, detail: string, by: number): void => {
    if (!(by > 0) || lost) return;
    const key = [Math.floor(Date.now() / HOUR) * HOUR, counter, node ?? '', detail].join(SEP);
    counters.set(key, (counters.get(key) ?? 0) + by);
  };

  /** Who is where, a few times a minute: precise enough for "how busy is this place". */
  const sample = (now: number): void => {
    // A long pause means the server hung, not that somebody played through it.
    const minutes = Math.min(now - sampledAt, 3 * sampleMs) / 60_000;
    sampledAt = now;
    const hour = Math.floor(Date.now() / HOUR) * HOUR;
    const here = new Set<string>();
    for (const p of saver.players) {
      const id = p.characterId!;
      here.add(id);
      if (!present.has(id)) add('sessions', null, '', 1);
      if (p.zoneId === 'frontier') add('player_minutes', nodeAt(p.move.x, p.move.z), '', minutes);
      const key = `${hour}${SEP}${id}`;
      if (!known.has(key)) { known.add(key); seen.set(key, { hour, id }); }
    }
    present = here;
    // Only an optimisation: telling the database twice is harmless.
    if (known.size > 50_000) known = new Set(seen.keys());
  };

  const takeBatch = (): void => {
    if (batch || lost || (counters.size === 0 && seen.size === 0)) return;
    const list = [...counters].map(([key, value]): CounterRow => {
      const [hour, counter, node, detail] = key.split(SEP) as [string, string, string, string];
      return { hour: Number(hour), counter, node, detail, value };
    });
    batch = { lease, batch: ++batchNo, rows: list, active: [...seen.values()] };
    counters = new Map();
    seen = new Map();
  };

  const loseWorld = (): void => {
    lost = true;
    pending = null;
    batch = null;
    log('another server has taken this world over; this one no longer saves it');
  };

  const fail = (err: unknown, what: string): void => {
    failures++;
    failingSince ??= performance.now();
    if (!(err instanceof DatabaseUnavailable)) log(`saving ${what} was refused, attempt ${failures}: ${reason(err)}`);
    if (!stopped) retry = setTimeout(() => { retry = undefined; pump(); }, hurry ? RETRY_MIN_MS : Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** (failures - 1)));
  };
  const succeed = (): void => { failures = 0; failingSince = null; };

  /** Returns false when it is no use to go on right now. */
  const saveWorld = async (): Promise<boolean> => {
    // A linked character may have a save of its own on the way, from before it was linked.
    for (let busy = saver.linkedBusy(); busy; busy = saver.linkedBusy()) await busy;
    // From here to the next await nothing else runs: nodes and characters are of the same moment.
    const change = pending!, claim = saver.claimLinked();
    pending = null;
    try {
      const r = await rows.save({ lease, version: ++version, day: change.day, clockMs: change.clockMs, nodes: [...change.nodes.values()], characters: claim.saves });
      if (!r.world) {
        loseWorld();
        claim.done({ failed: new Error('the world was taken over'), then: 'alone' });
        return false;
      }
      claim.done(r.characters);
      succeed();
      return true;
    } catch (err) {
      // Whatever has changed in the meantime is newer and stays.
      const newer = pending as Pending | null;
      pending = newer ? { ...newer, nodes: new Map([...change.nodes, ...newer.nodes]) } : change;
      const down = err instanceof DatabaseUnavailable;
      if (!down) log(`refused nodes: ${JSON.stringify([...change.nodes.values()])}`);
      claim.done({ failed: err as Error, then: down ? 'later' : 'alone' });
      fail(err, 'the world');
      return false;
    }
  };

  const saveCounters = async (): Promise<boolean> => {
    try {
      if (!(await rows.count(batch!))) { loseWorld(); return false; }
      batch = null;
      succeed();
      return true;
    } catch (err) {
      fail(err, 'counters');
      return false;
    }
  };

  const work = async (): Promise<void> => {
    while (!stopped && !lost && db.up && (pending || batch)) {
      if (!(await (pending ? saveWorld() : saveCounters()))) return;
    }
  };
  /** Never throws. */
  const pump = (): void => {
    if (running || retry || stopped || lost || !db.up || (!pending && !batch)) return;
    running = true;
    void work().finally(() => { running = false; });
  };

  db.onChange((up) => {
    if (!up) return;
    if (failures <= 1) { clearTimeout(retry); retry = undefined; }
    pump();
  });

  saver.onTicked = () => {
    const now = performance.now();
    if (now - sampledAt >= sampleMs) sample(now);
    if (now >= flushAt) { flushAt = now + flushCountersMs; takeBatch(); }
    pump();
  };

  return {
    load: () => Promise.resolve({ day: world.day, clockMs: world.clockMs, nodes: world.nodes }),
    save(change, characters = []) {
      if (lost) return;
      pending = { day: change.day, clockMs: change.clockMs, nodes: pending?.nodes ?? new Map() };
      for (const n of change.nodes) pending.nodes.set(n.id, n);
      if (characters.length > 0) saver.link(characters);
    },
    count(kind, node, detail = '', by = 1) { add(kind, node, detail, by); },
    async drain(timeoutMs) {
      const until = performance.now() + timeoutMs;
      hurry = true;
      clearTimeout(retry);
      retry = undefined;
      while (!lost && performance.now() < until) {
        takeBatch();
        pump();
        if (!running && !pending && !batch) break;
        await new Promise((resolve) => { setTimeout(resolve, 10); });
      }
      if (!lost && batch) log('the counters of the last seconds were not stored');
      return lost || !pending;
    },
    stop() { stopped = true; clearTimeout(retry); },
    get stuckForMs() { return failingSince === null ? 0 : performance.now() - failingSince; },
    get lost() { return lost; },
  };
}
