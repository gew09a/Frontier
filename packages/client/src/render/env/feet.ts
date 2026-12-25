import * as THREE from 'three';
import { dist } from './noise.ts';
import { FOOTPRINTS, type Bounds, type ScatterProp, type Structure } from '@frontier/shared';
import { byteTexture } from './frontier/groundTextures.ts';

/**
 * Where things meet the ground, as one small picture of a whole zone: how far it is to the nearest foot of anything (red), whether
 * that is something that grows, a rock or something built (green), and where people go in and out (blue). The ground darkens towards it and heaps up earth and
 * gravel, weeds and small stones gather along it, and grass keeps out of it. Nobody has to place any of that: it follows from what
 * stands where, for all that stands now and for whatever is built later.
 */
export interface Foot { x: number; z: number; yaw: number; /** Half its sides, or its radius twice. */ hx: number; hz: number; round: boolean; /** 1 a trunk or a stump, half a rock, 0 whatever people have put there. */ wild: number; /** Metres out from the middle of its front that are kept free of weeds. */ door: number; /** So many metres all round nothing grows: there is a fire in it. */ bare?: number }
export const FEET_CELL = 0.5;
/** The picture knows distances from this far inside to this far outside. */
export const FEET_IN = 0.5, FEET_OUT = 3.5;

/** Buildings with a door in front. */
const DOORS = /house|cottage|store|lodge|barn|inn|smithy|chapel|stables|hall|armory|windmill|keep|tower|hut/;
const FIRES: ReadonlySet<string> = new Set(['campfire', 'ember_brazier', 'watch_kettle', 'host_hearth', 'host_hearth_out', 'drawn_clamp', 'clamp']), SINGED = 1.9;
/** Things that lie on the ground or hang over it and have no foot. */
export function footOf(s: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>): Foot[] {
  const f = FOOTPRINTS[s.kind], k = s.s, base = { yaw: s.yaw, wild: 0, door: 0 };
  if (!f || f.k === 'none') return [];
  if (f.k === 'circle') return [{ ...base, x: s.x, z: s.z, hx: f.r * k * 0.94, hz: f.r * k * 0.94, round: true, door: DOORS.test(s.kind) ? 1.3 : 0, ...(FIRES.has(s.kind) ? { bare: SINGED } : {}) }];
  if (f.k === 'box') return [{ ...base, x: s.x, z: s.z, hx: f.hx * k, hz: f.hz * k, round: false, door: DOORS.test(s.kind) ? 1.4 : 0 }];
  // A gate is two posts with a way between them.
  const half = (f.hx - f.open) / 2, off = (f.open + half) * k, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return [-1, 1].map((q) => ({ ...base, x: s.x + c * off * q, z: s.z - n * off * q, hx: half * k, hz: f.hz * k, round: false }));
}
/** What the land grows that is no plant. */
const STONES: ReadonlySet<string> = new Set(['boulder', 'obsidian', 'crag', 'tor', 'menhir', 'snowrock', 'seastack', 'basalt', 'karst', 'mesarock', 'hoodoo', 'termite', 'petrified', 'ribs', 'icespire', 'crystal', 'ventcone', 'saltstack', 'slag', 'floatrock', 'skullrock']);
export const trunkOf = (t: Pick<ScatterProp, 'kind' | 'x' | 'z' | 'r' | 'yaw'>): Foot => { const stone = STONES.has(t.kind); return { x: t.x, z: t.z, yaw: t.yaw, hx: t.r * (stone ? 0.92 : 0.78), hz: t.r * (stone ? 0.92 : 0.78), round: true, wild: stone ? 0.5 : 1, door: 0 }; };

/** Distance from a point to a foot, negative inside. */
export function footDistance(f: Foot, x: number, z: number): number {
  const dx = x - f.x, dz = z - f.z;
  if (f.round) return dist(dx, dz) - f.hx;
  const c = Math.cos(f.yaw), n = Math.sin(f.yaw), u = Math.abs(dx * c - dz * n) - f.hx, v = Math.abs(dx * n + dz * c) - f.hz;
  return u > 0 && v > 0 ? dist(u, v) : Math.max(u, v);
}

export function feetTexture(b: Bounds, feet: Iterable<Foot>, cell = FEET_CELL): THREE.DataTexture {
  const w = Math.round((b.maxX - b.minX) / cell), h = Math.round((b.maxZ - b.minZ) / cell), m = new Uint8Array(w * h * 4);
  for (let i = 0; i < m.length; i += 4) m[i] = 255;
  for (const f of feet) {
    const reach = (f.round ? f.hx : Math.hypot(f.hx, f.hz)) + FEET_OUT, c = Math.cos(f.yaw), n = Math.sin(f.yaw);
    const c0 = Math.max(0, Math.floor((f.x - reach - b.minX) / cell)), c1 = Math.min(w - 1, Math.ceil((f.x + reach - b.minX) / cell)), r0 = Math.max(0, Math.floor((f.z - reach - b.minZ) / cell)), r1 = Math.min(h - 1, Math.ceil((f.z + reach - b.minZ) / cell));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
      const x = b.minX + (q + 0.5) * cell, z = b.minZ + (r + 0.5) * cell, v = Math.max(0, Math.min(255, Math.round(((footDistance(f, x, z) + FEET_IN) / (FEET_IN + FEET_OUT)) * 255))), i = (r * w + q) * 4;
      if (v < m[i]!) { m[i] = v; m[i + 1] = f.wild * 255; }
      if (f.bare && footDistance(f, x, z) < f.bare) m[i + 2] = 255;
      if (f.door) { const dx = x - f.x, dz = z - f.z, out = dx * n + dz * c - f.hz, along = Math.abs(dx * c - dz * n); if (out > -0.6 && out < 2.4 && along < f.door + 0.4) m[i + 2] = Math.max(m[i + 2]!, 255 * Math.min(1, (f.door + 0.4 - along) / 0.4)); }
    }
  }
  return byteTexture(m, w, h);
}

/** For shaders that have `uFeet` and `uRect`: metres to the nearest foot, 1 for what grows, half for a rock and 0 for what is built, and how much people come and go there. */
export const FEET_GLSL = /* glsl */`
uniform sampler2D uFeet;
vec3 feetAt( vec2 p ) { vec3 f = texture2D( uFeet, ( p - uRect.xy ) / uRect.zw ).rgb; return vec3( f.r * ${(FEET_IN + FEET_OUT).toFixed(1)} - ${FEET_IN.toFixed(1)}, f.g, f.b ); }
`;
