import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { DatabaseUnavailable, describeUrl, reason } from './database.ts';

/**
 * One server at a time plays a world.
 *
 * At a new version two servers overlap: the platform starts the new one and only then stops the old
 * one. The row in `world_owner` says whose the world is. The owner shows every other second that it is
 * still there; whoever comes next waits until the owner lets go, or has not been seen for STALE_MS
 * (killed, cut off, its machine gone). Time is the database's own, never that of two machines.
 *
 * That alone would be a promise. What makes it a fact is the fence: every transaction that writes
 * begins by locking this row and looking whether it still says our name (see database.ts), and taking
 * the world over waits for all of them to end. So from the moment a new owner has the world, nothing
 * of the old one can arrive any more, however late it wakes up.
 *
 * Of several who wait, the one with the youngest build gets it. A platform may start an old server again that has
 * just made room for a new one; that one then waits for as long as a younger one plays or wants to.
 *
 * Development and tests do not wait: there the last one started takes the world, as it always was.
 */
export interface Ownership {
  /** What the row says while the world is ours. */
  readonly lease: string;
  /** Somebody else has it. Never becomes false again. */
  readonly lost: boolean;
  onLost(listener: () => void): void;
  /**
   * A younger build has been waiting for longer than any platform takes to stop the old server. Nobody else is going to decide this, so
   * the older one makes room.
   */
  onOutlived(listener: () => void): void;
  /**
   * We have learned in another way that it is no longer ours. `byForce`: the row still says our name, so it was a server from before this
   * table, and it would do so again. The row stays as it is until it is stale: nobody walks into it before that server can be seen.
   */
  lose(byForce: boolean): void;
  /** That is how it was lost: once that server is gone, the world is ours to have again. */
  readonly robbed: boolean;
  /** Let go, so that the next one need not wait. Everything must be stored by now: nothing can be, afterwards. */
  release(): Promise<void>;
}

export interface OwnershipOptions {
  url: string;
  /** Whether a living owner is waited for. If not, the world is taken from it. */
  wait: boolean;
  /** When this server was built, in milliseconds. Left out: it is as old as can be. */
  build?: number;
  log(line: string): void;
  /** Ends the waiting. */
  stop?: AbortSignal;
  staleMs?: number;
  beatMs?: number;
  yieldMs?: number;
}

export const STALE_MS = 15_000;
/** Whoever waits says so with every question. Not heard of for this long, he does not wait any more. */
const HEIR_STALE_MS = 3000, YIELD_MS = 60_000;
const BEAT_MS = 2000, ASK_EVERY_MS = 250, CONNECT_MS = 3000, STATEMENT_MS = 5000, RELEASE_MS = 3000;

/** Waiting was ended from outside, and the world is not ours. */
export class StoppedWaiting extends Error {}

/** The first statement of every transaction that writes. No row: the world is not ours. */
export const FENCE = 'select 1 from world_owner where lease = $1 for key share';

/**
 * Not one of the migrations, like their own table: it has to be there before them, because a schema
 * must not change under a server that is still playing.
 */
const TABLE = [
  `create table if not exists world_owner (
     id boolean primary key default true check (id), lease uuid, seen_at timestamptz not null default to_timestamp(0), let_go_at timestamptz not null default to_timestamp(0),
     heir uuid, heir_build double precision not null default 0, heir_seen_at timestamptz not null default to_timestamp(0))`,
  'insert into world_owner default values on conflict do nothing',
];
/** Free: nobody has it, or whoever has it has not been seen for $1 milliseconds. */
const FREE = "select (lease is null or seen_at < clock_timestamp() - $1 * interval '1 millisecond') as free from world_owner for update";
/** One waits at the head of the line: whoever has the youngest build, and among equals whoever was there first. $1 is me, $2 my build, $3 how long the one at the head may be silent. */
const HEIR = `update world_owner set heir = $1, heir_build = $2, heir_seen_at = clock_timestamp()
  where heir is null or heir = $1 or heir_build < $2 or heir_seen_at < clock_timestamp() - $3 * interval '1 millisecond'`;
/**
 * Builds from before this table know nothing of it, and take the world from whoever has it. They are seen by their
 * connections, of which each asks for something every three seconds; one that has long been silent only seems to be there.
 */
const STRANGER = `select exists (select 1 from pg_stat_activity where datname = current_database() and application_name = 'frontier'
  and greatest(backend_start, state_change) > clock_timestamp() - $1 * interval '1 millisecond') as there`;

const later = (ms: number, stop?: AbortSignal): Promise<void> => new Promise((resolve) => {
  const done = (): void => { clearTimeout(timer); stop?.removeEventListener('abort', done); resolve(); };
  const timer = setTimeout(done, ms);
  stop?.addEventListener('abort', done);
});

