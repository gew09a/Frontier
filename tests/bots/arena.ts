import {
  INPUT_RATE, SANDBOX, TICK_MS,
  type CastFailReason, type ClassId, type DungeonId, type EnemyId, type EnemySpawn, type GameEvent, type ServerMsg, type WireCommand, type ZoneDef, trueDx,
} from '@frontier/shared';
import { enqueueCommands, queueAction, type ActionIntent } from '../../packages/server/src/sim/control.ts';
import type { EnemyEntity, PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World, type WorldOptions } from '../../packages/server/src/sim/world.ts';
import type { Zone } from '../../packages/server/src/sim/zone.ts';

/**
 * The real simulation on a stepped clock, without sockets: minutes of combat in milliseconds.
 * Players are driven through the same command queue and action intents as real clients.
 */
export interface SimPlayer {
  readonly p: PlayerEntity;
  /** Held movement input, one command per 1/60 s. */
  readonly input: { mx: number; mz: number; yaw: number; jump: boolean; /** In deep water: up and down. */ my?: number };
  /** Every message sent to this player. */
  readonly messages: ServerMsg[];
  do(msg: ActionIntent): void;
  /** Press an ability now. Returns the request id. */
  cast(abil: string, target?: number | null): number;
  /** Latest answer to a request: null = accepted, otherwise why not. */
  result(req: number): CastFailReason | null | 'pending';
  attack(id: number): void;
  face(id: number): void;
  walkTo(x: number, z: number): number;
  halt(): void;
}

export interface Arena {
  readonly world: World;
  readonly zone: Zone;
  readonly players: SimPlayer[];
  /** All events so far, with the tick time they were sent. */
  readonly log: (GameEvent & { t: number })[];
  readonly now: number;
  /** Everybody into one copy of a dungeon: from then on it is the zone that is played. */
  enter(dungeon: DungeonId): Zone;
  join(classId: ClassId, x?: number, z?: number): SimPlayer;
  /** Advance; `each` runs before every tick and may stop the run by returning true. */
  run(ms: number, each?: () => boolean | void): void;
  enemy(id: EnemyId, n?: number): EnemyEntity;
  events<E extends GameEvent['e']>(type: E): Extract<Arena['log'][number], { e: E }>[];
}

/** Level floor, no props, far from the spawn: nothing but the fight itself. */
export function emptyField(spawns: EnemySpawn[], half = 80): ZoneDef {
  return {
    ...SANDBOX, closePacks: undefined, bounds: { minX: -half, maxX: half, minZ: -half, maxZ: half }, colliders: [], spawns,
    spawn: { x: 0, z: half - 5, yaw: Math.PI }, height: () => 0,
  };
}

export function createArena(zoneDef: ZoneDef, seed = 1, options: WorldOptions = {}): Arena {
  const world = createWorld([zoneDef], seed, 1000, options);
  let zone = world.startZone;
  const players: SimPlayer[] = [];
  const log: Arena['log'] = [];
  const stepMs = 1000 / INPUT_RATE;

  const join = (classId: ClassId, x?: number, z?: number): SimPlayer => {
    const p = spawnPlayer(zone, `${classId} ${'abcdefghijkl'[players.length]}`, classId);
    if (x !== undefined && z !== undefined) {
      p.move.x = x; p.move.z = z; p.move.y = zone.collision.height(x, z);
      zone.grid.update(p);
    }
    const input: SimPlayer['input'] = { mx: 0, mz: 0, yaw: p.move.yaw, jump: false };
    const messages: ServerMsg[] = [];
    let req = 0;
    const sim: SimPlayer = {
      p, input, messages,
      do(msg) { queueAction(p.control, msg, world.now); },
      cast(abil, target = p.target) {
        sim.do({ t: 'cast', req: ++req, abil, target, seq: p.control.receivedSeq });
        return req;
      },
      result(id) {
        let r: CastFailReason | null | 'pending' = 'pending';
        for (const m of messages) if (m.t === 'castResult' && m.req === id) r = m.ok ? null : m.reason ?? 'unknown';
        return r;
      },
      attack(id) { sim.do({ t: 'target', id }); sim.do({ t: 'auto', on: true }); },
      face(id) {
        const e = zone.entities.get(id);
        if (e) input.yaw = Math.atan2(e.move.x - p.move.x, e.move.z - p.move.z);
      },
      walkTo(tx, tz) {
        const dx = trueDx(p.move.x, tx), dz = tz - p.move.z, d = Math.hypot(dx, dz);
        if (d < 0.1) { sim.halt(); return d; }
        input.mx = dx / d; input.mz = dz / d;
        return d;
      },
      halt() { input.mx = 0; input.mz = 0; input.my = 0; },
    };
    players.push(sim);
    return sim;
  };

  const arena: Arena = {
    world, players, log,
    get zone() { return zone; },
    enter(dungeon) {
      for (const s of players) movePlayer(world, s.p, dungeon);
      zone = zoneOf(world, players[0]!.p);
      return zone;
    },
    get now() { return world.now; },
    join,
    run(ms, each) {
      for (let i = Math.round(ms / TICK_MS); i > 0; i--) {
        if (each?.()) return;
        const next = world.now + TICK_MS;
        for (const { p, input } of players) {
          if (!zone.players.has(p.id)) continue;
          for (let k = 1; k <= 3; k++) {
            const cmd: WireCommand = [p.control.receivedSeq + 1, input.mx, input.mz, input.yaw, input.jump ? 1 : 0, input.my || undefined];
            enqueueCommands(p.control, [cmd], world.now + k * stepMs);
            input.jump = false;
          }
        }
        tickWorld(world, next);
        // On a real server one broken entity is put out quietly. In a test it is a defect.
        for (const f of zone.faults.splice(0)) throw new Error(`${f.what} failed for ${f.e?.name}`, { cause: f.err });
        for (const e of zone.events) log.push({ ...e.ev, t: next });
        zone.events.length = 0;
        for (const s of players) { s.messages.push(...s.p.outbox); s.p.outbox.length = 0; }
      }
    },
    enemy(id, n = 0) {
      const e = [...zone.enemies.values()].filter((o) => o.def.id === id && o.state !== 'dead')[n];
      if (!e) throw new Error(`no living ${id} #${n}`);
      return e;
    },
    events: <E extends GameEvent['e']>(type: E) => log.filter((e): e is Extract<Arena['log'][number], { e: E }> => e.e === type),
  };
  arena.run(TICK_MS);
  return arena;
}
