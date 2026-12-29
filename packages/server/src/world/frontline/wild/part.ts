import { sendInventory } from '../../../sim/combat/loot.ts';
import { changePurse } from '../../purse.ts';
import type { FrontPart } from '../settle.ts';
import { campMeta, campWake, finishCamp, runCamps, settleCamps, told, useCamp } from './camp.ts';
import { delveFell, runDelves, settleDelves } from './delves.ts';
import { greatArrived, greatFell, runGreat, settleGreat } from './great.ts';
import { runLife, settleLife } from './life.ts';

/** The country itself: what lives there and belongs to nobody. One line in parts.ts. */
export const wildOfTheShore: FrontPart = { id: 'wild', settle(zone) { settleLife(zone); settleGreat(zone); settleCamps(zone); settleDelves(zone); }, run(zone) { runLife(zone); runGreat(zone); runCamps(zone); runDelves(zone); }, arrived(zone, p) {
    greatArrived(zone, p); told(zone, p);
    // Whoever came before there was such a thing has not got one.
    if (p.front && !p.inv.goods.camp_kit) { p.inv = changePurse(p.inv, 0, { camp_kit: 1 }); sendInventory(p); }
  },
  use: useCamp, finish: finishCamp, meta: campMeta, wake: campWake, fell(zone, e, _slot, earners) { greatFell(zone, e, earners); delveFell(zone, e, earners); } };
