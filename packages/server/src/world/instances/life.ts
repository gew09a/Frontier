import {
  buildNav, cellAt, forPlayers, gateColliderOf, groundOf, blowScale, dressedLife, fitLifts, interruptibleCastScale, liftMiddle, mistakeScale, navField, paceScale, poolLevel, resolveCollisions, straightWay, turningFloor, wayLength, wayPoint,
  type BossState, type CheckpointDef, type DungeonDef, type FixtureDef, type NavField, type NavGrid, type WireDungeon, type WirePool, type WireTurn,
} from '@frontier/shared';
import type { Drops, EnemyEntity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { removeEntity, type Zone } from '../../sim/zone.ts';
import { whoIs } from '../party/parties.ts';
import { commandBoss, createBosses, isInside, type BossRun } from './bosses.ts';
import { finishFixture, metaOfFixture, placeFixtures, useFixture } from './fixtures.ts';
import { forgetFallen, placePacks, pullPack, remeasure, someoneDied, someoneGaveUp, type PackRun } from './foes.ts';
import type { LiveHazard } from './hazards.ts';
import { runLifts, startLifts, type LiftRun } from './lifts.ts';
import { lootOf } from './loot.ts';
import { happen, runPending, type Pending, type Weighing } from './script.ts';
import { countWork } from './share.ts';
import type { Stillness } from './still.ts';
import { kneel } from './twins.ts';

/**
 * One dungeon being played: what stands open, how high the water is, who is down. The simulation only
 * knows this interface; the rest of the folder is what it does.
 *
 *   script.ts    rules and acts: what follows from what
 *   foes.ts      packs, their strength for so many players, pulls
 *   bosses.ts    phases, seals, going where the script wants them
 *   hazards.ts   what moves across a room; traps
 *   waters.ts    pools rising and falling, wading, floods
 *   share.ts     for how many a fight is measured, and who has earned what
 *   twins.ts     two who must fall together
 *   carry.ts     being taken hold of and carried off
 *   lifts.ts     floors that go up and down
 *   still.ts     casts at whose end nobody may move
 *   fixtures.ts  levers, chests, pages, the way out
 *   run.ts       all of it, once a tick
 */
export interface DungeonLife {
  readonly zone: Zone;
  readonly def: DungeonDef;
  readonly open: Set<string>;
  readonly pools: Record<string, WirePool & { level: string; /** Has word gone out that it is there? */ told: boolean }>;
  readonly used: Set<string>;
  /** Chests, by who has emptied them. */
  readonly emptied: Map<string, Set<string>>;
  /** Floors that turn, by id. */
  readonly turning: Record<string, WireTurn>;
  /** Floors that go up and down, by id. */
  readonly lifts: Record<string, LiftRun>;
  /** When what has to be hung up again can be used once more. */
  readonly rests: Map<string, number>;
  stills: Stillness[];
  /** Sacks on the pans, until they are weighed. */
  readonly loads: Map<string, number>;
  weighing: Weighing[];
  readonly bosses: Map<string, BossRun>;
  readonly packs: Map<string, PackRun>;
  readonly fixtures: Map<string, NpcEntity>;
  /** Everything that has happened once and for all (see Rule.on). */
  readonly done: Set<string>;
  readonly pending: Pending[];
  hazards: LiveHazard[];
  /** Rooms somebody has been in. */
  readonly rooms: Set<string>;
  point: CheckpointDef;
  /** Who did how much in the last fight that was won. */
  before: ReadonlyMap<string, number>;
  /** So many are inside. What nobody has touched yet is measured for them. */
  size: number;
  readonly startedAt: number;
  endedAt: number | null;
  /** Goes up whenever clients have to hear something new. */
  version: number;

  // ── What the simulation asks ──
  /** Everything below goes by what the fight is measured for (share.ts), not by who is inside at the moment. */
  castScale(e: EnemyEntity): number;
  /** Share of the usual rest between two abilities. */
  pace(e: EnemyEntity): number;
  /** What a mistake costs this player that is written down as `share` of a life, in a fight for so many. */
  cost(p: PlayerEntity, share: number, size?: number, without?: number): number;
  /** How it hits between its abilities: softer for few. */
  autoOf(e: EnemyEntity): EnemyEntity['def']['auto'];
  readonly entrance: { x: number; z: number; yaw: number };
  readonly checkpoint: { x: number; z: number; yaw: number };
  /** Where to walk first to get to (x, z), or null when there is nothing in the way. Shared object. */
  way(e: EnemyEntity, x: number, z: number): { x: number; z: number } | null;
  /** Can they get at each other? Not through the doors a boss has shut: whoever is outside of them has nothing to do with him any more. */
  within(e: EnemyEntity, p: PlayerEntity): boolean;
  /** It has no life left. True: and yet it does not die now (twins.ts). */
  holdsOn(e: EnemyEntity): boolean;
  /** Back from the dead, at the checkpoint. */
  risen(p: PlayerEntity): void;
  /** The script moves this boss at the moment. */
  command(e: EnemyEntity): boolean;
  pulled(e: EnemyEntity, playerId: number): void;
  died(e: EnemyEntity, earners: readonly PlayerEntity[]): void;
  gaveUp(e: EnemyEntity): void;
  /** Somebody has hurt it, or mended whoever it fights. */
  worked(e: EnemyEntity, playerId: number, amount: number): void;
  /** `instead`: of what its kind has anywhere else. */
  spoils(e: EnemyEntity, p: PlayerEntity): (Drops & { instead: boolean }) | null;
  use(p: PlayerEntity, e: NpcEntity, at: number): void;
  finished(p: PlayerEntity, e: NpcEntity): boolean;
  meta(p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null>;
  /** Could somebody be put here? */
  stands(x: number, z: number): boolean;
  entered(p: PlayerEntity): void;
  left(p: PlayerEntity): void;
  /** Their client starts from nothing. */
  forget(p: PlayerEntity): void;
  /** Tells somebody how it stands who is not in it, but looks into it (dev/desk.ts). */
  show(p: PlayerEntity): void;
  /** Dev: a place in this room, and with `clear` everything before it done. */
  inRoom(room: string, clear: boolean): { x: number; z: number; yaw: number } | null;
  setGate(id: string, open: boolean): void;
  dispose(): void;
}

/** Share of a life one mistake may cost at most where a boss is dearer than others (docs/danger.md: never nine tenths). */
const MOST_AT_ONCE = 0.84;
/** Enemies of one dungeon chase a handful of players at most: this many fields are kept, for as long as the doors stay as they are. */
const FIELDS = 16, REACH_M = 120;

export function createLife(zone: Zone, def: DungeonDef): DungeonLife {
  const ground = groundOf(def.id), shut = def.gates.filter((g) => !g.open);
  zone.collision.swap([], shut.map((g) => gateColliderOf(def.id, g.id)));
  let nav: NavGrid | null = null;
  const softer = new Map<string, EnemyEntity['def']['auto']>();
  const fields = new Map<number, NavField>(), told = new WeakMap<PlayerEntity, number>();
  const grid = (): NavGrid => (nav ??= buildNav(zone.collision, ground.inside));
  const fieldTo = (to: number, x: number, z: number): NavField => {
    let f = fields.get(to);
    if (!f) {
      if (fields.size >= FIELDS) fields.delete(fields.keys().next().value!);
      fields.set(to, f = navField(grid(), x, z, REACH_M));
    }
    return f;
  };
  const pools: DungeonLife['pools'] = {};
  for (const p of def.pools) { const y = p.levels[p.start]!; pools[p.id] = { from: y, to: y, start: 0, end: 0, level: p.start, told: true }; }

  const life: DungeonLife = {
    zone, def, pools, turning: {}, lifts: startLifts(def), rests: new Map(), stills: [], loads: new Map(), weighing: [], open: new Set(def.gates.filter((g) => g.open).map((g) => g.id)), used: new Set(), emptied: new Map(), bosses: new Map(), packs: new Map(), fixtures: new Map(), done: new Set(), pending: [], hazards: [], rooms: new Set(),
    point: def.checkpoints[0]!, before: new Map(), size: 1, startedAt: zone.now, endedAt: null, version: 1,
    castScale: (e) => interruptibleCastScale(e.measuredFor || life.size),
    pace(e) { const n = e.measuredFor || life.size, own = e.post?.boss ? life.bosses.get(e.post.boss)?.def.pace : undefined; return paceScale(n, e.def.rank) * (own === undefined ? 1 : forPlayers(own, n)); },
    cost(p, share, size, without) {
      const n = size || life.size, room = ground.roomAt(p.move.x, p.move.z)?.id ?? '', run = [...life.bosses.values()].find((b) => b.def.dear !== undefined && b.state === 'fight' && b.arena.has(room)), k = share * mistakeScale(n, without) * (run ? forPlayers(run.def.dear!, n) : 1);
      // However dear: one of them is never the end of somebody who was well.
      return dressedLife(p.classId, Math.min(p.level, def.levels[1])) * (run ? Math.min(MOST_AT_ONCE, k) : k);
    },
    autoOf(e) { const a = e.def.auto, k = blowScale(e.measuredFor || life.size, e.without); if (k === 1) return a; const key = `${e.def.id}:${k}`; let s = softer.get(key); if (!s) softer.set(key, s = { ...a, base: a.base * k, coeff: a.coeff * k }); return s; },
    entrance: def.checkpoints[0]!,
    get checkpoint() { return life.point; },
    way(e, x, z) {
      const g = grid(), from = cellAt(g, e.move.x, e.move.z), to = cellAt(g, x, z);
      if (from < 0 || to < 0 || from === to || straightWay(g, from, to)) return null;
      return wayPoint(fieldTo(to, x, z), e.move.x, e.move.z);
    },
    within(e, p) {
      const run = life.bosses.get(e.post?.boss ?? e.post?.of ?? '');
      if (!run?.sealed?.length || isInside(run, life, p)) return true;
      // Outside of his rooms, but perhaps on this side of the door: in the doorway, on the stair behind him.
      const { x, z } = p.move, to = cellAt(grid(), x, z);
      return to < 0 || wayLength(fieldTo(to, x, z), e.move.x, e.move.z) < Infinity;
    },
    holdsOn(e) { const run = life.bosses.get(e.post?.boss ?? (e.post?.twin ? e.post.of : undefined) ?? ''); return !!run && kneel(life, run, e); },
    risen: (p) => forgetFallen(life, p),
    command: (e) => commandBoss(life, e),
    pulled: (e, id) => pullPack(life, e, id),
    died: (e, earners) => someoneDied(life, e, earners),
    gaveUp: (e) => someoneGaveUp(life, e),
    worked: (e, id, amount) => countWork(life, e, id, amount),
    spoils: (e, p) => lootOf(life, e, p),
    use: (p, e, at) => useFixture(life, p, e, at),
    finished: (p, e) => finishFixture(life, p, e),
    meta: (p, e) => metaOfFixture(life, p, e),
    stands(x, z) {
      if (!ground.inside(x, z)) return false;
      const p = resolveCollisions(zone.collision, x, z, 0.45);
      return Math.hypot(p.x - x, p.z - z) < 0.6 && ![...life.bosses.values()].some((b) => b.state === 'fight' && b.arena.has(ground.roomAt(x, z)?.id ?? ''));
    },
    entered(p) { told.delete(p); remeasure(life); },
    left(p) { told.delete(p); p.outbox.push({ t: 'dungeon', state: null }); remeasure(life, p); },
    forget(p) { told.delete(p); },
    show(p) { p.outbox.push({ t: 'dungeon', state: wireOf(life, p) }); },
    inRoom(room, clear) {
      const at = def.checkpoints.find((c) => c.id === room) ?? roomSpot(def, room);
      if (!at) return null;
      if (clear) clearBefore(life, at);
      return at;
    },
    setGate(id, open) {
      if (life.open.has(id) === open) return;
      const c = gateColliderOf(def.id, id);
      if (open) { life.open.add(id); zone.collision.swap([c], []); } else { life.open.delete(id); zone.collision.swap([], [c]); }
      nav = null;
      fields.clear();
      life.version++;
    },
    dispose() { fields.clear(); nav = null; life.pending.length = 0; life.hazards = []; life.fixtures.clear(); life.packs.clear(); life.bosses.clear(); },
  };
  fitLifts(zone.collision, def, () => life.lifts, () => zone.now);
  if (def.turns?.length) zone.collision.turns = turningFloor(def, () => life.turning, () => zone.now);
  createBosses(life);
  placePacks(life);
  placeFixtures(life);
  tellers.set(life, told);
  return life;
}

const tellers = new WeakMap<DungeonLife, WeakMap<PlayerEntity, number>>();
/** Everybody whose picture of it is out of date gets a new one. */
export function tellDungeon(life: DungeonLife): void {
  const told = tellers.get(life)!;
  for (const p of life.zone.players.values()) {
    if (told.get(p) === life.version) continue;
    told.set(p, life.version);
    p.outbox.push({ t: 'dungeon', state: wireOf(life, p) });
  }
}
function wireOf(life: DungeonLife, p: PlayerEntity): WireDungeon {
  const bosses: Record<string, BossState> = {}, pools: Record<string, WirePool> = {};
  for (const [id, b] of life.bosses) bosses[id] = b.state;
  for (const id in life.pools) { const { from, to, start, end } = life.pools[id]!; pools[id] = { from, to, start, end, ...(life.pools[id]!.alarm ? { alarm: life.pools[id]!.alarm } : {}) }; }
  // In a fight: what that is measured for.
  const going = [...life.bosses.values()].find((b) => b.state === 'fight');
  return { id: life.def.id, size: going?.fight.size || life.size, startedAt: life.startedAt, endedAt: life.endedAt, open: [...life.open], pools, ...(Object.keys(life.turning).length > 0 ? { turning: life.turning } : {}), ...(life.def.lifts ? { lifts: Object.fromEntries(Object.entries(life.lifts).map(([k, { from, to, start, end }]) => [k, { from, to, start, end }])) } : {}), used: [...life.used, ...life.emptied.get(whoIs(p)) ?? []], bosses, checkpoint: life.point.id };
}

export const levelNow = (life: DungeonLife, pool: string): number => poolLevel(life.pools[pool]!, life.zone.now);

function roomSpot(def: DungeonDef, room: string): { x: number; z: number; yaw: number } | null {
  const f = def.floors.find((x) => x.room === room);
  if (!f) return null;
  const [a, b] = [f.shape[0]!, f.shape[Math.floor(f.shape.length / 2)]!];
  return { x: a[0] + (b[0] - a[0]) * 0.3, z: a[1] + (b[1] - a[1]) * 0.3, yaw: 0 };
}

/** Dev: whatever bars the way to this room is dealt with, bosses in the order they are written, each with the levers that come after it. */
function clearBefore(life: DungeonLife, at: { x: number; z: number }): void {
  const ground = groundOf(life.def.id), start = life.def.checkpoints[0]!;
  const within = (): boolean => {
    const f = navField(buildNav(life.zone.collision, ground.inside, 0.5, true), at.x, at.z, 600);
    // Or from a lift that has left the place where it began: somebody has got in there.
    return wayLength(f, start.x, start.z) < Infinity || (life.def.lifts ?? []).some((l) => { const m = liftMiddle(l); return life.lifts[l.id]!.level !== l.start && wayLength(f, m.x, m.z) < Infinity; });
  };
  const use = (f: FixtureDef): void => { life.used.add(f.id); happen(life, `use:${f.id}`); runPending(life); for (const id in life.pools) { const p = life.pools[id]!; if (!p.told) { p.start = p.end = 0; p.from = p.to; p.told = true; happen(life, `pool:${id}:${p.level}`); runPending(life); } }
    for (const p of life.pending) if (p.acts.some((a) => a.t === 'lift')) p.at = 0;
    runPending(life);
    for (const id in life.lifts) { const l = life.lifts[id]!; l.start = l.end = 0; l.from = l.to; }
    runLifts(life);
  };
  // Somebody gets up at a checkpoint only once the one has fallen who gives it, be it that one could walk there before.
  const gives = new Set(life.def.rules.filter((r) => r.do.some((a) => a.t === 'checkpoint' && a.id === (at as { id?: string }).id)).map((r) => r.on));
  for (const b of life.def.bosses.filter((x) => !x.optional && !x.last)) {
    if (within() && !life.def.bosses.some((x) => gives.has(`boss:${x.id}:down`) && life.bosses.get(x.id)!.state !== 'down')) break;
    const run = life.bosses.get(b.id)!, e = run.entity === null ? undefined : life.zone.enemies.get(run.entity);
    run.state = 'down';
    if (e) { removeEntity(life.zone, e.id); run.entity = null; }
    if (run.twin.id !== null) { removeEntity(life.zone, run.twin.id); run.twin.id = null; }
    happen(life, `boss:${b.id}:down`);
    runPending(life);
    // The lever he was standing before, or the next one would have to fall for a door that only waits for somebody's hand.
    for (const f of life.def.fixtures) if (isSwitch(f) && f.needs === `boss:${b.id}:down`) use(f);
  }
  for (const f of life.def.fixtures) if (isSwitch(f) && !life.used.has(f.id) && !within()) use(f);
  life.version++;
}
export const isSwitch = (f: FixtureDef): boolean => f.kind === 'lever' || f.kind === 'wheel' || (f.kind === 'bell' && !f.waits && f.rest === undefined);
