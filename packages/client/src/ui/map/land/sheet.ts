import { AT_HOME } from '@frontier/shared';
import { onNear } from '@frontier/shared/frontline';
import { landLabour } from '../../../render/env/continent/shared-labour.ts';

/**
 * The ground under the small round map: a few hundred metres around the player, painted when he comes
 * near the edge of the last piece. `at` says where its upper left corner lies.
 */
export interface LiveSheet { readonly canvas: HTMLCanvasElement; readonly size: number; at: { x: number; z: number }; /** True when a new piece lies there now. */ follow(x: number, z: number): boolean }
const N = AT_HOME ? 176 : 352, STEP = AT_HOME ? 2 : 1;
/** Metres along a side. */
const SIZE = N * STEP;

/** `dress`: whatever is drawn over the ground, in metres; `key` is another word when that has changed. */
export function createLiveSheet(dress?: { key(at: { x: number; z: number }, size: number): string; draw(g: CanvasRenderingContext2D, at: { x: number; z: number }, size: number): void }): LiveSheet {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  let asked = false, fresh = false, bare: ImageData | null = null, dressed = '';
  const paint = (): void => { const g = canvas.getContext('2d'); if (!g || !bare) return; g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(bare, 0, 0); if (dress) { dressed = dress.key(self.at, SIZE); g.setTransform(1 / STEP, 0, 0, 1 / STEP, -self.at.x / STEP, -self.at.z / STEP); dress.draw(g, self.at, SIZE); } };
  // A neighbor's ground has come: drawn again as soon as he moves a little.
  onNear(() => { self.at = { x: 1e7, z: 1e7 }; });
  const self: LiveSheet = {
    canvas, size: SIZE, at: { x: 1e7, z: 1e7 },
    follow(x, z) {
      const off = Math.max(Math.abs(self.at.x + SIZE / 2 - x), Math.abs(self.at.z + SIZE / 2 - z));
      if (!asked && off > 60) {
        asked = true;
        const x0 = Math.round((x - SIZE / 2) / 4) * 4, z0 = Math.round((z - SIZE / 2) / 4) * 4;
        landLabour().ask({ k: 'chart', o: { x0, z0, step: STEP, n: N, whole: false } }, (c) => { asked = false; bare = new ImageData(new Uint8ClampedArray(c.rgba), N, N); self.at = { x: x0, z: z0 }; paint(); fresh = true; });
      } else if (dress && bare && dress.key(self.at, SIZE) !== dressed) paint();
      const had = fresh; fresh = false;
      return had;
    },
  };
  return self;
}
