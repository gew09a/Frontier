import { castStats } from '../render/models/cast/index.ts';
import { diary } from '../render/models/diary.ts';
import { NODES } from '@frontier/shared';
import type { ClientEvent } from '../contracts.ts';
import type { Game } from '../game/Game.ts';
import type { DebugEntity, GameDebug } from './types.ts';

const EVENT_LOG = 800;

export function installGameDebug(game: Game): GameDebug {
  const { state, session, prediction, interp, clock, intents, caster, local, orbit, renderer } = game;
  const log: { at: number; ev: ClientEvent }[] = [];
  let armed: { e: ClientEvent['e']; abil: string | undefined; afterMs: number } | null = null;
  game.bus.tap((ev) => {
    log.push({ at: performance.now(), ev });
    if (log.length > EVENT_LOG) log.shift();
    if (!armed || ev.e !== armed.e) return;
    const f = ev as { src?: number; dst?: number; id?: number; target?: number | null; abil?: string | null };
    const mine = ev.e.startsWith('local:') || ev.e.startsWith('tele') || [f.src, f.dst, f.id, f.target].includes(state.selfId);
    if (!mine || (armed.abil !== undefined && f.abil !== armed.abil)) return;
    if (armed.afterMs > 0) setTimeout(() => game.freeze(true), armed.afterMs); else game.freeze(true);
    armed = null;
  });

  const refusals: { at: number; req: number; reason: string; rolledBack: string | null }[] = [];
  const answer = caster.onCastResult.bind(caster);
  caster.onCastResult = (req, ok, reason, queued) => {
    let rolledBack: string | null = null;
    const off = ok ? null : game.bus.on('local:rollback', (ev) => { rolledBack = ev.abil; });
    answer(req, ok, reason, queued);
    off?.();
    if (!ok) { refusals.push({ at: performance.now(), req, reason: reason ?? 'unknown', rolledBack }); if (refusals.length > 100) refusals.shift(); }
  };

  // Corrections per second over the last few seconds.
  let rate = 0, rateFrom = prediction.correctionCount, rateAt = performance.now();
  setInterval(() => {
    const now = performance.now();
    rate = Math.max(0, ((prediction.correctionCount - rateFrom) * 1000) / (now - rateAt));
    rateFrom = prediction.correctionCount; rateAt = now;
  }, 2000);

  const describe = (id: number): DebugEntity | null => {
    const e = state.entities.get(id);
    if (!e) return null;
    const me = state.me;
    return {
      id: e.id, kind: e.kind, def: e.def, name: e.name, level: e.level, x: e.x, y: e.y, z: e.z, yaw: e.yaw, speed: e.speed,
      hp: e.hp, maxHp: e.maxHp, state: e.state, target: e.target, cast: e.cast, hostile: e.hostile, hasView: e.view !== null,
      lootable: e.lootable, auras: e.auras.map((a) => a.id), meta: e.meta, sheet: e.sheet ?? 0,
      distance: me ? Math.hypot(e.x - me.x, e.z - me.z) : 0,
    };
  };
  const left = (end: number) => Math.max(0, end - state.serverNow());

  const api: GameDebug = {
    get ready() { return state.connected && state.me !== null && state.me.view !== null; },
    get player() {
      const p = state.me;
      if (!p) return null;
      return {
        id: p.id, name: p.name, classId: state.classId, level: p.level, x: p.x, y: p.y, z: p.z, yaw: p.yaw,
        hp: p.hp, maxHp: p.maxHp, resource: state.self?.res ?? 0, state: p.state,
        auras: p.auras.map((a) => a.id), combat: state.self?.combat ?? false, auto: state.self?.auto ?? false, xp: state.self?.xp ?? 0,
        stats: state.self?.stats ?? null, node: state.currentNode, sheet: p.sheet ?? 0, server: { ...session.confirmed },
      };
    },
    get target() { return state.targetId === null ? null : describe(state.targetId); },
    get inventory() { return state.inv; },
    get cooldowns() {
      const out: Record<string, number> = {};
      for (const a of game.abilities()) { const ms = left(state.cooldownEnd(a)); if (ms > 0) out[a] = ms; }
      return out;
    },
    get gcdRemaining() { return left(state.gcdEnd); },
    get cast() { return state.cast; },
    get queued() { return caster.queued; },
    get zone() { return state.zone; },
    get dungeon() { return state.dungeon; },
    get serverNow() { return state.serverNow(); },
    get node() {
      const n = state.currentNode === null ? undefined : state.world?.nodes.get(state.currentNode);
      return n ? { ...n, name: NODES[n.id].name } : null;
    },
    get world() { const w = state.world; return w ? { day: w.day, nodes: Object.fromEntries(w.nodes) } : null; },
    get bar() { return state.bar; },
    get talents() { return state.self?.talents ?? {}; },
    get quests() { return state.quests; },
    get vale() { return { log: state.tales.log, done: [...state.tales.done], known: state.self?.known ?? {}, seen: [...state.seen], area: state.area }; },
    get bank() { return state.bank?.items.map((i) => i.uid) ?? null; },
    get interactId() { return state.interactId; },
    get siege() { return state.sieges.find((s) => s.node === state.currentNode) ?? state.sieges[0] ?? null; },
    get modifiers() { return state.modifiers; },
    headOnScreen(id) {
      const e = state.entities.get(id), at = { x: 0, y: 0, depth: 0 };
      if (!e || !game.context.project(e.x, e.y + (e.view?.height ?? 1.8), e.z, at)) return null;
      return { x: at.x / renderer.width, y: at.y / renderer.height };
    },
    get entities() { return [...state.entities.keys()].map((id) => describe(id)!).sort((a, b) => a.distance - b.distance); },
    get camera() { return { yaw: orbit.yaw, pitch: orbit.pitch, distance: orbit.distance, blocked: orbit.blocked }; },
    get bodies() {
      const me = state.me, at = { x: 0, y: 0, depth: 0 };
      return [...state.entities.values(), ...state.afar.values()].flatMap((e) => {
        if (e.isSelf || !me) return [];
        const tall = e.view?.height ?? 1.8, seen = game.context.project(e.x, e.y + tall * 0.5, e.z, at);
        return [{
          id: e.id, kind: e.kind, def: e.def, distance: Math.hypot(e.x - me.x, e.z - me.z), afar: e.isAfar, there: e.view?.object.visible && !e.view.dressing ? e.there : 0, dead: e.state === 'dead',
          pixels: seen ? (tall / at.depth) * (renderer.height / 2) * renderer.camera.projectionMatrix.elements[5]! : 0, onScreen: seen && at.x > 0 && at.y > 0 && at.x < renderer.width && at.y < renderer.height,
        }];
      });
    },
    get astray() {
      const worst = { id: -1, def: '', m: 0 };
      for (const e of [...state.entities.values(), ...state.afar.values()]) e.view?.object.traverse((o) => {
        if (e.mount !== null || !(o as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
        const w = o.matrixWorld.elements, p = e.view!.object.position, m = Math.hypot(w[12]! - p.x, w[13]! - p.y, w[14]! - p.z);
        if (m > worst.m) { worst.id = e.id; worst.def = e.def; worst.m = m; }
      });
      return worst;
    },
    frames() { return game.meter.take(); },
    get fps() { return game.fps; },
    get frameMs() { return game.frameMs; },
    get cardMs() { return renderer.cardMs; },
    get size() { return [Math.floor(renderer.width * renderer.pixelRatio), Math.floor(renderer.height * renderer.pixelRatio)] as const; },
    get cpu() { return { ...game.cpu }; },
    stands(r) { const p = state.me; return p ? game.standsWithin(p.x, p.z, r) : 0; },
    get models() { return castStats(); },
    /** What became of every body, and when (`&diary`). */
    diary: diary.read,
    get drawCalls() { return renderer.stats.drawCalls; },
    get triangles() { return renderer.stats.triangles; },
    get pixelRatio() { return renderer.pixelRatio; },
    skyline: (columns) => renderer.skyline(columns),
    get net() {
      const renderTime = clock.at(performance.now()) - interp.delay;
      let depth = 0;
      for (const e of state.entities.values()) if (!e.isSelf) depth = Math.max(depth, e.track.bufferedAhead(renderTime));
      return {
        connected: state.connected, ping: clock.ping, jitter: clock.jitter, tick: interp.latestTick, tickRate: interp.tickRate,
        reconError: prediction.errorStats(), corrections: prediction.correctionCount, correctionsPerSec: rate,
        commands: prediction.seq, pendingCommands: prediction.pending, interpDelay: interp.delay, bufferDepth: depth,
        bytesIn: session.connection.bytesIn, bytesPerSec: session.connection.bytesPerSecond,
      };
    },
    events: log,
    refusals,
    scene(id) { intents.dev({ k: 'scene', id }); },
    dev(cmd) { intents.dev(cmd); },
    get towns() { return { ...state.towns, here: state.town }; },
    get war() { return state.war; },
    civic(act) { intents.civic(act); },
    castAbility(id) { intents.castAbility(id); },
    setTarget(id) { intents.setTarget(id); },
    targetNearest() { intents.targetNearest(); },
    loot(id) { intents.loot(id); },
    interact(id) { intents.interact(id); },
    equip(uid) { intents.equip(uid); },
    respawn() { intents.respawn(); },
    look(yaw, pitch) { orbit.yaw = yaw; if (pitch !== undefined) orbit.pitch = pitch; },
    setMove(dx, dz, up, fast) { local.setOverride(dx, dz, up, fast); },
    fly(on) { intents.fly(on); },
    get frozen() { return game.frozen; },
    freezeOn(e, abil, afterMs = 0) { armed = e ? { e, abil, afterMs } : null; if (!e) game.freeze(false); },
    quality(q) { renderer.setQuality(q); },
    still(enemies) {
      game.freeze(enemies !== null);
      for (const e of state.entities.values()) if (e.kind === 'enemy' && e.view) e.view.object.visible = enemies !== false;
    },
    resetNetStats() { prediction.resetStats(); },
    screenPos(id) {
      const e = state.entities.get(id);
      const at = { x: 0, y: 0, depth: 0 };
      if (!e || !game.context.project(e.x, e.y + (e.view?.height ?? 1.8) * 0.55, e.z, at)) return null;
      return at.x < 0 || at.y < 0 || at.x > renderer.width || at.y > renderer.height ? null : { x: at.x, y: at.y };
    },
  };
  window.__GAME_DEBUG__ = api;
  return api;
}
