import type { IncomingMessage, Server as HttpServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import type { ClientMsg, ServerMsg } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { despawnPlayer, spawnPlayer, uniqueName, type World } from '../sim/world.ts';
import type { Zone } from '../sim/zone.ts';
import { applyIntent } from './intents.ts';
import { createDelayLine, type DelayLine } from './latency.ts';
import { buildSnapshot, collectEvents, createView, primeView, resetView, type ClientView } from './snapshots.ts';
import { SOCKET_MAX_PAYLOAD, createValidator, type Validator } from './validate.ts';

export interface GatewayOptions {
  devCommands: boolean;
  ephemeral: boolean;
  simLatencyMs: number;
  simJitterMs: number;
  log(line: string): void;
}

export interface Gateway {
  /** Send every joined client its tick: private messages first, then the snapshot. */
  flushTick(): void;
  close(): Promise<void>;
  readonly connections: number;
}

interface Session {
  ws: WebSocket;
  inbound: DelayLine;
  outbound: DelayLine;
  validator: Validator;
  joined: { zone: Zone; player: PlayerEntity; view: ClientView } | null;
  closed: boolean;
  alive: boolean;
  /** Last time we told the client one of its messages was invalid; never more than once a second. */
  scoldedAt: number;
  joinTimer: NodeJS.Timeout;
}

const HEARTBEAT_MS = 10_000;
const JOIN_TIMEOUT_MS = 15_000;
const MAX_CONNECTIONS = 400;
/** Unsent bytes at which a client stops getting snapshots, and at which we give up on it. */
const BACKLOG_SKIP = 64 * 1024;
const BACKLOG_KILL = 2 * 1024 * 1024;
const POLICY_VIOLATION = 1008;
const GOING_AWAY = 1001;

export function createGateway(http: HttpServer, world: World, opts: GatewayOptions): Gateway {
  // Compression costs more latency than these tiny frames could save.
  const wss = new WebSocketServer({ noServer: true, maxPayload: SOCKET_MAX_PAYLOAD, perMessageDeflate: false });
  const sessions = new Set<Session>();

  const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer): void => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== '/ws' || sessions.size >= MAX_CONNECTIONS) {
      socket.end(`HTTP/1.1 ${path === '/ws' ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
      return;
    }
    // Nagle would hold small frames back waiting for more data: up to 40 ms of extra input lag.
    (socket as Socket).setNoDelay(true);
    wss.handleUpgrade(req, socket, head, onConnection);
  };
  http.on('upgrade', onUpgrade);

  const send = (s: Session, msg: ServerMsg): void => {
    if (s.closed) return;
    const text = JSON.stringify(msg);
    s.outbound.push(() => { if (s.ws.readyState === s.ws.OPEN) s.ws.send(text); });
  };

  const leave = (s: Session): void => {
    if (!s.joined) return;
    const { zone, player } = s.joined;
    s.joined = null;
    despawnPlayer(zone, player);
    opts.log(`${player.name} left`);
  };

  const kick = (s: Session, code: string, message: string): void => {
    if (s.closed) return;
    send(s, { t: 'error', code, message });
    s.closed = true;
    leave(s);
    opts.log(`disconnecting a client: ${code} (${message})`);
    // Through the delay line, so the reason arrives before the close.
    s.outbound.push(() => {
      s.ws.close(POLICY_VIOLATION, code);
      // A hostile client can ignore the close handshake; do not wait for its cooperation.
      setTimeout(() => s.ws.terminate(), 1000).unref();
    });
  };

  const join = (s: Session, msg: Extract<ClientMsg, { t: 'join' }>): void => {
    if (s.joined) return send(s, { t: 'error', code: 'already_joined', message: 'You are already in the world.' });
    clearTimeout(s.joinTimer);
    const zone = world.startZone;
    const player = spawnPlayer(zone, uniqueName(world, msg.name ?? 'Wanderer'), msg.classId ?? 'warrior');
    const view = createView();
    primeView(view, player);
    s.joined = { zone, player, view };
    send(s, {
      t: 'welcome', id: player.id, zone: zone.def.id, time: performance.now(), tick: zone.tick,
      self: player.self, you: player.wire, inv: player.inv, dev: opts.devCommands, ephemeral: opts.ephemeral,
    });
    opts.log(`${player.name} joined as ${player.classId}`);
  };

  const onFrame = (s: Session, data: Buffer, isBinary: boolean): void => {
    if (s.closed) return;
    const now = performance.now();
    const verdict = s.validator.check(data, isBinary, now);
    if (!verdict.ok) {
      if (verdict.kick) return kick(s, 'kicked', 'Too many invalid messages.');
      if (now - s.scoldedAt > 1000) {
        s.scoldedAt = now;
        send(s, { t: 'error', code: verdict.code === 'rate' ? 'rate_limited' : 'invalid_message', message: verdict.detail });
      }
      return;
    }
    const msg = verdict.msg;
    if (msg.t === 'ping') return send(s, { t: 'pong', c: msg.c, s: performance.now() });
    if (msg.t === 'join') return join(s, msg);
    // Intents before joining are a harmless race (keys held during login), so they are dropped quietly.
    if (!s.joined) return;
    applyIntent({ zone: s.joined.zone, player: s.joined.player, now, devCommands: opts.devCommands, broadcastChat }, msg);
  };

  const broadcastChat = (from: string, text: string): void => {
    for (const s of sessions) if (s.joined) send(s, { t: 'chat', from, text, ch: 'say' });
  };

  const onConnection = (ws: WebSocket): void => {
    const half = opts.simLatencyMs / 2;
    const s: Session = {
      ws, inbound: createDelayLine(half, opts.simJitterMs), outbound: createDelayLine(half, opts.simJitterMs),
      validator: createValidator(performance.now()), joined: null, closed: false, alive: true, scoldedAt: -Infinity,
      joinTimer: setTimeout(() => kick(s, 'join_timeout', 'No join message received.'), JOIN_TIMEOUT_MS),
    };
    sessions.add(s);
    ws.on('message', (data, isBinary) => s.inbound.push(() => onFrame(s, data as Buffer, isBinary)));
    ws.on('pong', () => { s.alive = true; });
    // Protocol errors (oversized frame, bad UTF-8) also end in 'close', which does the cleanup.
    ws.on('error', () => {});
    ws.on('close', () => {
      s.closed = true;
      clearTimeout(s.joinTimer);
      s.inbound.clear();
      s.outbound.clear();
      leave(s);
      sessions.delete(s);
    });
  };

  // Finds connections that died without a close (sleeping laptop, dropped wifi).
  const heartbeat = setInterval(() => {
    for (const s of sessions) {
      if (!s.alive) { s.ws.terminate(); continue; }
      s.alive = false;
      s.ws.ping();
    }
  }, HEARTBEAT_MS);

  return {
    flushTick() {
      for (const s of sessions) {
        if (!s.joined || s.closed) continue;
        const { zone, player, view } = s.joined;
        collectEvents(view, zone, player);
        for (const msg of player.outbox) send(s, msg);
        player.outbox.length = 0;
        if (player.viewReset) { resetView(view); player.viewReset = false; }

        const backlog = s.ws.bufferedAmount;
        if (backlog > BACKLOG_KILL) { s.ws.terminate(); continue; }
        // Deltas are relative to what was sent, so skipping is safe: the next one just covers more.
        if (backlog > BACKLOG_SKIP) continue;
        send(s, buildSnapshot(view, zone, player));
      }
      for (const zone of world.zones.values()) zone.events.length = 0;
    },
    async close() {
      clearInterval(heartbeat);
      http.off('upgrade', onUpgrade);
      for (const s of sessions) {
        s.ws.close(GOING_AWAY, 'server shutting down');
        setTimeout(() => s.ws.terminate(), 250).unref();
      }
      await new Promise<void>((resolve) => { wss.close(() => resolve()); });
    },
    get connections() { return sessions.size; },
  };
}
