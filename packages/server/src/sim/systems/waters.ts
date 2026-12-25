import { BREATH, DIVING, SWIM_DEPTH, airLeft, type Air } from '@frontier/shared';
import { nobody } from '../combat/model.ts';
import { damage } from '../combat/damage.ts';
import type { PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import type { Zone } from '../zone.ts';

/** Water carries (shared/movement.ts does that), and takes one's breath below it; lava burns. */
const BURN_EVERY_TICKS = 10;
/** Share of all health per burn: five seconds from end to end, and out of it with a scar if one turns round at once. */
const BURN_SHARE = 0.1;
/** The heat reaches this far above it. */
const HEAT_M = 0.4;
/** What the blow is called that whoever stays down gets. */
export const DROWNING = 'drowning';

export function runWaters(zone: Zone): void {
  if (!zone.collision.water) return;
  if (zone.tick % BURN_EVERY_TICKS === 4) forEach(zone, zone.players, 'burning', burn);
  forEach(zone, zone.players, 'breathing', breathe);
}

function burn(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') return;
  const w = zone.collision.water!(p.move.x, p.move.z);
  if (!w || w.kind !== 'lava' || p.move.y > w.level + HEAT_M) return;
  damage(zone, nobody(p.level), p, { base: p.stats.maxHp * BURN_SHARE, coeff: 0, school: 'fire', abil: null, kind: 'dot' });
}

/** When the next blow falls on whoever has no breath left. */
const nextGasp = new WeakMap<PlayerEntity, number>();

/** Is the head under water? */
export function isUnder(zone: Zone, p: PlayerEntity): boolean {
  if (p.move.mode !== DIVING) return false;
  const { collision: c } = zone, w = (c.under ?? c).water!(p.move.x, p.move.z);
  return w !== null && p.move.y < w.level - SWIM_DEPTH - BREATH.head;
}

function breathe(zone: Zone, p: PlayerEntity): void {
  const { air = null } = p.self, under = p.state !== 'dead' && isUnder(zone, p);
  if (air === null && !under) return;
  if (p.state === 'dead') { p.self.air = null; nextGasp.delete(p); return; }
  const left = air ? airLeft(air, zone.now) : BREATH.seconds, rate = under ? -1 : BREATH.back;
  if (!under) nextGasp.delete(p);
  if (!under && left >= BREATH.seconds) { p.self.air = null; return; }
  if (!air || air.rate !== rate) p.self.air = { left, at: zone.now, rate, max: BREATH.seconds } satisfies Air;
  if (!under || left > 0) return;
  const due = nextGasp.get(p) ?? zone.now;
  if (zone.now < due) return;
  nextGasp.set(p, due + BREATH.hurtMs);
  damage(zone, nobody(p.level), p, { base: p.stats.maxHp * BREATH.share, coeff: 0, school: 'frost', abil: DROWNING, kind: 'dot' });
}
