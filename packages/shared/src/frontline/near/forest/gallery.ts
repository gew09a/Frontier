import { atan2, cos, hypot, sin } from '../../../exact.ts';
import type { Collider } from '../../../world.ts';

/**
 * The elves' village on the eldest tree of the forest (`first`): where the hill falls away under her a road of boards goes on round her trunk, from shoulder to shoulder of the slope, thirty metres over the ground, with three terraces on its outer side.
 * Every spot has one height: under the road nobody goes, there a root of hers as broad as the road has grown down to the ground (drawn in client near/forest/ledge.ts). The same on both sides of the wire; the houses on it stand in sights/forestPlaces.ts.
 */
const RAD = Math.PI / 180;
/** Her middle, how far out the middle of the road is, and half its width. */
export const GALLERY = { x: 6330, z: 2640, out: 57, half: 4.2 } as const;
/** How high the road lies, by direction (degrees; 0 is south, 90 east). At both ends it goes on into the hill, and along a terrace it is as level as that. */
const HIGH: readonly (readonly [deg: number, y: number])[] = [[-14, 90.4], [8, 90.6], [27, 93.1], [53, 93.1], [69, 96.9], [103, 96.9], [115.5, 95.4], [141, 95.4], [178, 94.6]];
export const ENDS = { from: HIGH[0]![0], to: HIGH[HIGH.length - 1]![0] } as const;
export function galleryHigh(deg: number): number { for (let i = 1; i < HIGH.length; i++) { const [a, p] = HIGH[i - 1]!, [b, q] = HIGH[i]!; if (deg <= b) { const t = Math.max(0, (deg - a) / (b - a)); return p + (q - p) * t; } } return HIGH[HIGH.length - 1]![1]; }
export interface Terrace { readonly deg: number; readonly x: number; readonly z: number; readonly y: number; readonly r: number }
const terrace = (deg: number, out: number, r: number): Terrace => ({ deg, x: GALLERY.x + sin(deg * RAD) * out, z: GALLERY.z + cos(deg * RAD) * out, y: galleryHigh(deg), r });
export const TERRACES: readonly Terrace[] = [terrace(40, 68, 13), terrace(86, 71.5, 19), terrace(128.5, 67, 12.5)];
/** The same turned round her, as degrees from -180 to 180. */
export const roundHer = (x: number, z: number): number => atan2(x - GALLERY.x, z - GALLERY.z) / RAD;
/** Boards under somebody's feet; minus infinity where there are none. */
export function galleryFloor(x: number, z: number): number {
  const dx = x - GALLERY.x, dz = z - GALLERY.z; if (dx < -66 || dx > 96 || dz < -84 || dz > 96) return -Infinity; let y = -Infinity; const d = hypot(dx, dz);
  if (Math.abs(d - GALLERY.out) <= GALLERY.half) { const a = roundHer(x, z); if (a >= ENDS.from && a <= ENDS.to) y = galleryHigh(a); }
  for (const t of TERRACES) if (hypot(x - t.x, z - t.z) <= t.r) y = Math.max(y, t.y); return y;
}
/** Where the railing stands: along both sides of the road and round the terraces, and nowhere in anybody's way. Each piece with its middle, half its length and which way it runs. `drop`: metres down on its far side. */
export interface Rail { readonly x: number; readonly y: number; readonly z: number; readonly half: number; readonly yaw: number; readonly out: readonly [x: number, z: number]; readonly drop: number }
export function galleryRails(ground: (x: number, z: number) => number): Rail[] {
  const out: Rail[] = [], put = (x: number, z: number, yaw: number, half: number, ox: number, oz: number): void => { const y = galleryFloor(x - ox * 0.4, z - oz * 0.4), far = Math.max(ground(x + ox * 1.2, z + oz * 1.2), galleryFloor(x + ox * 1.2, z + oz * 1.2)); if (y - far > 1) out.push({ x, y, z, half, yaw, out: [ox, oz], drop: y - far }); };
  for (const s of [-1, 1]) { const r = GALLERY.out + s * (GALLERY.half - 0.1), n = Math.round(((ENDS.to - ENDS.from) * RAD * r) / 2.4); for (let i = 0; i < n; i++) { const a = (ENDS.from + ((i + 0.5) / n) * (ENDS.to - ENDS.from)) * RAD; put(GALLERY.x + sin(a) * r, GALLERY.z + cos(a) * r, a + Math.PI / 2, 1.24, s * sin(a), s * cos(a)); } }
  for (const t of TERRACES) { const n = Math.round((t.r * 6.2832) / 2.4); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, x = t.x + sin(a) * (t.r - 0.1), z = t.z + cos(a) * (t.r - 0.1); put(x, z, a + Math.PI / 2, 1.24, sin(a), cos(a)); } }
  return out;
}
export const galleryWalls = (ground: (x: number, z: number) => number): Collider[] => galleryRails(ground).map((r) => ({ k: 'box', x: r.x, z: r.z, hx: 0.12, hz: r.half, yaw: r.yaw, h: 1.1, tag: 'rope_rail' }));

