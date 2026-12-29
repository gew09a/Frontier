import { soundDef, type SoundName } from '../bank.ts';
import { placeSound, type Placed } from '../space.ts';

/**
 * What a war sounds like from afar. A blow is not heard beyond sixty metres (space.ts), and that is right for blows; a horn carries a
 * kilometre and a wagon as far as the next bend. So whoever is far off is played from a place near by in the same direction: as dull as
 * his distance makes him, and as loud as is said here.
 */
export interface Carry { /** Up to so many metres as loud as it is. */ full: number; /** So many more, and half is left. */ half: number; /** Nothing is heard beyond. */ gone: number }
export interface Ears { x: number; y: number; z: number }
export interface Heard { at: { x: number; y: number; z: number }; gain: number }

/** How much of it is left after so many metres. */
export function carried(d: number, c: Carry): number {
  if (d >= c.gone) return 0;
  const k = Math.max(0, d - c.full) / c.half;
  return (1 / (1 + k * 0.4 + k * k * 0.6)) * Math.min(1, (c.gone - d) / (c.gone * 0.2));
}
/** Nearer than this everything is where it is; the farthest seems to be so far away. */
const NEAR = 9, FAR = 44;
const seat: Placed = { level: 1, pan: 0, cutoff: 0 };
/** Null: nobody hears it there. The result is one object, good until the next question. */
const out: Heard = { at: { x: 0, y: 0, z: 0 }, gain: 0 };
export function hearing(me: Ears, name: SoundName, x: number, y: number, z: number, c: Carry): Heard | null {
  const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz), want = carried(d, c);
  if (want < 0.012) return null;
  const v = d <= NEAR ? d : NEAR + (FAR - NEAR) * (1 - Math.exp(-(d - NEAR) / (c.full + c.half))), k = d > 0.01 ? v / d : 1;
  // From far away nobody hears whether it is up the hill or down.
  out.at.x = me.x + dx * k; out.at.z = me.z + dz * k; out.at.y = me.y + (y - me.y) * k * k;
  placeSound(dx * k, 0, dz * k, 1, 0, soundDef(name).reach ?? 11, seat);
  out.gain = want / Math.max(0.02, seat.level);
  return out;
}

/** m/s: whoever blows on the next hill is heard later than he blows. */
export const SOUND_MPS = 340;

/** Who carries how far. */
export const CARRIES = {
  horn: { full: 60, half: 420, gone: 1800 }, bell: { full: 30, half: 130, gone: 700 }, place: { full: 70, half: 170, gone: 1500 }, banner: { full: 14, half: 60, gone: 380 },
  drum: { full: 40, half: 120, gone: 520 }, shout: { full: 20, half: 70, gone: 340 }, wreck: { full: 14, half: 50, gone: 300 }, wagon: { full: 8, half: 38, gone: 170 }, ox: { full: 8, half: 46, gone: 200 }, column: { full: 10, half: 42, gone: 210 }, hands: { full: 7, half: 32, gone: 150 },
  gate: { full: 40, half: 140, gone: 900 }, portal: { full: 9, half: 30, gone: 160 }, folk: { full: 14, half: 50, gone: 210 }, dog: { full: 22, half: 80, gone: 340 }, land: { full: 20, half: 60, gone: 260 },
} as const satisfies Record<string, Carry>;
