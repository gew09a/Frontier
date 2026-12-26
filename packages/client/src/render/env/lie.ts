import * as THREE from 'three';
import { FOOTPRINTS, GROWN, growthDef, type ScatterKind, type StructureKind } from '@frontier/shared';

/**
 * How the ground lies under something. Whatever stands on a slope stands in it: its foot follows the land and only its body is
 * upright. Everything in a batch brings two numbers along for that, by how much the ground rises per metre towards +x and +z;
 * what of a model goes along with it, and how far up, the model says itself (`foot` in its paint). See SLOPE in materials/toon.ts.
 */
export interface Lie { y: number; gx: number; gz: number }
type Height = (x: number, z: number) => number;

const STEPS = 6, SIN = Array.from({ length: STEPS }, (_, i) => Math.sin((i / STEPS) * Math.PI * 2)), COS = Array.from({ length: STEPS }, (_, i) => Math.cos((i / STEPS) * Math.PI * 2));
const RING = new Float64Array(STEPS);
/** Taken round the whole foot, not at one point: a stone beside it, or the edge of a road, would throw it over. `most`: steeper than this nothing goes along, it sinks in instead. */
export function lieOf(height: Height, x: number, z: number, r: number, most = 1.3): Lie {
  const c = height(x, z); let gx = 0, gz = 0, mean = 0;
  for (let i = 0; i < STEPS; i++) { const y = (RING[i] = height(x + SIN[i]! * r, z + COS[i]! * r)); gx += SIN[i]! * y; gz += COS[i]! * y; mean += y; }
  gx /= (STEPS / 2) * r; gz /= (STEPS / 2) * r; mean /= STEPS;
  const g = Math.hypot(gx, gz), k = g > most ? most / g : 1;
  // Over a bump or in a dip: between its middle and what is round it, and never above either by much.
  const y = Math.min(c + 0.06, (c + mean) / 2) - (g - g * k) * r * 0.6;
  // Where the hill falls away faster below than it rises above, that side of the foot would hang in the air: then all of it goes deeper.
  let hang = 0; for (let i = 0; i < STEPS; i++) { const o = y + (SIN[i]! * gx + COS[i]! * gz) * k * r - RING[i]!; if (o > hang) hang = o; }
  return { y: y - Math.min(0.32 * r, Math.max(0, hang - 0.05 * r) * 0.8), gx: gx * k, gz: gz * k };
}
/** Breadth of the root plate, or of a stone. */
export const footOf = (kind: ScatterKind, s: number): number => Math.min(3.4, Math.max(0.6, growthDef(kind).r * s * (growthDef(kind).h > 5 ? 2.3 : 1)));
/** Old trees on a steep hill lean into it a little: metres sideways per metre up. Up to 35 degrees they stand straight. */
export function leaning(l: Lie, tall: boolean): readonly [number, number] {
  const g = Math.hypot(l.gx, l.gz); if (!tall || g < 0.62) return [0, 0];
  const k = Math.min(0.1, (g - 0.62) * 0.22) / g; return [l.gx * k, l.gz * k];
}

/** The turn of a thing that lies on a hill as one piece: first about its own middle, then until its up is the hill's. `right` and `front`: how much that rises per metre to each side of it. */
export function turned(out: THREE.Quaternion, yaw: number, right: number, front: number): THREE.Quaternion { return out.setFromAxisAngle(Y, yaw).multiply(T.setFromUnitVectors(Y, N.set(-right, 1, -front).normalize())); }
const Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), T = new THREE.Quaternion();
/** What has no trunk one could bump into: metres from its middle to its edge. */
const WIDE: Readonly<Partial<Record<StructureKind, number>>> = { tall_fern: 1.4 };
/** How the ground lies under what has grown somewhere; null for everything else (shared/sense/stand.ts). */
export function lieOfThing(height: Height, kind: StructureKind, x: number, z: number, s: number): Lie | null {
  const f = FOOTPRINTS[kind]; if (!f || !GROWN.test(kind)) return null;
  return f.k === 'circle' && f.h > 2.6 ? lieOf(height, x, z, Math.min(7, f.r * s * 1.9), 0.7) : lieOf(height, x, z, Math.max(0.5, (WIDE[kind] ?? (f.k === 'circle' ? f.r : 0.7)) * s), 0.7);
}
/** A piece of a wall or a fence along its own x: both ends on the ground, its posts upright. */
export function lieOfRow(height: Height, x: number, z: number, yaw: number, hx: number): Lie {
  const c = Math.cos(yaw), n = -Math.sin(yaw), a = height(x + c * hx, z + n * hx), b = height(x - c * hx, z - n * hx), rise = (a - b) / (2 * hx);
  return { y: Math.min(height(x, z), (a + b) / 2), gx: rise * c, gz: rise * n };
}
