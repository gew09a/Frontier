import { HALL, hasGift } from '@frontier/shared/frontline';
import { rise } from '../../../sim/ai/pastime.ts';
import { applyAura } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type SpawnSlot, type Zone } from '../../../sim/zone.ts';
import type { FrontSpawn } from '../war/people.ts';
import { warIn, type FrontWar } from '../war/state.ts';

/**
 * What a shrine does for them (shared/src/frontline/halls): of those who fall before the places it serves some get up again where they lie, once, with half
 * their life. Until then nobody counts them as fallen, and there is nothing on them to be taken.
 */
interface Down { body: number; slot: SpawnSlot; spawn: FrontSpawn; at: number }
interface Mending { down: Down[]; risen: Set<number> }
const all = new WeakMap<Zone, Mending>();
const of = (zone: Zone): Mending => { let m = all.get(zone); if (!m) all.set(zone, m = { down: [], risen: new Set() }); return m; };

/** Asked by the war before one of a camp counts as fallen. True: not yet. */
export function staysUp(f: FrontWar, e: EnemyEntity, slot: SpawnSlot | null, spawn: FrontSpawn): boolean {
  const { zone } = f, m = of(zone);
  if (m.risen.delete(e.id) || !slot || slot.retired || spawn.camp_ === 'captain' || f.war.nodes[spawn.front].phase !== 'enemy' || !hasGift(f.war, 'mends', spawn.front) || zone.rng() >= HALL.mends.share) return false;
  m.down.push({ body: e.id, slot, spawn, at: zone.now + HALL.mends.after });
  e.loot = null; e.corpseUntil = Math.max(e.corpseUntil, zone.now + HALL.mends.after + 1000);
  return true;
}
/** Every tick. `fell`: the place is not what it was, and he has stayed down after all. */
export function runMending(zone: Zone, fell: (spawn: FrontSpawn) => void): void {
  const m = all.get(zone), f = warIn(zone);
  if (!m || !f || m.down.length === 0) return;
  for (const d of m.down.filter((o) => zone.now >= o.at)) {
    m.down.splice(m.down.indexOf(d), 1);
    const body = zone.enemies.get(d.body);
    if (!body || d.slot.retired || d.slot.entityId !== null || f.war.nodes[d.spawn.front].phase !== 'enemy') { if (f.war.nodes[d.spawn.front].phase === 'enemy') fell(d.spawn); continue; }
    const { x, z, yaw } = body.move, e = createEnemy(zone.nextId(), body.def, body.level, x, z, yaw, d.slot.spawn.roam, d.slot, zone.collision);
    removeEntity(zone, body.id);
    e.home.x = d.slot.spawn.x; e.home.z = d.slot.spawn.z; e.hp = Math.round(e.stats.maxHp * HALL.mends.life);
    d.slot.entityId = e.id; m.risen.add(e.id);
    addEntity(zone, e); rise(zone, e);
    applyAura(zone, e, 'mended', snapshotAttacker(e), zone.now);
    emitAt(zone, { e: 'say', id: e.id, text: LINES[Math.floor(zone.rng() * LINES.length)]! }, x, z);
  }
}
const LINES = ['Again.', 'That was the first time.', 'It was warm there.', 'I had only just lain down.', 'Who was that?', 'Once more, then.'] as const;
