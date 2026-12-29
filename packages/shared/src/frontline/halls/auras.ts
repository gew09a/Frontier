import type { AuraDef } from '../../data/types.ts';

/** What one sees on somebody who has got up again: he does it once. Taken in by the book of all effects (data/auras.ts). */
export const HALL_AURAS: readonly AuraDef[] = [{ id: 'mended', name: 'Mended', desc: 'Has fallen once already, and has got up again. He will not do it twice.', school: 'holy', harmful: false, maxStacks: 1, durationMs: 0, innate: true }];
