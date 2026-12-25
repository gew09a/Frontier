import { cos, sin } from '../exact.ts';
import type { BiomeId } from '../continent/api.ts';
import type { Rng } from '../rng.ts';
import type { Piece } from './draft.ts';

/**
 * What is left standing about where people have lived, worked or fought, and nobody is there now: a few pieces each,
 * so that ground between two camps is somewhere as well. `by`: where it belongs. Metres right of and before the middle.
 */
export interface Remains { name: string; often: number; by?: 'road' | 'offroad'; in?: readonly BiomeId[]; pieces(rng: Rng): readonly Piece[] }
const GREEN: readonly BiomeId[] = ['broadleaf', 'meadow', 'downs', 'heath', 'savanna', 'steppe', 'scrub', 'oasis', 'conifer', 'alpine', 'marsh', 'blight'];
const j = (r: Rng, k: number): number => (r() - 0.5) * 2 * k, any = (r: Rng): number => r() * Math.PI * 2;

export const REMAINS: readonly Remains[] = [
  // ── Along the way ──
  { name: 'broken cart', often: 3, by: 'road', pieces: (r) => [['cart', 0, 0, any(r)], ['barrels', 2.6 + j(r, 0.4), 1.4], ['crates', -2.4, -1.6 + j(r, 0.6), any(r)], ['log_pile', 1.2, -3, any(r)]] },
  { name: 'resting place', often: 2, by: 'road', pieces: (r) => [['bench', 0, 0, 0], ['lamp_post', 1.9, -0.4], ...(r() < 0.6 ? [['well', -4, -1.6, any(r)] as Piece] : [['barrels', -2.4, -0.8] as Piece])] },
  { name: 'toll that nobody takes', often: 2, by: 'road', pieces: (r) => [['barricade', -2.6, 0, j(r, 0.3)], ['barricade', 2.4, 0.8, 0.5 + j(r, 0.3)], ['signpost', 0.4, 2.4, j(r, 0.4)], ['barrels', 4.4, -1.6]] },
  { name: 'graves by the way', often: 2, by: 'road', pieces: (r) => [['gravestone', -1.8, 0, j(r, 0.2)], ['gravestone', 0, 0.3, j(r, 0.2), 1.15], ['gravestone', 1.9, -0.2, j(r, 0.3), 0.85], ['iron_fence', 0, -1.9, 0]] },
  { name: 'gibbet', often: 1, by: 'road', pieces: (r) => [['gibbet', 0, 0, any(r)], ['signpost', 2.8, 1.4, j(r, 0.5)]] },
  // ── Where somebody lived ──
  { name: 'corner of a house', often: 3, pieces: (r) => [['ruin_wall', -2.6, -1.8, 0], ['ruin_wall', 1.8, 1.2, Math.PI / 2], ['rubble', 0.6 + j(r, 0.6), -0.6, any(r)], ['rubble', -3, 2.2 + j(r, 0.6), any(r), 0.7]] },
  { name: 'burnt farmhouse', often: 2, pieces: (r) => [['ruin_house', 0, -2.4, j(r, 0.3)], ['fence', -5.4, 3, 0.2], ['fence', 5, 2.6, -0.3], ['rubble', 3.6, 0.8, any(r)]] },
  { name: 'line of a fence', often: 3, in: GREEN, pieces: (r) => Array.from({ length: 5 }, (_, i): Piece => ['fence', -9 + i * 4.1 + j(r, 0.2), j(r, 0.7), j(r, 0.16)]).filter((_, i) => i !== 1 + Math.floor(r() * 3)) },
  { name: 'last hay', often: 2, in: GREEN, pieces: (r) => [['haystack', 0, 0, any(r)], ['haystack', 2.8 + j(r, 0.5), 1.6, any(r), 0.8], ['fence', -3.4, 0.4, 1.4]] },
  { name: 'field nobody has cut', often: 2, in: GREEN, pieces: (r) => [['field', 0, 0, j(r, 0.3), 1], ['scarecrow', 0.8, 0.6, any(r)], ['fence', -6.6, 0, Math.PI / 2], ['fence', 6.6, 1.4, Math.PI / 2]] },
  { name: 'dry well', often: 2, pieces: (r) => [['well', 0, 0, any(r)], ['rubble', 2.4, 1.2, any(r), 0.7], ['bench', -2.6, 0.4, 1.4]] },
  // ── Where somebody worked ──
  { name: 'wood that was never fetched', often: 2, pieces: (r) => [['log_pile', 0, 0, any(r)], ['log_pile', 2.8, 1 + j(r, 0.5), any(r)], ['log_pile', -1.4, 2.9, any(r), 0.8]] },
  { name: 'trial pit', often: 2, by: 'offroad', pieces: (r) => [['ore_cart', 0, 0, any(r)], ['rubble', 2.6, -1, any(r), 1.2], ['rubble', -2.2, 1.6, any(r)], ['scaffold', -2.8, -2.6, any(r)]] },
  // ── Where somebody fought, or prayed ──
  { name: 'line that did not hold', often: 3, pieces: (r) => [['spike_wall', -4.2, 0, 0.2], ['spike_wall', 0, 0.8, j(r, 0.2)], ['spike_wall', 4.4, -0.4, -0.3], ['weapon_rack', 1.4, -2.6, any(r)], ...(r() < 0.5 ? [['war_banner', -2, -2.4, j(r, 0.4)] as Piece] : [['bone_pile', -2, -2.2, any(r)] as Piece])] },
  { name: 'heap of bones', often: 2, by: 'offroad', pieces: (r) => [['bone_pile', 0, 0, any(r)], ['bone_pile', 2.2, 1.2 + j(r, 0.6), any(r), 0.8], ...(r() < 0.4 ? [['cage', -2.8, -0.6, any(r)] as Piece] : [])] },
  { name: 'stones on end', often: 2, by: 'offroad', pieces: (r) => Array.from({ length: 4 + Math.floor(r() * 3) }, (_, i): Piece => { const a = i * 1.15 + j(r, 0.3), d = 3.2 + r() * 2; return ['gravestone', sin(a) * d, cos(a) * d, any(r), 2 + r() * 1.1]; }) },
  { name: 'saint without a chapel', often: 1, pieces: (r) => [['angel_statue', 0, 0, 0], ['ruin_wall', -4.4, -1.4, 1.3], ['candle_cluster', 1.2, 1.4], ['rubble', 3.2, -1.8, any(r)]] },
  { name: 'thorns grown over it', often: 2, by: 'offroad', pieces: (r) => [['thorn_wall', -2.6, 0, 0.3], ['thorn_wall', 2, 1, -0.4 + j(r, 0.3)], ['rubble', 0, -2.2, any(r)], ['crates', 3.8, -1.6, any(r)]] },
];
export function remainsFor(rng: Rng, biome: BiomeId | null, road: boolean): Remains {
  const l = REMAINS.filter((q) => (!q.in || (biome !== null && q.in.includes(biome))) && (road ? q.by !== 'offroad' : q.by !== 'road'));
  let roll = rng() * l.reduce((s, q) => s + q.often, 0);
  return l.find((q) => (roll -= q.often) <= 0) ?? l[0]!;
}
