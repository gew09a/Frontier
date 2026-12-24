/**
 * The time of day, the same for everybody and everywhere: read off the clock on the wall, so that friends in different
 * houses see the same evening, and the server knows without telling anybody when people go to bed. One day is 48 minutes,
 * two thirds of it light. 0 is midnight, 0.5 noon.
 */
export const SKY_DAY_MS = 48 * 60_000;
export const dayShare = (wallMs: number): number => (((wallMs % SKY_DAY_MS) + SKY_DAY_MS) % SKY_DAY_MS) / SKY_DAY_MS;

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 by day, 1 at night; in between is dusk and dawn, some three and a half minutes each. The sun is up from 0.16 to 0.84. */
export const nightAt = (share: number): number => Math.max(1 - smooth(0.115, 0.19, share), smooth(0.81, 0.885, share));
/**
 * Whether it gets dark in Briarvale as well: it does (client env/vale/mood.ts). Were the light there ever to stand still again, nobody
 * might live by the hour either, or people would go to bed at noon and the dead walk in the sun: then this goes back to false.
 */
export const VALE_HAS_NIGHT: boolean = true;
/** What people go by. */
export type PartOfDay = 'early' | 'day' | 'late' | 'night';
export const partOfDay = (share: number): PartOfDay => (share < 0.13 || share >= 0.87 ? 'night' : share < 0.36 ? 'early' : share < 0.66 ? 'day' : 'late');
