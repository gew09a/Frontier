import type { FrontPart } from '../settle.ts';
import { runLife, settleLife } from './life.ts';

/** The country itself: what lives there and belongs to nobody. One line in parts.ts. */
export const wildOfTheShore: FrontPart = { id: 'wild', settle(zone) { settleLife(zone); }, run(zone) { runLife(zone); } };
