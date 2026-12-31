import { performance } from 'node:perf_hooks';
import { randomUUID } from 'node:crypto';
import { nodeAt, type NodeId, type NodeState } from '@frontier/shared';
import type { ContributionRecord, HistoryRecord, ModifierRecord, RewardRecord, SiegeQuestRecord, SiegeRecord, WorldStore } from '../world/types.ts';
import type { SettlementState } from '@frontier/shared/settlements';
import type { DeedRecord, FolkRecord } from '../world/settlements/types.ts';
import type { HoldRecord, MarchRecord } from '../world/war/types.ts';
import type { FrontChange } from '../world/frontline/types.ts';
import { DatabaseUnavailable, reason, type Database } from './database.ts';
import type { DecisionRecord } from './directives.ts';
import type { Saver } from './saver.ts';
import type { AuditRecord } from './sieges.ts';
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
 * Sieges work the same way. What the end of a siege does to the siege, the town, the stronghold, the
 * modifiers and the players who fought is one call to `save`, and so one transaction.
 *
 * The exception is a defect: if the database refuses the nodes for what they contain, players are
 * saved without them rather than not at all, and the server stops when that lasts.
 */
export interface WorldSaver extends WorldStore {
  /** Everything handed over so far is in the database; throws DatabaseUnavailable if that will take a while. */
  settled(): Promise<void>;
  /** As `settled`, but only waits if there is a reward for this character that is not stored yet. */
  rewardsSettled(characterId: string): Promise<void>;
  /**
   * Belongs to a change of the world made just now, between two ticks. It is stored in the transaction
   * with whatever the simulation hands over next, never before that and never without it. The caller
   * sees to it that the next tick saves; until then `settled` waits as well.
   */
  attach(extra: { audit: AuditEntry; decision?: DecisionRecord }): void;
  /** For requests that were refused, and so belong to no change. */
  audit(entry: AuditEntry): void;
  /** The next state the simulation hands over is in the database, and all counters up to now. The caller sees to it that there is one. */
  flushed(): Promise<void>;
  /** Wait until everything is stored, or time is up. Returns whether the map was; counters alone are no reason for alarm. */
  drain(timeoutMs: number): Promise<boolean>;
  stop(): void;
  readonly stuckForMs: number;
  /** Another server runs this world now. This one must stop. */
  readonly lost: boolean;
  onLost(listener: () => void): void;
  /** We have learned in another way that it does. */
  lose(): void;
}

export type AuditEntry = Omit<AuditRecord, 'id' | 'at'>;
export interface WorldSaverOptions { db: Database; rows: WorldRows; saver: Saver; world: OpenedWorld; log(line: string): void; flushCountersMs?: number }

const RETRY_MIN_MS = 250, RETRY_MAX_MS = 5000;
const FLUSH_COUNTERS_MS = 10_000, SAMPLE_PLAYERS_MS = 5000;
const HOUR = 3_600_000;
/** Cannot occur in a node id, a counter name or a detail. */
const SEP = '\u0000';

