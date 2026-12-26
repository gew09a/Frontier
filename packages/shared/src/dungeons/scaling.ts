import type { PerPlayers } from './types.ts';

/**
 * How strong a dungeon is for so many players. Enemies are written for one; this makes them right for up
 * to five. Everything here was measured with bots (tests/bots/dungeon.ts).
 */
export const DUNGEON_MAX_PLAYERS = 5;

/** Extra health per further player, as a share of what it is alone. Of ordinary enemies less than one each: people get in each other's way. Of bosses more: alone nobody keeps one alive. */
const HEALTH: Readonly<Record<'normal' | 'elite' | 'champion' | 'boss', number>> = { normal: 0.62, elite: 0.7, champion: 1.67, boss: 1.67 };
/** Extra strength per further player. There is somebody to hold them and somebody to heal by then. */
const POWER: Readonly<Record<'normal' | 'elite' | 'champion' | 'boss', number>> = { normal: 0.13, elite: 0.16, champion: 0.36, boss: 0.36 };

export const clampPlayers = (n: number): number => Math.max(1, Math.min(DUNGEON_MAX_PLAYERS, Math.round(n)));

export function dungeonScale(players: number, rank: 'normal' | 'elite' | 'champion' | 'boss'): { health: number; power: number } {
  const more = clampPlayers(players) - 1;
  return { health: 1 + HEALTH[rank] * more, power: 1 + POWER[rank] * more };
}

/** Alone nobody covers for a missed interrupt: casts that want one take this much longer. */
export function interruptibleCastScale(players: number): number {
  return [1.35, 1.35, 1.15, 1.05, 1, 1][clampPlayers(players)]!;
}

/** What an enemy does between its abilities. In a group somebody in mail takes it; alone it finds whoever there is, cloth or not. */
export function blowScale(players: number): number {
  return [0.46, 0.46, 0.74, 0.92, 1, 1][clampPlayers(players)]!;
}

/** How long enemies rest between two abilities, and how soon one comes again. A warning is for one or a few of a party: without this everybody in it would have less to look out for than somebody alone. */
export function paceScale(players: number): number {
  return [1, 1, 0.8, 0.62, 0.58, 0.54][clampPlayers(players)]!;
}

/** What a mistake costs: warned blows, hazards and traps are written for one, as a share of a life (docs/danger.md). A healer makes more of it bearable. */
export function mistakeScale(players: number): number {
  return [1, 1, 1.14, 1.28, 1.29, 1.3][clampPlayers(players)]!;
}

/** Read a PerPlayers: given for one, three and five, straight lines in between. */
export function forPlayers(v: PerPlayers, players: number): number {
  if (typeof v === 'number') return v;
  const n = clampPlayers(players), [one, three, five] = v;
  return n <= 3 ? one + ((three - one) * (n - 1)) / 2 : three + ((five - three) * (n - 3)) / 2;
}
export const countForPlayers = (v: PerPlayers, players: number): number => Math.max(0, Math.round(forPlayers(v, players)));
