import { KIT_FIELDS } from '../frontline/gear/abilities.ts';
import { AT_HOME } from '../which.ts';
import type { Effect, School } from './types.ts';

/** Something players leave on the ground: it works on whoever stands in it, for as long as it lasts. */
export interface FieldDef {
  id: string;
  name: string;
  school: School;
  r: number;
  ms: number;
  everyMs: number;
  /** How many it reaches at once. */
  max: number;
  for: 'foes' | 'allies';
  /** On everybody inside, every `everyMs`. A trap does this once, to the first who steps in, and is gone. */
  effects: readonly Effect[];
  trap?: { /** Harmless until then. */ armMs: number };
  /** Once more when time is up. */
  finale?: readonly Effect[];
}

const list: readonly FieldDef[] = [
  { id: 'hoarfrost', name: 'Hoarfrost', school: 'frost', r: 5, ms: 6000, everyMs: 1000, max: 10, for: 'foes', effects: [{ t: 'damage', base: 2.5, coeff: 0.32 }, { t: 'aura', aura: 'chilled', on: 'target' }] },
  { id: 'pyre', name: 'The Pyre', school: 'fire', r: 6, ms: 9000, everyMs: 1000, max: 10, for: 'foes', effects: [{ t: 'damage', base: 4, coeff: 0.28 }, { t: 'aura', aura: 'ablaze', on: 'target' }] },
  { id: 'hollow_star', name: 'Hollow Star', school: 'arcane', r: 7, ms: 5000, everyMs: 1000, max: 10, for: 'foes', effects: [{ t: 'damage', base: 3, coeff: 0.4 }, { t: 'aura', aura: 'dragged', on: 'target' }], finale: [{ t: 'damage', base: 22, coeff: 2.7 }] },
  { id: 'last_lantern', name: 'The Last Lantern', school: 'holy', r: 9, ms: 10_000, everyMs: 1000, max: 10, for: 'allies', effects: [{ t: 'heal', base: 5, coeff: 0.26 }, { t: 'aura', aura: 'lantern_light', on: 'target' }] },
  { id: 'jaw_trap', name: 'Jaw Trap', school: 'physical', r: 2.2, ms: 45_000, everyMs: 100, max: 1, for: 'foes', trap: { armMs: 700 }, effects: [{ t: 'damage', base: 9, coeff: 1 }, { t: 'aura', aura: 'jawed', on: 'target' }] },
  { id: 'thornbed', name: 'Thornbed', school: 'nature', r: 5, ms: 8000, everyMs: 1000, max: 10, for: 'foes', effects: [{ t: 'damage', base: 2.5, coeff: 0.16 }, { t: 'aura', aura: 'thorned', on: 'target' }] },
];
export const FIELDS: Readonly<Record<string, FieldDef>> = Object.fromEntries([...list, ...(AT_HOME ? [] : KIT_FIELDS)].map((f) => [f.id, f]));
