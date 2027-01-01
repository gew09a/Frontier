import type { IncomingMessage, Server as HttpServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import type { ClientMsg, DevHealth, ServerMsg } from '@frontier/shared';
import { DatabaseUnavailable } from '../db/database.ts';
import type { Persistence } from '../db/persistence.ts';
import { UNAVAILABLE } from '../http/errors.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { describeFault, type Fault } from '../sim/faults.ts';
import { abandonPlayer, hasUnfinished, reclaimPlayer } from '../sim/reclaim.ts';
import { despawnPlayer, lastWords, makeReady, partWith, spawnCharacter, spawnPlayer, uniqueName, zoneOf, type World } from '../sim/world.ts';
import { forgetParty, isMuted } from '../world/party/parties.ts';
import type { Zone } from '../sim/zone.ts';
import { wholeWorld } from '../world/living.ts';
import { siegesFor, wholeWar } from '../world/siegeWire.ts';
import { forgetTold } from '../world/questLog.ts';
import { tellCrafts } from '../world/crafts/state.ts';
import { tellFinds } from '../world/finds/log.ts';
import { forgetTales } from '../world/vale/tales.ts';
import { wallClock } from '../world/vale/night.ts';
import { tellPieces } from '../world/vale/pieces.ts';
import { tellScenes } from '../world/realm/scenes.ts';
import { forgetTowns } from '../world/settlements/run.ts';
import { forgetWar } from '../world/war/run.ts';
import { createDesk, eyesOf, type Seat } from '../dev/desk.ts';
import { ownsOneOf, type DevRights } from '../dev/own.ts';
import { skyHeld, skyMsg } from '../dev/sky.ts';
import { createBarter } from './barter.ts';
import { createFriends } from './friends.ts';
import { applyIntent } from './intents.ts';
import { createDelayLine, type DelayLine } from './latency.ts';
import { buildSnapshot, collectEvents, createView, primeView, resetView, type ClientView } from './snapshots.ts';
import { createRateLimiter } from './rateLimit.ts';
import { SOCKET_MAX_PAYLOAD, clientAddress, createValidator, type Validator } from './validate.ts';

export interface GatewayOptions {
  /** Sockets under this address are for the world next door (http/neighbour.ts). */
  notOurs?: string | null;
  devCommands: boolean;
  /** See dev/own.ts. */
  devCharacters: readonly string[];
  /** Null in the sandbox: players join with a name and a class, and leave nothing behind. */
  persistence: Persistence | null;
  simLatencyMs: number;
  simJitterMs: number;
  rateLimitScale: number;
  trustProxy: boolean;
  maxSocketsPerAddress: number;
  /** Defaults to LINGER_MS. */
  lingerMs?: number;
  /** See FriendsOptions. */
  friendGraceMs?: number;
  /** How the server is doing, for the one who runs the game. */
  health?: () => DevHealth;
  log(line: string): void;
}

export interface Gateway {
  /** Send every joined client its tick: private messages first, then the snapshot. */
  flushTick(): void;
  /** Say something to everyone in the world. */
  broadcast(msg: ServerMsg): void;
  /** Take a character, or everyone who joined with a login, out of the world. */
  evict(who: { characterId: string } | { session: string }, code: string, message: string): void;
  /** Everyone leaves the world before this returns; the promise is about their sockets. `why` is the reason their connections are closed with. */
  close(why: string): Promise<void>;
  readonly connections: number;
}

interface Session {
  ws: WebSocket;
  /** The connection below it, for sending everything a tick has to say in one go. */
  raw: Socket;
  /** Who to count it against. */
  address: string;
  inbound: DelayLine;
  outbound: DelayLine;
  validator: Validator;
  joined: { player: PlayerEntity; view: ClientView; since: number } | null;
  /** Login this connection joined with, and whether it is still being let in. */
  login: string | null;
  account: string | null;
  /** Which dev commands this one may give. */
  dev: DevRights;
  /** Seconds since this character was last in the world, by the database. */
  away: number | null;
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
const JOIN_TIMEOUT_MS = 5000;
/** A character that leaves in the middle of something stays this long. Longer than any cooldown. */
const LINGER_MS = 15_000;
/** Part of an address's connections that may be waiting to say who they are. */
const WAITING_SHARE = 0.4, WAITING_MIN = 3;
/** Coming back is cheap for a player and costs the server a trip to the database: often enough for the worst train ride. */
const JOINS = { perMinute: 20, burst: 6 };
const FAULT_LOG_EVERY_MS = 5000, FAULT_LOGS = 10;
const MAX_CONNECTIONS = 400;
/** So many letters to the developer are fetched at most. */
const LETTERS = 60;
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
  const friends = createFriends({ world, rows: persistence?.friends ?? null, log: opts.log, scale: opts.rateLimitScale, graceMs: opts.friendGraceMs });
  const barter = createBarter({ world, saver: persistence?.saver ?? null, log: opts.log, scale: opts.rateLimitScale });

  const seats = function* (): Generator<Seat> { for (const s of sessions) if (s.joined && !s.closed) yield { player: s.joined.player, account: s.account, owner: s.dev === 'own', since: s.joined.since, rttMs: s.rttMs }; };
  const desk = createDesk({
    world, seats, log: opts.log, health: () => opts.health?.() ?? null, toAll: (msg) => { for (const s of sessions) if (s.joined) send(s, msg); },
    letters: persistence && (async (since) => (await persistence.feedback.list({ limit: LETTERS })).filter((f) => new Date(f.at) >= since).map((f) => ({ at: f.at, kind: f.kind, name: f.name, level: f.level, where: f.where, text: f.text }))),
    roll: persistence?.roll ?? null,
    kick: (p) => { for (const s of sessions) if (s.joined?.player === p) kick(s, 'sent_out', 'You have been sent out of the world for now. You can come back in.'); },
  });

  /** Characters whose connection is gone, but who are still in the world. */
  const lingering = new Map<string, { player: PlayerEntity; until: number }>();
  const lingerMs = opts.lingerMs ?? LINGER_MS, joins = createRateLimiter(JOINS, opts.rateLimitScale);

  /** Why this address gets no further connection, or null. */
  const refusal = (path: string | undefined, address: string): string | null => {
    if (path !== '/ws') return '404 Not Found';
    if (sessions.size >= MAX_CONNECTIONS) return '503 Service Unavailable';
    let all = 0, waiting = 0;
    for (const s of sessions) if (s.address === address) { all++; if (!s.joined) waiting++; }
    const max = opts.maxSocketsPerAddress;
    return all >= max || waiting >= Math.max(WAITING_MIN, Math.ceil(max * WAITING_SHARE)) ? '429 Too Many Requests' : null;
  };

  const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer): void => {
    if (opts.notOurs && req.url?.startsWith(opts.notOurs)) return;
    // Node takes its own handler off when it hands the socket over. Without one, a reset at the wrong moment would end the process.
    socket.on('error', () => socket.destroy());
    const address = clientAddress(req, opts.trustProxy), no = refusal((req.url ?? '').split('?')[0], address);
    if (no) { socket.end(`HTTP/1.1 ${no}\r\nConnection: close\r\n\r\n`); return; }
    // Nagle would hold small frames back waiting for more data: up to 40 ms of extra input lag.
    (socket as Socket).setNoDelay(true);
    wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, socket as Socket, address));
  };
  http.on('upgrade', onUpgrade);

  const send = (s: Session, msg: ServerMsg): void => { if (!s.closed) sendText(s, JSON.stringify(msg)); };
  const sendText = (s: Session, text: string): void => {
    s.outbound.push(() => { if (s.ws.readyState === s.ws.OPEN) s.ws.send(text); });
  };

  /**
   * The connection is over. Whoever has something unfinished stays in the world for a while, and
   * with them their place in the saver: until they are really gone there is one owner, and it is
   * this one. `now`: they must go at once, whatever they were doing.
   */
  const leave = (s: Session, now = false): void => {
    if (!s.joined) return;
    const { player } = s.joined, { characterId: id } = player, zone = zoneOf(world, player);
    s.joined = null;
    friends.leave(player);
    barter.leave(player);
    desk.leave(player);
    if (id !== null) online.delete(id);
    if (now || closing || id === null || !hasUnfinished(zone, player)) return depart(player);
    abandonPlayer(zone, player);
    lingering.set(id, { player, until: performance.now() + lingerMs });
    opts.log(`${player.name} lost the connection in the middle of something`);
  };

  /** Out of the world, and handed over to the database for the last time. */
  const depart = (player: PlayerEntity): void => {
    if (player.characterId !== null) lingering.delete(player.characterId);
    const zone = zoneOf(world, player);
    // Someone with damaged data may not even be storable. They leave all the same. What he has fought in is worn before it is written down for the last time (second world).
    try { lastWords(world, player); persistence?.saver.detach(player); } catch (err) { opts.log(`the last state of ${player.name} could not be saved: ${err instanceof Error ? err.stack : String(err)}`); }
    zone.proving?.leave(player);
    partWith(world, player);
    despawnPlayer(zone, player);
    zone.broken.delete(player.id);
    opts.log(`${player.name} left`);
  };

  const kick = (s: Session, code: string, message: string, now = false): void => {
    if (s.closed) return;
    send(s, { t: 'error', code, message });
    s.closed = true;
    leave(s, now);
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
    s.joined = { player, view, since: performance.now() };
    if (player.characterId !== null) online.set(player.characterId, s);
    // First the map: the client builds the zone from it when `welcome` arrives.
    if (world.living) { send(s, wholeWorld(world.living)); send(s, wholeWar(world.living, player)); }
    forgetTold(player);
    forgetTales(player);
    forgetParty(player);
    barter.leave(player);
    zone.dungeon?.forget(player);
    forgetTowns(player);
    forgetWar(player);
    send(s, {
      t: 'welcome', id: player.id, zone: zone.def.id, time: performance.now(), wall: wallClock.now(), tick: zone.tick,
      self: player.self, you: player.wire, inv: player.inv, ...(s.dev === 'none' ? {} : { dev: true as const }), ephemeral: persistence === null,
    });
    if (skyHeld()) send(s, skyMsg());
    if (s.dev === 'own') desk.enter(player);
    if (player.ways.length > 0) send(s, { t: 'ways', known: [...player.ways] });
    if (Object.keys(player.finds).length > 0) send(s, tellFinds(player));
    send(s, tellCrafts(player));
    if (player.seen.length > 0) send(s, { t: 'places', seen: [...player.seen] });
    tellPieces(zone, player);
    tellScenes(zone, player);
    friends.enter(player, s.account, s.away);
    opts.log(`${player.name} ${how} as ${player.classId}`);
  };

  // On the Proving Ground a class is changed by becoming somebody new: the line goes over to him, and the client begins as if it had just come in.
  world.onBecame = (old, now) => {
    for (const s of sessions) if (s.joined?.player === old) { friends.leave(old); desk.leave(old); enter(s, zoneOf(world, now), now, 'goes on'); }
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
    const room = world.rooms?.open(msg.room ?? null);
    if (room && !room.ok) return kick(s, 'no_room', room.why);
    const zone = room?.ground ?? world.startZone;
    const player = spawnPlayer(zone, uniqueName(world, msg.name ?? 'Wanderer'), msg.classId ?? 'warrior');
    zone.proving?.enter(player);
    enter(s, zone, player, 'joined');
  };

  const joinSaved = async (s: Session, p: Persistence, token: string | undefined, id: string | undefined): Promise<void> => {
    if (closing || !p.db.up) return kick(s, 'unavailable', UNAVAILABLE);
    const who = await p.accounts.authenticate(token);
    if (!who) return kick(s, 'unauthorized', 'Please log in again.');
    // From here on, logging out also ends this connection, even one that is still waiting to get in.
    s.login = who.session;
    // Ownership first: nobody gets to disturb a character that is not theirs.
    const own = id ? await p.characters.find(who.accountId, id) : null;
    if (!id || !own) return kick(s, 'not_found', 'That character does not exist.');
    s.account = who.accountId;
    if (opts.devCharacters.length > 0 && ownsOneOf(opts.devCharacters, await p.characters.known(who.accountId))) s.dev = 'own';
    s.away = own.away;
    // Only now, or a stranger could use up somebody else's tries.
    const wait = joins.take(id);
    if (wait > 0) return kick(s, 'unavailable', `This character has come and gone too often. Try again in ${wait} seconds.`);
    await p.exclusive(id, async () => {
      const waiting = lingering.get(id);
      if (waiting) {
        if (s.closed || closing) return;
        lingering.delete(id);
        reclaimPlayer(zoneOf(world, waiting.player), waiting.player);
        waiting.player.saveNow = true;
        return enter(s, zoneOf(world, waiting.player), waiting.player, 'came back');
      }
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
      await makeReady(world, saved.state.zone, saved.state.at);
      if (s.closed) return;
      if (closing) return kick(s, 'unavailable', UNAVAILABLE);
      const { zone, player } = spawnCharacter(world, saved);
      p.saver.attach(player, saved);
      enter(s, zone, player, 'joined');
    });
  };

  const evict: Gateway['evict'] = (who, code, message) => {
    for (const s of sessions) if ('session' in who ? s.login === who.session : s.joined?.player.characterId === who.characterId) kick(s, code, message, 'characterId' in who);
    const absent = 'characterId' in who ? lingering.get(who.characterId) : undefined;
    if (absent) depart(absent.player);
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
    try { applyIntent({ world, player: s.joined.player, now, dev: s.dev, desk, log: opts.log, broadcastChat, friends, barter }, msg); } catch (err) { putOut(s, `handling ${msg.t}`, err); }
  };

  let faultLogs = 0, faultsSince = 0;
  const logFault = (f: Fault): void => {
    const now = performance.now();
    if (now - faultsSince > FAULT_LOG_EVERY_MS) { faultsSince = now; faultLogs = 0; }
    if (++faultLogs <= FAULT_LOGS) opts.log(describeFault(f));
    else if (faultLogs === FAULT_LOGS + 1) opts.log('more of this; not writing it all down');
  };
  /** Something about this player makes the server stumble. They go, everybody else stays. */
  const putOut = (s: Session, what: string, err: unknown): void => {
    const player = s.joined?.player ?? null;
    logFault({ what, e: player, err });
    kick(s, 'internal', 'Something is wrong with this character, and it had to leave the world. The error has been written down.', true);
  };
  const clearFaults = (): void => {
    for (const zone of world.zones.values()) {
      for (const f of zone.faults.splice(0)) logFault(f);
      if (zone.broken.size === 0) continue;
      for (const s of sessions) if (s.joined && zone.broken.has(s.joined.player.id)) kick(s, 'internal', 'Something is wrong with this character, and it had to leave the world. The error has been written down.', true);
      for (const { player } of [...lingering.values()]) if (zone.broken.has(player.id)) depart(player);
      zone.broken.clear();
    }
  };

  /** In one room of the Proving Ground nobody wants to hear what is said in the others. */
  const inEarshot = (a: PlayerEntity, b: PlayerEntity): boolean => !world.rooms || a.zoneKey === b.zoneKey;
  /** To everybody but those who have blocked him. He hears his own words as ever, and is not told. */
  const broadcastChat = (from: PlayerEntity, text: string): void => {
    for (const s of sessions) if (s.joined && !isMuted(world, from, s.joined.player) && inEarshot(from, s.joined.player)) send(s, { t: 'chat', from: from.name, text, ch: 'say' });
  };

  const onConnection = (ws: WebSocket, raw: Socket, address: string): void => {
    const half = opts.simLatencyMs / 2;
    const s: Session = {
      ws, raw, address, inbound: createDelayLine(half, opts.simJitterMs), outbound: createDelayLine(half, opts.simJitterMs),
      validator: createValidator(performance.now()), joined: null, login: null, account: null, dev: opts.devCommands ? 'all' : 'none', away: null, joining: false, closed: false, lastPongAt: performance.now(), rttMs: 0, scoldedAt: -Infinity,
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

  const flushSession = (s: Session, { player, view }: NonNullable<Session['joined']>, news: readonly string[], war: boolean): void => {
    const eye = eyesOf(player), zone = zoneOf(world, eye);
    // Before the snapshot, so new walls are up on both sides when positions arrive.
    for (const text of news) sendText(s, text);
    if (war) send(s, siegesFor(world.living!, player));
    collectEvents(view, zone, player, eye);
    for (const msg of player.outbox) send(s, msg);
    player.outbox.length = 0;
    if (player.viewReset) { resetView(view); player.viewReset = false; }

    const backlog = s.ws.bufferedAmount;
    if (backlog > BACKLOG_KILL) { s.ws.terminate(); return; }
    // Skipping is safe: whoever has missed a tick gets everything in view whole with the next one.
    if (backlog <= BACKLOG_SKIP) sendText(s, buildSnapshot(view, zone, player, eye));
  };

  return {
    flushTick() {
      clearFaults();
      friends.tend();
      barter.tend();
      desk.tend();
      const at = performance.now();
      for (const { player, until } of [...lingering.values()]) {
        player.outbox.length = 0;
        if (at >= until || !hasUnfinished(zoneOf(world, player), player)) depart(player);
      }
      const news = (world.living?.announcements.splice(0) ?? []).map((m) => JSON.stringify(m)), war = world.living?.war.fresh === true;
      for (const s of sessions) {
        if (!s.joined || s.closed) continue;
        // A system call costs more than making the snapshot: one per client and tick is enough.
        s.raw.cork();
        try { flushSession(s, s.joined, news, war); } catch (err) { putOut(s, 'telling', err); } finally { s.raw.uncork(); }
      }
      if (world.living) world.living.war.fresh = false;
      for (const zone of world.zones.values()) zone.events.length = 0;
    },
    broadcast(msg) { for (const s of sessions) if (s.joined) send(s, msg); },
    evict,
    async close(why) {
      closing = true;
      friends.close();
      barter.close();
      // The last words, while there is still somebody to hear them.
      for (const s of sessions) if (s.joined) for (const msg of s.joined.player.outbox.splice(0)) send(s, msg);
      clearInterval(heartbeat);
      http.off('upgrade', onUpgrade);
      for (const s of sessions) {
        // Now, not when the socket gets around to it: this is what hands the final state to the saver.
        leave(s, true);
        s.ws.close(GOING_AWAY, why);
        setTimeout(() => s.ws.terminate(), 250).unref();
      }
      for (const { player } of [...lingering.values()]) depart(player);
      await new Promise<void>((resolve) => { wss.close(() => resolve()); });
    },
    get connections() { return sessions.size; },
  };
}
