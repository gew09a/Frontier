import * as THREE from 'three';
import { viewFocus } from '../materials/toon.ts';
import { sendRows, type Card } from '../straight.ts';

/**
 * A batch that knows where its things are. three.js works out the world sphere of every single instance anew in every pass, from a
 * matrix it reads back out of a texture, and then sends the list of what is seen to the card whether it has changed or not. With the
 * two thousand houses, trees and fences of Larkwell that was the biggest single item in a frame, and in a town of the continent,
 * with a hundred batches, half of the frame.
 *
 * Here a sphere is worked out when its thing is put down or moved; the picture and the shadow each keep a list of their own, and as
 * long as neither the camera nor the things have moved the last list stands. And the renderer's question whether the mesh is in view
 * at all is answered with that list: a batch of which nothing is seen is not drawn, with everything that drawing nothing costs.
 *
 * What is drawn, and in which order, is the same as before (test/quick-batch.test.ts holds the two against each other). Not for
 * sorted or see-through batches: nobody has any.
 */
interface Inner {
  _instanceInfo: { visible: boolean; active: boolean; geometryIndex: number }[]; _geometryInfo: { start: number; count: number }[];
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number; _indirectTexture: THREE.DataTexture | null; _matricesTexture: THREE.DataTexture;
}
/** What one of those who look sees: `from` are his six planes, `state` which state of the things it was. `use`: null until it has been drawn once. */
interface View { starts: Int32Array; counts: Int32Array; ids: THREE.DataTexture; n: number; state: number; from: Float64Array; use: 'picture' | 'shadow' | null; /** Which entries of the list the card has not been sent yet. */ first: number; last: number }

const SPHERE = new THREE.Sphere(), M = new THREE.Matrix4(), FRUSTUM = new THREE.Frustum(), P = new Float64Array(24);
/** Metres from the player to the edge of a thing, and how broad one counts at most: a tree of thirty metres is not nearer to him for having a wide crown. */
const ROUGH_M = 14, BROAD_M = 5;

export class QuickBatch extends THREE.BatchedMesh {
  /** Middle and radius of every thing, in the frame of the batch. A radius of -1: not to be drawn. */
  private balls: Float64Array;
  private state = 0;
  private most: number;
  /** One list for each frustum that has asked: the renderer has one, the sun's shadow another. */
  private views = new Map<object, View>();
  /** Who has asked last, and who last for the picture: the shadow is drawn in between. */
  private asked: View | null = null;
  private picture: View | null = null;
  private before: View | null = null;
  /** Only its type: otherwise nobody could be handed one of these who asks for a BatchedMesh. */
  declare customSort: ((this: THREE.BatchedMesh, list: { start: number; count: number; z: number }[], camera: THREE.Camera) => void) | null;

  constructor(instances: number, vertices: number, indices: number, material: THREE.Material) {
    super(instances, vertices, indices, material);
    this.sortObjects = false;
    this.most = instances;
    this.balls = new Float64Array(instances * 4).fill(-1);
  }
  /** For a model with all its detail the plainer one of the same thing: what stands further off than ROUGH_M throws its shadow with that. Nobody can count the shingles in a shadow. */
  readonly rougher = new Map<number, number>();
  private get inner(): Inner { return this as unknown as Inner; }

  /** Where it is now and whether it counts at all. */
  private note(id: number): void {
    const info = this.inner._instanceInfo[id]!, o = id * 4, b = this.balls;
    this.state++;
    if (!info.active || !info.visible) { b[o + 3] = -1; return; }
    const s = this.getBoundingSphereAt(info.geometryIndex, SPHERE)!.applyMatrix4(this.getMatrixAt(id, M)), t = this.inner._matricesTexture.image.data as unknown as Float32Array, rise = Math.hypot(t[id * 16 + 3]!, t[id * 16 + 11]!);
    // Its foot reaches higher on one side and lower on the other.
    if (rise > 0) s.radius += rise * Math.min(s.radius, 4) * 0.6;
    b[o] = s.center.x; b[o + 1] = s.center.y; b[o + 2] = s.center.z; b[o + 3] = s.radius;
  }
  override addInstance(geometryId: number): number { const id = super.addInstance(geometryId); this.note(id); return id; }
  override deleteInstance(id: number): this { super.deleteInstance(id); this.note(id); return this; }
  override setVisibleAt(id: number, on: boolean): this { super.setVisibleAt(id, on); this.note(id); return this; }
  override setGeometryIdAt(id: number, geometryId: number): this { super.setGeometryIdAt(id, geometryId); this.note(id); return this; }
  /** `lie`: how much the ground rises under it per metre towards +x and +z. It travels in the last row of the matrix, which says 0 0 0 1 for everything that stands anywhere; the shader reads it and wipes it (SLOPE in toon.ts). */
  override setMatrixAt(id: number, m: THREE.Matrix4, lie?: { readonly gx: number; readonly gz: number }): this {
    super.setMatrixAt(id, m);
    if (lie && (lie.gx || lie.gz)) { const a = this.inner._matricesTexture.image.data as unknown as Float32Array, o = id * 16; a[o + 3] = lie.gx; a[o + 11] = lie.gz; }
    this.note(id);
    return this;
  }
  override getMatrixAt(id: number, m: THREE.Matrix4): THREE.Matrix4 { super.getMatrixAt(id, m); m.elements[3] = m.elements[7] = m.elements[11] = 0; return m; }
  override setInstanceCount(most: number): void {
    super.setInstanceCount(most);
    const balls = new Float64Array(most * 4).fill(-1); balls.set(this.balls.subarray(0, Math.min(this.balls.length, balls.length))); this.balls = balls;
    this.most = most; this.state++; this.forget();
  }
  override dispose(): this { this.forget(); return super.dispose() as unknown as this; }
  private forget(): void { for (const v of this.views.values()) v.ids.dispose(); this.views.clear(); this.asked = this.picture = this.before = null; }

