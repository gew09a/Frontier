import { DEEP } from './tuning.ts';

/** Who runs for help, and who does not. Pure; dice are handed in. */
export interface Fellow { readonly id: number; /** Metres from whoever has been noticed. */ readonly far: number; /** Two legs, no commander, has not run before. */ readonly can: boolean; /** He is out to look about: patrols, watches, runners. */ readonly scout: boolean }
/** How likely it is that one of these runs. */
export function chanceOf(squad: readonly Fellow[]): number {
  if (!squad.some((f) => f.can)) return 0;
  const { alone, two, more, scouts } = DEEP.run, n = squad.length;
  return Math.min(0.95, (n === 1 ? alone : n === 2 ? two : more) + (squad.some((f) => f.scout) ? scouts : 0));
}
/** The one of them who runs, or null: they all fight. The one who is furthest from us; of two as far off the one with the smaller number, so that it is the same whoever is asked. */
export function whoRuns(squad: readonly Fellow[], dice: number): number | null {
  if (dice >= chanceOf(squad)) return null;
  return squad.filter((f) => f.can).sort((a, b) => b.far - a.far || a.id - b.id)[0]!.id;
}
/** Somebody at his back for long enough has him. Nailed down or stunned he only stands still: that is the time to get to him. `held`: how long somebody has been there, by the last step. */
export function graspedFor(held: number, near: number, dt: number): number { return near < DEEP.run.graspM ? held + dt : Math.max(0, held - dt); }
export const isCaught = (held: number): boolean => held >= DEEP.run.graspMs;
