import type { AuraDef } from '../../data/types.ts';

/** What one sees on somebody who has got up again: he does it once. Taken in by the book of all effects (data/auras.ts). */
export const HALL_AURAS: readonly AuraDef[] = [{ id: 'mended', name: 'Healed', desc: 'Healed once already. Will not get up again.', school: 'holy', harmful: false, maxStacks: 1, durationMs: 0, innate: true }];
