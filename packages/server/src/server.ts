import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { performance } from 'node:perf_hooks';
import { SANDBOX, type ZoneDef } from '@frontier/shared';
import { assertRunnable, type ServerConfig } from './config.ts';
import { createRouter, sendJson } from './http/router.ts';
import { serveStatic } from './http/static.ts';
import { createGateway } from './net/gateway.ts';
import { createLoop, type LoopStats } from './sim/loop.ts';
import { createWorld, playerCount, tickWorld, type World } from './sim/world.ts';

export interface StartOptions extends Partial<ServerConfig> {
  /** Defaults to the sandbox. Tests pass their own layouts. */
  zones?: readonly ZoneDef[];
  /** Fixes all simulation randomness. */
  seed?: number;
  log?: (line: string) => void;
}

export interface RunningServer {
  port: number;
  world: World;
  stats(): { duration: LoopStats; interval: LoopStats; skippedTicks: number };
  close(): Promise<void>;
}

const ERROR_LOG_EVERY_MS = 5000;

/** Boot a complete server in this process. Rejects instead of starting in a state we do not support. */
export async function startServer(opts: StartOptions = {}): Promise<RunningServer> {
  const production = opts.production ?? process.env.NODE_ENV === 'production';
  const config: ServerConfig = {
    port: opts.port ?? 0, host: opts.host ?? '127.0.0.1', production,
    ephemeral: opts.ephemeral ?? false, devCommands: opts.devCommands ?? !production,
    simLatencyMs: opts.simLatencyMs ?? 0, simJitterMs: opts.simJitterMs ?? 0, staticDir: opts.staticDir ?? null,
  };
  assertRunnable(config);
  const log = opts.log ?? ((line: string) => console.log(`[server] ${line}`));
  const startedAt = performance.now();
  const world = createWorld(opts.zones ?? [SANDBOX], opts.seed ?? Date.now(), startedAt);

  const router = createRouter();
  const http = createServer((req, res) => {
    void handleHttp(req, res).catch((err: unknown) => {
      log(`http error on ${req.method} ${req.url}: ${String(err)}`);
      if (res.headersSent) res.destroy(); else sendJson(res, 500, { error: 'internal' });
    });
  });
  const handleHttp = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    // Prefixing (not resolving against a base) keeps "//evil" a path instead of turning it into a host.
    const url = req.url?.startsWith('/') ? URL.parse(`http://localhost${req.url}`) : null;
    if (!url) return sendJson(res, 400, { error: 'bad_request' });
    if (await router.handle(req, res, url)) return;
    if (config.staticDir && await serveStatic(config.staticDir, req, res, url.pathname)) return;
    sendJson(res, 404, { error: 'not_found' });
  };

  const gateway = createGateway(http, world, { ...config, log });

  let errorsSinceLog = 0, lastErrorLog = -Infinity, lastFailedTick = -1;
  const loop = createLoop(
    (now) => { tickWorld(world, now); gateway.flushTick(); },
    (err) => {
      lastFailedTick = world.tick;
      errorsSinceLog++;
      // A fault that repeats every tick must not bury the log.
      if (performance.now() - lastErrorLog < ERROR_LOG_EVERY_MS) return;
      log(`tick ${world.tick} failed (${errorsSinceLog}x): ${err instanceof Error ? err.stack : String(err)}`);
      lastErrorLog = performance.now();
      errorsSinceLog = 0;
    },
  );

  const r = (v: number): number => Math.round(v * 1000) / 1000;
  router.add('GET', '/api/health', ({ res }) => {
    const d = loop.duration(), i = loop.interval();
    const ok = loop.running && performance.now() - loop.lastTickAt < 1000 && (lastFailedTick < 0 || world.tick - lastFailedTick > 100);
    sendJson(res, ok ? 200 : 503, {
      ok, tick: world.tick, players: playerCount(world),
      tickMs: { mean: r(d.mean), p95: r(d.p95), max: r(d.max) },
      interval: { mean: r(i.mean), p95: r(i.p95) },
      uptime: r((performance.now() - startedAt) / 1000),
    });
  });

  await new Promise<void>((resolve, reject) => {
    http.once('error', reject);
    http.listen(config.port, config.host, () => { http.off('error', reject); resolve(); });
  });
  loop.start();

  let closing: Promise<void> | undefined;
  return {
    port: (http.address() as AddressInfo).port,
    world,
    stats: () => ({ duration: loop.duration(), interval: loop.interval(), skippedTicks: loop.skipped }),
    close: () => closing ??= (async () => {
      loop.stop();
      await gateway.close();
      http.closeAllConnections();
      await new Promise<void>((resolve) => { http.close(() => resolve()); });
    })(),
  };
}
