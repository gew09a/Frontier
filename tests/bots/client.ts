import { performance } from 'node:perf_hooks';
import { WebSocket } from 'ws';
import { createDungeonCollision, type DungeonCollision } from '../../packages/client/src/game/party/dungeonCollision.ts';
import { createDelayLine } from '../../packages/server/src/net/latency.ts';
import {
  ABILITIES, readPoses, FLYING, INPUT_DT, ON_FOOT, collisionForZone, copyMoveState, createMoveState, createPace, endFlight, frontierColliders, headingOf, initialNodeStates, isDungeon, paceAt, startDash, startFlight, stepMovement, unpackFeet, ZONES,
  type ClassId, type ClientMsg, type CollisionWorld, type EntityAfar, type EntityFull, type GameEvent, type MoveCommand, type MoveState, type NodeId, type Pace, type NodeStates, type QuestOffer,
  type SelfMove, type SelfState, type ServerMsg, type SnapMsg, type WireCommand, type WireNode, type WireQuest, type ZoneDef,
} from '@frontier/shared';

/**
 * Headless player. Speaks the real protocol over a real socket and predicts with the shared
 * movement code, so integration and load tests see exactly what a browser client would.
 */
export interface BotOptions {
  /** ws://host:port/ws */
  url: string;
  name?: string;
  classId?: ClassId;
  /** Join a saved character instead of naming a sandbox one. See `accountApi` below. */
  token?: string;
  characterId?: string;
  /** false: no automatic 60 Hz command stream; the test sends `input` itself. Default true. */
  drive?: boolean;
  /** Zone layout when the server runs a custom one. Defaults to the shared table. */
  zoneDef?: ZoneDef;
  /** Milliseconds between input messages (commands are batched in between). Default 33. */
  sendEveryMs?: number;
  /** Simulated round trip on this side of the connection, and random extra per direction. */
  latencyMs?: number;
  jitterMs?: number;
  /** Remember only about this many of the last messages and events. Default: everything, which is what tests want. */
  keep?: number;
  /** How long to wait for the world. Default: 5 s. */
  joinTimeoutMs?: number;
  /** Has this process just been standing still for longer than any connection is allowed to? */
  frozen?: () => boolean;
}

/** `spd` of somebody whose feet come in eighteen letters: it is not in them, and no page asks for it. */
export const SPEED_UNSAID = -1;
export interface BotInput { mx: number; mz: number; yaw: number; jump: boolean; /** Flying: up and down, and at full speed. */ my?: number; fast?: boolean }

export interface ReconcileStats { count: number; mean: number; p95: number; max: number }
/** Corrections nobody can predict: thrown aside by a boss, moved out of a new wall, stopped by death, or this process itself stood still. */
export type Forced = 'shoved' | 'rebuilt' | 'died' | 'frozen';