/** What is waiting to be stored. Newer rows replace older ones; rewards, history, audits and decisions only add up. */
interface Pending {
  day: number;
  clockMs: number;
  dayMs: number | null;
  nodes: Map<NodeId, NodeState>;
  sieges: Map<string, SiegeRecord>;
  siegeQuests: Map<string, SiegeQuestRecord>;
  contributions: Map<string, ContributionRecord>;
  modifiers: readonly ModifierRecord[] | undefined;
  rewards: Map<string, RewardRecord>;
  history: Map<string, HistoryRecord>;
  audits: Map<string, AuditRecord>;
  decisions: Map<string, DecisionRecord>;
  towns: Map<string, SettlementState>;
  /** Settlements that are no more. */
  gone: Set<string>;
  deeds: Map<string, DeedRecord>;
  folk: Map<string, FolkRecord>;
  holds: Map<string, HoldRecord>;
  /** All of them, or undefined: nothing has changed there. */
  marches: readonly MarchRecord[] | undefined;
  /** The second world's war. Undefined: nothing has changed there. */
  front: FrontChange | undefined;
}
const nothing = (clock: Pick<Pending, 'day' | 'clockMs' | 'dayMs'>): Pending => ({
  day: clock.day, clockMs: clock.clockMs, dayMs: clock.dayMs, nodes: new Map(), sieges: new Map(), siegeQuests: new Map(), contributions: new Map(), modifiers: undefined, rewards: new Map(), history: new Map(), audits: new Map(), decisions: new Map(),
  towns: new Map(), gone: new Set(), deeds: new Map(), folk: new Map(), holds: new Map(), marches: undefined, front: undefined,
});
const newest = <K, V>(older: Map<K, V>, newer: Map<K, V>): Map<K, V> => new Map([...older, ...newer]);
const merge = (older: Pending, newer: Pending): Pending => ({
  day: newer.day, clockMs: newer.clockMs, dayMs: newer.dayMs, nodes: newest(older.nodes, newer.nodes), sieges: newest(older.sieges, newer.sieges), siegeQuests: newest(older.siegeQuests, newer.siegeQuests),
  contributions: newest(older.contributions, newer.contributions), modifiers: newer.modifiers ?? older.modifiers, rewards: newest(older.rewards, newer.rewards), history: newest(older.history, newer.history), audits: newest(older.audits, newer.audits),
  decisions: newest(older.decisions, newer.decisions), towns: newest(older.towns, newer.towns), gone: new Set([...older.gone, ...newer.gone]), deeds: newest(older.deeds, newer.deeds), folk: newest(older.folk, newer.folk), holds: newest(older.holds, newer.holds), marches: newer.marches ?? older.marches,
  // Both hands full: the newest of every node, the newest list of the road, and all that has happened.
  front: older.front && newer.front ? { ...older.front, ...newer.front, nodes: { ...older.front.nodes, ...newer.front.nodes }, history: [...older.front.history ?? [], ...newer.front.history ?? []], ...(older.front.orders ? { orders: [...older.front.orders, ...newer.front.orders ?? []] } : {}), ...(older.front.caches ? { caches: [...older.front.caches, ...newer.front.caches ?? []] } : {}), ...(older.front.outposts && newer.front.outposts ? { outposts: newer.front.outposts.anew ? newer.front.outposts : { ...newer.front.outposts, anew: older.front.outposts.anew, posts: { ...older.front.outposts.posts, ...newer.front.outposts.posts } } } : {}), ...(older.front.about ? { about: [...older.front.about, ...newer.front.about ?? []] } : {}), ...(newer.front.convoys ?? older.front.convoys ? { convoys: newer.front.convoys ?? older.front.convoys! } : {}) } : newer.front ?? older.front,
});

