import { trapPhase } from './hazards.ts';
import type { ClockDef, ClockPhase, DungeonDef, TrapDef } from './types.ts';

/**
 * What a whole place goes by. Nobody is told what time it is: both sides know when a clock's round began and work the rest out, so a
 * stroke is heard, seen and felt in the same moment, and nothing is sent until an act turns it.
 */
export interface WireClock { /** Server ms at which its first round began. */ from: number; /** Stands still, this far into its round. */ stands?: number }
export interface ClockNow { phase: string; /** Its place in `phases`. */ i: number; /** ms into it, and still to go. */ since: number; left: number }

export const roundMs = (def: ClockDef): number => def.phases.reduce((s, p) => s + p.ms, 0);
/** How far into the round this phase begins. */
export const phaseStart = (def: ClockDef, phase: string): number => { let at = 0; for (const p of def.phases) { if (p.id === phase) return at; at += p.ms; } throw new Error(`clock ${def.id} has no phase ${phase}`); };
export function clockAt(def: ClockDef, w: WireClock, now: number): ClockNow {
  const whole = roundMs(def); let t = w.stands ?? (((now - w.from) % whole) + whole) % whole;
  for (let i = 0; ; i++) { const p = def.phases[i]!; if (t < p.ms || i === def.phases.length - 1) return { phase: p.id, i, since: t, left: w.stands === undefined ? p.ms - t : Infinity }; t -= p.ms; }
}
export const splitPhase = (w: ClockPhase): readonly [clock: string, phase: string] => { const i = w.indexOf(':'); return [w.slice(0, i), w.slice(i + 1)]; };
/** Is a clock in this phase? One nobody has written is never. */
export function isPhase(def: Pick<DungeonDef, 'clocks'>, clocks: Readonly<Record<string, WireClock>>, w: ClockPhase, now: number): boolean {
  const [id, phase] = splitPhase(w), c = def.clocks?.find((q) => q.id === id), at = clocks[id]; return !!c && !!at && clockAt(c, at, now).phase === phase;
}
/** A trap as it is now: one that waits for a clock is quiet for the rest of the time. */
export const trapNow = (def: Pick<DungeonDef, 'clocks'>, t: TrapDef, s: { startedAt: number; clocks?: Readonly<Record<string, WireClock>> }, now: number): ReturnType<typeof trapPhase> => (t.during && !isPhase(def, s.clocks ?? {}, t.during, now) ? { on: false, warn: false, k: 0 } : trapPhase(t, now - s.startedAt));