  /** The renderer asks this once before the picture and once before the shadow. */
  override intersectsFrustum(frustum: THREE.Frustum): boolean {
    // Several cameras in one: only the way through onBeforeRender knows about those.
    if (!frustum.planes) return true;
    const v = this.asked = this.viewOf(frustum);
    this.look(v, frustum);
    if (v.use !== 'shadow') { this.before = this.picture; this.picture = v; }
    // Who it is that asks shows only when it comes to drawing: the first time always yes.
    return v.n > 0 || v.use === null;
  }
  override onBeforeShadow(card: unknown, _o: unknown, _c: unknown, sun: THREE.Camera): void {
    let v = this.asked;
    this.asked = null;
    if (!v) this.look(v = this.viewOf(sun), seenBy(sun));
    // The first time it was taken for another picture: its list is one, and has to be made anew even if nobody stirs.
    if (v.use !== 'shadow') { v.use = 'shadow'; v.state = -1; if (this.picture === v) this.picture = this.before; }
    this.show(v, card as Card);
  }
  override onBeforeRender(card: unknown, _s: unknown, camera: THREE.Camera): void {
    let v = this.picture;
    this.asked = this.picture = this.before = null;
    if (!v) this.look(v = this.viewOf(camera), seenBy(camera));
    v.use = 'picture';
    this.show(v, card as Card);
  }

  private viewOf(who: object): View {
    let v = this.views.get(who);
    if (!v) {
      const side = Math.max(1, Math.ceil(Math.sqrt(this.most))), ids = new THREE.DataTexture(new Uint32Array(side * side), side, side, THREE.RedIntegerFormat, THREE.UnsignedIntType);
      this.views.set(who, v = { starts: new Int32Array(this.most), counts: new Int32Array(this.most), ids, n: 0, state: -1, from: new Float64Array(24), use: null, first: 0, last: 0 });
    }
    return v;
  }
  /** This list is what the renderer finds when it comes to draw; what is new in it is sent first. */
  private show(v: View, card: Card): void {
    const i = this.inner;
    i._multiDrawStarts = v.starts; i._multiDrawCounts = v.counts; i._multiDrawCount = v.n; i._indirectTexture = v.ids;
    if (v.last < v.first) return;
    const { width } = v.ids.image, row = Math.floor(v.first / width);
    if (!sendRows(card, v.ids, row, Math.floor(v.last / width) - row + 1)) v.ids.needsUpdate = true;
    v.first = this.most; v.last = -1;
  }

  private look(v: View, frustum: THREE.Frustum): void {
    // The planes as the batch sees them; as a rule it lies where the world does.
    const e = this.matrixWorld.elements;
    let same = v.state === this.state;
    for (let k = 0; k < 6; k++) {
      const { normal: { x, y, z }, constant } = frustum.planes[k]!, a = x * e[0]! + y * e[1]! + z * e[2]!, b = x * e[4]! + y * e[5]! + z * e[6]!, c = x * e[8]! + y * e[9]! + z * e[10]!, l = Math.sqrt(a * a + b * b + c * c) || 1, o = k * 4;
      P[o] = a / l; P[o + 1] = b / l; P[o + 2] = c / l; P[o + 3] = (x * e[12]! + y * e[13]! + z * e[14]! + constant) / l;
      for (let j = o; j < o + 4; j++) if (v.from[j] !== P[j]) { v.from[j] = P[j]!; same = false; }
    }
    if (same) return;
    v.state = this.state;
    const { _instanceInfo: things, _geometryInfo: shapes } = this.inner, b = this.balls, { starts, counts } = v, ids = v.ids.image.data as unknown as Uint32Array, bytes = this.geometry.getIndex()?.array.BYTES_PER_ELEMENT ?? 1;
    let n = 0;
    next: for (let i = 0, l = things.length, o = 0; i < l; i++, o += 4) {
      const r = b[o + 3]!;
      if (r < 0) continue;
      const x = b[o]!, y = b[o + 1]!, z = b[o + 2]!;
      for (let k = 0; k < 24; k += 4) if (P[k]! * x + P[k + 1]! * y + P[k + 2]! * z + P[k + 3]! < -r) continue next;
      let shape = things[i]!.geometryIndex;
      if (v.use === 'shadow' && viewFocus.on) { const plain = this.rougher.get(shape), dx = x - viewFocus.x, dz = z - viewFocus.z; if (plain !== undefined && dx * dx + dz * dz > (ROUGH_M + Math.min(r, BROAD_M)) ** 2) shape = plain; }
      const g = shapes[shape]!;
      starts[n] = g.start * bytes; counts[n] = g.count;
      // What lies behind the end of the list may stay there: the card has it, and it will be wanted again.
      if (ids[n] !== i) { ids[n] = i; if (n < v.first) v.first = n; if (n > v.last) v.last = n; }
      n++;
    }
    v.n = n; this.inner._multiDrawBytesPerElement = bytes;
  }
}
const seenBy = (c: THREE.Camera): THREE.Frustum => FRUSTUM.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, (c as unknown as { reversedDepth?: boolean }).reversedDepth);
