import { performance } from 'node:perf_hooks';
import { CELL_M, FLYING, OUT_OF_SIGHT_M, isUnder, regionAt, xFor, type EnemySpawn, type RegionId } from '@frontier/shared';
import { acrossFrom } from './combat/rules.ts';
import type { Entity, NpcEntity, PlayerEntity } from './entities.ts';
import { addEntity, createSlot, removeEntity, type SpawnSlot, type Zone } from './zone.ts';

/**
 * Life for a land too big to be alive all at once. Enemies, people and things belong to cells of 64 m.
 * A cell comes to life when somebody gets near, lives while anybody is there, and is put away some time
 * after the last one has left. What it costs follows the players, not the map.
 *
 * Whoever wants something to live somewhere adds a LifeSource (`addLife`). It is asked cell by cell, and
 * has to give the same answer for the same state of the world: the same keys above all, because a key is
 * how the zone knows that the wolf it is asked for is the one that was killed two minutes ago.
 */
export interface CellSpawn extends EnemySpawn {
  /** Unique within source and cell, and always the same for the same enemy. */
  key: string;
}
/** A person or a thing. `make` builds the entity, usually with createNpc; it must not add it to the zone. */
export interface CellFigure { key: string; make(zone: Zone): NpcEntity }
export interface CellLife { spawns?: readonly CellSpawn[]; figures?: readonly CellFigure[] }

export interface LifeSource {
  /** Unique. Part of the memory of who has been killed when. */
  id: string;
  /** What lives in this cell right now. Asked when somebody comes near, and again after `stir`. Null: nothing. */
  cell(cx: number, cz: number, zone: Zone): CellLife | null;
  /** This place is taken care of: the default wild population leaves it alone. */
  owns?(x: number, z: number): boolean;
  /** Stronger: somebody lives here now, and no other source puts anything hostile on this ground. */
  home?(x: number, z: number): boolean;
  /** Trouble: it asks nobody whose home that is. */
  anywhere?: true;
  /** For caves (shared/caves/under.ts). The others are asked about the land only: below it they would find the same country once more, and put wolves into the rock. */
  below?: boolean;
}

/**
 * For whoever would rather put people and things there by hand than list them: `settle` when a cell comes
 * to life, after its spawns are known, `leave` when it is put away again. What `settle` adds, `leave` has
 * to take away; it is called once for each.
 */
export interface CellHook { id: string; settle(zone: Zone, cx: number, cz: number): void; leave(zone: Zone, cx: number, cz: number): void }

interface LiveCell {
  cx: number; cz: number;
  /** Full key → slot. */
  slots: Map<string, SpawnSlot>;
  /** Full key → entity id. */
  figures: Map<string, number>;
  /** Somebody was near until then, and a while longer. */
  until: number;
}

export interface RegionLife {
  sources: LifeSource[];
  hooks: CellHook[];
  /** Told now and then how many people there are to remember ground for. */
  room?: (people: number) => void;
  /** The one that fills what nobody owns. It is asked last. */
  wild: LifeSource | null;
  cells: Map<number, LiveCell>;
  /** Cells somebody is waiting for, nearest first; `mixed`: more have been added since they were last put in order. */
  queue: number[];
  mixed: boolean;
  queued: Set<number>;
  /** Who was killed and is not back yet: full key → server time. Outlives the cell. */
  graves: Map<string, number>;
  /** Enemies that no longer belong anywhere. They go as soon as they are calm. */
  leftovers: Set<number>;
  /** Player → the cell they were in when we last looked. */
  seenAt: Map<number, number>;
}

