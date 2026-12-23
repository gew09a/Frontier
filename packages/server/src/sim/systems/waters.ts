import { PLAIN_ATTACKER, type Attacker } from '../combat/model.ts';
import { damage } from '../combat/damage.ts';
import type { PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import type { Zone } from '../zone.ts';

/** Water carries (shared/movement.ts does that), lava burns. */
const BURN_EVERY_TICKS = 10;
/** Share of all health per burn: five seconds from end to end, and out of it with a scar if one turns round at once. */
const BURN_SHARE = 0.1;
/** The heat reaches this far above it. */
const HEAT_M = 0.4;

export function runWaters(zone: Zone): void {
  if (zone.collision.water && zone.tick % BURN_EVERY_TICKS === 4) forEach(zone, zone.players, 'burning', burn);
}

function burn(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') return;
  const w = zone.collision.water!(p.move.x, p.move.z);
  if (!w || w.kind !== 'lava' || p.move.y > w.level + HEAT_M) return;
  // Nobody's doing: id 0 belongs to no entity.
  const by: Attacker = { ...PLAIN_ATTACKER, id: 0, owner: 0, kind: 'enemy', level: p.level, power: 0, crit: 0, done: 1, mending: 1, threat: 0 };
  damage(zone, by, p, { base: p.stats.maxHp * BURN_SHARE, coeff: 0, school: 'fire', abil: null, kind: 'dot' });
}
