import type { PerPlayers } from './types.ts';

/**
 * How strong a dungeon is for so many players. Enemies are written for one; this makes them right for up
 * to five. Everything here was measured with bots (tests/bots/dungeon.ts).
 */
export const DUNGEON_MAX_PLAYERS = 5;

type Rank = 'normal' | 'elite' | 'champion' | 'boss';
/** For one, two, three, four and five. */
type BySize = readonly [number, number, number, number, number];
/** One table, to be turned here and nowhere else. The first column is what somebody alone meets, and 1 or what was found right for him. */
export const SCALING: {
  /** Health, against what it is alone. Of ordinary enemies less than one more each: people get in each other's way. Of bosses more: alone nobody keeps one alive. */
  health: Record<Rank, BySize>;
  /** How hard they hit. There is somebody to hold them and somebody to heal by then. */
  power: Record<Rank, BySize>;
  /** How long they rest between two abilities, and how soon one comes again. A warning is for one or a few of a party: without this everybody in it would have less to look out for than somebody alone. */
  pace: Record<Rank, BySize>;
  /** What a mistake costs: warned blows, hazards and traps are written for one, as a share of a life (docs/danger.md). A healer makes more of it bearable. */
  mistake: BySize;
  /** What an enemy does between its abilities. In a group somebody in mail takes it; alone it finds whoever there is, cloth or not. */
  blow: BySize;
  /** Alone nobody covers for a missed interrupt: casts that want one take this much longer. */
  cast: BySize;
  /**
   * From three on all of this is made for a party in which somebody holds and somebody mends. Where nobody holds, what an enemy does between its
   * abilities finds cloth again: `blow`. Where nobody mends, everything adds up: `mistake`, and the `health` of champions and bosses, which is time.
   */
  bare: { blow: BySize; mistake: BySize; health: BySize };
} = {
  health: { normal: [1, 1.62, 2.24, 2.86, 3.48], elite: [1, 1.7, 2.4, 3.1, 3.8], champion: [1, 2, 4.34, 6.01, 7.68], boss: [1, 2, 4.34, 6.01, 7.68] },
  power: { normal: [1, 1.13, 1.26, 1.39, 1.52], elite: [1, 1.16, 1.32, 1.48, 1.64], champion: [1, 1.2, 1.72, 2.08, 2.44], boss: [1, 1.2, 1.72, 2.08, 2.44] },
  pace: { normal: [1, 0.8, 0.62, 0.58, 0.54], elite: [1, 0.8, 0.62, 0.58, 0.54], champion: [1, 0.9, 0.57, 0.57, 0.57], boss: [1, 0.9, 0.57, 0.57, 0.57] },
  mistake: [1, 1.05, 1.36, 1.36, 1.36],
  blow: [0.46, 0.74, 0.92, 1, 1],
  cast: [1.35, 1.15, 1.05, 1, 1],
  bare: { blow: [1, 1, 0.5, 0.5, 0.5], mistake: [1, 1, 0.72, 0.71, 0.7], health: [1, 1, 0.79, 0.78, 0.77] },
};

export const clampPlayers = (n: number): number => Math.max(1, Math.min(DUNGEON_MAX_PLAYERS, Math.round(n)));
const at = (v: BySize, players: number): number => v[clampPlayers(players) - 1]!;

/** Which of the two a party stands on it has to do without: added up, 0 for neither. */
export const NOBODY_HOLDS = 1, NOBODY_MENDS = 2;
const bare = (without: number, who: number, v: BySize, players: number): number => (without & who ? at(v, players) : 1);

export const dungeonScale = (players: number, rank: Rank, without = 0): { health: number; power: number } => ({ health: at(SCALING.health[rank], players) * (rank === 'champion' || rank === 'boss' ? bare(without, NOBODY_MENDS, SCALING.bare.health, players) : 1), power: at(SCALING.power[rank], players) });
export const interruptibleCastScale = (players: number): number => at(SCALING.cast, players);
export const blowScale = (players: number, without = 0): number => at(SCALING.blow, players) * bare(without, NOBODY_HOLDS, SCALING.bare.blow, players);
export const paceScale = (players: number, rank: Rank): number => at(SCALING.pace[rank], players);
export const mistakeScale = (players: number, without = 0): number => at(SCALING.mistake, players) * bare(without, NOBODY_MENDS, SCALING.bare.mistake, players);

/** Read a PerPlayers: given for one, three and five, straight lines in between; or for each. */
export function forPlayers(v: PerPlayers, players: number): number {
  if (typeof v === 'number') return v;
  if (v.length === 5) return at(v, players);
  const n = clampPlayers(players), [one, three, five] = v;
  return n <= 3 ? one + ((three - one) * (n - 1)) / 2 : three + ((five - three) * (n - 3)) / 2;
}
export const countForPlayers = (v: PerPlayers, players: number): number => Math.max(0, Math.round(forPlayers(v, players)));
