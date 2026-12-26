/**
 * Posing a body is the most expensive thing a crowd does, and most of a crowd stands about. How often a body is posed follows from
 * how far away it is, how much it moves, and how many pictures a second there are; where it is, is right in every picture.
 */
/** Nobody can tell a stride posed 30 times a second from one posed 60 times at this distance. */
const FULL_DETAIL_M = 20, HALF_DETAIL_M = 38;
/** From here on somebody is twenty pixels high, and from there on twelve. Ten poses a second are a walk, and one a second is somebody who stands. */
const SMALL_M = 70, TINY_M = 110;
/** Somebody who only breathes, talks or warms his hands: from here on. */
const QUIET_M = 9;
/** On a screen that shows more pictures a second than this, everybody but me and my target makes do with half of them. */
const PLENTY_S = 1 / 90;

/** Every how many pictures. `far2`: the distance squared. `quiet`: standing, not fighting, and nothing in his hands that comes down hard. */
export function poseEvery(far2: number, quiet: boolean, frameS: number, /** So many times nearer all of these distances are where the machine is weak (render/graphics.ts). */ nearer = 1): number {
  if (nearer !== 1) far2 /= nearer * nearer;
  if (far2 > SMALL_M ** 2) { const s = far2 > TINY_M ** 2 ? 7 : 5; return (quiet ? s * 4 : s) * (frameS < PLENTY_S ? 2 : 1); }
  const n = (far2 > HALF_DETAIL_M ** 2 ? 3 : far2 > FULL_DETAIL_M ** 2 ? 2 : 1) + (quiet && far2 > QUIET_M ** 2 ? 1 : 0);
  return frameS < PLENTY_S ? n * 2 : n;
}
/** Behind the camera only the timers matter: this many seconds apart, and not all of them in the same picture. */
export const UNSEEN_EVERY_S = 0.2, UNSEEN_MIN_M = 12;
export const unseenDue = (debtS: number, frame: number, id: number): boolean => debtS >= UNSEEN_EVERY_S && (frame + id) % 5 === 0 || debtS >= UNSEEN_EVERY_S * 2;
