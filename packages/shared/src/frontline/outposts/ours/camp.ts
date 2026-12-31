import { DECK_M, TOWER_M } from './works.ts';
import type { Thing } from '../yard.ts';

/**
 * What an outpost of ours has behind the line, by stage: to the right, and ahead, where the line itself passes at `OURS.ahead`. A platform right behind it, a fire, tents, whatever is needed.
 * A strong point has more of everything, and what the others round it live on: the kitchen, the smith, the wagon, and the sheet under which the wounded lie.
 */
export const SMALL: readonly (readonly Thing[])[] = [
  [['campfire', 0, 0], ['ours_banner', 4.6, 7.4], ['crates', 3.8, -2.2, 0.3], ['log_pile', -4, -1.4, -0.5]],
  [['ours_tent', -6, -4.6, 0.8], ['ours_tent', 0.8, -7.4, 0.1], ['ours_tent', 6.8, -5, -0.8], ['weapon_rack', -6, 3, 1.1], ['sack_heap', 6, 1.4], ['barrels', -4.4, 8.4]],
  [['ours_deck', 0, 11.7], ['ours_tent', -10.6, 0.6, 1.3], ['barrels', 8.6, 8], ['hand_cart', 10.4, 1.6, 0.9], ['log_pile', -8.6, 8.8, 0.2], ['field_stumps', -13, -8]],
  [['ours_tent', 11.4, -8, -0.9], ['ours_tower', -12, 6, 0.1], ['ours_tent', -4.6, -12.6, 0.2], ['crates', 13.6, 5, 0.4]],
];
export const STRONG: readonly (readonly Thing[])[] = [
  [['campfire', 0, 0], ['ours_banner', 5, 7.6], ['ours_banner', -5, 7.6], ['crates', 3.8, -2.2, 0.3], ['log_pile', -4, -1.4, -0.5]],
  [['ours_kitchen', -8.4, 2.6, 0.4], ['ours_tent', -5.8, -5.4, 0.7], ['ours_tent', 0.6, -7.8, 0.1], ['ours_litters', 9.2, -10.4, -0.4], ['ours_tent', 6.4, -4.8, -0.8], ['weapon_rack', -4.4, 5.8, 0.6], ['sack_heap', 6.6, 1.2], ['barrels', -10.8, -0.4]],
  [['ours_deck', 0, 11.7], ['ours_forge', -12.6, -5.2, 0.9], ['ours_tower', 11.6, 5.4, 0], ['front_wagon', 13.4, -2.6, 1.1], ['ours_tent', -5.2, -12.4, 0.3], ['ours_tent', 1.4, -13.6, 0], ['weapon_rack', 6.4, 5.2, -0.5], ['crates', 9.6, 1.6, 0.8], ['cord_wood', -13.4, 2.6, 1.3], ['ours_tent', -11.2, -11, 0.7], ['log_pile', -9.4, 8.6, 0.2]],
  [['ours_tower', -13.8, 6.4, 0.1], ['ours_tent', 5, -18, -0.1], ['ours_tent', -1.6, -18.6, 0.1], ['ours_tent', -8, -17.4, 0.4], ['ours_stores', 16.4, 4.4, -1.2], ['ours_stores', -17, -1, 1.4], ['front_wagon', 17, -8, 0.6]],
];
/** Whoever is there and does not carry a spear: what he looks like, beside which of these things he works, and at what. None of them counts among the men. */
export interface Hand { readonly look: 'folk_smith' | 'folk_carter' | 'folk_miner' | 'folk_farmwife' | 'folk_monk' | 'folk_peddler'; readonly at: readonly [kind: Thing[0], right: number, ahead: number]; readonly doing: 'hammer' | 'chop' | 'warm' | 'talk' | 'dig'; readonly strong: boolean }
export const HANDS: readonly Hand[] = [
  { look: 'folk_smith', at: ['ours_forge', 0.55, -0.75], doing: 'hammer', strong: true }, { look: 'folk_farmwife', at: ['ours_kitchen', 0, -1.7], doing: 'warm', strong: true }, { look: 'folk_monk', at: ['ours_litters', -0.05, 2.1], doing: 'talk', strong: true },
  { look: 'folk_carter', at: ['front_wagon', 2, 0.6], doing: 'dig', strong: true }, { look: 'folk_miner', at: ['log_pile', 0.2, -1.4], doing: 'chop', strong: false },
];
export { DECK_M, TOWER_M };