export function createWorldSaver({ db, rows, saver, world, log, flushCountersMs = FLUSH_COUNTERS_MS }: WorldSaverOptions): WorldSaver {
  const { lease } = world;
  let version = world.version, batchNo = world.counterBatch;
  let pending: Pending | null = null;
  let clock: Pick<Pending, 'day' | 'clockMs' | 'dayMs'> = { day: world.day, clockMs: world.clockMs, dayMs: world.dayMs ?? null };
  /** Counts what was handed over, and up to where it is stored. */
  let captured = 0, confirmed = 0;
  let waiters: { upTo: number; resolve(): void; reject(err: Error): void }[] = [];
  /** Waits for the simulation to hand over the change it belongs to, and those who wait for that. */
  let attached: { audits: AuditRecord[]; decisions: DecisionRecord[] } = { audits: [], decisions: [] };
  let expecting: { resolve(): void; reject(err: Error): void }[] = [];
  /** Characters with a reward on its way, and the hand-over it was in. */
  const owed = new Map<string, number>();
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

  const losers = new Set<() => void>();
  const loseWorld = (): void => {
    if (lost) return;
    lost = true;
    pending = null;
    batch = null;
    for (const w of [...waiters.splice(0), ...expecting.splice(0)]) w.reject(new DatabaseUnavailable('another server runs this world now'));
    log('another server has taken this world over; this one no longer saves it');
    for (const l of losers) l();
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
    const change = pending!, upTo = captured, claim = saver.claimLinked();
    pending = null;
    try {
      const r = await rows.save({
        lease, version: ++version, day: change.day, clockMs: change.clockMs, dayMs: change.dayMs, nodes: [...change.nodes.values()], sieges: [...change.sieges.values()], siegeQuests: [...change.siegeQuests.values()],
        contributions: [...change.contributions.values()], modifiers: change.modifiers, rewards: [...change.rewards.values()], history: [...change.history.values()], audits: [...change.audits.values()],
        decisions: [...change.decisions.values()], settlements: { gone: [...change.gone], towns: [...change.towns.values()].filter((s) => !change.gone.has(s.id)), deeds: [...change.deeds.values()].filter((d) => !change.gone.has(d.town)), folk: [...change.folk.values()] }, war: { holds: [...change.holds.values()], ...(change.marches ? { marches: change.marches } : {}) },
        ...(change.front ? { front: change.front } : {}),
        online: [...saver.players].length, characters: claim.saves, circles: claim.circles,
      });
      if (!r.world) {
        loseWorld();
        claim.done({ failed: new Error('the world was taken over'), then: 'alone' });
        return false;
      }
      claim.done(r.characters);
      confirmed = upTo;
      for (const [id, at] of owed) if (at <= upTo) owed.delete(id);
      waiters = waiters.filter((w) => { if (w.upTo > upTo) return true; w.resolve(); return false; });
      succeed();
      return true;
    } catch (err) {
      // Whatever has changed in the meantime is newer and stays.
      const newer = pending as Pending | null;
      pending = newer ? merge(change, newer) : change;
      const down = err instanceof DatabaseUnavailable;
      if (!down) log(`refused world: ${JSON.stringify([...change.nodes.values(), ...change.sieges.values(), ...change.towns.values(), ...change.holds.values()])}`);
      for (const w of waiters.splice(0)) w.reject(new DatabaseUnavailable('the world is waiting for the database'));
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
    // Something may have arrived between the last look and this moment, and found us still busy.
    void work().finally(() => { running = false; pump(); });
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

  const refuse = (): Promise<never> => Promise.reject(new DatabaseUnavailable('the world is waiting for the database'));
  /** The next change that arrives has been stored. */
  const handedOver = (): Promise<void> => (lost || !db.up || failingSince !== null ? refuse() : new Promise((resolve, reject) => { expecting.push({ resolve, reject }); }));

  const settled = (): Promise<void> => {
    if (attached.audits.length > 0) return handedOver();
    if (confirmed === captured) return Promise.resolve();
    if (lost || !db.up || failingSince !== null) return refuse();
    return new Promise((resolve, reject) => { waiters.push({ upTo: captured, resolve, reject }); });
  };

  return {
    load: () => Promise.resolve(world),
    save(change, characters = []) {
      if (lost) return;
      // The scale is only mentioned when it changes, and null is a value of its own.
      clock = { day: change.day, clockMs: change.clockMs, dayMs: change.dayMs === undefined ? clock.dayMs : change.dayMs };
      const now = nothing(clock);
      for (const n of change.nodes) now.nodes.set(n.id, n);
      for (const s of change.sieges ?? []) now.sieges.set(s.id, s);
      for (const q of change.siegeQuests ?? []) now.siegeQuests.set(q.def.id, q);
      for (const c of change.contributions ?? []) now.contributions.set(`${c.siegeId}${SEP}${c.characterId}`, c);
      for (const h of change.history ?? []) now.history.set(h.id, h);
      now.modifiers = change.modifiers;
      for (const a of attached.audits) now.audits.set(a.id, a);
      for (const d of attached.decisions) now.decisions.set(d.id, d);
      attached = { audits: [], decisions: [] };
      captured++;
      for (const e of expecting.splice(0)) waiters.push({ upTo: captured, ...e });
      for (const r of change.rewards ?? []) { now.rewards.set(r.id, r); owed.set(r.characterId, captured); }
      pending = pending ? merge(pending, now) : now;
      if (characters.length > 0) saver.link(characters);
    },
    saveTowns(change, characters = []) {
      if (lost) return;
      const now = nothing(clock);
      for (const s of change.towns) now.towns.set(s.id, s);
      for (const id of change.gone) now.gone.add(id);
      for (const d of change.deeds) now.deeds.set(`${d.town}${SEP}${d.characterId}`, d);
      for (const f of change.folk) now.folk.set(f.characterId, f);
      captured++;
      pending = pending ? merge(pending, now) : now;
      if (characters.length > 0) saver.link(characters);
    },
    saveWar(change) {
      if (lost) return;
      const now = nothing(clock);
      for (const h of change.holds) now.holds.set(h.id, h);
      now.marches = change.marches;
      captured++;
      pending = pending ? merge(pending, now) : now;
    },
    saveFront(change, characters = []) {
      if (lost) return;
      const now = nothing(clock);
      now.front = change;
      captured++;
      pending = pending ? merge(pending, now) : now;
      if (characters.length > 0) saver.link(characters);
    },
    attach({ audit, decision }) {
      if (lost) return;
      attached.audits.push({ ...audit, id: randomUUID(), at: Date.now() });
      if (decision) attached.decisions.push(decision);
    },
    audit(entry) {
      if (lost) return;
      const id = randomUUID();
      captured++;
      pending ??= nothing(clock);
      pending.audits.set(id, { ...entry, id, at: Date.now() });
    },
    async flushed() {
      const world = handedOver();
      // Two rounds: a batch that is already on its way does not contain the last seconds.
      const stored = async (): Promise<void> => {
        while (batch) {
          if (lost || !db.up || failingSince !== null) await refuse();
          pump();
          await new Promise((resolve) => { setTimeout(resolve, 10); });
        }
      };
      const sums = (async () => { await stored(); sample(performance.now()); takeBatch(); await stored(); })();
      await Promise.all([world, sums]);
    },
    settled,
    rewardsSettled: (characterId) => (owed.has(characterId) ? settled() : Promise.resolve()),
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
    onLost(listener) { losers.add(listener); },
    lose: loseWorld,
  };
}