export async function takeWorld(o: OwnershipOptions): Promise<Ownership> {
  const staleMs = o.staleMs ?? STALE_MS, lease = randomUUID(), listeners = new Set<() => void>();
  let client: pg.Client | null = null, lost = false, done = false;
  let timer: NodeJS.Timeout | undefined, beating: Promise<void> | null = null;

  /** A connection of its own: a busy pool must never look like a dead server. */
  const connected = async (): Promise<pg.Client> => {
    if (client) return client;
    const c = new pg.Client({ connectionString: o.url, connectionTimeoutMillis: CONNECT_MS, keepAlive: true, application_name: 'frontier-owner', statement_timeout: STATEMENT_MS, lock_timeout: STATEMENT_MS, idle_in_transaction_session_timeout: STATEMENT_MS, query_timeout: STATEMENT_MS + 1000 });
    c.on('error', () => { if (client === c) client = null; });
    try { await c.connect(); } catch (err) { void c.end().catch(() => {}); throw err; }
    return (client = c);
  };
  const drop = (): void => { const c = client; client = null; void c?.end().catch(() => {}); };

  let robbed = false;
  const lose = (byForce: boolean): void => {
    if (lost || done) return;
    lost = true;
    robbed = byForce;
    clearTimeout(timer);
    drop();
    for (const l of listeners) l();
  };

  /** One try. */
  const claim = async (): Promise<boolean> => {
    const c = await connected();
    await c.query('begin');
    try {
      // Locks out every transaction that is still writing for the owner, and waits for those under way.
      const free = (await c.query<{ free: boolean }>(FREE, [staleMs])).rows[0]!.free;
      const next = (await c.query(HEIR, [lease, o.build ?? 0, HEIR_STALE_MS])).rowCount === 1;
      const mine = !o.wait || (free && next && !(await c.query<{ there: boolean }>(STRANGER, [staleMs])).rows[0]!.there);
      if (mine) await c.query('update world_owner set lease = $1, seen_at = clock_timestamp(), heir = null, heir_build = 0', [lease]);
      await c.query('commit');
      return mine;
    } catch (err) { drop(); throw err; }
  };

  const prepare = async (): Promise<void> => {
    const c = await connected();
    for (const text of TABLE) await c.query(text);
  };

  let waited = false, ready = false;
  for (let failures = 0; ;) {
    if (o.stop?.aborted) { drop(); throw new StoppedWaiting('stopped before this server had the world'); }
    try {
      if (!ready) { await prepare(); ready = true; }
      if (await claim()) break;
      failures = 0;
      if (!waited) o.log('another server is still playing this world; waiting until it lets go');
      waited = true;
    } catch (err) {
      drop();
      // Two servers may want to make the table in the same moment. A database that is not there at all is another matter.
      if (++failures > 5 && !waited) throw new DatabaseUnavailable(`cannot use the database at ${describeUrl(o.url)}: ${reason(err)}`, { cause: err });
      if (failures === 1 && waited) o.log(`cannot ask for the world (${reason(err)}), asking again`);
    }
    await later(ASK_EVERY_MS, o.stop);
  }
  if (waited) o.log('the world is ours now');

  let outlived: (() => void) | null = null, youngerSince: number | null = null;
  const beat = async (): Promise<void> => {
    try {
      const c = await connected();
      const r = await c.query<{ younger: boolean }>(`update world_owner set seen_at = clock_timestamp() where lease = $1
        returning (heir is not null and heir_build > $2 and heir_seen_at > clock_timestamp() - $3 * interval '1 millisecond') as younger`, [lease, o.build ?? 0, HEIR_STALE_MS]);
      if (!r.rows[0]) return lose(false);
      youngerSince = r.rows[0].younger ? youngerSince ?? performance.now() : null;
      if (youngerSince !== null && performance.now() - youngerSince > (o.yieldMs ?? YIELD_MS)) { outlived?.(); outlived = null; }
    } catch {
      // The connection is gone; the world is not, as long as nobody has taken it. The next beat makes a new one.
      drop();
    }
  };
  const again = (): void => { if (!lost && !done) (timer = setTimeout(() => { beating = beat().finally(() => { beating = null; again(); }); }, o.beatMs ?? BEAT_MS)).unref(); };
  again();

  return {
    lease,
    get lost() { return lost; },
    onLost(listener) { if (lost) listener(); else listeners.add(listener); },
    onOutlived(listener) { outlived = listener; },
    lose,
    get robbed() { return robbed; },
    async release() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      const letGo = async (): Promise<void> => {
        await beating;
        if (!lost) await (await connected()).query('update world_owner set lease = null, let_go_at = clock_timestamp() where lease = $1', [lease]);
      };
      // If it cannot be told, the next one finds out by itself, a little later.
      await Promise.race([letGo().catch((err: unknown) => { o.log(`could not let go of the world (${reason(err)}); the next server will wait up to ${staleMs / 1000} s`); }), later(RELEASE_MS)]);
      drop();
    },
  };
}
