import * as THREE from 'three';
import { LAND_LAYER } from '../../../materials/landPage.ts';
import type { Detail } from '../carpentry.ts';
import { propGeometry, type Prop } from '../prop.ts';
import type { LandCorners, LandModel } from './format.ts';

/**
 * What people have put up, as one shape: one or more models of the art team, and what we add of our own, flames above all. Which of our kinds it is played by stands in a table
 * (frontline/artKit.ts); where something stands and what one bumps into is the server's, so it is the model that is made to fit.
 */
type V3 = readonly [number, number, number];
/** What a set is made of: four colours; iron and stone keep their own (scripts/art/areas.ts). */
export const STUFF = ['hide', 'cloth', 'bone', 'wood'] as const;
export type Stuff = (typeof STUFF)[number];
export interface ArtPart {
  readonly model: string; readonly at?: V3; readonly yaw?: number; /** So many times as large as delivered. */ readonly size?: number | V3;
  /** Other colours than those it was delivered in. */ readonly dyes?: Readonly<Partial<Record<Stuff, string>>>;
  /** What is left out of it: of a banner that has burnt, the cloth. */ readonly without?: readonly Stuff[];
  /** For whatever one goes through: what lies further from the middle than `to` is moved outwards by so much, what lies before `from` stays, and between the two it is drawn out. Metres of the model. */ readonly spread?: { readonly from: number; readonly to: number; readonly by: number };
}
/** A flame: where, how high, and how large its light is and how far it reaches at night. */
export interface ArtFire { readonly at: V3; readonly h: number; readonly size: number; readonly reach: number }
export interface ArtThing { readonly parts: readonly ArtPart[]; readonly fires?: readonly ArtFire[]; /** Of ours. */ readonly own?: (d: Detail) => Prop }

/** So far cloth goes in the wind at its lower edge, metres, and what hangs on a chain with it. */
const WIND_M = 0.42;
const C = new THREE.Color(), lin = (hex: string): V3 => { C.set(hex); return [C.r, C.g, C.b]; };
const NAMES = ['aEdge', 'position', 'normal', 'color', 'aFx', 'aTex', 'aTexN'] as const;
type Lists = Record<(typeof NAMES)[number], Float32Array | Int16Array | Int8Array>;
const roomFor = (n: number): Lists => ({ aEdge: new Int16Array(n * 4), position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), aFx: new Float32Array(n * 3), aTex: new Float32Array(n * 3), aTexN: new Int8Array(n * 4) });

/** `models`: of every part what the packer says of it, and its corners in this shape. */
export function castThing(t: ArtThing, d: Detail, models: readonly { m: LandModel; c: LandCorners }[], flames: (f: ArtFire, d: Detail, seed: number) => Prop[number]): THREE.BufferGeometry {
  const own = [...(t.fires ?? []).map((f, i) => flames(f, d, i + 1)), ...(t.own?.(d) ?? [])], ours = own.length ? propGeometry(own) : null, verts = models.reduce((a, q) => a + q.c.leaf.length, 0) + (ours?.getAttribute('position').count ?? 0);
  const to = roomFor(verts), index: number[] = []; let v = 0;
  for (const [i, { m, c }] of models.entries()) { put(t.parts[i]!, m, c, to, v, index); v += c.leaf.length; }
  if (ours) { for (const k of NAMES) { const a = ours.getAttribute(k) as THREE.BufferAttribute | undefined; if (a) to[k].set(a.array as never, v * a.itemSize); } for (const i of ours.index!.array) index.push(v + i); ours.dispose(); }
  const geo = new THREE.BufferGeometry(); for (const k of NAMES) geo.setAttribute(k, new THREE.BufferAttribute(to[k], k === 'aEdge' || k === 'aTexN' ? 4 : 3));
  geo.setIndex(new THREE.BufferAttribute(verts > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1)); geo.computeBoundingSphere(); return geo;
}

function put(p: ArtPart, m: LandModel, c: LandCorners, to: Lists, v0: number, index: number[]): void {
  const n = c.leaf.length, size = p.size ?? 1, [kx, ky, kz] = typeof size === 'number' ? [size, size, size] : size, [ox, oy, oz] = p.at ?? [0, 0, 0], s = Math.sin(p.yaw ?? 0), co = Math.cos(p.yaw ?? 0), grey = lin(m.neutral), w = p.spread;
  const dyes = [[1, 1, 1] as V3, ...STUFF.map((k, i): V3 => { const hex = p.dyes?.[k] ?? m.colours[i]; if (!hex) return [1, 1, 1]; const q = lin(hex); return [q[0] / grey[0], q[1] / grey[1], q[2] / grey[2]]; })];
  for (let i = 0; i < n; i++) {
    const a = i * 3, o = i * 4, b = (v0 + i) * 3, e = (v0 + i) * 4; let x = c.position[a]!; const out = Math.abs(x); if (w && out > w.from) x = Math.sign(x) * (out + w.by * Math.min(1, (out - w.from) / (w.to - w.from)));
    x *= kx; const y = c.position[a + 1]! * ky, z = c.position[a + 2]! * kz; to.position[b] = ox + x * co + z * s; to.position[b + 1] = oy + y; to.position[b + 2] = oz - x * s + z * co;
    // Stretched more one way than another it looks elsewhere, too.
    const nx = c.normal[o]! / kx, ny = c.normal[o + 1]! / ky, nz = c.normal[o + 2]! / kz, len = Math.hypot(nx, ny, nz) || 1; to.normal[b] = (nx * co + nz * s) / len; to.normal[b + 1] = ny / len; to.normal[b + 2] = (nz * co - nx * s) / len;
    const deep = c.grow[o + 2]! / 255, dye = dyes[c.leaf[i]! >> 1]!; for (let q = 0; q < 3; q++) { to.color[b + q] = dye[q]! * deep; to.aTexN[e + q] = 127; }
    to.aTexN[e + 3] = LAND_LAYER + m.sheets[0]; to.aFx[b + 1] = (c.grow[o]! / 255) * WIND_M * ky; to.aFx[b + 2] = 1; to.aTex[b] = c.uv[i * 2]!; to.aTex[b + 1] = c.uv[i * 2 + 1]!;
  }
  const gone = (p.without ?? []).map((k) => (STUFF.indexOf(k) + 1) << 1);
  for (let k = 0; k < c.index.length; k += 3) if (!gone.includes(c.leaf[c.index[k]!]!)) index.push(v0 + c.index[k]!, v0 + c.index[k + 1]!, v0 + c.index[k + 2]!);
}