export interface Bot {
  readonly id: number;
  readonly entities: ReadonlyMap<number, EntityFull>;
  /** Those further off, of whom one is only told where they are and what they look like. `heard`: tick of the last word. */
  readonly afar: ReadonlyMap<number, EntityAfar & { heard: number }>;
  /** Of those among `entities` whose feet one hears of not in every step, because there are so many (shared poses.ts). */
  readonly coarse: ReadonlySet<number>;
  readonly me: EntityFull;
  readonly self: SelfState;
  /** Predicted movement: what a player would see for their own character. */
  readonly predicted: MoveState;
  /** Latest authoritative movement. */
  readonly server: SelfMove | null;
  readonly lastSnap: SnapMsg | null;
  /** The living map as this client was told. Empty on servers without one. */
  readonly nodes: ReadonlyMap<NodeId, WireNode>;
  readonly questLog: readonly WireQuest[];
  readonly carrying: string | null;
  /** Latest answer of a quest giver. */
  readonly offers: readonly QuestOffer[];
  /** Everything received except snapshots and pongs. */
  readonly messages: readonly ServerMsg[];
  readonly events: readonly GameEvent[];
  readonly lastSeq: number;
  readonly rtt: number;
  readonly closed: { code: number; reason: string } | null;
  /** What this client bumps into. */
  readonly world: CollisionWorld;
  readonly bytes: { readonly in: number; readonly out: number };
  /** Things that must never happen: messages that contradict what was sent before. */
  readonly violations: readonly string[];
  /** Corrections that are left out of `reconcileStats`, and why. */
  readonly forced: readonly { why: Forced; metres: number }[];
  /** Held input, applied to every generated command until changed. `jump` fires once. */
  readonly input: BotInput;
  onSnap: ((snap: SnapMsg) => void) | null;
  /** Told about every correction that somebody could see, with what was going on. */
  onCorrection: ((metres: number, context: string) => void) | null;
  /** Everything but snapshots and pongs, as it arrives. */
  onMessage: ((msg: ServerMsg) => void) | null;
  send(msg: ClientMsg): void;
  sendRaw(data: string | Buffer): void;
  /** Run one command through prediction and queue it for sending. */
  step(cmd: Omit<WireCommandParts, 'seq'>): number;
  /** Press an ability. Dashes are predicted on their exact step, like the browser client does. */
  cast(abil: string, target?: number | null): number;
  /** Dev: onto the flying mount or off it, on the same step here and there. */
  fly(on: boolean): void;
  /** Estimated server clock, the one all event times are on. */
  serverNow(): number;
  moveToward(x: number, z: number): number;
  stop(): void;
  /** Distance between prediction and truth found at each reconciliation since the last reset. */
  reconcileStats(): ReconcileStats;
  resetStats(): void;
  waitFor(what: string, predicate: () => boolean, timeoutMs?: number): Promise<void>;
  close(): Promise<void>;
  /** The line goes dead without a word. */
  cut(): void;
}

interface WireCommandParts { seq: number; mx: number; mz: number; yaw: number; jump: boolean; my?: number; fast?: boolean }

let continent: CollisionWorld | null = null;
const round4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const POLL_MS = 8;
/** Longest gap simulated in one go; a stalled test process should not dump seconds of input. */
const MAX_STEPS_PER_POLL = 12;

