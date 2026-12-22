import { randomUUID } from 'node:crypto';
import type { DiffEntry, DirectiveRecord, DmStatus } from '@frontier/shared/admin';
import { dmDirectiveSchema, type DirectiveStatus, type DMDirective, type Violation, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { DatabaseUnavailable, reason } from '../db/database.ts';
import type { Page } from '../db/directives.ts';
import type { Persistence } from '../db/persistence.ts';
import type { AuditRecord } from '../db/sieges.ts';
import { ApiError } from '../http/errors.ts';
import { applyDirective, previewDirective, type DmFacts } from '../world/dm/index.ts';
import type { LivingWorld } from '../world/living.ts';
import { ProviderError, type DmProvider } from './provider.ts';
import { createSchedule } from './schedule.ts';
import { collectTelemetry, readFacts } from './telemetry.ts';

/**
 * From a look at the world to a change of it, with a person in between:
 *
 *   snapshot (from the database) -> provider -> schema -> guardrails -> PENDING_APPROVAL
 *   -> a game master edits, rejects or approves -> guardrails again, against the world as it is by then
 *   -> applied and APPROVED, in one transaction
 *
 * `approve` contains the only call that changes the world. All of this runs beside the simulation:
 * everything slow is awaited, and the world is only touched between two ticks.
 */
export interface DungeonMaster {
  status(): Promise<DmStatus>;
  /** A new proposal. It replaces the one that is waiting, if any. */
  run(o: { provider?: DmProvider['id'] | undefined; trigger: DirectiveRecord['trigger'] } & Who): Promise<DirectiveRecord>;
  get(id: string): Promise<DirectiveRecord>;
  list(page: Page & { status?: DirectiveStatus | undefined }): Promise<DirectiveRecord[]>;
  preview(id: string, directive: DMDirective): Promise<{ violations: Violation[]; diff: DiffEntry[] }>;
  edit(id: string, revision: number, directive: DMDirective, who: Who): Promise<DirectiveRecord>;
  approve(id: string, revision: number, note: string | null, who: Who): Promise<DirectiveRecord>;
  reject(id: string, revision: number, reason: string | null, who: Who): Promise<DirectiveRecord>;
  latestSnapshot(): Promise<{ id: string; snapshot: WorldTelemetrySnapshot }>;
  /** Gives up on whatever is under way. Nothing that was stored is lost. */
  stop(): void;
}
export interface Who { actor: string; address: string }

export interface DungeonMasterOptions {
  world: LivingWorld;
  persistence: Persistence;
  /** The first one that is available is the default. */
  providers: readonly DmProvider[];
  /** Game days between two proposals; 0: only when somebody asks. */
  everyDays: number;
  log(line: string): void;
  /** Test hook. */
  scheduleLookMs?: number;
}

/** A very fast game clock must not turn into a very high bill. */
const PAID_PAUSE_MS = 5 * 60_000;
const LOCK = 'dungeon-master';

export function createDungeonMaster(o: DungeonMasterOptions): DungeonMaster {
  const { world: w, persistence: p, log } = o, rows = p.directives;
  const stopping = new AbortController();
  let running = false, lastError: DmStatus['lastError'] = null;
  /**
   * Everything this process has applied. For a moment the row still says "pending", and a reader may
   * hold such a row for longer than that; nobody may apply it twice. Kept for good: it is a handful a week.
   */
  const applied = new Map<string, DirectiveRecord>();

  /** What it would do now. Actions that are not allowed have no consequences to show. */
  const measure = (d: DMDirective, f: DmFacts): Pick<DirectiveRecord, 'violations' | 'diff'> => {
    const { violations, diff } = previewDirective(w, d, f), bad = new Set(violations.map((v) => v.index));
    return { violations, diff: diff.filter((x) => !bad.has(x.action)) };
  };
  const facts = (): Promise<DmFacts> => readFacts(p.db, w.dayMs);
  const standard = (): DmProvider => o.providers.find((x) => x.unavailable === null) ?? o.providers[0]!;
  /** One at a time, for everything that changes a directive. */
  const alone = <T>(work: () => Promise<T>): Promise<T> => p.exclusive(LOCK, work);
  const entry = (who: Who, action: string, target: string, request: object, before: unknown, after: unknown, refused: string | null = null): Omit<AuditRecord, 'id' | 'at'> =>
    ({ ...who, action, target, request, ok: refused === null, before, after, message: refused });
  const stamped = (e: ReturnType<typeof entry>): AuditRecord => ({ ...e, id: randomUUID(), at: Date.now() });

  /** As it really stands: a pending one is measured against the world of this moment. */
  const current = (d: DirectiveRecord, f: DmFacts): DirectiveRecord => {
    if (d.status !== 'PENDING_APPROVAL') return d;
    return applied.get(d.id) ?? { ...d, ...measure(d.directive, f) };
  };
  const get = async (id: string): Promise<DirectiveRecord> => {
    const [d, f] = await Promise.all([rows.get(id), facts()]);
    if (!d) throw new ApiError('not_found', 'There is no such directive.');
    return current(d, f);
  };
  const pendingAt = async (id: string, revision: number): Promise<DirectiveRecord> => {
    const d = await get(id);
    if (d.status !== 'PENDING_APPROVAL') throw new ApiError('not_pending', `This directive has already been decided: ${d.status.toLowerCase()}.`, null, { details: { record: d } });
    if (d.revision !== revision) throw new ApiError('stale', `Somebody has changed this directive in the meantime (revision ${d.revision}, not ${revision}).`, null, { details: { record: d } });
    return d;
  };
  const refuse = (violations: readonly Violation[]): never => {
    throw new ApiError('violations', `This cannot be done to the world as it is now: ${violations.map((v) => v.message).join(' ')}`, null, { details: { violations } });
  };

  /**
   * trimDirective of the shared rules, with two differences: it also drops what only the rehearsal in
   * the living world finds impossible, and every removed action is named by its place in the original.
   */
  const trim = (original: DMDirective, f: DmFacts): Pick<DirectiveRecord, 'directive' | 'trimmed' | 'violations' | 'diff'> => {
    let left = original.actions.map((action, index) => ({ action, index }));
    const trimmed: Violation[] = [];
    for (;;) {
      const directive = { ...original, actions: left.map((x) => x.action) }, seen = measure(directive, f);
      if (seen.violations.length === 0 || left.length === 0) return { directive, trimmed, ...seen };
      const bad = new Set(seen.violations.map((v) => v.index));
      trimmed.push(...seen.violations.map((v) => ({ ...v, index: left[v.index]?.index ?? v.index })));
      const rest = left.filter((_, i) => !bad.has(i));
      // A complaint about nothing in particular: a person has to look at it.
      if (rest.length === left.length) return { directive, trimmed: [], ...seen };
      left = rest;
    }
  };

  const propose = async (provider: DmProvider, trigger: DirectiveRecord['trigger'], who: Who): Promise<DirectiveRecord> => {
    // The snapshot is made from the database, so the database has to be up to date first.
    w.saveSoon = true;
    await p.world.flushed();
    const seen = await collectTelemetry(p.db, w.dayMs);
    await rows.addSnapshot(seen);
    const original = dmDirectiveSchema.parse(await provider.propose(seen.snapshot, { snapshotId: seen.id, signal: stopping.signal }));
    return alone(async () => {
      const f = await facts();
      const d: DirectiveRecord = {
        id: randomUUID(), createdAt: new Date().toISOString(), gameDay: w.day, provider: provider.id, model: provider.model, trigger, status: 'PENDING_APPROVAL', revision: 1,
        original, ...trim(original, f), snapshotId: seen.id, decidedBy: null, decidedAt: null, note: null,
      };
      await rows.propose(d, stamped(entry(who, 'dm.run', d.id, { provider: provider.id, trigger }, null, { status: d.status, summary: d.directive.summary, actions: d.directive.actions.length, trimmed: d.trimmed.length })));
      log(`dungeon master (${provider.id}): proposal ${d.id} with ${d.directive.actions.length} actions is waiting for approval${d.trimmed.length > 0 ? `, ${d.trimmed.length} removed by the guardrails` : ''}`);
      return d;
    });
  };

  const dm: DungeonMaster = {
    async status() {
      const [schedule, pending] = await Promise.all([timetable.status(), rows.pending()]);
      return { providers: o.providers.map((x) => ({ id: x.id, available: x.unavailable === null, model: x.model, reason: x.unavailable })), defaultProvider: standard().id, schedule, running, lastError, pending };
    },

    async run({ provider: wanted, trigger, ...who }) {
      if (running) throw new ApiError('busy', 'The dungeon master is already working on a proposal.');
      running = true;
      const provider = o.providers.find((x) => x.id === wanted) ?? standard();
      try {
        if (provider.unavailable) throw new ProviderError(provider.unavailable);
        const d = await propose(provider, trigger, who);
        lastError = null;
        return d;
      } catch (err) {
        const message = err instanceof ProviderError ? err.message : err instanceof DatabaseUnavailable ? 'The database could not be reached.' : 'Something went wrong on the server.';
        lastError = { at: new Date().toISOString(), message };
        log(`dungeon master (${provider.id}): no proposal. ${err instanceof ProviderError || err instanceof DatabaseUnavailable ? reason(err) : String((err as Error)?.stack ?? err)}`);
        if (!(err instanceof ProviderError)) throw err;
        p.world.audit(entry(who, 'dm.run', provider.id, { provider: provider.id, trigger }, null, null, message));
        throw new ApiError('provider_failed', message);
      } finally { running = false; }
    },

    get,
    async list(page) {
      const [all, f] = await Promise.all([rows.list(page), facts()]);
      return all.map((d) => current(d, f)).filter((d) => !page.status || d.status === page.status);
    },
    async preview(id, directive) {
      const f = await facts();
      if (!(await rows.get(id))) throw new ApiError('not_found', 'There is no such directive.');
      return measure(directive, f);
    },

    edit: (id, revision, directive, who) => alone(async () => {
      const old = await pendingAt(id, revision);
      const d: DirectiveRecord = { ...old, revision: revision + 1, directive, ...measure(directive, await facts()) };
      await rows.revise(d, stamped(entry(who, 'directive.edit', id, { id, revision }, { revision, directive: old.directive }, { revision: d.revision, directive })));
      return d;
    }),

    reject: (id, revision, note, who) => alone(async () => {
      const old = await pendingAt(id, revision);
      const d: DirectiveRecord = { ...old, status: 'REJECTED', decidedBy: who.actor, decidedAt: new Date().toISOString(), note: note || null };
      await rows.close(d, w.day, stamped(entry(who, 'directive.reject', id, { id, revision, reason: d.note }, { status: old.status }, { status: d.status })));
      return d;
    }),

    async approve(id, revision, note, who) {
      const done = await alone(async () => {
        const old = await pendingAt(id, revision), f = await facts(), request = { id, revision, note: note || null }, before = { status: old.status };
        // From here to `attach` nothing is awaited: check, change and record are one moment between two ticks.
        const { violations } = measure(old.directive, f);
        const no = (v: readonly Violation[]): never => {
          p.world.audit(entry(who, 'directive.approve', id, request, before, null, v.map((x) => x.message).join(' ')));
          return refuse(v);
        };
        if (violations.length > 0) no(violations);
        const at = Date.now();
        let result: ReturnType<typeof applyDirective>;
        try { result = applyDirective(w, old.directive, `dm:${id}`, f); } catch (err) {
          log(`directive ${id} failed while it was being applied: ${String((err as Error)?.stack ?? err)}`);
          const failed: DirectiveRecord = { ...old, status: 'FAILED', decidedBy: who.actor, decidedAt: new Date(at).toISOString(), note: 'An error in the server kept it from being applied.' };
          await rows.close(failed, w.day, stamped(entry(who, 'directive.approve', id, request, before, null, failed.note)));
          throw err;
        }
        if (!result.ok) return no(result.violations);
        const d: DirectiveRecord = { ...old, status: 'APPROVED', violations: [], diff: result.changes, decidedBy: who.actor, decidedAt: new Date(at).toISOString(), note: request.note };
        const rumors = d.directive.actions.flatMap((a) => (a.type === 'publish_rumor' ? [{ id: randomUUID(), node: a.node, text: a.text }] : []));
        p.world.attach({
          audit: entry(who, 'directive.approve', id, request, before, { status: d.status, changes: d.diff.map((x) => x.text) }),
          decision: { id, by: who.actor, at, day: w.day, note: d.note, diff: d.diff, rumors },
        });
        // Even a directive of nothing but rumors has to be stored with the next tick.
        w.saveSoon = true;
        applied.set(id, d);
        return d;
      });
      await p.world.settled();
      log(`directive ${id} approved by ${who.actor} from ${who.address}: ${done.diff.length} changes`);
      return done;
    },

    async latestSnapshot() {
      const s = await rows.latestSnapshot();
      if (!s) throw new ApiError('not_found', 'The dungeon master has not looked at the world yet.');
      return s;
    },
    stop() { timetable.stop(); stopping.abort(); },
  };

  const timetable = createSchedule({
    everyDays: o.everyDays, clock: () => ({ day: w.day, dayMs: w.dayMs }), lastDay: rows.lastDay, lookEveryMs: o.scheduleLookMs,
    atLeastMs: () => (standard().id === 'openai' ? PAID_PAUSE_MS : 0),
    // `run` has already written down what went wrong.
    run: () => dm.run({ trigger: 'schedule', actor: 'schedule', address: 'server' }).then(() => true, () => false),
  });
  return dm;
}
