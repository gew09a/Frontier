import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { performance } from 'node:perf_hooks';
import { AT_HOME, BRIARVALE, CONTINENT, WORLD, FRONTIER, SANDBOX, collisionForZone, forgetBroughtPlans, landInstalled, type DevHealth, type ZoneDef } from '@frontier/shared';
import { PIT } from '@frontier/shared/proving';
import { addAdminRoutes } from './admin/api.ts';
import { createWorldControl } from './admin/control.ts';
import { DM_DEFAULTS, MAX_SOCKETS_PER_ADDRESS, assertRunnable, usableAdminToken, type DmConfig, type ServerConfig } from './config.ts';
import { DatabaseUnavailable, reason } from './db/database.ts';
import { pendingMigrations } from './db/migrate.ts';
import { takeWorld } from './db/ownership.ts';
import { openPersistence, upToDate } from './db/persistence.ts';
import { rehearse } from './db/rehearsal.ts';
import { makeSchema } from './db/worldSchema.ts';
import { createDungeonMaster } from './dm/dungeonMaster.ts';
import { createMockProvider } from './dm/mock.ts';
import { createOpenAiProvider } from './dm/openai.ts';
import { addApiRoutes } from './http/api.ts';
import { addFrameLog } from './http/frameLog.ts';
import { ApiError, RENEWING, UNAVAILABLE } from './http/errors.ts';
import { waitingRoom } from './http/renewal.ts';
import { besideUs, byItsName, type Neighbour } from './http/neighbour.ts';
import { councilAskSchema } from '@frontier/shared/frontline/orders';
import { askCouncil, type CouncilAnswer } from './world/frontline/master/desk.ts';
import { cabinetIn } from './world/frontline/master/state.ts';
import { createRouter, sendError, sendJson } from './http/router.ts';
import { serveStatic } from './http/static.ts';
import { WHOLE_WORLD, verdict, watchSlowness } from './net/slowness.ts';
import { createGateway } from './net/gateway.ts';
import { clientAddress } from './net/validate.ts';
import { describeFault } from './sim/faults.ts';
import { openRooms } from './world/proving/rooms.ts';
import { createLoop, type LoopStats } from './sim/loop.ts';
import { saveAll } from './world/living.ts';
import { openDelves } from './world/instances/entrances.ts';
import { forgetCharacter, saveTowns } from './world/settlements/towns.ts';
import { layAhead } from './world/war/life.ts';
import { saveWar } from './world/war/war.ts';
import { leaveFront } from './world/frontline/settle.ts';
import { KEEP_PLACE_MS, partiesNow, resumeParties } from './world/party/parties.ts';
import { surveyRealm } from './world/realm/settle.ts';
import { whereabouts } from './world/whereabouts.ts';
import { startPlanter } from './world/aldermark/planter.ts';
import { installRealLand } from './world/land.ts';
import { timing } from './sim/tick.ts';
import { createWorld, playerCount, tickWorld, type World } from './sim/world.ts';
import { tidyUp } from './tidy.ts';

export interface StartOptions extends Partial<Omit<ServerConfig, 'dm'>> {
  dm?: Partial<DmConfig>;
  /** The second world, if it runs beside this one: players reach it through us. */
  neighbour?: Neighbour | null;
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
  /**
   * The server has stopped itself. `failed`: it could no longer save, or something is broken. `replaced`: the world is a newer server's now.
   * `robbed`: by one from before there were owners, which knows no better; when that is gone, somebody has to be there again.
   */
  onGiveUp?: (unsaved: readonly string[], why: 'failed' | 'replaced' | 'robbed') => void;
  /** Test hook: after how long without a sign of life the world is taken from its owner. */
  staleMs?: number;
  /** Ends the waiting. */
  stopWaiting?: AbortSignal;
  /** From now on this server has the world, and must be closed rather than ended. */
  onOwner?: () => void;
}

