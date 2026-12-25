import { cos, hypot, sin } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import type { CampLook, Piece } from './draft.ts';

/** Set pieces: what stands around a fire, a grave or a wreck. Metres right of and before the middle; the plan turns each some other way. */
/** A circle on purpose: only for what people have put up as one. */
const ring = (kind: StructureKind, n: number, d: number, from = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const a = from + (i / n) * Math.PI * 2; return [kind, sin(a) * d, cos(a) * d, a + Math.PI]; });

/** Round a fire, but everybody where they found room. */
const round = (kind: StructureKind, n: number, d: number, r: Rng): Piece[] => { const from = r() * 6; return Array.from({ length: n }, (_, i): Piece => { const a = from + ((i + (r() - 0.5) * 0.5) / n) * Math.PI * 1.7, k = d * (0.88 + r() * 0.45); return [kind, sin(a) * k, cos(a) * k, a + Math.PI + (r() - 0.5) * 0.7]; }); };

const LOOKS: Readonly<Record<Extract<CampLook, string>, (rng: Rng) => readonly Piece[]>> = {
  bare: () => [],
  fire: () => [['campfire', 0, 0], ['tent', -3.6, -2.4, 1], ['crates', 2.6, -2.8]],
  tents: (r) => [['campfire', 0, 0], ...round('tent', 3, 5.6, r), ['crates', 3, -1.6], ['barrels', -2.8, 2.2]],
  bandits: (r) => [['campfire', 0, 0], ...round('bandit_tent', 3, 6.6, r), ['loot_pile', 3.4, 2.2], ['barricade', 0, 10.5, 0.2], ['barricade', -8.4, 7, -0.7], ['crates', -3.2, -2]],
  graves: (r) => [
    ...Array.from({ length: 14 }, (_, i): Piece => ['gravestone', -8 + (i % 5) * 4 + (r() - 0.5) * 1.2, -5 + Math.floor(i / 5) * 4.6 + (r() - 0.5), (r() - 0.5) * 0.5, 0.9 + r() * 0.3]),
    ['iron_fence', -10.4, -2, Math.PI / 2], ['iron_fence', -10.4, 4, Math.PI / 2], ['iron_fence', 10.4, 0, Math.PI / 2], ['angel_statue', 0, -9.4],
  ],
  barrow: (r) => [['crypt', 0, -5.5], ...Array.from({ length: 7 }, (_, i): Piece => ['gravestone', -7.5 + i * 2.5, 3 + (r() - 0.5) * 3, (r() - 0.5) * 0.5]), ['bone_pile', 3.6, 0.8], ['thorn_wall', -7.4, -6, 0.6], ['thorn_wall', 7, -7, 2]],
  ruin: (r) => [['ruin_house', -4.6, -3.4, 0.5], ['ruin_wall', 5.4, -4, 0.2], ['ruin_wall', 8, 0.6, 1.5], ['rubble', 1.6, -1, r() * 6], ['rubble', -6.8, 3.8, r() * 6], ['campfire', 1.5, 3.5]],
  farm: () => [['barn', -8, -6, 0.5], ['cottage', 7.5, -5.5, -0.5], ['field', -2, 11, 0.1, 1.3], ['field', 12, 8, 0.2, 1.2], ['haystack', -1.6, -3.4], ['haystack', 0.6, -5.4], ['cart', 3.4, 1.4, 0.8], ['scarecrow', -2, 11], ['fence', -9.4, 5, 1.6], ['fence', -9.4, 9.2, 1.6]],
  fold: () => [['fence', -4, -6, 0], ['fence', 0, -6, 0], ['fence', 4, -6, 0], ['fence', -6, -3.8, Math.PI / 2], ['fence', -6, 0.3, Math.PI / 2], ['fence', 6, -3.8, Math.PI / 2], ['fence', 6, 0.3, Math.PI / 2], ['fence', -4, 2.4, 0], ['fence', 4, 2.4, 0], ['haystack', -4, -4], ['tent', 9.4, 3, -1]],
  nest: (r) => [['bone_pile', 0, 0, r() * 6], ['bone_pile', 3.4, -2.6, r() * 6], ['bone_pile', -2.8, -3.2, r() * 6], ['log_pile', -4.6, 1.6, 1.1]],
  warrens: (r) => [...round('burrow_hut', 4, 6.2, r), ['candle_cluster', 0, 0], ['candle_cluster', 2.4, 2.2], ['candle_cluster', -2.6, 1.2], ['crates', -1, -2.4], ['rubble', 3, -2.2]],
  dig: (r) => [['mine_entrance', 0, -7.5], ['ore_cart', 3.2, -1.5, 0.6], ['ore_cart', -4, 2, 2.1], ['scaffold', -6.4, -4.6, 0.9], ['rubble', 5.4, -5, r() * 6], ['rubble', -2.2, -3, r() * 6], ['crates', 4.6, 2.4], ['log_pile', -7, 0.6, 1.3]],
  wreck: (r) => [['rowboat', -3.4, 0.6, 1.1], ['crates', 1.8, -1.2], ['barrels', 3.6, 1.6], ['log_pile', -0.6, 3.4, 0.4], ['log_pile', 1.4, -4, 2.2], ['cart', 6, -2.6, r() * 6]],
  stones: (r) => [...ring('gravestone', 9, 7, r()).map(([k, x, z, y]): Piece => [k, x, z, y, 2.6 + r() * 0.9]), ['statue', 0, 0, 0, 0.8]],
  shrine: () => [['angel_statue', 0, -3], ['flower_bed', -1.8, -1.4], ['flower_bed', 1.8, -1.4], ['ember_brazier', -3, -2.6], ['ember_brazier', 3, -2.6]],
  jetty: () => [['fish_rack', -3.6, -2.4, 0.3], ['rowboat', 4, 1.4, 0.8], ['barrels', -1.4, -3], ['campfire', 0, 0], ['crates', 2.8, -2.8]],
  gallows: () => [['gibbet', 0, -1.6], ['gibbet', 4.6, 0.6, 0.6], ['barricade', -4.6, 1, 1], ['signpost', 2.4, 3.6]],
  cart: () => [['cart', 0, 0, 0.7], ['crates', 2.6, 1.2], ['barrels', -2.4, 1.6]],
  watch: () => [['watchtower', -3.4, -3], ['campfire', 1, 1.2], ['tent', 5, -2, -0.9], ['barricade', 0, 6, 0], ['banner', 2.6, -3.4], ['weapon_rack', -1.4, -5.8]],
  horde: (r) => [['ember_brazier', 0, 0], ...round('war_tent', 3, 7, r), ['bone_totem', 3.4, 2.6], ['cage', -3.8, -3], ['war_banner', -2.6, 3.8], ['spike_wall', 0, 11, 0], ['spike_wall', 7.4, 8.6, 0.7]],
};
export const CAMP_LOOKS = Object.keys(LOOKS);
export const piecesOf = (look: CampLook | undefined, rng: Rng): readonly Piece[] => (look === undefined ? [] : typeof look === 'string' ? LOOKS[look](rng) : look);
/** How much room it needs around its middle. */
export const roomOf = (pieces: readonly Piece[]): number => Math.max(3, ...pieces.map(([, x, z]) => hypot(x, z) + 2));
