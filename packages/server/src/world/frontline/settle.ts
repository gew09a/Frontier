import { keepCells, type FrontClientMsg, type ServerMsg } from '@frontier/shared';
import { frontCell, settleFrontline } from '@frontier/shared/frontline';
import { createRegionLife } from '../../sim/regions.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { SpawnSlot, Zone } from '../../sim/zone.ts';
import { cellsFor } from '../aldermark/settle.ts';
import type { Copies } from '../instances/copies.ts';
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
  /** The private copies there are of places inside (instances/copies.ts). */ copies?: Copies;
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
  /** F on somebody or something: true, it was yours. Then, for `startWork`, when the bar is full (null: not yours; false: too late), and what the prompt says. */
  use?(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): boolean;
  finish?(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean | null;
  meta?(zone: Zone, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> | null;
  /** What somebody asks for of the war itself (protocol/front.ts): true, it was yours. */
  ask?(zone: Zone, p: PlayerEntity, msg: FrontClientMsg): boolean;
  /** One of theirs has fallen; `earners`: whoever has a share in it. */
  fell?(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void;
  /** Where somebody wakes up who has fallen here. The first one who knows. */
  wake?(zone: Zone, x: number, z: number, p: PlayerEntity | null): { x: number; z: number; yaw: number } | null;
}

export function settleFront(zone: Zone, o: Omit<FrontContext, 'tell'>): void {
  // Walls and clearings of whatever stands here for ever: the page has them, and so has the helper that plants for a crowd.
  settleFrontline();
  // Finding a place for all of it takes half a second: now, and not when the first of them walks.
  frontCell(0, 0);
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
  for (const p of zone.players.values()) if (!f.here.has(p.id)) { f.here.add(p.id); for (const part of PARTS) try { part.arrived?.(zone, p); } catch (err) { broke(zone, part, err); } }
  if (f.here.size > zone.players.size) for (const id of f.here) if (!zone.players.has(id)) f.here.delete(id);
  for (const part of PARTS) try { part.run?.(zone); } catch (err) { broke(zone, part, err); }
}
export function leaveFront(zone: Zone): void { if (zone.front) for (const part of PARTS) try { part.leave?.(zone); } catch (err) { broke(zone, part, err); } }
/** One part with a mistake in it takes neither the others along nor what is saved: it is told like any other fault (sim/faults.ts). */
const broke = (zone: Zone, part: FrontPart, err: unknown): void => { zone.faults.push({ what: `the ${part.id} of the second world`, e: null, err }); };

// ── What the rest of the game asks ──────────────────────────────────────────────
export const frontUse = (zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): boolean => PARTS.some((q) => q.use?.(zone, p, e, at) ?? false);
export function frontFinish(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean | null { for (const q of PARTS) { const r = q.finish?.(zone, p, e) ?? null; if (r !== null) return r; } return null; }
export function frontMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> | null { for (const q of PARTS) { const m = q.meta?.(zone, p, e); if (m) return m; } return null; }
export function frontAsk(zone: Zone, p: PlayerEntity, msg: FrontClientMsg): void { if (zone.front) PARTS.some((q) => q.ask?.(zone, p, msg) ?? false); }
export function frontFell(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void { for (const q of PARTS) q.fell?.(zone, e, slot, earners); }
/** The nearest bed of all that somebody has for him here. */
export function frontWake(zone: Zone, x: number, z: number, p: PlayerEntity | null = null): { x: number; z: number; yaw: number } | null {
  let best: { x: number; z: number; yaw: number } | null = null; for (const q of PARTS) { const at = q.wake?.(zone, x, z, p); if (at && (!best || Math.hypot(at.x - x, at.z - z) < Math.hypot(best.x - x, best.z - z))) best = at; } return best;
}
