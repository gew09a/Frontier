import * as THREE from 'three';
import { FAR_LAYER, farUniforms } from './materials/sunShade.ts';

/**
 * The second field of shadows (materials/sunShade.ts): 280 m to every side of the player, 14 cm to a point. What stands still changes its
 * shadow only with the sun, so it is drawn anew when he has gone some way, when the sun has turned, and every few seconds for what has
 * been built or loaded meanwhile. Each time in four pieces, one to a picture, beside the one that holds; then the old one gives way to the
 * new one in a third of a second. The renderer draws it like the shadow of a lamp that gives no light: no pass of our own.
 */
const HALF = 280, PIECES = 2, PIECE = 2048;
/** So far along the light there may be something that throws a shadow in here, or catches one, metres. */
const DEEP = 520, AWAY = 1500;
/** Drawn anew after so many metres, so many radians, so many seconds; sooner while a country is still arriving. */
const STIR_M = 20, TURN = 0.0125, OLD_S = 5, YOUNG_S = 1.2, YOUNG = 6;
const MIX_S = 0.35;
/** Nobody walks this far between two pictures: then there is nothing to give way. */
const LEAP_M = 200;

export interface FarShade {
  readonly object: THREE.Object3D;
  /** Before every picture, when the sun has been put where it belongs. `on` false: nothing is drawn, and the shaders ask for nothing. */
  update(sun: THREE.DirectionalLight, on: boolean, dt: number): void;
  /** Another country: begin from nothing. */
  forget(): void;
  /** Pieces drawn so far, for tests and for counting. */
  readonly drawn: number;
  dispose(): void;
}

/** As much of a light's shadow as the renderer asks for. */
class Field {
  autoUpdate = false; needsUpdate = false;
  readonly mapSize = new THREE.Vector2(); map: THREE.WebGLRenderTarget | null = null;
  readonly intensity = 1; readonly bias = 0; readonly normalBias = 0; readonly radius = 1; readonly blurSamples = 8;
  readonly cameras = Array.from({ length: PIECES * PIECES }, () => new THREE.OrthographicCamera());
  readonly frustums = this.cameras.map(() => new THREE.Frustum()); readonly viewports = this.cameras.map(() => new THREE.Vector4());
  /** Which pieces are to be drawn in this picture. */
  now: number[] = [];
  private readonly one = new THREE.Vector2(1, 1);
  /** The renderer asks this one which layers to draw. */
  get camera(): THREE.OrthographicCamera { return this.cameras[0]!; }
  getFrameExtents(): THREE.Vector2 { return this.one; }
  getViewportCount(): number { return this.now.length; }
  getViewport(i: number): THREE.Vector4 { return this.viewports[this.now[i]!]!; }
  getCamera(i: number): THREE.Camera { return this.cameras[this.now[i]!]!; }
  /** The same one for every piece: a batch keeps a list for each it is asked with. */
  private readonly asked = new THREE.Frustum();
  getFrustum(i: number): THREE.Frustum { return this.asked.copy(this.frustums[this.now[i]!]!); }
  updateMatrices(): void { /* They were made when the drawing began. */ }
}
class Lamp extends THREE.Object3D { readonly isLight = true; readonly color = new THREE.Color(0); readonly intensity = 0; readonly shadow = new Field(); }

