/** A light on a model: where, how large, warm or cold, how strong, and how many metres of ground it reaches (continent/lamps.ts). */
export interface Lit { at: readonly [number, number, number]; size: number; warm: number; k: number; reach: number }
