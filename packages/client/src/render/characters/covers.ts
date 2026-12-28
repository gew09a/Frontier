import * as THREE from 'three';
import type { HidingDef } from '@frontier/shared';
import { PLAIN } from '../graphics.ts';
import { toonWorldMaterial } from '../materials/index.ts';
import { loft, warp } from '../materials/geo/index.ts';
import { part, propGeometry, type Prop } from '../env/kit/prop.ts';
import type { FrontierCharacter } from './view.ts';

/**
 * What lies over somebody nobody notices, for everybody to see (HidingDef.look). It is drawn up over him where he stands, and lies on the floor again
 * as soon as he takes a step.
 */
export type CoverLook = NonNullable<HidingDef['look']>;
/** Made for somebody this tall. */
const TALL_M = 1.8, UP_S = 0.55, DOWN_S = 0.28;
/** Lying on the floor it still has a thickness. */
const FLAT = 0.03;

/** A linen sheet over head and shoulders, wide enough for a helmet and plate: it hangs in folds, deeper towards the hem. */
const sheet = (): Prop => [part(warp(loft([{ y: 0.02, rx: 0.8, rz: 0.66 }, { y: 0.5, rx: 0.73, rz: 0.57 }, { y: 1, rx: 0.68, rz: 0.5 }, { y: 1.38, rx: 0.62, rz: 0.45 }, { y: 1.56, rx: 0.46, rz: 0.41 }, { y: 1.72, rx: 0.27, rz: 0.36 }, { y: 1.98, rx: 0.21, rz: 0.35 }, { y: 2.12, rx: 0.12, rz: 0.24 }, { y: 2.16, r: 0.04 }], { n: PLAIN ? 12 : 24, capBot: false }), (x, y, z) => {
  const a = Math.atan2(x, z), k = 1 + Math.max(0, 1.5 - y) * (0.1 * Math.sin(a * 7 + 0.6) + 0.05 * Math.sin(a * 4 - 1)); return [x * k, y, z * k];
}), { c: (f) => (f.g % 6 === 0 ? '#b3ad9b' : '#c4beac'), v: 0.03, top: 0.12, fade: [0, 0.9, 0.78], surf: 'cloth' })];
const LOOKS: Readonly<Record<CoverLook, () => Prop>> = { sheet };

const made = new Map<CoverLook, THREE.BufferGeometry>();
interface Cover { mesh: THREE.Mesh; /** So much of it is up, 0 to 1. */ up: number }
const covers = new WeakMap<FrontierCharacter, Cover>();

/** Once for each picture. `look`: what should lie over him now, or null. `atOnce`: it was there before one saw him. */
export function cover(v: FrontierCharacter, look: CoverLook | null, dt: number, atOnce = false): void {
  let c = covers.get(v);
  if (!c) {
    if (!look) return;
    let geo = made.get(look); if (!geo) made.set(look, geo = propGeometry(LOOKS[look]()));
    c = { mesh: new THREE.Mesh(geo, toonWorldMaterial()), up: 0 }; c.mesh.name = `cover:${look}`; c.mesh.castShadow = c.mesh.receiveShadow = true;
    covers.set(v, c); v.object.add(c.mesh);
  }
  c.up = look ? (atOnce ? 1 : Math.min(1, c.up + dt / UP_S)) : c.up - dt / DOWN_S;
  if (c.up <= 0) { v.object.remove(c.mesh); covers.delete(v); return; }
  const s = v.height / TALL_M, k = c.up * c.up * (3 - 2 * c.up); c.mesh.scale.set(s * (1.25 - 0.25 * k), s * (FLAT + (1 - FLAT) * k), s * (1.25 - 0.25 * k));
}
