/**
 * Sine, cosine and the rest, the same to the last digit everywhere. The language leaves it to each browser how `Math.sin` rounds, and a server and a
 * browser of different years do differ, in the seventeenth digit. That is nothing for a picture. But where a town, a wood or a road is laid out, one
 * house after the other, a digit decides whether something still fits, and everything after it falls differently: then one bumps into a hedge that is
 * not there. So whatever decides where something stands takes these: built of the four operations and the square root, which every machine has to
 * round alike. The ways and the numbers are those of fdlibm (Sun Microsystems, 1993), which most of the others go back to.
 */
// ── Taking whole quarter turns off ──
const PER_QUARTER = 6.36619772367581382433e-1, Q1 = 1.57079632673412561417, Q2 = 6.07710050630396597660e-11, Q2T = 2.02226624879595063154e-21, FAR = 1.6e6;
let quarter = 0, head = 0, tail = 0;
function turned(x: number): void {
  // Beyond a million and a half radians nobody asks for an angle but only for a number that looks like chance.
  if (x > FAR || x < -FAR) x -= Math.floor(x / 6.283185307179586) * 6.283185307179586;
  const n = Math.floor(x * PER_QUARTER + 0.5), t = x - n * Q1, w = n * Q2, r = t - w, v = n * Q2T - (t - r - w);
  head = r - v; tail = r - head - v; quarter = n & 3;
}
function sinOf(x: number, y: number): number {
  const z = x * x, w = z * z, r = 8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * 2.75573137070700676789e-6) + z * w * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10), v = z * x;
  return x - (z * (0.5 * y - v * r) - y - v * -1.66666666666666324348e-1);
}
function cosOf(x: number, y: number): number {
  const z = x * x, q = z * z, r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * 2.48015872894767294178e-5)) + q * q * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11)), h = 0.5 * z, w = 1 - h;
  return w + (1 - w - h + (z * r - x * y));
}
const EIGHTH = 0.7853981633974483;
export function sin(x: number): number {
  if (x < EIGHTH && x > -EIGHTH) return x === 0 ? x : sinOf(x, 0);
  turned(x); const v = quarter & 1 ? cosOf(head, tail) : sinOf(head, tail); return quarter & 2 ? -v : v;
}
export function cos(x: number): number {
  if (x < EIGHTH && x > -EIGHTH) return cosOf(x, 0);
  turned(x); const v = quarter & 1 ? sinOf(head, tail) : cosOf(head, tail); return quarter === 1 || quarter === 2 ? -v : v;
}
export const tan = (x: number): number => sin(x) / cos(x);

