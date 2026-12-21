/** Small easing set. The house style is "quick in, eased out": most effects live on outExpo/outCubic. */
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const outCubic = (t: number): number => 1 - (1 - t) ** 3;
export const outQuint = (t: number): number => 1 - (1 - t) ** 5;
export const inQuad = (t: number): number => t * t;
export const inCubic = (t: number): number => t * t * t;
export const smooth = (t: number): number => t * t * (3 - 2 * t);
/** Overshoots by about 12 % and settles: spikes, shields, things that slam into place. */
export const outBack = (t: number): number => { const u = t - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };

export type EaseName = 'lin' | 'out' | 'outQ' | 'in' | 'in3' | 'back' | 'smooth';
const TABLE: Readonly<Record<EaseName, (t: number) => number>> = { lin: (t) => t, out: outCubic, outQ: outQuint, in: inQuad, in3: inCubic, back: outBack, smooth };
export const ease = (name: EaseName | undefined, t: number): number => (name === undefined ? outCubic(t) : TABLE[name](t));
