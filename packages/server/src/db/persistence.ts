import { createAccounts, type Accounts } from '../auth/accounts.ts';
import { warmUp } from '../auth/password.ts';
import { ConfigError } from '../config.ts';
import { createCharacterStore, type CharacterStore } from './characters.ts';
import { createDirectiveRows, type DirectiveRows } from './directives.ts';
import { createFriendRows, type FriendRows } from './friends.ts';
import { createFeedbackRows, type FeedbackRows } from './feedback.ts';
import { DatabaseUnavailable, describeUrl, openDatabase, reason, type Database } from './database.ts';
import { migrate, pendingMigrations } from './migrate.ts';
import type { Ownership } from './ownership.ts';
import { createPartyRows, type PartyRows } from './parties.ts';
import { createRoll, type Roll } from './roll.ts';
import { createSaver, type Saver } from './saver.ts';
import { createTradeRows, type TradeRows } from './trades.ts';
import { createWorldRows } from './world.ts';
import { createWorldSaver, type WorldSaver } from './worldSaver.ts';

/** Everything that outlives the process. Exists only when the database was there and up to date at startup. */
export interface Persistence {
  db: Database;
  accounts: Accounts;
  characters: CharacterStore;
  saver: Saver;
  /** The living world, already read (and created, the first time). */
  world: WorldSaver;
  /** What the dungeon master saw and proposed. */
  directives: DirectiveRows;
  /** Who is whose friend, who has asked, and who has been blocked. */
  friends: FriendRows;
  /** What players have written to the developer. */
  feedback: FeedbackRows;
  /** What players have given each other. */
  trades: TradeRows;
  /** Who plays with whom, from one server to the next. */
  parties: PartyRows;
  /** Every account there is, for the one who runs the game. */
  roll: Roll;
  /** How long nothing could be stored, for whatever reason. 0 while all is well. */
  readonly failingForMs: number;
  /** One at a time per character: entering the world, taking over and deleting must not interleave. */
  exclusive<T>(characterId: string, work: () => Promise<T>): Promise<T>;
  /** Stores what is left, then lets go of the database. Returns the names of what could not be saved. */
  close(drainMs: number): Promise<string[]>;
}

export interface PersistenceOptions {
  databaseUrl: string;
  /** Whoever has none writes without asking: for tests of the parts. A server always has one. */
  owner?: Ownership | null;
  autoMigrate: boolean;
  giveUpMs: number;
  saveEveryMs?: number;
  flushCountersMs?: number;
  log(line: string): void;
}

const SWEEP_EVERY_MS = 3_600_000;

/** Fails instead of returning something that cannot save. */
export async function openPersistence(o: PersistenceOptions): Promise<Persistence> {
  const { databaseUrl: url, log } = o, owner = o.owner ?? null;
  if (o.autoMigrate) {
    await migrate(url, { log });
  } else {
    await upToDate(url);
  }
  const db = openDatabase({ url, log, owner });
  const accounts = createAccounts(db);
  const store = createCharacterStore(db, log);
  const rows = createWorldRows(db, log);
  let opened;
  try {
    [opened] = await Promise.all([rows.open(), accounts.sweep(), warmUp()]);
  } catch (err) {
    await db.close();
    throw err instanceof DatabaseUnavailable ? new DatabaseUnavailable(`cannot use the database at ${describeUrl(url)}: ${reason(err)}`) : err;
  }
  const saver = createSaver({ db, store, log, giveUpMs: o.giveUpMs, saveEveryMs: o.saveEveryMs });
  const world = createWorldSaver({ db, rows, saver, world: opened, log, flushCountersMs: o.flushCountersMs });
  if (owner) {
    // One loses the world, all stop: the characters on the map are not ours without it.
    world.onLost(() => owner.lose(true));
    owner.onLost(() => { world.lose(); saver.abandon(); });
  }
  /** Whoever enters the world must find every reward they have been promised, also one from a second ago. */
  const characters: CharacterStore = { ...store, open: async (accountId, id) => { await world.rewardsSettled(id); return store.open(accountId, id); } };
  const sweeper = setInterval(() => { accounts.sweep().catch(() => {}); }, SWEEP_EVERY_MS).unref();

  return {
    db, accounts, characters, saver, world, directives: createDirectiveRows(db), friends: createFriendRows(db), feedback: createFeedbackRows(db), trades: createTradeRows(db, log), parties: createPartyRows(db), roll: createRoll(db),
    get failingForMs() { return Math.max(db.downForMs, saver.stuckForMs, world.stuckForMs); },
    exclusive: createKeyedLock(),
    async close(drainMs) {
      clearInterval(sweeper);
      // Together: linked characters are stored by the world.
      const [lost, whole] = await Promise.all([saver.drain(drainMs), world.drain(drainMs)]);
      if (!whole) lost.push('the world');
      saver.stop();
      world.stop();
      await owner?.release();
      // Connections stuck in a hung statement would hold this up for seconds; everything worth waiting for is done.
      await Promise.race([db.close(), new Promise((resolve) => { setTimeout(resolve, 1000).unref(); })]);
      return lost;
    },
  };
}

/** Production is told when to migrate. If it has not been, it does not start. */
export async function upToDate(url: string): Promise<void> {
  const missing = await pendingMigrations(url);
  if (missing.length > 0) throw new ConfigError(`the database at ${describeUrl(url)} is not up to date (missing ${missing.join(', ')}). Run \`npm run db:migrate\`, or start with AUTO_MIGRATE=1.`);
}

export function createKeyedLock(): Persistence['exclusive'] {
  const tails = new Map<string, Promise<unknown>>();
  return (key, work) => {
    const run = (tails.get(key) ?? Promise.resolve()).then(work);
    const tail = run.catch(() => {}).then(() => { if (tails.get(key) === tail) tails.delete(key); });
    tails.set(key, tail);
    return run;
  };
}
