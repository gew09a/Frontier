import { keepCells, type ServerMsg } from '@frontier/shared';
import { createRegionLife } from '../../sim/regions.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { cellsFor } from '../aldermark/settle.ts';
import type { WorldSnapshot, WorldStore } from '../types.ts';
import { PARTS } from './parts.ts';

/**
 * The second world on the server: what takes the place of everything the Aldermark is settled with. The land lives by
 * cells as that one does (sim/regions.ts); who lives there, what is built and what is fought over is brought by the
 * parts, each with a line in parts.ts.
 */
export interface FrontContext {
  /** Null where nothing is saved. `store.saveFront` takes what has changed, `snapshot.front` is what was there. */
  store: WorldStore | undefined; snapshot: WorldSnapshot | null | undefined;
  /** To everybody in this world. */
  tell(msg: ServerMsg): void;
}
export interface FrontPart {
  id: string;
  /** Once, when the zone is opened. */
  settle?(zone: Zone, o: FrontContext): void;
  /** Every tick, after everybody has acted. */
  run?(zone: Zone): void;
  /** Somebody has come in, or back: he knows nothing yet. */
  arrived?(zone: Zone, p: PlayerEntity): void;
  /** Everything at once, before the server goes: whatever is not saved by then is lost. */
  leave?(zone: Zone): void;
}

export function settleFront(zone: Zone, o: Omit<FrontContext, 'tell'>): void {
  keepCells(cellsFor(0));
  zone.sleeps = true;
  zone.life = createRegionLife(null);
  zone.life.room = (people) => keepCells(cellsFor(people));
  zone.front = { here: new Set() };
  const ctx: FrontContext = { ...o, tell: (msg) => { for (const p of zone.players.values()) p.outbox.push(msg); } };
  for (const part of PARTS) part.settle?.(zone, ctx);
}

/** Zone system. Does nothing in any zone but this one. */
export function runFront(zone: Zone): void {
  const f = zone.front;
  if (!f) return;
  for (const p of zone.players.values()) if (!f.here.has(p.id)) { f.here.add(p.id); for (const part of PARTS) part.arrived?.(zone, p); }
  if (f.here.size > zone.players.size) for (const id of f.here) if (!zone.players.has(id)) f.here.delete(id);
  for (const part of PARTS) part.run?.(zone);
}
export const leaveFront = (zone: Zone): void => { if (zone.front) for (const part of PARTS) part.leave?.(zone); };