/** Alive before anybody can see it: the edge of sight and a little more. */
const REACH = OUT_OF_SIGHT_M + 16;
/** A cell stays this long after the last one has left: whoever only went around the hill finds it as it was. */
const STAY_MS = 25_000;
const LOOK_EVERY_TICKS = 10, CLEAN_EVERY_TICKS = 40;
/** The walls and trees of a cell nobody has bumped into for a minute are forgotten. */
const TIDY_EVERY_TICKS = 300, TIDY_KEEP = 4;
/** Milliseconds of a tick for bringing cells to life. Planting the trees of one can take several of them, and there is always time for one more cell. */
const OPEN_MS = 4;
/** Whoever races over the land at more than this, or passes high above it, sees nothing small, and wakes nothing. */
const RACING = 55, FAR_UP = 160;
/** But whoever races between the trees should find them planted. */
const LOW = 70;

const keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
const cxOf = (key: number): number => Math.floor(key / 8192) - 4096, czOf = (key: number): number => (key % 8192) - 4096;
const cellOf = (v: number): number => Math.floor(v / CELL_M);

export const createRegionLife = (wild: LifeSource | null = null): RegionLife => ({ sources: [], hooks: [], wild, cells: new Map(), queue: [], mixed: false, queued: new Set(), graves: new Map(), leftovers: new Set(), seenAt: new Map() });

/** From now on this source is asked as well. Cells that are alive already are asked again. */
export function addLife(zone: Zone, source: LifeSource): void {
  const life = zone.life;
  if (!life) throw new Error(`${zone.def.id} does not live by cells`);
  if (life.sources.some((s) => s.id === source.id)) throw new Error(`there is a source of life called ${source.id} already`);
  life.sources.push(source);
  for (const c of life.cells.values()) refresh(zone, life, c);
}

/** From now on this one is told as well, first of all about the cells that are alive already. */
export function addCellHook(zone: Zone, hook: CellHook): void {
  const life = zone.life;
  if (!life) throw new Error(`${zone.def.id} does not live by cells`);
  life.hooks.push(hook);
  for (const c of life.cells.values()) tell(zone, hook, 'settle', c);
}
/** One of them with a mistake in it must not leave the country empty. */
function tell(zone: Zone, hook: CellHook, what: 'settle' | 'leave', c: LiveCell): void {
  if (isUnder((c.cx + 0.5) * CELL_M)) return;
  try { hook[what](zone, c.cx, c.cz); } catch (err) { zone.faults.push({ what: `${hook.id} ${what} cell ${c.cx}, ${c.cz}`, e: null, err }); }
}