// ── Back to the angle ──
const HI = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.57079632679489655800] as const, LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17] as const, HALF_LO = 1.2246467991473531772e-16;
export function atan(v: number): number {
  let x = v < 0 ? -v : v, k = -1; if (x > 7.378697629483821e19) return v < 0 ? -HI[3] - LO[3] : HI[3] + LO[3];
  if (x < 0.4375) { if (x < 7.450580596923828e-9) return v; } else if (x < 0.6875) { k = 0; x = (2 * x - 1) / (2 + x); } else if (x < 1.1875) { k = 1; x = (x - 1) / (x + 1); } else if (x < 2.4375) { k = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { k = 3; x = -1 / x; }
  const z = x * x, w = z * z, a = z * (3.33333333333329318027e-1 + w * (1.42857142725034663711e-1 + w * (9.09088713343650656196e-2 + w * (6.66107313738753120669e-2 + w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))), b = w * (-1.99999999998764832476e-1 + w * (-1.11111104054623557880e-1 + w * (-7.69187620504482999495e-2 + w * (-5.83357013379057348645e-2 + w * -3.65315727442169155270e-2))));
  const out = k < 0 ? x - x * (a + b) : HI[k as 0]! - (x * (a + b) - LO[k as 0]! - x); return v < 0 ? -out : out;
}
export function atan2(y: number, x: number): number {
  if (x !== x || y !== y) return NaN; const back = x < 0 || (x === 0 && 1 / x < 0), down = y < 0 || (y === 0 && 1 / y < 0);
  if (y === 0) return back ? (down ? -Math.PI : Math.PI) : y; if (x === 0) return down ? -Math.PI / 2 : Math.PI / 2;
  const q = y / x, a = q < 0 ? -q : q, z = a > 1.152921504606847e18 ? Math.PI / 2 : back && a < 8.673617379884035e-19 ? 0 : atan(a);
  return back ? (down ? z - HALF_LO - Math.PI : Math.PI - (z - HALF_LO)) : down ? -z : z;
}
export const asin = (v: number): number => (v >= 1 ? Math.PI / 2 : v <= -1 ? -Math.PI / 2 : atan2(v, Math.sqrt((1 - v) * (1 + v))));

// ── Growing and shrinking ──
const LN_HI = 6.93147180369123816490e-1, LN_LO = 1.90821492927058770002e-10, bits = new Float64Array(1), words = new Uint32Array(bits.buffer), TOP = ((): 0 | 1 => { bits[0] = 1; return words[1] === 0x3ff00000 ? 1 : 0; })();
/** Two to a whole power. */
function twoTo(k: number): number { bits[0] = 0; words[TOP] = (1023 + k) << 20; return bits[0]!; }
export function exp(x: number): number {
  if (x > 709.7) return Infinity; if (x < -708) return 0; const k = Math.floor(x * 1.44269504088896338700 + 0.5), hi = x - k * LN_HI, lo = k * LN_LO, r = hi - lo, t = r * r;
  const c = r - t * (1.66666666666666019037e-1 + t * (-2.77777777770155933842e-3 + t * (6.61375632143793436117e-5 + t * (-1.65339022054652515390e-6 + t * 4.13813679705723846039e-8)))); return (1 - (lo - (r * c) / (2 - c) - hi)) * twoTo(k);
}
export function log(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; if (x < 2.3e-308) return log(x * 18014398509481984) - 54 * 0.6931471805599453;
  bits[0] = x; let k = (words[TOP]! >>> 20) - 1023; words[TOP] = (words[TOP]! & 0xfffff) | 0x3ff00000; let m = bits[0]!; if (m > 1.4142135623730951) { m /= 2; k++; }
  const f = m - 1, s = f / (2 + f), z = s * s, w = z * z, r = w * (3.999999999940941908e-1 + w * (2.222219843214978396e-1 + w * 1.531383769920937332e-1)) + z * (6.666666666666735130e-1 + w * (2.857142874366239149e-1 + w * (1.818357216161805012e-1 + w * 1.479819860511658591e-1))), h = 0.5 * f * f;
  return k * LN_HI - (h - (s * (h + r) + k * LN_LO) - f);
}
/** For what is not negative. Whole powers by multiplying. */
export function pow(x: number, y: number): number {
  if (y === 0) return 1; if (x === 0) return y > 0 ? 0 : Infinity; if (y === 0.5) return Math.sqrt(x);
  if (Number.isInteger(y) && y > 0 && y <= 16) { let v = x; for (let i = 1; i < y; i++) v *= x; return v; }
  return exp(y * log(x));
}
export const sq = (x: number): number => x * x;

// ── How far ──
/** In the order in which our server's `Math.hypot` takes it, and three times as fast. */
export function hypot(x: number, y: number, z?: number): number {
  const a = x < 0 ? -x : x, b = y < 0 ? -y : y; let most = a > b ? a : b;
  if (z === undefined) { if (most === 0) return 0; const u = a / most, v = b / most; return Math.sqrt(u * u + v * v) * most; }
  const c = z < 0 ? -z : z; if (c > most) most = c; if (most === 0) return 0;
  // What is lost in one sum is put back in the next.
  const u = a / most, v = b / most, w = c / most; let sum = 0, lost = 0; for (const n of [u, v, w]) { const add = n * n - lost, next = sum + add; lost = next - sum - add; sum = next; } return Math.sqrt(sum) * most;
}
