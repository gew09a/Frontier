import { landLabour } from '../../../render/env/continent/shared-labour.ts';

/**
 * The ground under the small round map: a few hundred metres around the player, painted when he comes
 * near the edge of the last piece. `at` says where its upper left corner lies.
 */
export interface LiveSheet { readonly canvas: HTMLCanvasElement; readonly size: number; at: { x: number; z: number }; /** True when a new piece lies there now. */ follow(x: number, z: number): boolean }
const N = 176, STEP = 2;
/** Metres along a side. */
const SIZE = N * STEP;

export function createLiveSheet(): LiveSheet {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  let asked = false, fresh = false;
  const self: LiveSheet = {
    canvas, size: SIZE, at: { x: 1e7, z: 1e7 },
    follow(x, z) {
      const off = Math.max(Math.abs(self.at.x + SIZE / 2 - x), Math.abs(self.at.z + SIZE / 2 - z));
      if (!asked && off > 60) {
        asked = true;
        const x0 = Math.round((x - SIZE / 2) / 4) * 4, z0 = Math.round((z - SIZE / 2) / 4) * 4;
        landLabour().ask({ k: 'chart', o: { x0, z0, step: STEP, n: N, whole: false } }, (c) => { asked = false; canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(c.rgba), N, N), 0, 0); self.at = { x: x0, z: z0 }; fresh = true; });
      }
      const had = fresh; fresh = false;
      return had;
    },
  };
  return self;
}
