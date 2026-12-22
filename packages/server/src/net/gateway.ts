import type { IncomingMessage, Server as HttpServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import type { ClientMsg, ServerMsg } from '@frontier/shared';
import { DatabaseUnavailable } from '../db/database.ts';
import type { Persistence } from '../db/persistence.ts';
import { UNAVAILABLE } from '../http/errors.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { reclaimPlayer } from '../sim/reclaim.ts';
import { despawnPlayer, spawnCharacter, spawnPlayer, uniqueName, zoneOf, type World } from '../sim/world.ts';
import type { Zone } from '../sim/zone.ts';
import { wholeWorld } from '../world/living.ts';
import { siegesFor, wholeWar } from '../world/siegeWire.ts';
import { forgetTold } from '../world/questLog.ts';
import { applyIntent } from './intents.ts';
import { createDelayLine, type DelayLine } from './latency.ts';
import { buildSnapshot, collectEvents, createView, primeView, resetView, type ClientView } from './snapshots.ts';
import { SOCKET_MAX_PAYLOAD, createValidator, type Validator } from './validate.ts';

export interface GatewayOptions {
  devCommands: boolean;
  /** Null in the sandbox: players join with a name and a class, and leave nothing behind. */
  persistence: Persistence | null;
  simLatencyMs: number;
  simJitterMs: number;
  log(line: string): void;
}

export interface Gateway {
  /** Send every joined client its tick: private messages first, then the snapshot. */
  flushTick(): void;
  /** Say something to everyone in the world. */
  broadcast(msg: ServerMsg): void;
  /** Take a character, or everyone who joined with a login, out of the world. */
  evict(who: { characterId: string } | { session: string }, code: string, message: string): void;
  /** Everyone leaves the world before this returns; the promise is about their sockets. */
  close(): Promise<void>;
  readonly connections: number;
}

interface Session {
  ws: WebSocket;
  inbound: DelayLine;
  outbound: DelayLine;
  validator: Validator;
  joined: { player: PlayerEntity; view: ClientView } | null;
  /** Login this connection joined with, and whether it is still being let in. */
  login: string | null;
  joining: boolean;
  closed: boolean;
  /** Last answer to one of our pings, and the smoothed round trip they measure. */
  lastPongAt: number;
  rttMs: number;
  /** Last time we told the client one of its messages was invalid; never more than once a second. */
  scoldedAt: number;
  joinTimer: NodeJS.Timeout;
}

/** Doubles as the latency probe, so it runs often. */
const PING_EVERY_MS = 1000;
const DEAD_AFTER_MS = 20_000;
/** Weight of a new RTT sample. */
const RTT_BLEND = 0.25;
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
  /** Who is playing which character. At most one connection each. */
  const online = new Map<string, Session>();
  const { persistence } = opts;
  let closing = false;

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
    const { player } = s.joined;
    s.joined = null;
    if (player.characterId !== null) online.delete(player.characterId);
    persistence?.saver.detach(player);
    despawnPlayer(zoneOf(world, player), player);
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

  const enter = (s: Session, zone: Zone, player: PlayerEntity, how: string): void => {
    const view = createView();
    primeView(view, player);
    player.oneWayMs = s.rttMs / 2;
    s.joined = { player, view };
    if (player.characterId !== null) online.set(player.characterId, s);
    // First the map: the client builds the zone from it when `welcome` arrives.
    if (world.living) { send(s, wholeWorld(world.living)); send(s, wholeWar(world.living, player)); }
    forgetTold(player);
    send(s, {
      t: 'welcome', id: player.id, zone: zone.def.id, time: performance.now(), tick: zone.tick,
      self: player.self, you: player.wire, inv: player.inv, dev: opts.devCommands, ephemeral: persistence === null,
    });
    opts.log(`${player.name} ${how} as ${player.classId}`);
  };

  const join = (s: Session, msg: Extract<ClientMsg, { t: 'join' }>): void => {
    if (s.joined || s.joining) return send(s, { t: 'error', code: 'already_joined', message: 'You are already in the world.' });
    clearTimeout(s.joinTimer);
    if (persistence) {
      s.joining = true;
      void joinSaved(s, persistence, msg.token, msg.characterId).catch((err: unknown) => {
        // Not knowing is never a reason to let someone in.
        if (!(err instanceof DatabaseUnavailable)) opts.log(`join failed: ${err instanceof Error ? err.stack : String(err)}`);
        kick(s, 'unavailable', UNAVAILABLE);
      }).finally(() => { s.joining = false; });
      return;
    }
    const zone = world.startZone;
    enter(s, zone, spawnPlayer(zone, uniqueName(world, msg.name ?? 'Wanderer'), msg.classId ?? 'warrior'), 'joined');
  };

  const joinSaved = async (s: Session, p: Persistence, token: string | undefined, id: string | undefined): Promise<void> => {
    if (closing || !p.db.up) return kick(s, 'unavailable', UNAVAILABLE);
    const who = await p.accounts.authenticate(token);
    if (!who) return kick(s, 'unauthorized', 'Please log in again.');
    // From here on, logging out also ends this connection, even one that is still waiting to get in.
    s.login = who.session;
    // Ownership first: nobody gets to disturb a character that is not theirs.
    if (!id || !(await p.characters.find(who.accountId, id))) return kick(s, 'not_found', 'That character does not exist.');
    await p.exclusive(id, async () => {
      const before = online.get(id);
      if (before?.joined) {
        if (s.closed || closing) return;
        // Same character, new connection: a second window, or a reconnect before we noticed that the
        // old line is dead. The character stays in the world and only changes hands.
        const { player } = before.joined, zone = zoneOf(world, player);
        before.joined = null;
        kick(before, 'replaced', 'This character was opened somewhere else.');
        reclaimPlayer(zone, player);
        player.saveNow = true;
        return enter(s, zone, player, 'came back');
      }
      // Its last visit may still be on its way to the database.
      await p.saver.settled(id);
      const saved = await p.characters.open(who.accountId, id);
      if (!saved) return kick(s, 'not_found', 'That character does not exist.');
      if (s.closed) return;
      if (closing) return kick(s, 'unavailable', UNAVAILABLE);
      const { zone, player } = spawnCharacter(world, saved);
      p.saver.attach(player, saved);
      enter(s, zone, player, 'joined');
    });
  };

  const evict: Gateway['evict'] = (who, code, message) => {
    for (const s of sessions) if ('session' in who ? s.login === who.session : s.joined?.player.characterId === who.characterId) kick(s, code, message);
  };
  if (persistence) {
    persistence.saver.onLost = (characterId, why) => evict({ characterId },
      why === 'superseded' ? 'replaced' : 'unavailable',
      why === 'superseded' ? 'This character was opened somewhere else.' : 'Your character could not be saved. Log in again to continue from the last save.');
  }

  const onFrame = (s: Session, data: Buffer, isBinary: boolean): void => {
    if (s.closed) return;
    const now = performance.now();
    const verdict = s.validator.check(data, isBinary, now);
    if (!verdict.ok) {
      if (verdict.kick) return kick(s, 'kicked', 'Too many invalid messages.');
      // Surplus key presses are dropped without a word: a message for each would be the spam.
      if (verdict.code !== 'rate' && now - s.scoldedAt > 1000) {
        s.scoldedAt = now;
        send(s, { t: 'error', code: 'invalid_message', message: verdict.detail });
      }
      return;
    }
    const msg = verdict.msg;
    if (msg.t === 'ping') return send(s, { t: 'pong', c: msg.c, s: performance.now() });
    if (msg.t === 'join') return join(s, msg);
    // Intents before joining are a harmless race (keys held during login), so they are dropped quietly.
    if (!s.joined) return;
    applyIntent({ world, player: s.joined.player, now, devCommands: opts.devCommands, broadcastChat }, msg);
  };

  const broadcastChat = (from: string, text: string): void => {
    for (const s of sessions) if (s.joined) send(s, { t: 'chat', from, text, ch: 'say' });
  };

  const onConnection = (ws: WebSocket): void => {
    const half = opts.simLatencyMs / 2;
    const s: Session = {
      ws, inbound: createDelayLine(half, opts.simJitterMs), outbound: createDelayLine(half, opts.simJitterMs),
      validator: createValidator(performance.now()), joined: null, login: null, joining: false, closed: false, lastPongAt: performance.now(), rttMs: 0, scoldedAt: -Infinity,
      joinTimer: setTimeout(() => kick(s, 'join_timeout', 'No join message received.'), JOIN_TIMEOUT_MS),
    };
    sessions.add(s);
    ws.on('message', (data, isBinary) => s.inbound.push(() => onFrame(s, data as Buffer, isBinary)));
    ws.on('pong', (data) => s.inbound.push(() => onPong(s, data)));
    probe(s);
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

  /**
   * Browsers answer ws pings on their own, below any page script. The payload is our clock, so the
   * trip is measured without asking the client for a number. Probes share the delay lines with
   * real traffic, which keeps SIM_LATENCY_MS honest.
   */
  const probe = (s: Session): void => {
    const sentAt = Buffer.allocUnsafe(8);
    sentAt.writeDoubleBE(performance.now());
    s.outbound.push(() => { if (s.ws.readyState === s.ws.OPEN) s.ws.ping(sentAt); });
  };
  const onPong = (s: Session, data: Buffer): void => {
    const now = performance.now();
    s.lastPongAt = now;
    if (data.length !== 8) return;
    const rtt = now - data.readDoubleBE();
    // Unsolicited or doctored pongs: ignore anything that is not a plausible trip.
    if (!(rtt >= 0 && rtt < 5000)) return;
    s.rttMs = s.rttMs === 0 ? rtt : s.rttMs + (rtt - s.rttMs) * RTT_BLEND;
    if (s.joined) s.joined.player.oneWayMs = s.rttMs / 2;
  };

  const heartbeat = setInterval(() => {
    const now = performance.now();
    for (const s of sessions) {
      // Died without a close: sleeping laptop, dropped wifi.
      if (now - s.lastPongAt > DEAD_AFTER_MS) s.ws.terminate(); else probe(s);
    }
  }, PING_EVERY_MS);

  return {
    flushTick() {
      const news = world.living?.announcements.splice(0) ?? [], war = world.living?.war.fresh === true;
      for (const s of sessions) {
        if (!s.joined || s.closed) continue;
        const { player, view } = s.joined, zone = zoneOf(world, player);
        // Before the snapshot, so new walls are up on both sides when positions arrive.
        for (const msg of news) send(s, msg);
        if (war) send(s, siegesFor(world.living!, player));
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
      if (world.living) world.living.war.fresh = false;
      for (const zone of world.zones.values()) zone.events.length = 0;
    },
    broadcast(msg) { for (const s of sessions) if (s.joined) send(s, msg); },
    evict,
    async close() {
      closing = true;
      clearInterval(heartbeat);
      http.off('upgrade', onUpgrade);
      for (const s of sessions) {
        // Now, not when the socket gets around to it: this is what hands the final state to the saver.
        leave(s);
        s.ws.close(GOING_AWAY, 'server shutting down');
        setTimeout(() => s.ws.terminate(), 250).unref();
      }
      await new Promise<void>((resolve) => { wss.close(() => resolve()); });
    },
    get connections() { return sessions.size; },
  };
}
