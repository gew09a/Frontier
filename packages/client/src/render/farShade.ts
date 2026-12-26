import * as THREE from 'three';
import { FAR_LAYER, farField, farShadows, midField, type FarSight, type ShadeField } from './materials/sunShade.ts';

/**
 * The two further fields of shadows (materials/sunShade.ts). What stands still changes its shadow only with the sun, so a field is drawn anew when
 * the player has gone some way, when the sun has turned, and every few seconds for what has been built or loaded meanwhile. Each time in four
 * pieces, never more than one to a picture, on arrival too, beside the half that holds; then the old one gives way to the new one within a third of a second. The
 * renderer draws them like the shadow of a lamp that gives no light: no pass of our own, and every list and material of the usual shadow holds.
 */
interface Plan { /** Metres from the middle to each side. */ half: number; /** Drawn anew after so many metres and so many seconds. */ stir: number; old: number; /** Only what stands at least so high, metres: no benches in the middle, no fences and carts; far off trees, houses and walls. */ least: number; uniforms: ShadeField }
const PLANS: readonly Plan[] = [{ half: 142, stir: 12, old: 4, least: 2.4, uniforms: midField }, { half: 322, stir: 20, old: 6, least: 4.5, uniforms: farField }];
const PIECES = 2;
/** So far along the light there may be something that throws a shadow in here, or catches one, metres. */
const DEEP = 520, AWAY = 1500;
/** And after so many radians. While a country is still arriving it is done sooner, for so many times. */
const TURN = 0.0125, YOUNG_S = 1.2, YOUNG = 6;
const MIX_S = 0.35;
/** Nobody walks this far between two pictures: then there is nothing to give way. */
const LEAP_M = 100;

export interface FarShade {
  readonly object: THREE.Object3D;
  /** Before every picture, when the sun has been put where it belongs. `on` false: nothing is drawn, and the shaders ask for nothing. */
  update(sun: THREE.DirectionalLight, on: boolean, dt: number): void;
  /** Another country: begin from nothing. */
  forget(): void;
  /** Pieces ordered so far, for tests and for counting. */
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
  /** Which piece is to be drawn in this picture. */
  readonly now = [0];
  private readonly one = new THREE.Vector2(1, 1);
  /** The same one for every piece: a batch keeps a list for each it is asked with (env/quickBatch.ts). */
  private readonly asked: FarSight = new THREE.Frustum();
  constructor(least: number) { this.asked.least = least; }
  /** The renderer asks this one which layers to draw. */
  get camera(): THREE.OrthographicCamera { return this.cameras[0]!; }
  getFrameExtents(): THREE.Vector2 { return this.one; }
  getViewportCount(): number { return 1; }
  getViewport(i: number): THREE.Vector4 { return this.viewports[this.now[i]!]!; }
  getCamera(i: number): THREE.Camera { return this.cameras[this.now[i]!]!; }
  getFrustum(i: number): THREE.Frustum { return this.asked.copy(this.frustums[this.now[i]!]!); }
  updateMatrices(): void { /* They were made when the drawing began. */ }
}
class Lamp extends THREE.Object3D { readonly isLight = true; readonly color = new THREE.Color(0); readonly intensity = 0; readonly shadow: Field; constructor(least: number) { super(); this.shadow = new Field(least); } }