// ── The felled giant ──
/** She stood on `stump` and lies across the road that goes past the stumps: from where she was cut to her torn top, half as thick as she is by metres along her. The road goes through a gap the Vhar have sawn into her. */
export const FELLED = { x: 7160, z: 3530, ux: -0.737, uz: 0.676, from: 44, to: 452, gap: 356, /** Half of it, along her. */ half: 10.5, /** The cuts run with the road and not square to her: so much further along with every metre to her side. */ skew: -0.46 } as const;
export const felledThick = (d: number): number => { const t = (d - FELLED.from) / (FELLED.to - FELLED.from); return 28.5 - 11.5 * t + 3.5 * Math.max(0, 1 - t * 7) ** 2; };
/** The place `d` metres along her and `u` to her left, with the slant of the cuts near the gap. */
export function felledAt(d: number, u: number): { x: number; z: number } { const w = Math.max(0, 1 - Math.abs(Math.abs(d - FELLED.gap) - FELLED.half) / 70), q = d + u * FELLED.skew * w; return { x: FELLED.x + FELLED.ux * q - FELLED.uz * u, z: FELLED.z + FELLED.uz * q + FELLED.ux * u }; }
/** How high her middle lies over the ground there: she has sunk in by a fifth. */
export const SUNK = 0.8;
export const FELLED_PARTS: readonly (readonly [from: number, to: number])[] = [[FELLED.from, FELLED.gap - FELLED.half], [FELLED.gap + FELLED.half, FELLED.to]];
/** What one runs into: a row of posts all along her sides and across her cut faces, as far out as she bulges at the height of a head. */
export function felledWalls(): Collider[] {
  const out: Collider[] = [], R = 3.2, put = (d: number, u: number): void => { const p = felledAt(d, u); out.push({ k: 'circle', x: p.x, z: p.z, r: R, h: 30, tag: 'giant' }); };
  for (const [a, b] of FELLED_PARTS) { const side = (d: number): number => felledThick(d) * 0.72 - R; for (let d = a + R; d <= b - R; d += 4.4) { put(d, side(d)); put(d, -side(d)); } for (const d of [a + R, b - R]) for (let u = -side(d); u <= side(d); u += 4.4) put(d, u); }
  return out;
}

// ── The port ──
/** Two piers of the Vhar out into the bay: where each begins on the shore, which way it goes, how long, how high over the sea, half its width. */
export const PIERS: readonly { readonly x: number; readonly z: number; readonly yaw: number; readonly long: number; readonly up: number; readonly half: number }[] = [{ x: 6272, z: 4560, yaw: -Math.PI / 2, long: 96, up: 2.3, half: 4 }, { x: 6280, z: 4622, yaw: -Math.PI / 2 + 0.06, long: 84, up: 2.3, half: 3.2 }];
/** From the shore boards go up to it, so many metres long. */
export const SHORE_M = 9;
export function pierFloor(x: number, z: number, ground: (x: number, z: number) => number): number {
  for (const p of PIERS) { const dx = x - p.x, dz = z - p.z, s = sin(p.yaw), c = cos(p.yaw), v = dx * s + dz * c, u = dx * c - dz * s; if (v < -SHORE_M || v > p.long || Math.abs(u) > p.half) continue; if (v >= 0) return p.up; const g = ground(p.x - s * SHORE_M, p.z - c * SHORE_M) - 0.05; return g + (p.up - g) * (1 + v / SHORE_M); }
  return -Infinity;
}
