import type { FrontPart } from '../settle.ts';
import { greatArrived, greatFell, runGreat, settleGreat } from './great.ts';
import { runLife, settleLife } from './life.ts';

/** The country itself: what lives there and belongs to nobody. One line in parts.ts. */
export const wildOfTheShore: FrontPart = { id: 'wild', settle(zone) { settleLife(zone); settleGreat(zone); }, run(zone) { runLife(zone); runGreat(zone); }, arrived(zone, p) { greatArrived(zone, p); }, fell(zone, e, _slot, earners) { greatFell(zone, e, earners); } };
