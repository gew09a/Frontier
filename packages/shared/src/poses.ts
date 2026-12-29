/**
 * Where somebody is, in eighteen letters, for when there are hundreds: number, place, height over the ground and which way he looks, to the
 * millimetre and the thousandth of a turn, as exact as in the longer words of a snapshot. Eighteen letters of six bits; one after the other
 * they are one string, which a page takes in without making an object for each of them.
 *
 *   number 30 bits | x 28, height 2 | z 24, height 6 | yaw 13, height 5
 */
export const POSE_LETTERS = 18;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Uint8Array(128);
for (let i = 0; i < 64; i++) VALUE[LETTERS.charCodeAt(i)] = i;
const X_MOST = 2 ** 27, Z_MOST = 2 ** 23, H_MOST = 2 ** 13, YAW_HALF = 4096;

const five = (v: number): string => LETTERS[(v >>> 24) & 63]! + LETTERS[(v >>> 18) & 63]! + LETTERS[(v >>> 12) & 63]! + LETTERS[(v >>> 6) & 63]! + LETTERS[v & 63]!;
/** Null: that does not fit in (somebody far up, or off the map), and has to be said the long way. */
export function writePose(id: number, x: number, z: number, h: number, yaw: number): string | null {
  const mx = Math.round(x * 1000) + X_MOST, mz = Math.round(z * 1000) + Z_MOST, ch = Math.round(h * 100), my = Math.round(yaw * 1000) + YAW_HALF;
  if (!(id >= 0 && id < 2 ** 30 && mx >= 0 && mx < 2 * X_MOST && mz >= 0 && mz < 2 * Z_MOST && ch >= 0 && ch < H_MOST && my >= 0 && my < 2 * YAW_HALF)) return null;
  const tail = my * 32 + (ch & 31);
  return five(id) + five(mx * 4 + (ch >> 11)) + five(mz * 64 + ((ch >> 5) & 63)) + LETTERS[tail >>> 12]! + LETTERS[(tail >>> 6) & 63]! + LETTERS[tail & 63]!;
}
/** Tells `each` of everybody in it. What is cut off at the end is left out. */
export function readPoses(text: string, each: (id: number, x: number, z: number, h: number, yaw: number) => void): void {
  let i = 0;
  const v = (): number => VALUE[text.charCodeAt(i++) & 127]!, word = (): number => (v() << 24) | (v() << 18) | (v() << 12) | (v() << 6) | v();
  for (let left = Math.floor(text.length / POSE_LETTERS); left > 0; left--) {
    const id = word(), a = word(), b = word(), c = (v() << 12) | (v() << 6) | v();
    each(id, ((a >>> 2) - X_MOST) / 1000, ((b >>> 6) - Z_MOST) / 1000, (((a & 3) << 11) | ((b & 63) << 5) | (c & 31)) / 100, ((c >>> 5) - YAW_HALF) / 1000);
  }
}

/** In a crowd one hears of whoever is far off every second, fourth or eighth step only. `SnapMsg.mv` has a string for each of these, in this order. Always on the steps for which step + number divides by it, so that a page knows when nothing was said because nothing had moved. */
export const BEATS = [1, 2, 4, 8] as const;
