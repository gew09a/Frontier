import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { ENDS, GALLERY, galleryHigh, TERRACES } from '@frontier/shared/frontline';
import { runSteps, type Steps } from '../../../../steps.ts';
import { barkMaterial } from '../../../env/giants/material.ts';
import { clamp01, createSkin, layerOf, lerp3, mix, patches, smooth, tone } from '../../../env/giants/skin.ts';

/** What the elves' road round the eldest tree lies on: a root of hers as old as she is, that went round her above the slope and has grown down to the ground since, rib beside rib. One walks on its back, and nobody gets under it. */
const RIDGE = tone('#dccdb8'), BODY = tone('#a8957f'), DEEP = tone('#54474a'), MOSS = tone('#7c9f3c'), RAD = Math.PI / 180;
const rib = (t: number): number => { const q = Math.abs(2 * (t - Math.floor(t)) - 1); return 1 - q * q * q; };
/** How far out it reaches in a direction: to the edge of the road, or of a terrace. */
function reach(deg: number): number { let r = GALLERY.out + GALLERY.half; for (const t of TERRACES) { const D = Math.hypot(t.x - GALLERY.x, t.z - GALLERY.z), d = (deg - t.deg) * RAD, h = t.r * t.r - (D * Math.sin(d)) ** 2; if (h > 0) r = Math.max(r, D * Math.cos(d) + Math.sqrt(h)); } return r; }
function* made(): Steps<THREE.BufferGeometry> {
  const skin = createSkin(), bark = layerOf('bark'), N = 260, M = 13, { x: X, z: Z } = GALLERY;
  for (const side of [1, -1]) {
    const rows: number[][] = Array.from({ length: M + 1 }, () => []); let s = 0, was = reach(ENDS.from);
    for (let i = 0; i <= N; i++) {
      const deg = mix(ENDS.from, ENDS.to, i / N), a = deg * RAD, out = side > 0 ? reach(deg) : GALLERY.out - GALLERY.half, c = Math.sin(a), d = Math.cos(a), top = galleryHigh(deg) - 0.12, low = Math.min(top - 0.2, contHeight(X + c * (out + side), Z + d * (out + side)) - 1.6); s += Math.hypot(((ENDS.to - ENDS.from) / N) * RAD * out, out - was); was = out;
      for (let j = 0; j <= M; j++) {
        // Ribs wander on their way down, two often close into one; at the top they bulge under the boards, at the bottom they spread.
        const u = (j / M) ** 1.15, y = mix(top, low, u), down = top - y, tall = top - low, w = 0.9 * Math.sin(down * 0.11 + s * 0.05) + 0.5 * Math.sin(down * 0.23 - s * 0.11), h = Math.min(rib((s + w) / 5.4), 0.35 + 0.65 * rib((s - w * 1.4) / 3.1 + 0.3)), belly = 0.5 + 1.5 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * Math.min(1, tall / 14), foot = 2.4 * smooth(0.7, 1, u) * Math.min(1, tall / 8), r = out + side * (foot - belly + 1.5 * (h - 0.75) * smooth(0, 0.06, u) * Math.min(1, tall / 6) + (j === 0 ? 0.25 : 0));
        const x = X + c * r, z = Z + d * r, moss = clamp01(0.95 * (1 - smooth(1, 5 + 16 * patches(s * 0.16, 3), down)) + 0.5 * smooth(0.6, 1, u) + 0.45 * patches(s * 0.3, y * 0.13)) * mix(0.5, 1, h), shade = mix(0.55, 1, smooth(0.05, 0.6, h)) * (side < 0 ? 0.62 : 1) * (0.72 + 0.28 * smooth(0, 4, down));
        rows[j]!.push(skin.corner(x, y, z, lerp3(lerp3(lerp3(DEEP, BODY, smooth(0.05, 0.6, h)), RIDGE, smooth(0.6, 1, h) * 0.75), MOSS, moss * 0.7, shade), s * 0.45, down * 0.5, s / 10.5, down / 19, 1 - moss * 0.4, bark));
      }
      if (i % 20 === 0) yield 0.3;
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = rows[j]![i]!, b = rows[j + 1]![i]!, c = rows[j + 1]![i + 1]!, d = rows[j]![i + 1]!; if (side > 0) skin.square(a, b, c, d); else skin.square(a, d, c, b); }
  }
  return yield* skin.build();
}
/** `near`: the zone's ground is here. */
export function createLedge(): { readonly object: THREE.Group; update(x: number, z: number, near: boolean): void; settle(): Promise<void>; dispose(): void } {
  const object = new THREE.Group(); object.name = 'ledge of the eldest'; let mesh: THREE.Mesh | null = null, busy: Promise<void> | null = null, gone = false, d = Infinity;
  const work = (): Promise<void> => (busy ??= runSteps(made(), () => 3, () => {}).then((g) => { if (gone) return; mesh = new THREE.Mesh(g, barkMaterial(false, true)); mesh.name = 'ledge'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; object.add(mesh); }, (e: unknown) => { console.warn('the ledge of the eldest tree could not be made:', e); }));
  return { object, update(x, z, near) { d = near ? Math.hypot(x - GALLERY.x, z - GALLERY.z) : Infinity; if (d < 1300) void work(); object.visible = d < 1400; }, async settle() { if (d < 1300) await work(); }, dispose() { gone = true; mesh?.geometry.dispose(); object.removeFromParent(); } };
}
