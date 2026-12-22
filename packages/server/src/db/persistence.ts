import { createAccounts, type Accounts } from '../auth/accounts.ts';
import { warmUp } from '../auth/password.ts';
import { ConfigError } from '../config.ts';
import { createCharacterStore, type CharacterStore } from './characters.ts';
import { DatabaseUnavailable, describeUrl, openDatabase, reason, type Database } from './database.ts';
import { migrate, pendingMigrations } from './migrate.ts';
import { createSaver, type Saver } from './saver.ts';

/** Everything that outlives the process. Exists only when the database was there and up to date at startup. */
export interface Persistence {
  db: Database;
  accounts: Accounts;
  characters: CharacterStore;
  saver: Saver;
  /** One at a time per character: entering the world, taking over and deleting must not interleave. */
  exclusive<T>(characterId: string, work: () => Promise<T>): Promise<T>;
  /** Stores what is left, then lets go of the database. Returns the names of characters that could not be saved. */
  close(drainMs: number): Promise<string[]>;
}

export interface PersistenceOptions {
  databaseUrl: string;
  autoMigrate: boolean;
  giveUpMs: number;
  saveEveryMs?: number;
  log(line: string): void;
}

const SWEEP_EVERY_MS = 3_600_000;

/** Fails instead of returning something that cannot save. */
export async function openPersistence(o: PersistenceOptions): Promise<Persistence> {
  const { databaseUrl: url, log } = o;
  if (o.autoMigrate) {
    await migrate(url, { log });
  } else {
    const missing = await pendingMigrations(url);
    if (missing.length > 0) throw new ConfigError(`the database at ${describeUrl(url)} is not up to date (missing ${missing.join(', ')}). Run \`npm run db:migrate\`, or start with AUTO_MIGRATE=1.`);
  }
  const db = openDatabase({ url, log });
  const accounts = createAccounts(db);
  const characters = createCharacterStore(db);
  try {
    await Promise.all([accounts.sweep(), warmUp()]);
  } catch (err) {
    await db.close();
    throw err instanceof DatabaseUnavailable ? new DatabaseUnavailable(`cannot use the database at ${describeUrl(url)}: ${reason(err)}`) : err;
  }
  const saver = createSaver({ db, store: characters, log, giveUpMs: o.giveUpMs, saveEveryMs: o.saveEveryMs });
  const sweeper = setInterval(() => { accounts.sweep().catch(() => {}); }, SWEEP_EVERY_MS).unref();

  return {
    db, accounts, characters, saver,
    exclusive: createKeyedLock(),
    async close(drainMs) {
      clearInterval(sweeper);
      const lost = await saver.drain(drainMs);
      saver.stop();
      // Connections stuck in a hung statement would hold this up for seconds; everything worth waiting for is done.
      await Promise.race([db.close(), new Promise((resolve) => { setTimeout(resolve, 1000).unref(); })]);
      return lost;
    },
  };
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
