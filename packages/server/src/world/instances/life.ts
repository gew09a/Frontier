import {
  buildNav, cellAt, clampPlayers, copyNav, forPlayers, gateColliderFor, groundFor, growField, mendNav, placed, sheetOf, startField, trueDx, xFor, blowScale, dressedLife, fitLifts, interruptibleCastScale, mistakeScale, navField, paceScale, poolLevel, resolveCollisions, straightWay, turningFloor, isFree, isWide, wayLength, wayPoint,
  type BossState, type CheckpointDef, type DungeonDef, type FixtureDef, type NavField, type NavGrid, type WireClock, type WireDungeon, type WirePool, type WireRide, type WireTurn,
} from '@frontier/shared';
import type { Drops, EnemyEntity, Entity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { removeEntity, type Zone } from '../../sim/zone.ts';
import { whoIs } from '../party/parties.ts';
import type { Calling } from './calls.ts';
import { commandBoss, createBosses, isInside, type BossRun } from './bosses.ts';
import { finishFixture, metaOfFixture, placeFixtures, useFixture } from './fixtures.ts';
import { forgetFallen, placePacks, pullPack, remeasure, someoneDied, someoneGaveUp, type PackRun } from './foes.ts';
import type { LiveHazard } from './hazards.ts';
import { startLifts, type LiftRun } from './lifts.ts';
import { remembers, undress } from './guise.ts';
import { lootOf } from './loot.ts';
import { createClocks } from './pulse.ts';
import { getsOff } from './rides.ts';
import { happen, runPending, type Pending, type Weighing } from './script.ts';
import { countWork } from './share.ts';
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
 *   pulse.ts     clocks, how well people notice things, hiding, lines on the floor
 *   rounds.ts    who goes on rounds, and who is sent somewhere
 *   lifts.ts     floors that go up and down
 *   rides.ts     being carried somewhere
 *   calls.ts     who calls for help, and who comes
 *   falls.ts     falling, and coming back from where there is no ground
 *   share.ts     for how many a fight is measured, and who has earned what
 *   twins.ts     two who must fall together
 *   carry.ts     being taken hold of and carried off
 *   guise.ts     being taken for somebody else, standing beside somebody, what stays in the memory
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
  /** Those one has got to, in a wide place; and that of them which is nearest to most of those who are alive: there one wakes up. Null: at `point`. */
  readonly reached: Set<string>; wakes: CheckpointDef | null;
  /** Who did how much in the last fight that was won. */
  before: ReadonlyMap<string, number>;
  /** So many are inside. What nobody has touched yet is measured for them. */
  size: number;
  readonly startedAt: number;
  endedAt: number | null;
  /** What the place goes by: the clocks, and in which phase each was seen last. */
  readonly clocks: Record<string, WireClock>; readonly phases: Map<string, string>;
  /** Hands on their senses that an act has put there, and until when; and those left by somebody who went by (`<sense>:<pack>`). */
  readonly hands: Map<string, number>; readonly passed: Map<string, number>;
  /** Players nobody notices, because they keep still beside something, or are taken for somebody else. */
  readonly hidden: Set<number>;
  /** Those who are taken for somebody else, or were a moment ago: until when (Infinity: they still are). */
  readonly guised: Map<number, number>;
  /** Who did something first (`use:<fixture>`, `been`), by whoIs. */
  readonly doers: Map<string, string>;
  /** Nobody fights any more but the last one. */
  truce: boolean;
  /** Packs that have been taken away, and do not come again. */
  readonly gone: Set<string>;
  calling: Calling[];
  /** Winds that have died down for good. */
  readonly quiet: readonly string[];
  /** Floors that go up and down. */
  readonly lifts: Record<string, LiftRun>;
  /** Who is on a boat, a rope or a line, by id. */
  readonly riders: Map<number, WireRide>;
  /** The ways, as the doors stand now. */
  readonly nav: NavGrid;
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
  /** Is there a shut door between here and there? What sweeps or bursts on one side of it does nothing on the other; bars let everything through. */
  parted(ax: number, az: number, bx: number, bz: number, y: number): boolean;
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
  /** Does he stand where one could see him from the other end of the place? */
  outside(e: Entity): boolean;
  /** Is this a square metre one can walk on? */
  free(x: number, z: number): boolean;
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

/** So much air over somebody, and he stands in a space one sees across from end to end, whatever its roof is made of. */
const GREAT_M = 15;
/** Enemies of one dungeon chase a handful of players at most: this many fields are kept, for as long as the doors stay as they are. */
const FIELDS = 16, REACH_M = 120;
/** The ways of each dungeon as it is when somebody comes in: worked out once, however many copies there are. */
const firstWays = new WeakMap<DungeonDef, NavGrid>();
/** So far beside a gate its shutting is felt, metres. */
const ROUND_GATE_M = 3;

export function createLife(zone: Zone, def: DungeonDef): DungeonLife {
  const ground = groundFor(def), shut = def.gates.filter((g) => !g.open);
  zone.collision.swap([], shut.map((g) => gateColliderFor(def, g.id)));
  let first = firstWays.get(def); if (!first) firstWays.set(def, first = buildNav(zone.collision, ground.inside));
  const still = { ...zone.collision }, nav = copyNav(first), spare: Uint16Array[] = [];
  const softer = new Map<string, EnemyEntity['def']['auto']>();
  const fields = new Map<number, NavField>(), told = new WeakMap<PlayerEntity, number>();
  /** Worked out from there as far as `from`. */
  const fieldTo = (to: number, x: number, z: number, from: number): NavField => {
    let f = fields.get(to);
    if (!f) {
      if (fields.size >= FIELDS) { const old = fields.keys().next().value!; spare.push(fields.get(old)!.dist); fields.delete(old); }
      fields.set(to, f = startField(nav, x, z, REACH_M, spare.pop()));
    }
    return growField(f, from);
  };
  const doors = def.gates.filter((g) => g.kind !== 'bars' && g.kind !== 'portcullis' && g.kind !== 'deep').map((g) => { const x = placed(def, g); return { id: g.id, x, z: g.z, y: zone.collision.height(x, g.z), h: g.h, half: g.w / 2 + 0.3, nx: Math.sin(g.yaw), nz: Math.cos(g.yaw) }; });
  const pools: DungeonLife['pools'] = {};
  for (const p of def.pools) { const y = p.levels[p.start]!; pools[p.id] = { from: y, to: y, start: 0, end: 0, level: p.start, told: true }; }

  const life: DungeonLife = {
    zone, def, pools, turning: {}, loads: new Map(), weighing: [], open: new Set(def.gates.filter((g) => g.open).map((g) => g.id)), used: new Set(), emptied: new Map(), bosses: new Map(), packs: new Map(), fixtures: new Map(), done: new Set(), pending: [], hazards: [], clocks: createClocks(def, zone.now), phases: new Map(), hands: new Map(), passed: new Map(), hidden: new Set(), guised: new Map(), doers: new Map(), truce: false, gone: new Set(), calling: [], riders: new Map(), lifts: startLifts(def.lifts), nav, reached: new Set([def.checkpoints[0]!.id]), wakes: null, rooms: new Set(),
    point: def.checkpoints[0]!, before: new Map(), size: 1, startedAt: zone.now, endedAt: null, version: 1,
    castScale: (e) => interruptibleCastScale(e.measuredFor || life.size),
    pace(e) { const n = e.measuredFor || life.size, own = e.post?.boss ? life.bosses.get(e.post.boss)?.def.pace : undefined; return paceScale(n, e.def.rank) * (own === undefined ? 1 : forPlayers(own, n)); },
    cost: (p, share, size, without) => dressedLife(p.classId, Math.min(p.level, def.levels[1])) * share * mistakeScale(size || life.size, without) * (def.mild?.mistake[clampPlayers(size || life.size) - 1] ?? 1),
    autoOf(e) { const a = e.def.auto, k = blowScale(e.measuredFor || life.size, e.without); if (k === 1) return a; const key = `${e.def.id}:${k}`; let s = softer.get(key); if (!s) softer.set(key, s = { ...a, base: a.base * k, coeff: a.coeff * k }); return s; },
    entrance: def.checkpoints[0]!,
    get checkpoint() { return life.wakes ?? life.point; },
    get quiet() { return (def.winds ?? []).flatMap((w) => (w.until && life.done.has(w.until) ? [w.id] : [])); },
    way(e, x, z) {
      const from = cellAt(nav, e.move.x, e.move.z), to = cellAt(nav, x, z);
      const way = from < 0 || to < 0 || from === to || straightWay(nav, from, to) ? null : wayPoint(fieldTo(to, x, z, from), e.move.x, e.move.z);
      if (way || sheetOf(x) === sheetOf(e.move.x)) return way;
      // On another floor, and no way there: to where it would be on this one.
      beside.x = xFor(e.move.x, x); beside.z = z; return beside;
    },
    within(e, p) {
      const run = life.bosses.get(e.post?.boss ?? e.post?.of ?? '');
      if (!run?.sealed?.length || isInside(run, life, p)) return true;
      // Outside of his rooms, but perhaps on this side of the door: in the doorway, on the stair behind him.
      const { x, z } = p.move, to = cellAt(nav, x, z);
      return to < 0 || wayLength(fieldTo(to, x, z, cellAt(nav, e.move.x, e.move.z)), e.move.x, e.move.z) < Infinity;
    },
    parted(ax, az, bx, bz, y) {
      for (const g of doors) {
        if (life.open.has(g.id)) continue;
        const a = (ax - g.x) * g.nx + (az - g.z) * g.nz, b = (bx - g.x) * g.nx + (bz - g.z) * g.nz; if (a * b >= 0) continue;
        const t = a / (a - b), side = (ax + (bx - ax) * t - g.x) * g.nz - (az + (bz - az) * t - g.z) * g.nx;
        if (Math.abs(side) < g.half && Math.abs(y - g.y) < g.h) return true;
      }
      return false;
    },
    holdsOn(e) { const run = life.bosses.get(e.post?.boss ?? (e.post?.twin ? e.post.of : undefined) ?? ''); return !!run && kneel(life, run, e); },
    risen: (p) => forgetFallen(life, p),
    command: (e) => { const run = e.post?.pack ? life.packs.get(e.post.pack) : undefined; return run ? (run.up > 0 || (run.follows ?? run.walk ?? run.errand) !== null) && e.ai.state === 'idle' : commandBoss(life, e); },
    pulled: (e, id) => pullPack(life, e, id),
    died: (e, earners) => someoneDied(life, e, earners),
    gaveUp: (e) => someoneGaveUp(life, e),
    worked: (e, id, amount) => countWork(life, e, id, amount),
    spoils: (e, p) => lootOf(life, e, p),
    use: (p, e, at) => useFixture(life, p, e, at),
    finished: (p, e) => finishFixture(life, p, e),
    meta: (p, e) => metaOfFixture(life, p, e),
    outside(e) { const r = zone.sleeps ? ground.roomAt(e.move.x, e.move.z) : null; return r !== null && (r.roof === 'open' || r.roof === 'water' || r.top - e.move.y > GREAT_M); },
    free: (x, z) => isFree(nav, x, z),
    stands(x, z) {
      if (!ground.inside(x, z)) return false;
      const p = resolveCollisions(zone.collision, x, z, 0.45);
      return Math.hypot(p.x - x, p.z - z) < 0.6 && ![...life.bosses.values()].some((b) => b.state === 'fight' && b.arena.has(ground.roomAt(x, z)?.id ?? ''));
    },
    entered(p) { told.delete(p); remeasure(life); if (def.leaves && remembers(p, def.leaves.mark)) { if (!life.doers.has('been')) life.doers.set('been', whoIs(p)); happen(life, 'been'); } },
    left(p) { told.delete(p); getsOff(life, p); undress(life, p); life.hidden.delete(p.id); p.outbox.push({ t: 'dungeon', state: null }); remeasure(life, p); },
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
      const c = gateColliderFor(def, id), g = def.gates.find((q) => q.id === id)!;
      if (open) { life.open.add(id); zone.collision.swap([c], []); } else { life.open.delete(id); zone.collision.swap([], [c]); }
      mendNav(nav, still, ground.inside, c.x, c.z, g.w / 2 + ROUND_GATE_M);
      for (const f of fields.values()) spare.push(f.dist);
      fields.clear();
      life.version++;
    },
    dispose() { fields.clear(); spare.length = 0; life.pending.length = 0; life.hazards = []; life.fixtures.clear(); life.packs.clear(); life.bosses.clear(); },
  };
  // The ways of enemies are found on what stays where it is.
  fitLifts(zone.collision, def, () => life, () => zone.now);
  if (def.turns?.length) zone.collision.turns = turningFloor(def, () => life.turning, () => zone.now);
  // Whoever is too far off to be seen does nothing that anybody could see (sim/systems/sleep.ts).
  zone.sleeps = isWide(def);
  createBosses(life);
  placePacks(life);
  placeFixtures(life);
  tellers.set(life, told);
  return life;
}