/** For content about one region: asked only for cells whose middle lies in it. */
export const inRegion = (region: RegionId, cell: LifeSource['cell']): LifeSource['cell'] => (cx, cz, zone) => (regionAt((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M) === region ? cell(cx, cz, zone) : null);

/**
 * Something has changed around here (a camp was cleared for good, a village has grown): cells that are
 * alive are asked again. Those with the same keys stay as they are, new ones appear, the others go.
 */
export function stir(zone: Zone, x: number, z: number, r: number): void {
  const { life } = zone;
  if (life) for (const c of life.cells.values()) if (distanceTo(c.cx, c.cz, x, z) <= r) refresh(zone, life, c);
}

/** Metres from a point to the nearest edge of a cell; 0 inside. */
function distanceTo(cx: number, cz: number, x: number, z: number): number {
  const dx = Math.max(cx * CELL_M - x, 0, x - (cx + 1) * CELL_M), dz = Math.max(cz * CELL_M - z, 0, z - (cz + 1) * CELL_M);
  return Math.hypot(dx, dz);
}

/** Zone system, before the spawner: cells come to life around players, and are put away behind them. */
export function runLife(zone: Zone): void {
  const { life } = zone;
  if (!life) return;
  for (const p of zone.players.values()) look(zone, life, p);
  if (life.queue.length > 0) openSome(zone, life);
  if (zone.tick % CLEAN_EVERY_TICKS === 7) clean(zone, life);
  if (zone.tick % TIDY_EVERY_TICKS === 11) { zone.land?.tidy(TIDY_KEEP); life.room?.(zone.players.size); }
}

/** Whoever has just been set down somewhere else does not wait for the edge of the place he has left. */
function putInOrder(zone: Zone, life: RegionLife): void {
  const far = (key: number): number => { let d = Infinity; for (const p of zone.players.values()) d = Math.min(d, distanceTo(cxOf(key), czOf(key), xFor((cxOf(key) + 0.5) * CELL_M, p.move.x), p.move.z)); return d; };
  const all = life.queue.map((key) => ({ key, d: far(key) })).sort((a, b) => a.d - b.d);
  life.queue = [];
  for (const { key, d } of all) if (d <= REACH) life.queue.push(key); else life.queued.delete(key);
  life.mixed = false;
}

/** The trees first, one cell at a time, and what lives between them when they stand. What does not fit into this tick waits for the next. */
function openSome(zone: Zone, life: RegionLife): void {
  if (life.mixed) putInOrder(zone, life);
  const end = performance.now() + OPEN_MS, rest: number[] = [];
  let i = 0;
  for (; i < life.queue.length && performance.now() < end; i++) {
    const key = life.queue[i]!;
    // Still being planted, here or by somebody else: others first.
    if (zone.land && zone.land.warm((cxOf(key) + 0.5) * CELL_M, (czOf(key) + 0.5) * CELL_M, 0, 1) > 0) { rest.push(key); continue; }
    life.queued.delete(key);
    open(zone, life, key);
  }
  life.queue = [...rest, ...life.queue.slice(i)];
}

function look(zone: Zone, life: RegionLife, p: PlayerEntity): void {
  // Near a mouth both sides of it are alive, or whoever steps over the line would see them appear.
  const off = zone.underland ? acrossFrom(p.move.x, p.move.z, REACH) : 0;
  lookFrom(zone, life, p, p.move.x);
  if (off !== 0) keepAlive(life, zone, p.move.x + off, p.move.z);
}
function lookFrom(zone: Zone, life: RegionLife, p: PlayerEntity, x: number): void {
  const { z } = p.move, here = keyOf(cellOf(x), cellOf(z)), moved = life.seenAt.get(p.id) !== here;
  if (!moved && (zone.tick + p.id) % LOOK_EVERY_TICKS !== 0) return;
  if (p.move.mode === FLYING && Math.hypot(p.move.vx, p.move.vz) > RACING && p.wire.h < LOW) zone.land?.warm(x + p.move.vx, z + p.move.vz, 0, 1);
  if (p.move.mode === FLYING && (Math.hypot(p.move.vx, p.move.vz) > RACING || p.move.y - zone.collision.height(x, z) > FAR_UP)) return;
  life.seenAt.set(p.id, here);
  keepAlive(life, zone, x, z);
}
/** What lies within sight of a place lives, and goes on living for a while. */
function keepAlive(life: RegionLife, zone: Zone, x: number, z: number): void {
  const until = zone.now + STAY_MS, wanted: { key: number; d: number }[] = [];
  for (let cx = cellOf(x - REACH); cx <= cellOf(x + REACH); cx++) {
    for (let cz = cellOf(z - REACH); cz <= cellOf(z + REACH); cz++) {
      const d = distanceTo(cx, cz, x, z);
      if (d > REACH) continue;
      const key = keyOf(cx, cz), c = life.cells.get(key);
      if (c) c.until = until; else if (!life.queued.has(key)) wanted.push({ key, d });
    }
  }
  wanted.sort((a, b) => a.d - b.d);
  for (const w of wanted) { life.queue.push(w.key); life.queued.add(w.key); life.mixed = true; }
}

function open(zone: Zone, life: RegionLife, key: number): void {
  if (life.cells.has(key)) return;
  const c: LiveCell = { cx: cxOf(key), cz: czOf(key), slots: new Map(), figures: new Map(), until: zone.now + STAY_MS };
  life.cells.set(key, c);
  refresh(zone, life, c);
  for (const h of life.hooks) tell(zone, h, 'settle', c);
}

const samePlace = (a: SpawnSlot['spawn'], b: EnemySpawn): boolean => a.enemy === b.enemy && a.x === b.x && a.z === b.z && a.level === b.level;

/** Bring a cell in line with what its sources say now. */
function refresh(zone: Zone, life: RegionLife, c: LiveCell): void {
  const spawns = new Map<string, CellSpawn>(), figures = new Map<string, CellFigure>();
  const below = isUnder((c.cx + 0.5) * CELL_M);
  for (const s of life.wild ? [...life.sources, life.wild] : life.sources) {
    if (below !== (s.below ?? false)) continue;
    // One source with a mistake in it must not leave the country empty.
    try {
      const has = s.cell(c.cx, c.cz, zone);
      for (const e of has?.spawns ?? []) if ((s !== life.wild || !life.sources.some((o) => o.owns?.(e.x, e.z))) && (s.anywhere || !life.sources.some((o) => o !== s && o.home?.(e.x, e.z)))) spawns.set(`${s.id}/${c.cx},${c.cz}/${e.key}`, e);
      for (const f of has?.figures ?? []) figures.set(`${s.id}/${c.cx},${c.cz}/${f.key}`, f);
    } catch (err) { zone.faults.push({ what: `life of ${s.id} in cell ${c.cx}, ${c.cz}`, e: null, err }); }
  }
  let gone = false;
  for (const [key, slot] of c.slots) {
    const now = spawns.get(key);
    if (now && samePlace(slot.spawn, now)) { spawns.delete(key); continue; }
    retire(life, slot);
    c.slots.delete(key);
    gone = true;
  }
  if (gone) zone.slots = zone.slots.filter((s) => !s.retired);
  for (const [key, spawn] of spawns) {
    const slot = createSlot(spawn, life.graves.get(key) ?? 0);
    life.graves.delete(key);
    c.slots.set(key, slot);
    zone.slots.push(slot);
  }
  for (const [key, id] of c.figures) if (figures.has(key) && zone.npcs.has(id)) figures.delete(key); else { removeEntity(zone, id); c.figures.delete(key); }
  for (const [key, f] of figures) {
    const e = f.make(zone);
    addEntity(zone, e);
    c.figures.set(key, e.id);
  }
}

function retire(life: RegionLife, slot: SpawnSlot): void {
  slot.retired = true;
  if (slot.entityId !== null) life.leftovers.add(slot.entityId);
}

const near: Entity[] = [];
const watched = (zone: Zone, x: number, z: number): boolean => zone.grid.query(x, z, OUT_OF_SIGHT_M, near).some((e) => e.kind === 'player');

/** Put away what nobody has been near for a while. Whoever is still in a fight, or in somebody's sight, holds the cell a little longer. */
function clean(zone: Zone, life: RegionLife): void {
  let gone = false;
  for (const [key, c] of life.cells) {
    if (zone.now < c.until) continue;
    let busy = false;
    for (const s of c.slots.values()) {
      const e = s.entityId === null ? undefined : zone.enemies.get(s.entityId);
      if (e && (e.state !== 'idle' || watched(zone, e.move.x, e.move.z))) { busy = true; break; }
    }
    if (busy) { c.until = zone.now + STAY_MS / 5; continue; }
    for (const [name, s] of c.slots) {
      s.retired = true;
      if (s.entityId !== null) removeEntity(zone, s.entityId); else if (s.respawnAt > zone.now) life.graves.set(name, s.respawnAt);
    }
    for (const id of c.figures.values()) removeEntity(zone, id);
    for (const h of life.hooks) tell(zone, h, 'leave', c);
    life.cells.delete(key);
    gone = true;
  }
  if (gone) zone.slots = zone.slots.filter((s) => !s.retired);
  for (const id of life.leftovers) {
    const e = zone.enemies.get(id);
    if (!e || e.state === 'dead') life.leftovers.delete(id); else if (e.state === 'idle') { removeEntity(zone, id); life.leftovers.delete(id); }
  }
  for (const [name, at] of life.graves) if (at <= zone.now) life.graves.delete(name);
  for (const id of life.seenAt.keys()) if (!zone.players.has(id)) life.seenAt.delete(id);
}
