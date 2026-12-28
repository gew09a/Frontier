import { AT_HOME, type CraftDevCommand } from '@frontier/shared';
import { MATERIAL_LIST, OPEN_TRADES, pointsFor } from '@frontier/shared/crafts';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { setCrafts } from './state.ts';

/** Dev: a hand in every trade that is taught, and full stores. */
export function craftCommand(p: PlayerEntity, c: CraftDevCommand): string {
  if (c.hand !== undefined && AT_HOME) setCrafts(p, { ...p.crafts, now: [...OPEN_TRADES].slice(0, 2), trades: Object.fromEntries(OPEN_TRADES.map((t) => [t, pointsFor(c.hand!)])) });
  if (c.stores !== undefined) { p.inv = { ...p.inv, goods: { ...p.inv.goods, ...Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, c.stores!])) } }; if (c.stores === 0) p.inv = { ...p.inv, goods: Object.fromEntries(Object.entries(p.inv.goods).filter(([, n]) => n > 0)) }; sendInventory(p); }
  return `${c.hand !== undefined ? `Hand ${c.hand} in ${OPEN_TRADES.join(' and ')}. ` : ''}${c.stores !== undefined ? `${c.stores} of everything.` : ''}`;
}
