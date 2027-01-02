import type { AuraDef } from '../../data/types.ts';
import { DEEP } from './tuning.ts';

/**
 * Not being seen. Whoever goes crouched is slower, and theirs notice him later: nearer, and not at the first glance. How near somebody has to be to see him goes by
 * how far he sees others, by where he looks, by what stands round the one who hides, and by the light; once he sees something it takes him a moment to be sure.
 * All of it is about those who crouch and nobody else: whoever walks upright is noticed exactly as he always was, whatever others do. Pure.
 */
export const SNEAK_AURA = 'front_crouched';
export const SNEAK_AURAS: readonly AuraDef[] = [
  { id: SNEAK_AURA, name: 'Crouching', desc: `Movement slowed by ${Math.round((1 - DEEP.sneak.pace) * 100)}%. Enemies notice you later, later still in tall grass, bushes and woods, at night, and from behind. Attacking, jumping, mounting or being hit ends it.`, school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, speedMult: DEEP.sneak.pace, dropsOnAttack: true },
];
/** What he who hides is hidden by. */
export interface Hiding { /** 0 in the open, 1 in the thick of it (hide.ts). */ readonly cover: number; /** 0 by day, 1 at night. */ readonly dark: number; /** He is on the move. */ readonly moves: boolean }
/** How somebody looks out: `off` is the angle between where he looks and where the other one is, 0 to PI; `alert`: there is a fight within earshot; `asleep`. */
export interface Looking { readonly off: number; readonly alert: boolean; readonly asleep: boolean }
const between = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Within so many metres he sees him. `reach`: from how far he would notice him upright. */
export function sightOf(reach: number, h: Hiding, l: Looking): number {
  const q = DEEP.sneak, back = between(q.front, q.back, l.off);
  // Whoever has heard something turns his head this way and that: nobody comes up behind him.
  const way = l.asleep && !l.alert ? q.asleep : l.alert ? q.alert : 1 + (q.behind - 1) * back;
  return Math.max(Math.min(q.least, reach), Math.min(reach, reach * q.crouched * way * (1 - (1 - q.covered) * h.cover) * (1 - (1 - q.night) * h.dark) * (h.moves ? 1 : q.still)));
}
/** So much surer he gets in `dt` ms with the other one `far` metres off: 1 is all of it. Nothing out of his sight. */
export function surer(far: number, sight: number, dt: number): number {
  if (far >= sight) return 0; const { edgeMs, closeMs } = DEEP.sneak; return dt / (closeMs + (edgeMs - closeMs) * (far / sight));
}
/** And so much is left of it with nobody looking. */
export const forgets = (seen: number, dt: number): number => Math.max(0, seen - dt / DEEP.sneak.forgetMs);
/** What the page shows: how much one is seen, in steps, so that little has to be sent. */
export const seenStep = (seen: number): number => Math.max(0, Math.min(DEEP.sneak.steps, Math.ceil(seen * DEEP.sneak.steps - 1e-6)));
/** In words: 0 in the open, 1 half hidden, 2 hidden. */
export const coverStep = (cover: number): 0 | 1 | 2 => (cover >= 0.6 ? 2 : cover >= 0.25 ? 1 : 0);
