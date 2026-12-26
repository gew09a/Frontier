import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { performance } from 'node:perf_hooks';
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX, landInstalled, type ZoneDef } from '@frontier/shared';
import { addAdminRoutes } from './admin/api.ts';
import { createWorldControl } from './admin/control.ts';
import { DM_DEFAULTS, MAX_SOCKETS_PER_ADDRESS, assertRunnable, usableAdminToken, type DmConfig, type ServerConfig } from './config.ts';
import { DatabaseUnavailable } from './db/database.ts';
import { openPersistence } from './db/persistence.ts';
import { createDungeonMaster } from './dm/dungeonMaster.ts';
import { createMockProvider } from './dm/mock.ts';
import { createOpenAiProvider } from './dm/openai.ts';
import { addApiRoutes } from './http/api.ts';
import { addFrameLog } from './http/frameLog.ts';
import { ApiError, UNAVAILABLE } from './http/errors.ts';
import { createRouter, sendError, sendJson } from './http/router.ts';
import { serveStatic } from './http/static.ts';
import { watchSlowness } from './net/slowness.ts';
import { createGateway } from './net/gateway.ts';
import { createLoop, type LoopStats } from './sim/loop.ts';
import { saveAll } from './world/living.ts';
import { openDelves } from './world/instances/entrances.ts';
import { forgetCharacter, saveTowns } from './world/settlements/towns.ts';
import { saveWar } from './world/war/war.ts';
import { whereabouts } from './world/whereabouts.ts';
import { startPlanter } from './world/aldermark/planter.ts';
import { installRealLand } from './world/land.ts';
import { createWorld, playerCount, tickWorld, type World } from './sim/world.ts';

export interface StartOptions extends Partial<Omit<ServerConfig, 'dm'>> {
  dm?: Partial<DmConfig>;
  /** Defaults to all of them. Tests pass their own layouts. */
  zones?: readonly ZoneDef[];
  /** Fixes all simulation randomness. */
  seed?: number;
  log?: (line: string) => void;
  /** Test hook: how often experience and position are saved. */
  saveEveryMs?: number;
  /** Test hook: how long a character with something unfinished stays after its connection is gone. */
  lingerMs?: number;
  /** Test hook: how long somebody may be away before his friends hear that he has gone. */
  friendGraceMs?: number;
  /** Test hook: how often counters are stored. */
  flushCountersMs?: number;
  /** Test hook: after every tick, when everyone has been told about it. */
  onTicked?: () => void;
  /** The server has stopped itself because it could no longer save. */
  onGiveUp?: (unsaved: readonly string[]) => void;
}

export interface RunningServer {
  port: number;
  world: World;
  stats(): { duration: LoopStats; interval: LoopStats; skippedTicks: number };
  /** Saves everyone, disconnects them and stops. Resolves to the characters whose last changes could not be saved. */
  close(): Promise<string[]>;
}

const ERROR_LOG_EVERY_MS = 5000;
/** Five seconds. */
const GIVE_UP_AFTER_TICKS = 100;
const tell = (err: unknown): string => (err instanceof Error ? `${err.stack}${err.cause ? `\n  because of ${tell(err.cause)}` : ''}` : String(err));
/** How long a shutdown waits for the last saves. They take milliseconds unless the database is in trouble. */
export const DRAIN_MS = 10_000;
/** An outage shorter than this is repaired before anyone needs to hear about it. */
const WARN_AFTER_MS = 3000;

