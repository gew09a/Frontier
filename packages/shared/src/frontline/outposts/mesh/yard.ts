import type { StructureKind } from '../../../frontier/layout.ts';
import type { FrontPlan } from '../../types.ts';
import { hasNet, netOf, siteNo } from '../net.ts';
import type { Thing } from '../yard.ts';
import type { OutpostDef } from '../types.ts';
import { isKey } from './keys.ts';

/** How a camp of theirs is laid out: two fires, tents round them, cages, a wagon; then stakes and lookouts towards us; then the walls. By stage, as in yard.ts, to the right and ahead in metres; ahead is where we come from. */
export const isCampGround = (plan: FrontPlan, p: OutpostDef): boolean => { if (!hasNet(plan)) return false; const net = netOf(plan); return isKey(net, siteNo(net, p.id)); };
export const CAMP_R = 27, /** So much further out than those of a small fort lie its walls. */ CAMP_WALLS = 1.5;
export const CAMP: readonly (readonly Thing[])[] = [
  [['campfire', 0, 0], ['vhar_post', -3, -3.4, 0.4], ['war_tent', -7.4, -4.6, 0.95], ['log_pile', 4.2, -2.4, 0.5], ['sack_heap', -4, 2.2], ['war_tent', 7.2, -5.4, -1]],
  [['war_tent', 0.4, -9.4, 0], ['campfire', -15.5, -9.5], ['war_tent', -21.4, -13, 0.9], ['war_tent', -14, -16.6, 0.1], ['vhar_banner', -3.4, 6.4], ['weapon_rack', -9.6, 2.8, 1.1], ['vhar_cages', 13.8, -3.4, -1.35], ['war_tent', 9.6, -12.8, -0.5], ['pelt_rack', -10.4, -10, 0.7], ['vhar_torch', 5.6, 7.6], ['crates', 3.8, -6.8, 0.3], ['front_wagon', 17.6, -11, 0.4], ['vhar_torch', -12.8, -4.2]],
  [['field_stakes', -13.6, 20.4, 0.35], ['field_half_palisade', -7.4, 22, 0.15], ['field_stumps', -23.5, -3], ['field_half_palisade', -1.8, 23, 0], ['field_lookout', -16.8, 7, 0.6], ['field_stakes', 4.8, 22.8, -0.1], ['field_half_palisade', 10.8, 21, -0.3], ['war_tent', -6.8, -19.4, 0.2], ['field_stakes', 16.8, 16.8, -0.7], ['vhar_mast', 3, -16.4], ['field_lookout', 16.8, 5.6, -0.6], ['field_stakes', -20.2, 14.8, 0.8], ['field_stumps', 21.6, -16, 1], ['vhar_mask', 7, 14.6, -0.2], ['vhar_shackles', 10.6, 1.6]],
  [['war_tent', 1.4, -22, 0, 1.55], ['vhar_firetower', -20.6, 0.4], ['weapon_rack', 8, 3.4, -1.2], ['ember_brazier', -6, 12.6], ['war_tent', 18.4, -17.8, -0.8], ['ember_brazier', 6.4, 12.2], ['host_rack', -11, 9, 0.6]],
] satisfies readonly (readonly (readonly [StructureKind, number, number, number?, number?])[])[];
/** Who is where, the most needed first: at which fire he sits, or where he stands and which way he looks; and who comes together with whom. */
export type CampPost = { readonly fire: 0 | 1; readonly pack: number } | { readonly gate: -1 | 1; readonly pack: number } | { readonly at: readonly [right: number, ahead: number]; readonly look: number; readonly pack: number } | { readonly round: readonly (readonly [number, number])[]; readonly pack: number };
export const CAMP_FIRES = [[0, 0], [-15.5, -9.5]] as const;
export const CAMP_POSTS: readonly CampPost[] = [
  { fire: 0, pack: 0 }, { fire: 0, pack: 0 }, { gate: -1, pack: 2 }, { at: [2.6, 14.6], look: 0, pack: 2 }, { fire: 1, pack: 1 }, { fire: 1, pack: 1 }, { round: [[-20, 8], [-9, 17.4], [8, 17.6], [19.6, 9]], pack: 3 }, { gate: 1, pack: 2 }, { fire: 0, pack: 0 },
  { fire: 1, pack: 1 }, { at: [-18.6, 3.6], look: -1.1, pack: 4 }, { at: [18.8, 1.2], look: 1.2, pack: 5 }, { round: [[21, -6], [14, -20], [-4, -25], [-21, -18]], pack: 6 }, { at: [10.8, -1], look: 1.6, pack: 5 }, { at: [-9, 16.8], look: 0, pack: 4 }, { at: [10.4, 15.6], look: 0.1, pack: 5 },
  { at: [4, -13], look: 2.9, pack: 6 }, { at: [-23.6, -8], look: -1.5, pack: 1 }, { at: [6.4, -9.8], look: 2, pack: 7 }, { at: [-9, -21.4], look: 3.1, pack: 6 }, { at: [15, -15.4], look: 2.4, pack: 7 }, { fire: 0, pack: 0 }, { at: [-14.4, 13], look: -0.5, pack: 4 }, { at: [14.8, 12.4], look: 0.6, pack: 3 }, { fire: 1, pack: 7 }, { at: [-3, -14.6], look: 0.4, pack: 7 },
];
/** Where a party stands that gathers there to push back (push/back.ts): three ranks before the tents, looking towards us, to the right and ahead. They are taken before everything but the first `CAMP_KEEPS` places then, and never otherwise. */
export const CAMP_RANKS: readonly (readonly [right: number, ahead: number])[] = [8.8, 10.9, 13].flatMap((ahead) => [0, -2, 2, -4, 4].map((right) => [right, ahead] as const)), CAMP_KEEPS = 9;
