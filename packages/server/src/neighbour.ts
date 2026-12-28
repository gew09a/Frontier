import { fork, type ChildProcess } from 'node:child_process';

/**
 * The second world is this very program once more, in a process of its own with other data (WORLD=frontline). The first one
 * starts it, tells players the way to it (http/neighbour.ts), starts it again when it has ended, and takes it along when it goes.
 * So whoever starts the game, in development, from a package or on a server, starts one program as ever; SECOND_WORLD says whether there are two.
 */
export interface SecondWorld {
  world: string;
  /** Where it listens, on this machine only. Null: it is not up (yet). */
  port(): number | null;
  stop(): Promise<void>;
}
/** What it sends us when it is up. */
export interface Up { listening: number }
const AGAIN_MS = 3000, AGAIN_MOST_MS = 60_000, PATIENCE_MS = 15_000;

export function startSecondWorld(world: string, log: (line: string) => void): SecondWorld {
  let child: ChildProcess | null = null, port: number | null = null, wait = AGAIN_MS, stopping = false, timer: NodeJS.Timeout | undefined;
  const start = (): void => {
    const c = child = fork(process.argv[1]!, process.argv.slice(2), {
      // It is behind us: nobody else reaches it, it believes what we say about whom it talks to, and what belongs to this server alone stays here.
      env: { ...process.env, WORLD: world, SECOND_WORLD: '0', PORT: '0', HOST: '127.0.0.1', TRUST_PROXY: '1', START_ZONE: '', ADMIN_TOKEN: '', OPENAI_API_KEY: '', DM_EVERY_DAYS: '0' },
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    });
    c.on('message', (m: Partial<Up>) => { if (typeof m?.listening === 'number') { port = m.listening; wait = AGAIN_MS; } });
    c.once('error', (err) => log(`the second world could not be started: ${err.message}`));
    c.once('exit', (code, signal) => {
      if (child === c) { child = null; port = null; }
      if (stopping) return;
      log(`the second world has ended (${signal ?? `exit code ${code}`}); starting it again in ${Math.round(wait / 1000)} s. The first one goes on.`);
      timer = setTimeout(start, wait); timer.unref(); wait = Math.min(AGAIN_MOST_MS, wait * 2);
    });
  };
  start();
  return {
    world, port: () => port,
    stop: () => new Promise((resolve) => {
      stopping = true; clearTimeout(timer);
      const c = child;
      if (!c || c.exitCode !== null || c.signalCode !== null) { resolve(); return; }
      c.once('exit', () => resolve());
      if (c.connected) c.send('shutdown', () => {}); else c.kill();
      setTimeout(() => { c.kill('SIGKILL'); resolve(); }, PATIENCE_MS).unref();
    }),
  };
}
