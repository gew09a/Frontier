import { nookAt, type Nook } from '@frontier/shared';
import { grantXp } from '../../sim/combat/progression.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';

/** Somebody has found a way in, or up. It is kept with the finds of the continent, which are saved with the character, and stays between the two of them: no map shows it. */
export function lookInside(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') return;
  const n = nookAt(p.move.x, p.move.z);
  if (n && p.finds[n.id] === undefined) reward(zone, p, n);
}
function reward(zone: Zone, p: PlayerEntity, n: Nook): void {
  p.finds = { ...p.finds, [n.id]: 2 };
  emitAt(zone, { e: 'nook', id: n.id }, p.move.x, p.move.z, p.id);
  grantXp(zone, p, n.xp, 'discovery');
  if (!n.coins && !n.goods) return;
  p.inv = changePurse(p.inv, n.coins ?? 0, n.goods);
  emitAt(zone, { e: 'loot', items: [], coins: n.coins ?? 0, ...(n.goods ? { goods: n.goods } : {}), from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}