export function createBot(opts: BotOptions): Promise<Bot> {
  const half = (opts.latencyMs ?? 0) / 2, jitter = opts.jitterMs ?? 0, far = half > 0 || jitter > 0;
  // Pongs have to take the long way too, or the server would measure a connection that does not exist.
  const ws = new WebSocket(opts.url, { perMessageDeflate: false, autoPong: !far });
  const inbound = createDelayLine(half, jitter), outbound = createDelayLine(half, jitter);
  const bytes = { in: 0, out: 0 }, violations: string[] = [], forced: { why: Forced; metres: number }[] = [];
  /** Why the next correction may be large. */
  let excuse: Forced | null = null, excusedUntil = 0;
  const remember = <T>(list: T[], ...more: T[]): void => { list.push(...more); if (opts.keep && list.length > opts.keep * 2) list.splice(0, list.length - opts.keep); };
  const coarse = new Set<number>(), entities = new Map<number, EntityFull>(), afar = new Map<number, EntityAfar & { heard: number }>();
  const messages: ServerMsg[] = [];
  const events: GameEvent[] = [];
  const pending: MoveCommand[] = [];
  const outgoing: WireCommand[] = [];
  const errors: number[] = [];
  const input: BotInput = { mx: 0, mz: 0, yaw: Math.PI, jump: false };
  const waiters = new Set<() => void>();
  const sendEvery = opts.sendEveryMs ?? 33;

  /** Leaps pressed and not refused so far, by server time of being ready again. The answer may be late, one's own finger is not. */
  const spent = new Map<string, { req: number; until: number }>();
  const dashes: { req: number; seq: number; yaw: number; distance: number; seconds: number; hop: number }[] = [];

  let id = 0, seq = 0, rtt = 0, req = 0;
  /** Server clock minus ours, from the fastest round trip seen: the least distorted one. */
  let offset = 0, bestRtt = Infinity;
  let me: EntityFull | null = null, self: SelfState | null = null;
  let world: CollisionWorld | null = null, state: MoveState | null = null;
  let truth: SelfMove | null = null, lastSnap: SnapMsg | null = null;
  const nodes = new Map<NodeId, WireNode>();
  let halls: DungeonCollision | null = null;
  let questLog: WireQuest[] = [], carrying: string | null = null, offers: QuestOffer[] = [], here = '';
  let pace: Pace = createPace();
  let closed: Bot['closed'] = null;
  /** Of the newest command, as the server will see it. */
  let heading = 0;
  let clock = 0, owed = 0, lastFlush = 0, lastPing = 0;
  let timer: NodeJS.Timeout | undefined;

  const sendRaw = (data: string | Buffer): void => {
    bytes.out += data.length;
    outbound.push(() => { if (ws.readyState === WebSocket.OPEN) ws.send(data); });
  };
  const send = (msg: ClientMsg): void => sendRaw(JSON.stringify(msg));
  const wake = (): void => { for (const w of [...waiters]) w(); };

  const step: Bot['step'] = (c) => {
    if (!state || !world) throw new Error('bot has not joined yet');
    // Rounded before use, so both sides simulate the very same numbers.
    const cmd: MoveCommand = { seq: ++seq, mx: round4(c.mx), mz: round4(c.mz), yaw: round4(c.yaw), jump: c.jump, my: state.mode !== ON_FOOT ? round4(c.my ?? 0) : 0, fast: state.mode === FLYING && c.fast === true };
    stepMovement(state, cmd, paceAt(pace, cmd.seq), world);
    heading = headingOf(cmd);
    pending.push(cmd);
    const flags = (cmd.jump ? 1 : 0) | (cmd.fast ? 2 : 0);
    outgoing.push(cmd.my ? [cmd.seq, cmd.mx, cmd.mz, cmd.yaw, flags, cmd.my] : [cmd.seq, cmd.mx, cmd.mz, cmd.yaw, flags]);
    return cmd.seq;
  };

  const flush = (): void => {
    while (outgoing.length > 0) send({ t: 'input', c: outgoing.splice(0, 30) });
  };

  const cast: Bot['cast'] = (abil, target = me?.tgt ?? null) => {
    flush();
    send({ t: 'cast', req: ++req, abil, target, seq });
    for (const e of ABILITIES[abil]?.effects ?? []) {
      // Same gate as the browser: nothing is predicted that we already know will be refused.
      if (e.t !== 'dash' || !state || me?.st === 'dead' || Math.max(self?.cds[abil] ?? 0, spent.get(abil)?.until ?? 0) > performance.now() + offset + rtt / 2) continue;
      spent.set(abil, { req, until: performance.now() + offset + ABILITIES[abil]!.cooldownMs });
      const d = { req, seq, yaw: e.dir === 'heading' ? heading : state.yaw + (e.dir === 'back' ? Math.PI : 0), distance: e.distance, seconds: e.seconds, hop: e.hop };
      dashes.push(d);
      startDash(state, Math.sin(d.yaw), Math.cos(d.yaw), d.distance, d.seconds, d.hop);
    }
    return req;
  };

  const mounts: { seq: number; on: boolean }[] = [];
  const mount = (s: MoveState, on: boolean): void => { if (on) startFlight(s); else endFlight(s, world!); };
  const fly: Bot['fly'] = (on) => {
    flush();
    send({ t: 'dev', cmd: { k: 'fly', on, seq } });
    mounts.push({ seq, on });
    if (state) mount(state, on);
  };

  const poll = (): void => {
    const now = performance.now();
    if (now - lastPing > 500) { lastPing = now; send({ t: 'ping', c: now }); }
    if (opts.drive !== false && state) {
      owed = Math.min(owed + (now - clock) / 1000, MAX_STEPS_PER_POLL * INPUT_DT);
      while (owed >= INPUT_DT) {
        owed -= INPUT_DT;
        step(input);
        input.jump = false;
      }
    }
    clock = now;
    if (now - lastFlush >= sendEvery) { lastFlush = now; flush(); }
  };

  /** Buildings follow node state, exactly as in the browser. */
  const build = (zone: ZoneDef): CollisionWorld => {
    halls = isDungeon(zone.id) ? createDungeonCollision(zone, () => performance.now() + offset) : null;
    if (halls) return halls.world;
    // The land of the continent is planted as one goes, and sixty of them in one process need not all plant the same wood.
    if (zone.id === 'continent') return (continent ??= collisionForZone(zone));
    if (zone.id !== 'frontier') return collisionForZone(zone);
    const states: NodeStates = initialNodeStates();
    for (const n of nodes.values()) states[n.id] = { ...states[n.id], owner: n.owner, tier: n.tier, stronghold: n.stronghold, ruined: n.ruined };
    return collisionForZone(zone, frontierColliders(states));
  };
  const load = (zone: ZoneDef, x: number, z: number, yaw: number): void => {
    here = zone.id;
    world = build(zone);
    state = createMoveState(x, z, yaw, world);
    pending.length = 0;
    outgoing.length = 0;
    dashes.length = 0;
    mounts.length = 0;
    spent.clear();
  };
  const zoneDef = (zone: string): ZoneDef => {
    const def = opts.zoneDef ?? ZONES[zone as keyof typeof ZONES];
    if (!def) throw new Error(`bot has no layout for zone ${zone}`);
    return def;
  };

  let lastAck = 0, lastSnapAt = 0, was: Pick<SelfMove, 'spd' | 'nx' | 'dT' | 'g'> | null = null;
  const reconcile = (m: SelfMove): void => {
    truth = m;
    pace = { spd: m.spd, next: m.nx ?? null };
    if (!state || !world) return;
    let drop = 0;
    while (drop < pending.length && pending[drop]!.seq <= m.ack) drop++;
    pending.splice(0, drop);
    const x = state.x, y = state.y, z = state.z;
    unpackFeet(m.f ?? 0, state);
    copyMoveState({ ...state, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, yaw: state.yaw, grounded: m.g, dashT: m.dT, dashVx: m.dx, dashVz: m.dz, mode: m.m ?? ON_FOOT }, state);
    while (dashes.length > 0 && dashes[0]!.seq <= m.ack) dashes.shift();
    // Pressed on the very command the server stands at: whether it has seen that yet, its own word tells.
    while (mounts.length > 0 && (mounts[0]!.seq < m.ack || (mounts[0]!.seq === m.ack && mounts[0]!.on === (m.m === FLYING)))) mounts.shift();
    for (const f of mounts) if (f.seq === m.ack) mount(state, f.on);
    for (const cmd of pending) {
      stepMovement(state, cmd, paceAt(pace, cmd.seq), world);
      for (const d of dashes) if (d.seq === cmd.seq) startDash(state, Math.sin(d.yaw), Math.cos(d.yaw), d.distance, d.seconds, d.hop);
      for (const f of mounts) if (f.seq === cmd.seq) mount(state, f.on);
    }
    const metres = Math.hypot(state.x - x, state.y - y, state.z - z);
    if (me?.st === 'dead') { if (metres > 0.01) remember(forced, { why: 'died', metres }); return; }
    if (excuse && performance.now() < excusedUntil && metres > 0.01) { remember(forced, { why: excuse, metres }); return; }
    if (metres > 0.01 && opts.frozen?.()) { remember(forced, { why: 'frozen', metres }); return; }
    errors.push(metres);
    if (metres > 0.05) bot.onCorrection?.(metres, `ack ${m.ack} (+${m.ack - lastAck}), ${pending.length} pending, ${(performance.now() - lastSnapAt).toFixed(0)} ms after the last snapshot, was ${JSON.stringify(was)}, is ${JSON.stringify({ spd: m.spd, nx: m.nx, dT: m.dT, g: m.g })}, off ${(state.x - x).toFixed(2)}/${(state.y - y).toFixed(2)}/${(state.z - z).toFixed(2)}, input ${input.mx.toFixed(2)}/${input.mz.toFixed(2)}, dashes ${dashes.length}`);
  };

  /** Tests stop on the spot. A long run counts, and goes on to see what else there is. */
  const broken = (what: string): void => { violations.push(what); if (!opts.keep) throw new Error(`protocol error: ${what}`); };

  const onAfar = ({ afar: news, tick }: SnapMsg): void => {
    if (!news) return;
    const known = (id: number, what: string): (EntityAfar & { heard: number }) | undefined => { const e = afar.get(id); if (!e) broken(`${what} for ${id}, who is not in sight afar, in tick ${tick}`); else e.heard = tick; return e; };
    for (const e of news.enter ?? []) { if (entities.has(e.id) || afar.has(e.id)) broken(`${e.id} comes into sight twice in tick ${tick}`); if ('hp' in e || 'tgt' in e || 'cast' in e || 'auras' in e) broken(`too much is said about ${e.id} from afar`); afar.set(e.id, { ...e, heard: tick }); }
    for (const [id, x, z, yaw, h = 0, alt = null] of [...news.at ?? [], ...news.rare ?? []]) { const e = known(id, 'a place'); if (e) Object.assign(e, { x, z, yaw, h, alt }); }
    for (const u of news.upd ?? []) { const e = known(u.id, 'news'); if (e) Object.assign(e, u); }
    for (const id of news.leave ?? []) if (known(id, 'leave')) afar.delete(id);
  };

  const onSnap = (snap: SnapMsg): void => {
    for (const e of snap.enter ?? []) { entities.set(e.id, e); afar.delete(e.id); }
    // In a crowd: feet apart from everything else, and of whoever is far off not in every step. `coarse` says of whom.
    (snap.mv ?? []).forEach((text, i) => readPoses(text, (who, x, z, h, yaw) => { const e = entities.get(who); if (!e) { broken(`feet of unknown entity ${who} in tick ${snap.tick}`); return; } Object.assign(e, { x, z, h, yaw, spd: SPEED_UNSAID }); if (i > 0) coarse.add(who); else coarse.delete(who); }));
    for (const d of snap.upd ?? []) {
      const e = entities.get(d.id);
      if (!e) { broken(`update for unknown entity ${d.id} in tick ${snap.tick}`); continue; }
      Object.assign(e, d);
    }
    for (const gone of snap.leave ?? []) {
      const e = entities.get(gone);
      if (!entities.delete(gone)) broken(`leave for unknown entity ${gone} in tick ${snap.tick}`);
      else if (snap.afar?.keep?.includes(gone)) { const { k, d, n, lvl, x, z, h, yaw, st, alt, gear, meta } = e!; afar.set(gone, { id: gone, k, d, n, lvl, x, z, h, yaw, st, heard: snap.tick, ...(alt === undefined ? {} : { alt }), ...(gear ? { gear } : {}), ...(meta ? { meta } : {}) }); }
    }
    onAfar(snap);
    if (snap.self && self) Object.assign(self, snap.self);
    if (snap.ev) {
      remember(events, ...snap.ev);
      // A dash nobody here has pressed.
      if (snap.ev.some((e) => e.e === 'dash' && e.id === id) && dashes.length === 0 && snap.move.dT > 0 && !(state && state.dashT > 0)) excused('shoved');
    }
    me = entities.get(id) ?? me;
    reconcile(snap.move);
    lastAck = snap.move.ack; lastSnapAt = performance.now(); was = { spd: snap.move.spd, nx: snap.move.nx, dT: snap.move.dT, g: snap.move.g };
    lastSnap = snap;
    bot.onSnap?.(snap);
  };

  const onMessage = (msg: ServerMsg): void => {
    switch (msg.t) {
      case 'snap': onSnap(msg); return;
      case 'pong': {
        const now = performance.now();
        rtt = now - msg.c;
        if (rtt < bestRtt) { bestRtt = rtt; offset = msg.s + rtt / 2 - now; }
        return;
      }
      case 'welcome':
        id = msg.id; self = msg.self; me = msg.you;
        entities.set(id, msg.you);
        load(zoneDef(msg.zone), msg.you.x, msg.you.z, msg.you.yaw);
        clock = performance.now();
        break;
      case 'world': {
        const shape = (n: WireNode | undefined): string => (n ? `${n.owner}${n.tier}${n.stronghold}${n.ruined}` : '');
        const rebuilt = msg.nodes.some((n) => shape(nodes.get(n.id)) !== shape(n));
        for (const n of msg.nodes) nodes.set(n.id, n);
        if (rebuilt && here === 'frontier') { world = build(zoneDef(here)); excused('rebuilt'); }
        break;
      }
      // Doors that moved: like the browser client, before the positions that go with it.
      case 'dungeon': if (msg.state && halls?.apply(msg.state)) excused('rebuilt'); break;
      case 'quests': questLog = msg.log; carrying = msg.carrying; break;
      case 'offers': offers = msg.quests; break;
      case 'castResult': {
        const i = msg.ok ? -1 : dashes.findIndex((d) => d.req === msg.req);
        if (i >= 0) dashes.splice(i, 1);
        if (!msg.ok) for (const [abil, x] of spent) if (x.req === msg.req) spent.delete(abil);
        break;
      }
      case 'zone':
        entities.clear(); afar.clear(); coarse.clear();
        load(zoneDef(msg.zone), msg.x, msg.z, msg.yaw);
        break;
    }
    remember(messages, msg);
    bot.onMessage?.(msg);
  };
  const excused = (why: Forced): void => { excuse = why; excusedUntil = performance.now() + 1000; };

  const waitFor: Bot['waitFor'] = (what, predicate, timeoutMs = 5000) => new Promise((resolve, reject) => {
    const done = (err?: Error): void => { clearTimeout(limit); waiters.delete(check); if (err) reject(err); else resolve(); };
    const check = (): void => { if (predicate()) done(); else if (closed) done(new Error(`connection closed (${closed.code} ${closed.reason}) while waiting for ${what}`)); };
    const limit = setTimeout(() => done(new Error(`timed out waiting for ${what}`)), timeoutMs);
    waiters.add(check);
    check();
  });

  const bot: Bot = {
    get id() { return id; },
    entities, afar, coarse,
    get me() { return me!; },
    get self() { return self!; },
    get predicted() { return state!; },
    get server() { return truth; },
    get lastSnap() { return lastSnap; },
    messages, events, input, nodes, bytes, violations, forced,
    get world() { return world!; },
    get questLog() { return questLog; },
    get carrying() { return carrying; },
    get offers() { return offers; },
    get lastSeq() { return seq; },
    get rtt() { return rtt; },
    get closed() { return closed; },
    onSnap: null,
    onCorrection: null,
    onMessage: null,
    send, sendRaw, step, cast, fly,
    serverNow: () => performance.now() + offset,
    moveToward(x, z) {
      const dx = x - state!.x, dz = z - state!.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { input.mx = 0; input.mz = 0; return d; }
      input.mx = dx / d; input.mz = dz / d; input.yaw = Math.atan2(dx, dz);
      return d;
    },
    stop() { input.mx = 0; input.mz = 0; },
    reconcileStats() {
      const n = errors.length;
      if (n === 0) return { count: 0, mean: 0, p95: 0, max: 0 };
      const s = [...errors].sort((a, b) => a - b);
      return { count: n, mean: s.reduce((a, b) => a + b, 0) / n, p95: s[Math.min(n - 1, Math.floor(n * 0.95))]!, max: s[n - 1]! };
    },
    resetStats() { errors.length = 0; },
    cut() { ws.terminate(); },
    waitFor,
    close: () => new Promise((resolve) => {
      if (ws.readyState === WebSocket.CLOSED) return resolve();
      ws.once('close', () => resolve());
      ws.close();
    }),
  };

  return new Promise((resolve, reject) => {
    ws.on('open', () => {
      send(opts.token || opts.characterId ? { t: 'join', token: opts.token, characterId: opts.characterId } : { t: 'join', name: opts.name ?? 'Bot', classId: opts.classId ?? 'warrior' });
      timer = setInterval(poll, POLL_MS);
    });
    ws.on('message', (data) => {
      bytes.in += (data as Buffer).length;
      inbound.push(() => { onMessage(JSON.parse((data as Buffer).toString('utf8')) as ServerMsg); wake(); });
    });
    if (far) ws.on('ping', (data) => { inbound.push(() => outbound.push(() => { if (ws.readyState === WebSocket.OPEN) ws.pong(data); })); });
    ws.on('error', (err) => { reject(err); });
    ws.on('close', (code, reason) => {
      closed = { code, reason: reason.toString() };
      clearInterval(timer);
      inbound.clear();
      outbound.clear();
      wake();
      reject(new Error(`closed before joining: ${code} ${closed.reason}`));
    });
    waitFor('welcome and first snapshot', () => id !== 0 && lastSnap !== null, opts.joinTimeoutMs).then(() => resolve(bot), reject);
  });
}