const UP = new THREE.Vector3(0, 1, 0), HALF01 = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/** One of the two. `step` says whether it wants to draw; `take` whether it may. */
function createField(plan: Plan, piece: number) {
  const lamp = new Lamp(plan.least), field = lamp.shadow, side = piece * PIECES, { half, uniforms: u } = plan, texel = (half * 2) / side;
  lamp.name = 'far-shade'; lamp.castShadow = true; lamp.visible = false;
  for (const c of field.cameras) { c.layers.set(FAR_LAYER); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
  const of = new THREE.Vector3(), middle = new THREE.Vector3(1e9, 0, 0), right = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3(), M = new THREE.Matrix4(), V = new THREE.Matrix4(), P = new THREE.OrthographicCamera(-half, half, half, -half, AWAY - DEEP, AWAY + DEEP);
  /** Which half holds; which piece of the other one comes next; how far that has taken over. */
  let holds: 0 | 1 = 0, next = -1, mix = 0, age = 0, young = YOUNG, known = false, drawn = 0;

  const make = (): void => {
    // Sixteen bits tell a centimetre and a half apart over this depth. The colours nobody reads are one byte each.
    const map = new THREE.WebGLRenderTarget(side * 2, side, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), depth = map.depthTexture = new THREE.DepthTexture(side * 2, side, THREE.UnsignedShortType);
    depth.name = 'far-shade'; depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
    map.scissorTest = true; field.map = map; field.mapSize.set(side * 2, side); u.map.value = depth;
  };
  /** The cameras of the half that does not hold, for the sun and the player as they are now. */
  const begin = (focus: THREE.Vector3, d: THREE.Vector3): void => {
    const to = holds === 0 ? 1 : 0, wide = (half * 2) / PIECES;
    of.copy(d); right.crossVectors(UP, d).normalize(); up.crossVectors(d, right);
    // Whole points of the map: as long as the sun stands, every edge comes out where it was.
    const a = Math.round(focus.dot(right) / texel) * texel, b = Math.round(focus.dot(up) / texel) * texel;
    middle.copy(focus); at.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(d, focus.dot(d) + AWAY);
    M.makeBasis(right, up, d).setPosition(at); V.copy(M).invert();
    field.cameras.forEach((c, i) => {
      const q = i % PIECES, r = Math.floor(i / PIECES);
      c.left = -half + q * wide; c.right = c.left + wide; c.bottom = -half + r * wide; c.top = c.bottom + wide; c.near = AWAY - DEEP; c.far = AWAY + DEEP; c.updateProjectionMatrix();
      c.matrixWorld.copy(M); c.matrixWorldInverse.copy(V);
      field.frustums[i]!.setFromProjectionMatrix(at4.multiplyMatrices(c.projectionMatrix, V));
      // In shares of the whole map, which is what the renderer takes its size for.
      field.viewports[i]!.set((to * PIECES + q) / (PIECES * 2), r / PIECES, 1 / (PIECES * 2), 1 / PIECES);
    });
    u.at.value[to]!.copy(HALF01).multiply(P.projectionMatrix).multiply(V);
    next = 0; age = 0;
  };
  /** This piece in the picture that comes now: only it is wiped, and only it is drawn. */
  const draw = (piece: number): void => {
    const v = field.viewports[piece]!; field.map!.scissor.set(v.x * side * 2, v.y * side, v.z * side * 2, v.w * side);
    field.now[0] = piece; field.needsUpdate = true; drawn++;
  };
  return {
    lamp, get drawn() { return drawn; },
    /** All of it is there, or was drawn not long ago and holds. */
    get whole() { return known; },
    forget() { known = false; young = YOUNG; next = -1; mix = holds; },
    off() { lamp.visible = false; u.of.value.y = 0; field.needsUpdate = false; known = false; next = -1; mix = holds; },
    /** `may`: nobody else draws a piece in this picture. True if this one does. */
    step(focus: THREE.Vector3, d: THREE.Vector3, dt: number, may: boolean): boolean {
      if (!field.map) make();
      lamp.visible = true; age += dt; let mine = false;
      if (focus.distanceTo(middle) > LEAP_M) { known = false; next = -1; }
      // Nothing holds yet: the same, only that nothing gives way. Until all of it is there nobody is shown any of it.
      if (!known && next < 0) { begin(focus, d); mix = holds; }
      else if (known && next < 0 && may && mix === holds && (focus.distanceTo(middle) > plan.stir || d.angleTo(of) > TURN || age > (young > 0 ? YOUNG_S : plan.old))) begin(focus, d);
      if (next >= 0 && may) {
        draw(next++); mine = true;
        // The last piece is there as soon as this picture is.
        if (next >= field.cameras.length) { next = -1; holds = holds === 0 ? 1 : 0; if (!known) { known = true; mix = holds; } else if (young > 0) young--; }
      }
      if (mix !== holds) mix = holds === 1 ? Math.min(1, mix + dt / MIX_S) : Math.max(0, mix - dt / MIX_S);
      u.of.value.x = mix; u.of.value.z = 1 / side; u.of.value.w = Math.max(0.10, texel * 1.7);
      return mine;
    },
    dispose() { field.map?.depthTexture?.dispose(); field.map?.dispose(); field.map = null; u.map.value = null; u.of.value.y = 0; lamp.removeFromParent(); },
  };
}
const at4 = new THREE.Matrix4();

/** `piece`: points along the side of a piece; a map is four times as wide and twice as high. */
export function createFarShade(piece = 2048): FarShade {
  const object = new THREE.Group(), fields = PLANS.map((p) => createField(p, piece)), d = new THREE.Vector3(); let much = 0;
  object.name = 'far-shade'; for (const f of fields) object.add(f.lamp);
  return {
    object,
    get drawn() { return fields.reduce((n, f) => n + f.drawn, 0); },
    forget() { for (const f of fields) f.forget(); },
    update(sun, on, dt) {
      farShadows.on = on;
      if (!on) { much = 0; for (const f of fields) f.off(); return; }
      const focus = sun.target.position; d.copy(sun.position).sub(focus).normalize();
      let may = true, whole = true; for (const f of fields) { if (f.step(focus, d, dt, may)) may = false; if (!f.whole) whole = false; }
      // They come up together, and after a leap from nothing again.
      much = whole ? Math.min(1, much + dt / MIX_S) : 0; for (const p of PLANS) p.uniforms.of.value.y = sun.shadow.intensity * much;
    },
    dispose() { for (const f of fields) f.dispose(); object.removeFromParent(); },
  };
}
/** How fine a map is worth it: less for a small window, and never more than the card can hold. */
export const pieceFor = (rows: number, largest: number): number => Math.min(rows > 1300 ? 2048 : 1536, Math.floor(largest / (PIECES * 2)));