const beside = { x: 0, z: 0 };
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
  return { id: life.def.id, size: going?.fight.size || life.size, startedAt: life.startedAt, endedAt: life.endedAt, open: [...life.open], pools, ...(Object.keys(life.turning).length > 0 ? { turning: life.turning } : {}), ...(life.def.clocks?.length ? { clocks: { ...life.clocks } } : {}), ...(life.def.lifts?.some((l) => !l.by) ? { lifts: Object.fromEntries(Object.entries(life.lifts).map(([id, { from, to, start, end }]) => [id, { from, to, start, end }])) } : {}), ...(life.riders.size > 0 ? { riders: Object.fromEntries(life.riders) } : {}), ...(life.quiet.length > 0 ? { quiet: [...life.quiet] } : {}), ...(life.hidden.has(p.id) ? { hidden: true } : {}), ...(life.def.hiding?.look && life.hidden.size > 0 ? { covered: [...life.hidden] } : {}), used: [...life.used, ...life.emptied.get(whoIs(p)) ?? []], bosses, checkpoint: (life.wakes ?? life.point).id };
}

/** Whoever has died a third of the way back is not to run it all when the others are far ahead, and not to wake up far ahead when they have gone back. */
export function chooseBed(life: DungeonLife): void {
  const { zone, def } = life; if (!zone.sleeps || life.reached.size < 2) return;
  const beds = def.checkpoints.filter((c) => life.reached.has(c.id)), votes = new Map<CheckpointDef, number>();
  for (const p of zone.players.values()) if (p.state !== 'dead') { const room = groundFor(def).roomAt(p.move.x, p.move.z)?.id, near = beds.find((c) => room !== undefined && c.serves?.includes(room)) ?? beds.reduce((a, b) => (off(p, b) < off(p, a) ? b : a)); votes.set(near, (votes.get(near) ?? 0) + 1); }
  let best: CheckpointDef | null = null; for (const c of beds) if ((votes.get(c) ?? 0) >= Math.max(1, best ? votes.get(best)! : 0)) best = c;
  // Nobody is left: where they were last.
  if (best && best !== life.wakes) { life.wakes = best; life.version++; }
}
const off = (p: PlayerEntity, c: CheckpointDef): number => Math.hypot(trueDx(c.x, p.move.x), p.move.z - c.z);