// ── Accounts ────────────────────────────────────────────────────────────────────

export interface ApiCharacter { id: string; name: string; classId: ClassId; level: number; zone: string; createdAt: string; lastPlayedAt: string | null }
export interface ApiAnswer { status: number; body: any; retryAfter: number | null }
export interface SignedIn { token: string; account: { id: string; username: string } }

/** The HTTP side of the game, as a browser would use it. */
export interface AccountApi {
  /** Raw request, for looking at failures. */
  call(method: string, path: string, body?: unknown, token?: string): Promise<ApiAnswer>;
  /** These throw unless the server says yes. */
  register(username: string, password?: string): Promise<SignedIn>;
  login(username: string, password?: string): Promise<SignedIn>;
  characters(token: string): Promise<ApiCharacter[]>;
  create(token: string, name: string, classId?: ClassId): Promise<ApiCharacter>;
}

export const BOT_PASSWORD = 'correct horse battery';

/** `http`: http://host:port */
export function accountApi(http: string): AccountApi {
  const call: AccountApi['call'] = async (method, path, body, token) => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(http + path, { method, headers, ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, retryAfter: res.headers.has('retry-after') ? Number(res.headers.get('retry-after')) : null };
  };
  const must = async <T>(answer: Promise<ApiAnswer>): Promise<T> => {
    const { status, body } = await answer;
    if (status >= 300) throw new Error(`${status} ${body?.error?.code}: ${body?.error?.message}`);
    return body as T;
  };
  return {
    call,
    register: (username, password = BOT_PASSWORD) => must(call('POST', '/api/auth/register', { username, password })),
    login: (username, password = BOT_PASSWORD) => must(call('POST', '/api/auth/login', { username, password })),
    characters: async (token) => (await must<{ characters: ApiCharacter[] }>(call('GET', '/api/characters', undefined, token))).characters,
    create: async (token, name, classId = 'warrior') => (await must<{ character: ApiCharacter }>(call('POST', '/api/characters', { name, classId }, token))).character,
  };
}
