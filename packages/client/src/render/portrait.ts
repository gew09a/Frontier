import * as THREE from 'three';
import type { ClassId } from '@frontier/shared';
import type { CharacterView } from '../contracts.ts';
import { createCharacter } from './characters/index.ts';
import { viewFocus } from './materials/index.ts';

/**
 * Somebody standing in a window: their real body in their real clothes, turned with the mouse. It has a small renderer of its
 * own, because the picture sits in the DOM above the world; it is made when the window first opens and draws only while it is open.
 */
export type Looks = Readonly<Record<string, string>>;
export interface Portrait {
  dress(classId: ClassId, seed: number, looks: Looks): void;
  turn(by: number): void;
  /** Draws if it is time to. */
  update(dt: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
}
/** Clothes are the wardrobe's business (outfits/); a body that knows nothing of them simply keeps its own. */
type Dressed = CharacterView & { setGear?(gear: Looks | null, now?: boolean): void };

/** Enough for breathing, and a third of what the world gets. */
const FRAME_S = 1 / 30;
const STILL = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };

export function createPortrait(canvas: HTMLCanvasElement): Portrait {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', stencil: false });
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), stage = new THREE.Group(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  scene.add(stage);
  // A window to the left and a fire to the right.
  const sun = new THREE.DirectionalLight('#ffe9cc', 3), fire = new THREE.DirectionalLight('#ff9a55', 1.1), sky = new THREE.HemisphereLight('#c3cbea', '#8a6a55', 1.9);
  sun.position.set(-3, 5, 5); fire.position.set(5, 1.5, -3);
  stage.add(sun, sun.target, fire, fire.target, sky, camera);
  let view: Dressed | null = null, who = '', yaw = 0.35, since = 0, height = 2;

  /** Head to foot, with room under the feet for the weapons that hang in the frame there. */
  const aim = (): void => { camera.position.set(0, height * 0.52, height * 2.95); camera.lookAt(stage.position.x, height * 0.45, stage.position.z); };
  return {
    dress(classId, seed, looks) {
      const id = `${classId}:${seed}`;
      if (id !== who || !view) {
        view?.dispose();
        who = id;
        view = createCharacter({ kind: 'player', def: classId, seed, scale: 1, level: 1, ...({ gear: looks } as object) });
        height = view.height;
        stage.add(view.object);
      }
      view.setGear?.(looks, true);
      since = FRAME_S;
    },
    turn(by) { yaw += by; since = FRAME_S; },
    resize(w, h) { gl.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); since = FRAME_S; },
    update(dt) {
      since += dt;
      if (!view || since < FRAME_S) return;
      // Far from where the player stands, bodies are drawn without ink and buttons. So the stage goes where the player is.
      stage.position.set(viewFocus.x, 0, viewFocus.z);
      aim();
      stage.updateMatrixWorld(true);
      view.object.rotation.y = yaw;
      view.object.position.set(0, 0, 0);
      view.update(Math.min(0.1, since), STILL);
      since = 0;
      gl.render(scene, camera);
    },
    dispose() { view?.dispose(); view = null; gl.dispose(); },
  };
}
