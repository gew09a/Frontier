import { cos, sin } from '../exact.ts';
import { SHEET_M } from '../frontline/near/switch.ts';

/**
 * The underland: the same map once more, so many metres to the east, where nothing is. A cave lies there exactly beneath its true
 * place: x and this on top, z and height as they are. From x alone everybody knows whether somebody is below, and where he truly is.
 * Whoever steps over the line in a mouth gets it added in that very step, and taken off on the way out (`CollisionWorld.seam`).
 *
 * Server and prediction reckon with these numbers, so that nobody above has to be kept apart from somebody below him: they are
 * twelve kilometres from each other. What is drawn, heard, mapped and pointed at is where it truly is (`trueX`).
 * docs/CAVES.md
 */
export const UNDER_M = SHEET_M;
/** Which sheet of the map: 0 the land, 1 the caves, 2 the passages under or over those. */
export const sheetOf = (x: number): number => Math.round(x / UNDER_M) + 0;
export const isUnder = (x: number): boolean => x > UNDER_M / 2;
/** From this sheet on they are the tiers of a dungeon (dungeons/ground.ts): one floor over another in one and the same place, where people see and hurt each other across. No land has so many. */
export const TIER_SHEET = 5;
export const onTier = (x: number): boolean => x > (TIER_SHEET - 0.5) * UNDER_M;
/** Where it is on the map, whichever sheet it is on. */
export const trueX = (x: number): number => (x > UNDER_M / 2 ? x - Math.round(x / UNDER_M) * UNDER_M : x);
/** The same place for the wire and the collision world: its number on that sheet. */
export const onSheet = (x: number, sheet = 0): number => (sheet === 0 ? x : x + sheet * UNDER_M);
/** From `x` to `to`, as far as it truly is, whatever sheets they are on. */
export const trueDx = (x: number, to: number): number => { const d = to - x; return d > UNDER_M / 2 || d < -UNDER_M / 2 ? d - Math.round(d / UNDER_M) * UNDER_M : d; };

/** Where one goes from one sheet to the next. */
export interface Mouth {
  id: string;
  /** The middle of the line, true. */
  x: number; z: number;
  /** The way one looks who goes in. */
  yaw: number;
  /** Half the width of the opening. */
  half: number;
  /** From this sheet to that one. */
  from: number; to: number;
}
/** Before the line and behind it, metres: there both sheets have the same ground. */
export const PORCH_OUT = 2, PORCH_IN = 4;
/** Whoever passes the line further to the side than this passes it somewhere in the rock. */
const BESIDE = 0.6;
/** So near to a mouth two people on both sides of it have to do with each other, metres. */
export const MOUTH_REACH = 45;

const dirs = new WeakMap<Mouth, { s: number; c: number }>();
const dirOf = (m: Mouth): { s: number; c: number } => { let d = dirs.get(m); if (!d) dirs.set(m, d = { s: sin(m.yaw), c: cos(m.yaw) }); return d; };
/** Metres behind the line; negative before it. */
export const behind = (m: Mouth, x: number, z: number): number => { const d = dirOf(m); return (x - m.x) * d.s + (z - m.z) * d.c; };
/** Metres to the side of its middle. */
export const beside = (m: Mouth, x: number, z: number): number => { const d = dirOf(m); return (x - m.x) * d.c - (z - m.z) * d.s; };

/** Out in the open before it: a passage may come round and lie before its own mouth, but not within this. */
const BEFORE_M = 30;
export const before = (m: Mouth, x: number, z: number): boolean => Math.abs(x - m.x) < BEFORE_M && Math.abs(z - m.z) < BEFORE_M && behind(m, x, z) < 0;

/** What a step from here to there adds to x: usually nothing. */
export function seamShift(mouths: readonly Mouth[], x0: number, z0: number, x1: number, z1: number): number {
  for (let i = 0; i < mouths.length; i++) {
    const m = mouths[i]!, at = sheetOf(x0);
    if (at !== m.from && at !== m.to) continue;
    const off = at * UNDER_M, b1 = behind(m, x1 - off, z1);
    if (at === m.from ? b1 < 0 : b1 >= 0) continue;
    const b0 = behind(m, x0 - off, z0);
    if (at === m.from ? b0 >= 0 : b0 < 0) continue;
    if (Math.abs(beside(m, x1 - off, z1)) > m.half + BESIDE) continue;
    return (at === m.from ? m.to - m.from : m.from - m.to) * UNDER_M;
  }
  return 0;
}
/** Every mouth of every land this process knows. Two people who have nothing to do with each other are asked about only when they stand on different sheets, and that is rare. */
const known: Mouth[] = [];
export function knowMouths(mouths: readonly Mouth[]): void { for (const m of mouths) if (!known.some((k) => k.id === m.id)) known.push(m); }
export const theMouths = (): readonly Mouth[] => known;
/** May they see, hear and hurt each other at all: both on one sheet, or both near the mouth between theirs? */
export const joined = (xa: number, za: number, xb: number, zb: number): boolean => { const d = xb - xa; return (d < UNDER_M / 2 && d > -UNDER_M / 2) || onTier(xa) || onTier(xb) || mouthBetween(known, xa, za, xb, zb) !== null; };
/** Where something at `x` lies for somebody at `from`: on his own sheet. */
export const xFor = (from: number, x: number): number => { const d = x - from; return d < UNDER_M / 2 && d > -UNDER_M / 2 ? x : from + trueDx(from, x); };

/** The mouth through which two people on different sheets have to do with each other, if both are near one. True x. */
export function mouthBetween(mouths: readonly Mouth[], xa: number, za: number, xb: number, zb: number): Mouth | null {
  const a = sheetOf(xa), b = sheetOf(xb), ta = trueX(xa), tb = trueX(xb);
  for (const m of mouths) if (((m.from === a && m.to === b) || (m.from === b && m.to === a)) && (ta - m.x) ** 2 + (za - m.z) ** 2 < MOUTH_REACH ** 2 && (tb - m.x) ** 2 + (zb - m.z) ** 2 < MOUTH_REACH ** 2) return m;
  return null;
}
