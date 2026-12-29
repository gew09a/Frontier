import type { NodeId } from '../types.ts';
import { HALL } from './tuning.ts';
import type { Gift } from './types.ts';

/** Which places have what of the halls that stand and are at work (rules.ts reckons it out); the war's own rules ask only this. */
export type Gifts = Readonly<Partial<Record<Gift, readonly NodeId[]>>>;
interface Given { readonly gifts?: Gifts }
export const hasGift = (w: Given, gift: Gift, node: NodeId): boolean => w.gifts?.[gift]?.includes(node) === true;
/** So many men more than there would be otherwise, in a camp and on the march. */
export const plentyAt = (w: Given, node: NodeId): number => (hasGift(w, 'feeds', node) ? HALL.feeds : 1);