export interface RunningServer {
  port: number;
  world: World;
  stats(): { duration: LoopStats; interval: LoopStats; skippedTicks: number };
  /** Saves everyone, disconnects them and stops. Resolves to the characters whose last changes could not be saved. */
  close(): Promise<string[]>;
  /** The game master of the war, in the world that has one (world/frontline/master). `question`: whatever has come in; it is checked here. */
  council(question: unknown): CouncilAnswer;
}

const ERROR_LOG_EVERY_MS = 5000;
/** Five seconds. */
const GIVE_UP_AFTER_TICKS = 100;
const tell = (err: unknown): string => (err instanceof Error ? `${err.stack}${err.cause ? `\n  because of ${tell(err.cause)}` : ''}` : String(err));
/** How long a shutdown waits for the last saves. They take milliseconds unless the database is in trouble. */
export const DRAIN_MS = 10_000;
/** And so long, at most, for who plays with whom. */
const PARTIES_MS = 1500;
/** An outage shorter than this is repaired before anyone needs to hear about it. */
const WARN_AFTER_MS = 3000;
/** Close reasons for the players' connections. The client tells by them what to say (net/Connection.ts). */
const RENEWED = 'renewing', STOPPED = 'server shutting down';

/** Boot a complete server in this process. Rejects instead of starting in a state we do not support. */
export async function startServer(opts: StartOptions = {}): Promise<RunningServer> {
  const production = opts.production ?? process.env.NODE_ENV === 'production';
  const config: ServerConfig = {
    port: opts.port ?? 0, host: opts.host ?? '127.0.0.1', production,
    startZone: opts.startZone ?? null, ephemeral: opts.ephemeral ?? false, proving: opts.proving ?? false, arenaUrl: opts.arenaUrl ?? null, databaseUrl: opts.databaseUrl ?? null, autoMigrate: opts.autoMigrate ?? !production, waitForWorld: opts.waitForWorld ?? production, builtAt: opts.builtAt ?? 0,
    dbDownLimitMs: opts.dbDownLimitMs ?? 60_000, trustProxy: opts.trustProxy ?? false, rateLimitScale: opts.rateLimitScale ?? 1, maxSocketsPerAddress: opts.maxSocketsPerAddress ?? MAX_SOCKETS_PER_ADDRESS, devCommands: opts.devCommands ?? !production, devCharacters: opts.devCharacters ?? [],
    simLatencyMs: opts.simLatencyMs ?? 0, simJitterMs: opts.simJitterMs ?? 0, dayMs: opts.dayMs ?? 3_600_000, townRaids: opts.townRaids ?? false, secondWorld: opts.secondWorld ?? false, newLand: opts.newLand ?? false, oldBodies: opts.oldBodies ?? false, frameLog: opts.frameLog ?? null, staticDir: opts.staticDir ?? null, adminToken: opts.adminToken ?? null, dm: { ...DM_DEFAULTS, ...opts.dm },
  };
  assertRunnable(config);
  const log = opts.log ?? ((line: string) => console.log(`[server] ${line}`));
  const startedAt = performance.now();
  const waits = !config.ephemeral && config.waitForWorld, url = config.databaseUrl;
  // First of all: without a place to save there is no server. And nobody is asked to stop for one that could not take over.
  if (!config.ephemeral) await makeSchema(url!);
  if (!config.ephemeral) await (config.autoMigrate ? pendingMigrations(url!) : upToDate(url!));

  // Two servers may be on their way at once; until this one has the world, all it can say is that it is waiting.
  const room = waitingRoom(config.staticDir);
  let inside: ((req: IncomingMessage, res: ServerResponse, url: URL) => Promise<void>) | null = null;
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
    if (nextDoor && await nextDoor(req, res, url)) return;
    await (inside ? inside(req, res, url) : room(req, res, url.pathname));
  };
  const nextDoor = opts.neighbour && besideUs(http, opts.neighbour, (req) => clientAddress(req, config.trustProxy));
  // Alone, with nobody before it who would show the way: a page of the second world asks under that world's name (http/neighbour.ts).
  if (config.proving) byItsName(http, WORLD.id);
  const listen = (): Promise<void> => new Promise<void>((resolve, reject) => {
    http.once('error', reject);
    http.listen(config.port, config.host, () => { http.off('error', reject); resolve(); });
  });

  // `npm run proving`: nothing but the ground on which classes are tried, and a copy of it for every room. Never where something is saved.
  const proving = !AT_HOME && config.ephemeral && config.startZone === 'proving_pit';
  const zones = opts.zones ?? (proving ? [PIT] : AT_HOME ? [SANDBOX, FRONTIER, BRIARVALE, CONTINENT] : [CONTINENT]);
  // Everything on the continent hangs on the ground, so that comes first. And before the world is asked for: that much less do players wait.
  const onLand = zones.some((z) => z.id === 'continent');
  if (onLand && !landInstalled()) installRealLand();
  // Without anybody saying so: the frontier for real characters, the training ground where nothing is saved.
  const start = proving ? 'proving_pit' : !AT_HOME && !opts.zones ? 'continent' : config.startZone ?? (!config.ephemeral && zones.includes(FRONTIER) ? 'frontier' : undefined);
  if (waits) {
    // What takes seconds and is the same in every world of these zones: laid out before anybody is asked to stop for it. It is remembered.
    if (onLand && AT_HOME) { surveyRealm(); forgetBroughtPlans(); }
    for (const z of zones) collisionForZone(z);
    // And whether this one can play that world at all. If not, it ends here, the platform never hears that it is well, and the old one goes on.
    const now = await rehearse(url!, log);
    const trial = now && createWorld(zones, 1, startedAt, { start, dayMs: config.dayMs, snapshot: now, raids: config.townRaids }).zones.get('continent')?.war;
    if (trial) layAhead(trial);
    tidyUp();
    await listen();
  }
  const hangUp = async (): Promise<void> => { http.closeAllConnections(); if (http.listening) await new Promise<void>((resolve) => { http.close(() => resolve()); }); };
  let owner, persistence, world: World, dismissPlanter: () => void = () => {}, travellers = (): number => 0;
  try {
    owner = config.ephemeral ? null : await takeWorld({ url: url!, wait: waits, build: config.builtAt, log, stop: opts.stopWaiting, staleMs: opts.staleMs });
    opts.onOwner?.();
    // Only now: neither may the schema change under a server that is still playing, nor the world be read before it has stored the last of it.
    persistence = owner && await openPersistence({ databaseUrl: url!, owner, autoMigrate: config.autoMigrate, giveUpMs: config.dbDownLimitMs, saveEveryMs: opts.saveEveryMs, flushCountersMs: opts.flushCountersMs, log });
    if (onLand) dismissPlanter = startPlanter(log, () => travellers());
    world = createWorld(zones, opts.seed ?? Date.now(), startedAt, {
      start, dayMs: config.dayMs, store: persistence?.world, snapshot: await persistence?.world.load() ?? null, raids: config.townRaids,
    });
    // Nobody's progress hangs on it: if this does not work, they have to ask each other once more.
    if (persistence) resumeParties(world, await persistence.parties.take().catch((err: unknown) => { log(`parties of the last server not read: ${reason(err)}`); return []; }));
    const land = world.zones.get('continent');
    if (land) travellers = () => land.players.size;
  } catch (err) {
    dismissPlanter();
    await owner?.release();
    await hangUp();
    throw err;
  }
  let closing: Promise<string[]> | undefined;

  if (config.devCommands) openDelves(world.zones);

  const router = createRouter();
  const enter = async (req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> => {
    if (await router.handle(req, res, url)) return;
    if (config.staticDir && await serveStatic(config.staticDir, req, res, url.pathname)) return;
    throw new ApiError('not_found', 'There is nothing here.');
  };

  // Before there is a line for anybody: whoever comes in is asked which room he wants.
  if (proving) {
    const rooms = world.rooms = openRooms(world);
    router.add('GET', '/api/rooms', ({ res }) => sendJson(res, 200, { rooms: rooms.list }));
  }
  const gateway = createGateway(http, world, { ...config, notOurs: opts.neighbour ? `/${opts.neighbour.world}/` : null, persistence, log, lingerMs: opts.lingerMs, friendGraceMs: opts.friendGraceMs, health: () => deskHealth() });
  const { everyDays, openAiKey: key, openAiModel: model, openAiBaseUrl: baseUrl } = config.dm;
  // It works beside the simulation and can only propose: what it wants waits until an administrator approves it.
  const dm = persistence && world.living ? createDungeonMaster({ world: world.living, persistence, providers: [createOpenAiProvider({ key, model, baseUrl }), createMockProvider()], everyDays, log }) : null;
  addApiRoutes(router, {
    persistence, devCommands: config.devCommands, devCharacters: config.devCharacters, frames: config.frameLog !== null, trustProxy: config.trustProxy, rateLimitScale: config.rateLimitScale,
    worlds: opts.neighbour ? [WORLD.id, opts.neighbour.world] : [WORLD.id], arenaUrl: config.arenaUrl,
    newLand: config.newLand, oldBodies: config.oldBodies,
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
    void close(STOPPED).then((unsaved) => opts.onGiveUp?.(unsaved, 'failed'));
  };
  let failedInARow = 0;
  let errorsSinceLog = 0, lastErrorLog = -Infinity, lastFailedTick = -1;
  const loop = createLoop(
    (now) => {
      // Even if a tick fails half way: what the players have by now is what gets saved.
      let failed: unknown = null, from = performance.now();
      const told = timing(), done = (part: string): void => { if (told) { const at = performance.now(); told(part, '', at - from); from = at; } };
      try { tickWorld(world, now, Math.max(0, from - now)); } catch (err) { failed = err; }
      done(WHOLE_WORLD);
      try { gateway.flushTick(); } finally { done('telling the players'); persistence?.saver.afterTick(); done('saving'); }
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
  const slowness = watchSlowness({ world, loop, log });

  const r = (v: number): number => Math.round(v * 1000) / 1000;
  const health = () => {
    const d = loop.duration(), i = loop.interval();
    const db = persistence ? persistence.db.up : null;
    const ok = db !== false && loop.running && performance.now() - loop.lastTickAt < 1000 && (lastFailedTick < 0 || world.tick - lastFailedTick > 100);
    return {
      ok, db, unsaved: persistence?.saver.unsaved ?? 0, tick: world.tick, players: playerCount(world),
      tickMs: { mean: r(d.mean), p95: r(d.p95), p99: r(d.p99), max: r(d.max) },
      interval: { mean: r(i.mean), p95: r(i.p95), p99: r(i.p99), max: r(i.max) },
      uptime: r((performance.now() - startedAt) / 1000),
    };
  };
  const deskHealth = (): DevHealth => {
    const h = health(), m = process.memoryUsage(), mb = (v: number): number => Math.round(v / 1e6);
    return { players: h.players, since: Math.round(h.uptime), step: h.tickMs, says: verdict(slowness.pace(), h.tickMs.mean).split(';')[0]!, heap: mb(m.heapUsed), room: mb(m.heapTotal), whole: mb(m.rss), unsaved: persistence ? h.unsaved : null };
  };
  router.add('GET', '/api/health', ({ res }) => {
    const { interval: { mean, p95 }, ...h } = health(), m = slowness.pace();
    // `machine`: the same small piece of work now and in the best minute (net/machine.ts). When that has grown, a slow step is not the game's doing.
    sendJson(res, h.ok ? 200 : 503, { ...h, interval: { mean, p95 }, machine: { work: r(m.now), best: r(m.best), times: r(m.times), kept: r(m.kept), collector: r(m.collector) } });
  });
  addFrameLog(router, { file: config.frameLog, trustProxy: config.trustProxy, server: () => { const h = health(); return { tick: h.tickMs, online: h.players }; } });
  const council = (question: unknown): CouncilAnswer => { const ask = councilAskSchema.safeParse(question), k = cabinetIn(world.startZone); return !k ? { ok: false, reason: 'Nobody makes war in this world.' } : !ask.success ? { ok: false, reason: ask.error.issues[0]?.message ?? 'That is no question.' } : answered(() => askCouncil(k, ask.data)); };
  /** Asked from another process, where nobody catches anything (main.ts): a mistake in an answer is no reason to end a world. */
  const answered = (ask: () => CouncilAnswer): CouncilAnswer => { try { return ask(); } catch (err) { log(`the game master could not answer: ${reason(err)}`); return { ok: false, reason: 'He cannot answer that. It stands in the server\'s log.' }; } };
  addAdminRoutes(router, {
    council: AT_HOME ? opts.neighbour?.ask ? (q) => opts.neighbour!.ask!(q) : null : (q) => Promise.resolve(council(q)),
    token: usableAdminToken(config, log), persistence, control: createWorldControl({ world, dayMs: config.dayMs, health }), dm,
    trustProxy: config.trustProxy, rateLimitScale: config.rateLimitScale, accepting: () => closing === undefined, log,
  });

  /** `why` is what the players' connections are closed with. In production somebody else will soon answer in our place, unless we give up. */
  const close = (why = waits || config.proving ? RENEWED : STOPPED): Promise<string[]> => closing ??= (async () => {
    clearInterval(watchdog);
    dm?.stop();
    loop.stop();
    slowness.stop();
    dismissPlanter();
    // Everyone leaves first, which hands their final state to the saver; then we wait for it.
    if (why === RENEWED) gateway.broadcast({ t: 'notice', text: RENEWING, kind: 'info' });
    const sockets = gateway.close(why);
    if (world.living) saveAll(world.living);
    const towns = world.zones.get('continent')?.towns;
    if (towns) saveTowns(towns, true);
    const war = world.zones.get('continent')?.war;
    if (war) saveWar(war, true);
    for (const z of world.zones.values()) if (z.front) { leaveFront(z); for (const q of z.faults.splice(0)) log(describeFault(q)); }
    // Beside the saver, and never in its way: a database in trouble has more important things to store.
    await Promise.race([persistence?.parties.keep(partiesNow(world), KEEP_PLACE_MS).catch((err: unknown) => log(`parties not kept: ${reason(err)}`)), new Promise((r) => { setTimeout(r, PARTIES_MS).unref(); })]);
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
      gateway.broadcast({ t: 'notice', text: 'This world continues on another server. You will be back in a moment.', kind: 'error' });
      void close().then((unsaved) => opts.onGiveUp?.(unsaved, owner?.robbed ? 'robbed' : 'replaced'));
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
      void close(STOPPED).then((unsaved) => opts.onGiveUp?.(unsaved, 'failed'));
    } else if (!warned && failing > Math.min(WARN_AFTER_MS, config.dbDownLimitMs / 2)) {
      warned = true;
      gateway.broadcast({ t: 'notice', text: `The server cannot save right now. If that lasts, it will close in about ${Math.ceil((config.dbDownLimitMs - failing) / 1000)} seconds.`, kind: 'error' });
    }
  }, 250);

  owner?.onOutlived(() => {
    log('a newer server has been waiting for a minute; making room for it');
    void close().then((unsaved) => opts.onGiveUp?.(unsaved, 'replaced'));
  });

  inside = enter;
  try {
    if (!waits) await listen();
  } catch (err) {
    await close();
    throw err;
  }
  loop.start();

  return {
    port: (http.address() as AddressInfo).port,
    world,
    stats: () => ({ duration: loop.duration(), interval: loop.interval(), skippedTicks: loop.skipped }),
    close: () => close(), council,
  };
}
