import * as THREE from 'three';
import { createFarShade, pieceFor } from '../render/farShade.ts';
import type { Finish } from '../render/finish.ts';
import { folkUniforms } from '../render/materials/lightSet.ts';
import { beforePicture } from '../render/richLight.ts';

/** As deep as the renderer makes a shadow in rich light (Renderer.ts). */
const DEEP = 0.88, ALONE = 31;

/**
 * One picture of a preview in rich light, or with `on` false in the light as it was. In the game the further shadows come piece by piece, one to a
 * picture; here all of them are drawn before the picture, with an eye that sees nothing else: so `cost` says what each one adds to the picture it falls into.
 */
export function createLitDraw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, finish: Finish, open: boolean): { draw(on: boolean): void; readonly cost: { pieces: [calls: number, thousands: number][] } } {
  const far = createFarShade(pieceFor(2000, renderer.capabilities.maxTextureSize)), blind = new THREE.Camera(), nowhere = new THREE.WebGLRenderTarget(1, 1), cost = { pieces: [] as [number, number][] };
  blind.layers.set(ALONE); far.object.traverse((o) => o.layers.enable(ALONE)); scene.add(far.object);
  let sun: THREE.DirectionalLight | null = null, thin = 0;
  scene.traverse((o) => { if (o instanceof THREE.DirectionalLight && o.castShadow && !sun) { sun = o; thin = o.shadow.intensity; } });
  return {
    cost,
    draw(on) {
      const s = sun as THREE.DirectionalLight | null, e = renderer.toneMappingExposure; cost.pieces.length = 0;
      if (s && open) {
        s.shadow.intensity = on ? DEEP : thin; folkUniforms.uOwnDeep.value = on ? thin / DEEP : 1; far.forget();
        const { drawn } = far, { info } = renderer; scene.updateMatrixWorld();
        for (far.update(s, on, 0); on && far.drawn > drawn + cost.pieces.length; far.update(s, on, 0)) {
          const { calls, triangles } = info.render, auto = info.autoReset; info.autoReset = false; renderer.setRenderTarget(nowhere); renderer.render(scene, blind); renderer.setRenderTarget(null); info.autoReset = auto;
          cost.pieces.push([info.render.calls - calls, Math.round((info.render.triangles - triangles) / 1000)]);
          if (cost.pieces.length > 7) break;
        }
        far.update(s, on, 1);
      }
      if (s && scene.fog instanceof THREE.Fog) renderer.toneMappingExposure = beforePicture({ sun: s, open, fog: scene.fog, exposure: e > 8 ? e - 16 : e, time: 10 });
      finish.render(scene, camera);
    },
  };
}
