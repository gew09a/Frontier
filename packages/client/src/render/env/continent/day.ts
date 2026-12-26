import * as THREE from 'three';
import { wallNow } from '../../../wallClock.ts';
import { light } from '../../materials/lightSet.ts';
import { smoothstep } from '../noise.ts';

/**
 * One day of the continent lasts 48 minutes, two thirds of it light. Everybody reads it off the same
 * clock on the wall, so friends in different houses see the same evening. `FIXED` stops it.
 */
export const DAY_MS = 48 * 60_000;
export const dayClock = {
  /** Share of the day, 0 midnight … 0.5 noon, or null to follow the clock. For pictures, and a switch for whoever wants eternal noon. */
  fixed: null as number | null,
  now(): number { return dayClock.fixed ?? (wallNow() % DAY_MS) / DAY_MS; },
};

export interface Hour {
  /** Where the sun really is, for the sky. */
  readonly sun: THREE.Vector3; readonly moon: THREE.Vector3;
  /** Where the light comes from: the sun or the moon, never flatter than shadows can stand. */
  readonly light: THREE.Vector3;
  /** 1 by day, 0 at night; how red the sun stands at the edge of the world; how strong the light is that `light` gives. */
  day: number; glow: number; strength: number;
  /** 0..1: the golden quarter of an hour before dusk, and a shorter one after dawn. The same minutes as in Briarvale (vale/mood.ts). */
  gold: number;
  /** 0 for the moment in which the light changes from the sun to the moon and back, else 1: nobody is to see every shadow jump to the other side. */
  whole: number;
}
export const newHour = (): Hour => ({ sun: new THREE.Vector3(), moon: new THREE.Vector3(), light: new THREE.Vector3(), day: 1, glow: 0, strength: 1, gold: 0, whole: 1 });

/** Share of the day the sun is up. */
const UP = 0.68;
/** The light moves in small steps: a shadow map that turns a little in every frame crawls. */
const STEP = 0.004;

export function hourAt(t: number, out: Hour): Hour {
  // The sun rises in the east (+x), stands in the south (+z) at noon, and sets in the west over the sea.
  const s = (t - 0.5 + 1.5) % 1 - 0.5, half = UP / 2, a = Math.abs(s) < half ? (s / half) * (Math.PI / 2) : Math.sign(s) * (Math.PI / 2 + ((Math.abs(s) - half) / (0.5 - half)) * (Math.PI / 2));
  const x = -Math.sin(a), y = Math.cos(a);
  out.sun.set(x, y * 0.86, 0.36 + 0.14 * y).normalize(); const h = out.sun.y;
  // In rich light it stays lower than that, 49 degrees at noon: under a high sun everything lies flat. How light it is goes by the higher one.
  if (light.on) out.sun.set(x, y * 0.66, 0.44 + 0.14 * y).normalize();
  out.moon.set(-x, -y * 0.8, 0.45).normalize();
  out.day = smoothstep(-0.10, 0.20, h);
  out.glow = Math.exp(-(((h - 0.04) / 0.17) ** 2));
  out.gold = Math.max(Math.exp(-(((t - 0.785) / 0.055) ** 2)), 0.75 * Math.exp(-(((t - 0.22) / 0.045) ** 2)));
  const moonlit = h < -0.03, from = moonlit ? out.moon : out.sun;
  // Between sunset and moonrise there is a moment without either: that is when the light changes sides.
  out.whole = smoothstep(0, 0.06, Math.abs(h + 0.03));
  out.strength = moonlit ? smoothstep(-0.03, -0.16, h) * 0.58 : smoothstep(-0.03, 0.16, h);
  const q = Math.round(Math.atan2(from.x, from.z) / STEP) * STEP, e = Math.round(Math.max(light.on ? 0.42 : 0.34, Math.min(light.on && !moonlit ? light.set.sun[3] : 2, Math.asin(from.y))) / STEP) * STEP;
  out.light.set(Math.sin(q) * Math.cos(e), Math.sin(e), Math.cos(q) * Math.cos(e));
  return out;
}