/** Boot a complete server in this process. Rejects instead of starting in a state we do not support. */
export async function startServer(opts: StartOptions = {}): Promise<RunningServer> {
  const production = opts.production ?? process.env.NODE_ENV === 'production';
  const config: ServerConfig = {
    port: opts.port ?? 0, host: opts.host ?? '127.0.0.1', production,
    startZone: opts.startZone ?? null, ephemeral: opts.ephemeral ?? false, databaseUrl: opts.databaseUrl ?? null, autoMigrate: opts.autoMigrate ?? !production,
    dbDownLimitMs: opts.dbDownLimitMs ?? 60_000, trustProxy: opts.trustProxy ?? false, rateLimitScale: opts.rateLimitScale ?? 1, maxSocketsPerAddress: opts.maxSocketsPerAddress ?? MAX_SOCKETS_PER_ADDRESS, devCommands: opts.devCommands ?? !production, devCharacters: opts.devCharacters ?? [],
    simLatencyMs: opts.simLatencyMs ?? 0, simJitterMs: opts.simJitterMs ?? 0, dayMs: opts.dayMs ?? 3_600_000, townRaids: opts.townRaids ?? false, frameLog: opts.frameLog ?? null, staticDir: opts.staticDir ?? null, adminToken: opts.adminToken ?? null, dm: { ...DM_DEFAULTS, ...opts.dm },
  };
  assertRunnable(config);
  const log = opts.log ?? ((line: string) => console.log(`[server] ${line}`));
  const startedAt = performance.now();
  // First of all: without a place to save there is no server.
  const persistence = config.ephemeral ? null
    : await openPersistence({ databaseUrl: config.databaseUrl!, autoMigrate: config.autoMigrate, giveUpMs: config.dbDownLimitMs, saveEveryMs: opts.saveEveryMs, flushCountersMs: opts.flushCountersMs, log });
  let closing: Promise<string[]> | undefined;
  const zones = opts.zones ?? [SANDBOX, FRONTIER, BRIARVALE, CONTINENT];
  // Everything on the continent hangs on the ground, so that comes first.
  const onLand = zones.some((z) => z.id === 'continent');
  if (onLand && !landInstalled()) installRealLand();
  const dismissPlanter = onLand ? startPlanter(log) : () => {};
  // Without anybody saying so: the frontier for real characters, the training ground where nothing is saved.
  const start = config.startZone ?? (!config.ephemeral && zones.includes(FRONTIER) ? 'frontier' : undefined);
  const world = createWorld(zones, opts.seed ?? Date.now(), startedAt, {
    start, dayMs: config.dayMs, store: persistence?.world, snapshot: await persistence?.world.load() ?? null, raids: config.townRaids,
  });

  if (config.devCommands) openDelves(world.zones, 'drowned_abbey');

  const router = createRouter();
  const http = createServer((req, res) => {
    void handleHttp(req, res).catch((err: unknown) => {
      const answer = err instanceof DatabaseUnavailable ? new ApiError('unavailable', UNAVAILABLE) : err;
      if (answer instanceof ApiError && !res.headersSent) return sendError(res, answer);
      log(`http error on ${req.method} ${req.url}: ${String(err)}`);
      if (res.headersSent) res.destroy(); else sendError(res, new ApiError('internal', 'Something went wrong on the server.'));
    });
  });
  // Nobody needs longer than this for a login form; whoever does is holding connections open.
  http.headersTimeout = 10_000;
  http.requestTimeout = 15_000;
  const handleHttp = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    // Prefixing (not resolving against a base) keeps "//evil" a path instead of turning it into a host.
    const url = req.url?.startsWith('/') ? URL.parse(`http://localhost${req.url}`) : null;
    if (!url) throw new ApiError('invalid', 'That address makes no sense.');
    if (await router.handle(req, res, url)) return;
    if (config.staticDir && await serveStatic(config.staticDir, req, res, url.pathname)) return;
    throw new ApiError('not_found', 'There is nothing here.');
  };

  const gateway = createGateway(http, world, { ...config, persistence, log, lingerMs: opts.lingerMs, friendGraceMs: opts.friendGraceMs });
  const { everyDays, openAiKey: key, openAiModel: model, openAiBaseUrl: baseUrl } = config.dm;
  // It works beside the simulation and can only propose: what it wants waits until an administrator approves it.
  const dm = persistence && world.living ? createDungeonMaster({ world: world.living, persistence, providers: [createOpenAiProvider({ key, model, baseUrl }), createMockProvider()], everyDays, log }) : null;
  addApiRoutes(router, {
    persistence, devCommands: config.devCommands, devCharacters: config.devCharacters, frames: config.frameLog !== null, trustProxy: config.trustProxy, rateLimitScale: config.rateLimitScale,
    startZone: world.startZone.def.id, accepting: () => closing === undefined,
    whereabouts: (id) => whereabouts(world, id),
    // Without the name every other line begins with: these begin with a mark of their own, and no other line does.
    told: opts.log ?? ((line) => console.log(line)),
    evict: (who, code, message) => {
      gateway.evict(who, code, message);
      // Deleted: nobody may go on running a town after that.
      const towns = world.zones.get('continent')?.towns;
      if (towns && 'characterId' in who && code === 'not_found') forgetCharacter(towns, who.characterId);
    },
  });

  /** A world that cannot get through a tick is no world to play in, and nobody should have to guess why. */
  const giveUpOnWorld = (err: unknown): void => {
    log(`the simulation has failed ${GIVE_UP_AFTER_TICKS} times in a row, stopping the server: ${tell(err)}`);
    gateway.broadcast({ t: 'notice', text: 'Something is broken in this world, and the server has to restart. Your progress is saved.', kind: 'error' });
    void close().then((unsaved) => opts.onGiveUp?.(unsaved));
  };
  let failedInARow = 0;
  let errorsSinceLog = 0, lastErrorLog = -Infinity, lastFailedTick = -1;
  const loop = createLoop(
    (now) => {
      // Even if a tick fails half way: what the players have by now is what gets saved.
      let failed: unknown = null;
      try { tickWorld(world, now, Math.max(0, performance.now() - now)); } catch (err) { failed = err; }
      try { gateway.flushTick(); } finally { persistence?.saver.afterTick(); }
      opts.onTicked?.();
      if (failed) throw failed;
    },
    (err) => {
      failedInARow = world.tick === lastFailedTick + 1 ? failedInARow + 1 : 1;
      lastFailedTick = world.tick;
      errorsSinceLog++;
      if (failedInARow === GIVE_UP_AFTER_TICKS) giveUpOnWorld(err);
      // A fault that repeats every tick must not bury the log.
      if (performance.now() - lastErrorLog < ERROR_LOG_EVERY_MS) return;
      log(`tick ${world.tick} failed (${errorsSinceLog}x): ${tell(err)}`);
      lastErrorLog = performance.now();
      errorsSinceLog = 0;
    },
  );

  const r = (v: number): number => Math.round(v * 1000) / 1000;
  const health = () => {
    const d = loop.duration(), i = loop.interval();
    const db = persistence ? persistence.db.up : null;
    const ok = db !== false && loop.running && performance.now() - loop.lastTickAt < 1000 && (lastFailedTick < 0 || world.tick - lastFailedTick > 100);
    return {
      ok, db, unsaved: persistence?.saver.unsaved ?? 0, tick: world.tick, players: playerCount(world),
      tickMs: { mean: r(d.mean), p95: r(d.p95), max: r(d.max) },
      interval: { mean: r(i.mean), p95: r(i.p95), max: r(i.max) },
      uptime: r((performance.now() - startedAt) / 1000),
    };
  };
  router.add('GET', '/api/health', ({ res }) => {
    const { interval: { mean, p95 }, ...h } = health();
    sendJson(res, h.ok ? 200 : 503, { ...h, interval: { mean, p95 } });
  });
  addFrameLog(router, { file: config.frameLog, trustProxy: config.trustProxy, server: () => { const h = health(); return { tick: h.tickMs, online: h.players }; } });
  addAdminRoutes(router, {
    token: usableAdminToken(config, log), persistence, control: createWorldControl({ world, dayMs: config.dayMs, health }), dm,
    trustProxy: config.trustProxy, rateLimitScale: config.rateLimitScale, accepting: () => closing === undefined, log,
  });

  const close = (): Promise<string[]> => closing ??= (async () => {
    clearInterval(watchdog);
    dm?.stop();
    loop.stop();
    slowness.stop();
    dismissPlanter();
    // Everyone leaves first, which hands their final state to the saver; then we wait for it.
    const sockets = gateway.close();
    if (world.living) saveAll(world.living);
    const towns = world.zones.get('continent')?.towns;
    if (towns) saveTowns(towns, true);
    const war = world.zones.get('continent')?.war;
    if (war) saveWar(war, true);
    const unsaved = await persistence?.close(DRAIN_MS) ?? [];
    if (unsaved.length > 0) log(`NOT SAVED: the latest changes of ${unsaved.join(', ')}`);
    await sockets;
    http.closeAllConnections();
    await new Promise<void>((resolve) => { http.close(() => resolve()); });
    return unsaved;
  })();

  /** Playing on without saving is only acceptable for a moment. */
  let warned = false;
  const watchdog = setInterval(() => {
    if (!persistence || closing) return;
    if (persistence.world.lost) {
      gateway.broadcast({ t: 'notice', text: 'This world continues on another server. Please log in again.', kind: 'error' });
      void close().then((unsaved) => opts.onGiveUp?.(unsaved));
      return;
    }
    const failing = persistence.failingForMs;
    if (failing === 0) {
      if (warned) gateway.broadcast({ t: 'notice', text: 'Saving works again. Everything up to now is safe.', kind: 'info' });
      warned = false;
      return;
    }
    if (failing > config.dbDownLimitMs) {
      log(`nothing could be saved for ${Math.round(failing / 1000)} s, stopping the server`);
      gateway.broadcast({ t: 'notice', text: 'The server still cannot save and is closing now, so that nobody plays for nothing. Please come back later.', kind: 'error' });
      void close().then((unsaved) => opts.onGiveUp?.(unsaved));
    } else if (!warned && failing > Math.min(WARN_AFTER_MS, config.dbDownLimitMs / 2)) {
      warned = true;
      gateway.broadcast({ t: 'notice', text: `The server cannot save right now. If that lasts, it will close in about ${Math.ceil((config.dbDownLimitMs - failing) / 1000)} seconds.`, kind: 'error' });
    }
  }, 250);

  try {
    await new Promise<void>((resolve, reject) => {
      http.once('error', reject);
      http.listen(config.port, config.host, () => { http.off('error', reject); resolve(); });
    });
  } catch (err) {
    await close();
    throw err;
  }
  loop.start();
  const slowness = watchSlowness({ world, loop, log });

  return {
    port: (http.address() as AddressInfo).port,
    world,
    stats: () => ({ duration: loop.duration(), interval: loop.interval(), skippedTicks: loop.skipped }),
    close,
  };
}
