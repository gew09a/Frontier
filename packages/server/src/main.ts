import { randomBytes } from 'node:crypto';
import { ConfigError, loadConfig, loadEnvFile, type ServerConfig } from './config.ts';
import { DatabaseUnavailable } from './db/database.ts';
import { MigrationError } from './db/migrate.ts';
import { StoppedWaiting } from './db/ownership.ts';
import { DRAIN_MS, startServer } from './server.ts';
import { AT_HOME, WORLD } from '@frontier/shared';
import { startSecondWorld, type Question, type Reply, type SecondWorld, type Up } from './neighbour.ts';

const BANNER = `
  ############################################################
  #  EPHEMERAL SANDBOX: no database, NOTHING IS SAVED.       #
  #  Characters, loot and progress vanish on disconnect.     #
  ############################################################
`;

/** Pressing Ctrl+C again after this long ends the process without waiting for the last saves. */
const IMPATIENCE_MS = 1000;

async function main(): Promise<void> {
  loadEnvFile();
  const config: ServerConfig = loadConfig(process.env, process.argv.slice(2));
  if (config.ephemeral) console.warn(BANNER);
  // Development is for one person on one machine: the admin API is always there, with a new key every time.
  const madeUp = AT_HOME && !config.adminToken && !config.production && !config.ephemeral;
  if (madeUp) config.adminToken = randomBytes(24).toString('base64url');
  const waiting = new AbortController();
  let owning = false;
  const tag = AT_HOME ? '[server]' : `[${WORLD.name}]`;
  const second: SecondWorld | null = config.secondWorld ? startSecondWorld('frontline', (line) => console.log(`${tag} ${line}`)) : null;
  const starting = startServer({
    ...config, neighbour: second, ...(AT_HOME ? {} : { log: (line: string) => console.log(`${tag} ${line}`) }),
    stopWaiting: waiting.signal, onOwner: () => { owning = true; },
    // Everything that could be done has been done by now. A supervisor should see a failure and start us again. But not if a newer server
    // has our place: started again, we would only be in its way.
    onGiveUp: (_unsaved, why) => {
      if (why === 'replaced') console.log('[server] another server plays this world now, bye');
      if (why === 'robbed') console.log('[server] a server that knows nothing of owners has taken this world; started again, this one waits until that one is gone');
      process.exit(why === 'replaced' ? 0 : 1);
    },
  });
  // Asked to stop before it has the world: there is nothing to store. After that it finishes starting and is closed like any other.
  handleShutdown(async () => {
    waiting.abort();
    const gone = second?.stop();
    if (!owning) { await gone; return null; }
    const unsaved = await (await starting).close();
    await gone;
    return unsaved;
  }, config.ephemeral);
  const server = await starting;
  if (!AT_HOME) process.send?.({ listening: server.port } satisfies Up);
  if (!AT_HOME && process.send) process.on('message', (m: Partial<Question> | string) => { if (typeof m === 'object' && typeof m.ask === 'number') process.send!({ answer: m.ask, council: server.council(m.council) } satisfies Reply); });
  // Said in other words where another server started us: whoever looks for the address of the game shall not find this one.
  if (!AT_HOME && process.send) console.log(`${tag} up, behind the first server (port ${server.port}), ${config.ephemeral ? 'saving nothing' : 'saving to the database'}`);
  else console.log(`${tag} listening on http://${config.host}:${server.port} (ws at /ws), dev commands ${config.devCommands ? 'on' : 'off'}, ${config.ephemeral ? 'saving nothing' : 'saving to the database'}`);
  if (madeUp) console.log(`[server] admin token of this run (development only): ${config.adminToken}`);
  if (config.simLatencyMs > 0 || config.simJitterMs > 0) console.log(`[server] simulating ${config.simLatencyMs} ms RTT + 0-${config.simJitterMs} ms jitter each way`);
}

/**
 * Save everyone, then exit (`close` resolves to null if there was nobody to save yet). Exit code 0 means nothing was lost.
 *
 * Windows has no SIGTERM: whatever "kills" a process there ends it on the spot, like kill -9. So
 * there are three ways in: Ctrl+C and Ctrl+Break (SIGINT, SIGBREAK) in the console, closing the
 * console window (SIGHUP, after which Windows allows a few seconds), and the message 'shutdown'
 * from a parent process that started us with an IPC channel, which is how scripts/dev.mjs does it.
 */
function handleShutdown(close: () => Promise<string[] | null>, ephemeral: boolean): void {
  let since = 0;
  const shutdown = (why: string, code = 0): void => {
    if (since > 0) {
      // One Ctrl+C can reach us several times, from the console and from the script that started us.
      if (Date.now() - since > IMPATIENCE_MS) { console.error('[server] stopped without waiting for the last saves'); process.exit(1); }
      return;
    }
    since = Date.now();
    console.log(`[server] ${why}, ${ephemeral ? '' : 'saving and '}shutting down`);
    setTimeout(() => { console.error('[server] shutdown took too long'); process.exit(1); }, DRAIN_MS + 5000).unref();
    close().then((unsaved) => {
      if (!ephemeral && unsaved?.length === 0) console.log('[server] everything saved, bye');
      process.exit(unsaved && unsaved.length > 0 ? 1 : code);
    }, (err: unknown) => { console.error('[server] shutdown failed:', err); process.exit(1); });
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) process.on(signal, () => shutdown(signal));
  // The second world hears of one Ctrl+C twice, from the console and from the first world, which may be busy for a while in between: that is no impatience.
  process.on('message', (m) => { if (m === 'shutdown' && (AT_HOME || since === 0)) shutdown('asked to stop'); });
  // The script that started us is gone, and with it the console that could stop us.
  if (process.send) process.on('disconnect', () => shutdown('parent process ended'));
  process.on('uncaughtException', (err) => { console.error('[server] crashed:', err); shutdown('internal error', 1); });
}

main().catch((err: unknown) => {
  // Whoever asked for that ends the process.
  if (err instanceof StoppedWaiting) return;
  if (err instanceof ConfigError || err instanceof MigrationError || err instanceof DatabaseUnavailable) console.error(`[server] refusing to start: ${err.message}`);
  else if ((err as NodeJS.ErrnoException)?.code === 'EADDRINUSE') console.error(`[server] refusing to start: port already in use (${(err as Error).message})`);
  else console.error('[server] failed to start:', err);
  process.exit(1);
});