export const levelNow = (life: DungeonLife, pool: string): number => poolLevel(life.pools[pool]!, life.zone.now);

function roomSpot(def: DungeonDef, room: string): { x: number; z: number; yaw: number } | null {
  const f = def.floors.find((x) => x.room === room);
  if (!f) {
    // A stretch of land: some place in it from which one can go on.
    const ground = groundFor(def), l = def.lands?.find((q) => q.room === room || q.places?.some((p) => p.room === room)), shape = l && (l.places?.findLast((p) => p.room === room)?.shape ?? l.outline); if (!l || !shape) return null;
    const [cx, cz] = [0, 1].map((k) => shape.reduce((s, p) => s + p[k]!, 0) / shape.length) as [number, number];
    for (const t of [0, 0.3, 0.6]) for (const [px, pz] of shape) { const x = placed(def, { x: cx + (px - cx) * t, ...(l.tier ? { tier: l.tier } : {}) }), z = cz + (pz - cz) * t; if (ground.roomAt(x, z)?.id === room) return { x, z, yaw: 0 }; }
    return null;
  }
  const [a, b] = [f.shape[0]!, f.shape[Math.floor(f.shape.length / 2)]!];
  return { x: placed(def, { x: a[0] + (b[0] - a[0]) * 0.3, ...(f.tier ? { tier: f.tier } : {}) }), z: a[1] + (b[1] - a[1]) * 0.3, yaw: 0 };
}

