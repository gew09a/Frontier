import { AOI_LEAVE, CELL_M, FLYING, regionAt, type EnemySpawn, type RegionId } from '@frontier/shared';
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
}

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
  /** The one that fills what nobody owns. It is asked last. */
  wild: LifeSource | null;
  cells: Map<number, LiveCell>;
  /** Cells somebody is waiting for, nearest first. */
  queue: number[];
  queued: Set<number>;
  /** Who was killed and is not back yet: full key → server time. Outlives the cell. */
  graves: Map<string, number>;
  /** Enemies that no longer belong anywhere. They go as soon as they are calm. */
  leftovers: Set<number>;
  /** Player → the cell they were in when we last looked. */
  seenAt: Map<number, number>;
}

/** Alive before anybody can see it: the interest radius and a little more. */
const REACH = AOI_LEAVE + 22;
/** A cell stays this long after the last one has left: whoever only went around the hill finds it as it was. */
const STAY_MS = 25_000;
const LOOK_EVERY_TICKS = 10, CLEAN_EVERY_TICKS = 40;
/** Cells brought to life per tick, at least; more when many are waiting. */
const OPEN_PER_TICK = 6, OPEN_SHARE = 0.12;
/** Whoever races over the land at more than this, or passes high above it, sees nothing small, and wakes nothing. */
const RACING = 55, FAR_UP = 160;

const keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
const cellOf = (v: number): number => Math.floor(v / CELL_M);

export const createRegionLife = (wild: LifeSource | null = null): RegionLife => ({ sources: [], wild, cells: new Map(), queue: [], queued: new Set(), graves: new Map(), leftovers: new Set(), seenAt: new Map() });

/** From now on this source is asked as well. Cells that are alive already are asked again. */
export function addLife(zone: Zone, source: LifeSource): void {
  const life = zone.life;
  if (!life) throw new Error(`${zone.def.id} does not live by cells`);
  if (life.sources.some((s) => s.id === source.id)) throw new Error(`there is a source of life called ${source.id} already`);
  life.sources.push(source);
  for (const c of life.cells.values()) refresh(zone, life, c);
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
  if (life.queue.length > 0) {
    const n = Math.max(OPEN_PER_TICK, Math.ceil(life.queue.length * OPEN_SHARE));
    for (const key of life.queue.splice(0, n)) { life.queued.delete(key); open(zone, life, key); }
  }
  if (zone.tick % CLEAN_EVERY_TICKS === 7) clean(zone, life);
}

function look(zone: Zone, life: RegionLife, p: PlayerEntity): void {
  const { x, z } = p.move, here = keyOf(cellOf(x), cellOf(z)), moved = life.seenAt.get(p.id) !== here;
  if (!moved && (zone.tick + p.id) % LOOK_EVERY_TICKS !== 0) return;
  if (p.move.mode === FLYING && (Math.hypot(p.move.vx, p.move.vz) > RACING || p.move.y - zone.collision.height(x, z) > FAR_UP)) return;
  life.seenAt.set(p.id, here);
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
  for (const w of wanted) { life.queue.push(w.key); life.queued.add(w.key); }
}

function open(zone: Zone, life: RegionLife, key: number): void {
  if (life.cells.has(key)) return;
  const c: LiveCell = { cx: Math.floor(key / 8192) - 4096, cz: (key % 8192) - 4096, slots: new Map(), figures: new Map(), until: zone.now + STAY_MS };
  life.cells.set(key, c);
  refresh(zone, life, c);
}

const samePlace = (a: SpawnSlot['spawn'], b: EnemySpawn): boolean => a.enemy === b.enemy && a.x === b.x && a.z === b.z && a.level === b.level;

/** Bring a cell in line with what its sources say now. */
function refresh(zone: Zone, life: RegionLife, c: LiveCell): void {
  const spawns = new Map<string, CellSpawn>(), figures = new Map<string, CellFigure>();
  for (const s of life.wild ? [...life.sources, life.wild] : life.sources) {
    // One source with a mistake in it must not leave the country empty.
    try {
      const has = s.cell(c.cx, c.cz, zone);
      for (const e of has?.spawns ?? []) if (s !== life.wild || !life.sources.some((o) => o.owns?.(e.x, e.z))) spawns.set(`${s.id}/${c.cx},${c.cz}/${e.key}`, e);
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
const watched = (zone: Zone, x: number, z: number): boolean => zone.grid.query(x, z, AOI_LEAVE, near).some((e) => e.kind === 'player');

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