export function createFarShade(maxSize = 8192): FarShade {
  const lamp = new Lamp(), field = lamp.shadow, piece = Math.min(PIECE, Math.floor(maxSize / (PIECES * 2))), side = piece * PIECES, texel = (HALF * 2) / side;
  lamp.name = 'far-shade'; lamp.castShadow = true; lamp.visible = false;
  for (const c of field.cameras) { c.layers.set(FAR_LAYER); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
  const u = farUniforms, UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), of = new THREE.Vector3(), middle = new THREE.Vector3(1e9, 0, 0), right = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3(), M = new THREE.Matrix4(), P = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, AWAY - DEEP, AWAY + DEEP);
  const half01 = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** Which half holds; which piece of the other one comes next; how far that has taken over. */
  let holds: 0 | 1 = 0, next = -1, mix = 0, age = 0, young = YOUNG, known = false, drawn = 0;

  const make = (): void => {
    // Sixteen bits tell a centimetre and a half apart over this depth. The colours nobody reads are one byte each.
    const map = new THREE.WebGLRenderTarget(side * 2, side, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const depth = map.depthTexture = new THREE.DepthTexture(side * 2, side, THREE.UnsignedShortType);
    depth.name = 'far-shade'; depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
    map.scissorTest = true; field.map = map; field.mapSize.set(side * 2, side); u.uFarMap.value = depth;
  };
  /** The cameras of the half that does not hold, for the sun and the player as they are now. */
  const begin = (focus: THREE.Vector3): void => {
    const to = holds === 0 ? 1 : 0;
    of.copy(d); right.crossVectors(UP, d).normalize(); up.crossVectors(d, right);
    // Whole points of the map: as long as the sun stands, every edge comes out where it was.
    const a = Math.round(focus.dot(right) / texel) * texel, b = Math.round(focus.dot(up) / texel) * texel;
    middle.copy(focus); at.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(d, focus.dot(d) + AWAY);
    M.makeBasis(right, up, d).setPosition(at);
    const wide = (HALF * 2) / PIECES;
    field.cameras.forEach((c, i) => {
      const q = i % PIECES, r = Math.floor(i / PIECES);
      c.left = -HALF + q * wide; c.right = c.left + wide; c.bottom = -HALF + r * wide; c.top = c.bottom + wide; c.near = AWAY - DEEP; c.far = AWAY + DEEP; c.updateProjectionMatrix();
      c.matrixWorld.copy(M); c.matrixWorldInverse.copy(M).invert();
      field.frustums[i]!.setFromProjectionMatrix(P.projectionMatrix.clone().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      // In shares of the whole map, which is what the renderer takes its size for.
      field.viewports[i]!.set((to * PIECES + q) / (PIECES * 2), r / PIECES, 1 / (PIECES * 2), 1 / PIECES);
    });
    u.uFarAt.value[to]!.copy(half01).multiply(P.projectionMatrix).multiply(M.invert());
    next = 0; age = 0;
  };
  /** These pieces in the picture that comes now: only they are wiped, and only they are drawn. */
  const draw = (pieces: number[]): void => {
    const v0 = field.viewports[pieces[0]!]!, v1 = field.viewports[pieces[pieces.length - 1]!]!, map = field.map!;
    map.scissor.set(v0.x * side * 2, v0.y * side, (v1.x + v1.z - v0.x) * side * 2, (v1.y + v1.w - v0.y) * side);
    field.now = pieces; field.needsUpdate = true; drawn += pieces.length;
  };

  return {
    object: lamp,
    get drawn() { return drawn; },
    forget() { known = false; young = YOUNG; next = -1; mix = holds; },
    update(sun, on, dt) {
      const depth = on ? sun.shadow.intensity : 0;
      lamp.visible = on;
      if (!on) { u.uFarOf.value.y = 0; field.needsUpdate = false; known = false; return; }
      if (!field.map) make();
      const focus = sun.target.position; d.copy(sun.position).sub(focus).normalize();
      u.uFarOf.value.z = 1 / side; age += dt;
      if (known && focus.distanceTo(middle) > LEAP_M) known = false;
      if (!known) {
        // All of it at once: there is a cover before the picture, or nobody has seen this place yet.
        begin(focus); draw(field.cameras.map((_, i) => i)); holds = holds === 0 ? 1 : 0; mix = holds; next = -1; known = true;
      } else if (next >= 0) {
        if (next < field.cameras.length) draw([next++]);
        // The last piece is there as soon as this picture is.
        if (next >= field.cameras.length) { next = -1; holds = holds === 0 ? 1 : 0; if (young > 0) young--; }
      } else if (mix === holds && (focus.distanceTo(middle) > STIR_M || d.angleTo(of) > TURN || age > (young > 0 ? YOUNG_S : OLD_S))) { begin(focus); draw([next++]); }
      if (mix !== holds) mix = holds === 1 ? Math.min(1, mix + dt / MIX_S) : Math.max(0, mix - dt / MIX_S);
      u.uFarOf.value.x = mix; u.uFarOf.value.y = depth;
    },
    dispose() { field.map?.depthTexture?.dispose(); field.map?.dispose(); field.map = null; u.uFarMap.value = null; u.uFarOf.value.y = 0; lamp.removeFromParent(); },
  };
}