/** Dev: whatever bars the way to this room is dealt with, bosses in the order they are written, each with the levers that come after it. */
function clearBefore(life: DungeonLife, at: { x: number; z: number }): void {
  const ground = groundFor(life.def), start = life.def.checkpoints[0]!, within = (): boolean => wayLength(navField(buildNav(life.zone.collision, ground.inside, 0.5, true), at.x, at.z, 2400), start.x, start.z) < Infinity;
  const use = (f: FixtureDef): void => { life.used.add(f.id); happen(life, `use:${f.id}`); runPending(life); for (const id in life.pools) { const p = life.pools[id]!; if (!p.told) { p.start = p.end = 0; p.from = p.to; p.told = true; happen(life, `pool:${id}:${p.level}`); runPending(life); } } };
  // A lever with somebody standing guard over it is on the way to the first of them: else he and all after him would have to fall for a gate that only waits for a hand.
  for (const f of life.def.fixtures) if (isSwitch(f) && f.needs?.startsWith('pack:') && !within()) { life.done.add(f.needs); use(f); }
  for (const b of life.def.bosses.filter((x) => !x.optional && !x.last)) {
    if (within()) break;
    const run = life.bosses.get(b.id)!, e = run.entity === null ? undefined : life.zone.enemies.get(run.entity);
    run.state = 'down';
    if (e) { removeEntity(life.zone, e.id); run.entity = null; }
    happen(life, `boss:${b.id}:down`);
    runPending(life);
    // The lever he was standing before, or the next one would have to fall for a door that only waits for somebody's hand.
    for (const f of life.def.fixtures) if (isSwitch(f) && f.needs === `boss:${b.id}:down`) use(f);
  }
  for (const f of life.def.fixtures) if (isSwitch(f) && !life.used.has(f.id) && !within()) use(f);
  life.version++;
}
export const isSwitch = (f: FixtureDef): boolean => f.kind === 'lever' || f.kind === 'wheel';
