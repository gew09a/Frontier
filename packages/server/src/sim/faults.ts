import type { Entity } from './entities.ts';
import { removeEntity, type Zone } from './zone.ts';

/**
 * One damaged character or a single confused enemy must never cost everybody else their game. All
 * per-entity work of a tick goes through `forEach`: whoever makes it fail is taken out on the spot,
 * and the rest of the tick goes on as if they had not been there.
 */
export interface Fault { what: string; e: Entity | null; err: unknown }

/** An enemy that broke is replaced, but not at once: it may break again. */
const REPLACE_AFTER_MS = 30_000;

export function forEach<E extends Entity>(zone: Zone, all: ReadonlyMap<number, E>, what: string, step: (zone: Zone, e: E) => void): void {
  for (const e of all.values()) {
    if (zone.broken.size > 0 && zone.broken.has(e.id)) continue;
    try { step(zone, e); } catch (err) { takeOut(zone, e, what, err); }
  }
}

/** Players leave through the gateway, which saves them first; until then they are left alone. */
export function takeOut(zone: Zone, e: Entity, what: string, err: unknown): void {
  zone.faults.push({ what, e, err });
  if (e.kind === 'player') { zone.broken.add(e.id); return; }
  removeEntity(zone, e.id);
  zone.telegraphs = zone.telegraphs.filter((t) => t.by.id !== e.id);
  for (const slot of zone.slots) if (slot.entityId === e.id) { slot.entityId = null; slot.respawnAt = zone.now + REPLACE_AFTER_MS; }
}

export const describeFault = ({ what, e, err }: Fault): string =>
  `${what} failed${e ? ` for ${e.name} (${e.kind} ${e.id}${e.kind === 'player' && e.characterId ? `, character ${e.characterId}` : ''}, level ${e.level}, at ${e.move?.x?.toFixed(1)}, ${e.move?.z?.toFixed(1)})` : ''}: ${err instanceof Error ? err.stack : String(err)}`;
