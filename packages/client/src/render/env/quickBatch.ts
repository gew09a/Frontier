import * as THREE from 'three';
import { codeOf } from '../materials/share.ts';
import { PLAIN } from '../graphics.ts';
import { viewFocus } from '../materials/toon.ts';
import { sendRows, type Card } from '../straight.ts';
import { COMES_S, giveWay, goAway, modelShare, partOf, sight, toCard, TURN_S } from './sight.ts';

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
 * A thing may have two shapes, one in full and a plain one for further off, and a distance beyond which it is not seen at all (setRange).
 * Which of them it shows is asked anew for every picture, from the eye in sight.ts, and nothing swaps: for a second both shapes stand in
 * the list (partOf in sight.ts), the one that is on its way with a share of its pixels (materials/share.ts), and what goes away goes pixel by pixel.
 *
 * What is drawn is the same as before (test/quick-batch.test.ts holds the two against each other), and in the picture what is nearer comes
 * first (render/order.ts). Not for sorted or see-through batches: nobody has any.
 */
interface Inner {
  _instanceInfo: { visible: boolean; active: boolean; geometryIndex: number }[]; _geometryInfo: { start: number; count: number }[];
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number; _indirectTexture: THREE.DataTexture | null; _matricesTexture: THREE.DataTexture;
}
/** What one of those who look sees: `from` are his six planes, `state` which state of the things it was. `use`: null until it has been drawn once. */
interface View { /** The eye in sight.ts it was made for, and when. */ x: number; y: number; z: number; now: number; starts: Int32Array; counts: Int32Array; ids: THREE.DataTexture; n: number; /** Metres to the nearest thing in it. */ nearest: number; state: number; from: Float64Array; use: 'picture' | 'shadow' | null; /** Which entries of the list the card has not been sent yet. */ first: number; last: number }

const OTHER = new THREE.Sphere(), SPHERE = new THREE.Sphere(), M = new THREE.Matrix4(), FRUSTUM = new THREE.Frustum(), P = new Float64Array(24);
/** Metres from the player to the edge of a thing, and how broad one counts at most: a tree of thirty metres is not nearer to him for having a wide crown. */
const ROUGH_M = 14, BROAD_M = 5;
/**
 * A camera that comes to rest does so over many pictures, by less and less. Where every millisecond counts the last list stands until somebody could see
 * the difference: metres the eye has moved, and how far a plane has turned or shifted. Nothing for everybody else.
 */
const STILL_M = PLAIN ? 0.04 : 0, STILL_TURN = PLAIN ? 3e-4 : 0;
const moved = (a: number, b: number, by: number): boolean => (by === 0 ? a !== b : !(Math.abs(a - b) <= by));
/**
 * Near things first, roughly: by the step they stand on, and on one step as they were put down. Steps are as deep as a quarter of the way there,
 * so few change places from one picture to the next and little has to be sent. A shadow has no colours to work out twice: there everything
 * stays as it was put down.
 */
const STEPS = 48, STEP_OF = 4;
let depths = new Uint8Array(1024), oldStarts = new Int32Array(1024), oldCounts = new Int32Array(1024), oldIds = new Uint32Array(1024);
const heads = new Int32Array(STEPS + 1);
const stepOf = (metres: number): number => (metres < 1 ? 0 : Math.min(STEPS - 1, Math.floor(Math.log2(metres) * STEP_OF) + 1));
/** The same, looked up: it is asked for every thing in every picture. By eighths of a metre, up to half a kilometre. */
const NEAR = Uint8Array.from({ length: 4096 }, (_, i) => stepOf(i / 8));
/** Over so many metres one shadow gives way to the other. */
const ROUGH_BAND = 4;
/** Of every thing with two shapes: which they are, up to where each is seen, when it came, since when something else can stand in for it further out; then which it shows (1 the full one), since when, and when it was last in the picture. Of a thing with three shapes also the plainest, where the middle one gives way to it, and which two of the three it is between now. */
const HAS = 12;

/** While water shows the place upside down: everything in its plain dress, and nothing small. Whoever draws such a picture says so for that long. */
export const upsideDown = { on: false, /** What has a smaller radius is left out, metres. */ least: 1.6, /** And what is not there at all from where one stands is there as well: for the one look from the side of a light that stands still. */ all: false };
export class QuickBatch extends THREE.BatchedMesh {
  /** Deep inside, where no window and no door looks out, nothing further off than this is drawn: walls stand before it. Whoever knows the place says so for every picture. */
  ends = Infinity;
  /** Things change into their plain dress so many times further off than they say: less on a weak machine, more on a strong one. */
  nearer = 1;
  /** Middle and radius of every thing, in the frame of the batch. A radius of -1: not to be drawn. */
  private balls: Float64Array;
  private state = 0;
  private most: number;
  /** One list for each frustum that has asked: the renderer has one, the sun's shadow another. */
  private views = new Map<object, View>();
  /** Full shape, plain shape, lod, hide, time of coming, time from which its card is there (-Infinity: it has none and needs none), what it shows, since when, last seen; -1 for a full shape: a thing with one shape. */
  private ranges: Float64Array;
  private ranged = false;
  /** Until then something is still coming up. */
  private busy = -Infinity;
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
    this.ranges = new Float64Array(instances * HAS).fill(-1);
  }
  /**
   * In full up to `lod` metres from the eye, plain up to `hide`, and gone beyond that. `late`: it comes while somebody may be looking, and
   * comes up instead of being there. `card`: since when its card is there (sight.now); as long as it is not, the thing stays, however far off it is.
   * Cheap if nothing has changed.
   */
  setRange(id: number, full: number, plain: number, lod: number, hide: number, late = false, card = -Infinity, /** A third shape, plainer still, from so many metres on. */ last = -1, lastFrom = 0): void {
    const r = this.ranges, o = id * HAS, fresh = r[o] === -1;
    if (!fresh && r[o] === full && r[o + 1] === plain && r[o + 2] === lod && r[o + 3] === hide && r[o + 5] === card && r[o + 9] === last && r[o + 10] === lastFrom) return;
    const other = r[o] !== full || r[o + 1] !== plain || r[o + 9] !== last;
    r[o] = full; r[o + 1] = plain; r[o + 2] = lod; r[o + 3] = hide; r[o + 5] = card; r[o + 9] = last; r[o + 10] = lastFrom; if (fresh) r[o + 11] = 0;
    if (card !== Infinity) this.busy = Math.max(this.busy, card + COMES_S);
    if (fresh) { r[o + 6] = r[o + 8] = -1; r[o + 7] = -Infinity; r[o + 4] = late ? sight.now : -Infinity; if (late) this.busy = Math.max(this.busy, sight.now + COMES_S); }
    this.ranged = true; if (other) this.note(id); else this.state++;
  }
  /** For a model with all its detail the plainer one of the same thing: what stands further off than ROUGH_M throws its shadow with that. Nobody can count the shingles in a shadow. */
  readonly rougher = new Map<number, number>();
  /**
   * No shape will be added any more. A very weak machine then keeps only the card's copy of them: what lies in its own memory besides is a hundred
   * megabytes that nobody reads again. (Should the card forget it all, the page is loaded once more, see watchGraphics.)
   */
  complete(thrifty = PLAIN): void {
    if (!thrifty) return;
    // What is asked of the corners later is asked now.
    for (let g = 0; g < this.inner._geometryInfo.length; g++) this.getBoundingSphereAt(g, SPHERE);
    for (const a of [...Object.values(this.geometry.attributes), this.geometry.index!] as THREE.BufferAttribute[]) a.onUpload(() => { a.array = new (a.array.constructor as Float32ArrayConstructor)(0); });
  }
  private get inner(): Inner { return this as unknown as Inner; }

  /** Where it is now and whether it counts at all. */
  private note(id: number): void {
    const info = this.inner._instanceInfo[id]!, o = id * 4, b = this.balls;
    this.state++;
    if (!info.active || !info.visible) { b[o + 3] = -1; return; }
    const s = this.getBoundingSphereAt(info.geometryIndex, SPHERE)!, full = this.ranges[id * HAS]!;
    // Whichever of its shapes it shows.
    if (full >= 0) for (const g of [full, this.ranges[id * HAS + 1]!, this.ranges[id * HAS + 9]!]) if (g >= 0 && g !== info.geometryIndex) { const o = this.getBoundingSphereAt(g, OTHER)!; s.union(o); }
    s.applyMatrix4(this.getMatrixAt(id, M)); const t = this.inner._matricesTexture.image.data as unknown as Float32Array, rise = Math.hypot(t[id * 16 + 3]!, t[id * 16 + 11]!);
    // Its foot reaches higher on one side and lower on the other.
    if (rise > 0) s.radius += rise * Math.min(s.radius, 4) * 0.6;
    b[o] = s.center.x; b[o + 1] = s.center.y; b[o + 2] = s.center.z; b[o + 3] = s.radius;
  }
  override addInstance(geometryId: number): number { const id = super.addInstance(geometryId); this.ranges[id * HAS] = -1; this.note(id); return id; }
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
    const ranges = new Float64Array(most * HAS).fill(-1); ranges.set(this.ranges.subarray(0, Math.min(this.ranges.length, ranges.length))); this.ranges = ranges;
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

  /** For the order of painting: asked after the picture has been, and before it is drawn. */
  get nearest(): number { return this.picture?.nearest ?? Infinity; }

  private viewOf(who: object): View {
    let v = this.views.get(who);
    if (!v) {
      // Room for twice as many: a thing that is changing its shape stands there with both.
      const side = Math.max(1, Math.ceil(Math.sqrt(this.most * 2))), ids = new THREE.DataTexture(new Uint32Array(side * side), side, side, THREE.RedIntegerFormat, THREE.UnsignedIntType);
      this.views.set(who, v = { x: NaN, y: NaN, z: NaN, now: -Infinity, starts: new Int32Array(this.most * 2), counts: new Int32Array(this.most * 2), ids, n: 0, nearest: Infinity, state: -1, from: new Float64Array(24), use: null, first: 0, last: 0 });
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
    v.first = this.most * 2; v.last = -1;
  }

  private look(v: View, frustum: THREE.Frustum): void {
    // The planes as the batch sees them; as a rule it lies where the world does.
    const e = this.matrixWorld.elements;
    let same = v.state === this.state && !(this.ranged && (moved(v.x, sight.x, STILL_M) || moved(v.y, sight.y, STILL_M) || moved(v.z, sight.z, STILL_M) || (v.now < this.busy && v.now !== sight.now)));
    for (let k = 0; k < 6; k++) {
      const { normal: { x, y, z }, constant } = frustum.planes[k]!, a = x * e[0]! + y * e[1]! + z * e[2]!, b = x * e[4]! + y * e[5]! + z * e[6]!, c = x * e[8]! + y * e[9]! + z * e[10]!, l = Math.sqrt(a * a + b * b + c * c) || 1, o = k * 4;
      P[o] = a / l; P[o + 1] = b / l; P[o + 2] = c / l; P[o + 3] = (x * e[12]! + y * e[13]! + z * e[14]! + constant) / l;
      for (let j = o; j < o + 4; j++) if (moved(v.from[j]!, P[j]!, j === o + 3 ? STILL_M : STILL_TURN)) same = false;
    }
    if (same) return;
    v.from.set(P);
    const before = v.now; v.state = this.state; v.x = sight.x; v.y = sight.y; v.z = sight.z; v.now = sight.now;
    const { _instanceInfo: things, _geometryInfo: shapes } = this.inner, b = this.balls, { starts, counts } = v, ids = v.ids.image.data as unknown as Uint32Array, m = this.inner._matricesTexture.image.data as unknown as Float32Array, bytes = this.geometry.getIndex()?.array.BYTES_PER_ELEMENT ?? 1;
    const ranges = this.ranges, shadow = v.use === 'shadow' && viewFocus.on, own = v.use !== 'shadow', flat = upsideDown.on, ends = flat && upsideDown.all ? Infinity : this.ends, nearer = this.nearer, { x: sx, y: sy, z: sz, now, covered } = sight;
    let n = 0, front = 0, nearest = Infinity;
    if (depths.length < starts.length) { depths = new Uint8Array(starts.length); oldStarts = new Int32Array(starts.length); oldCounts = new Int32Array(starts.length); oldIds = new Uint32Array(starts.length); }
    heads.fill(0);
    // First as they come, then in their places. What lies behind the end of the list may stay there: the card has it, and it will be wanted again.
    const put = (shape: number, i: number, code: number): void => {
      const g = shapes[shape]!;
      if (!own) {
        const id = (i | code) >>> 0; starts[n] = g.start * bytes; counts[n] = g.count;
        if (ids[n] !== id) { ids[n] = id; if (n < v.first) v.first = n; if (n > v.last) v.last = n; }
        n++;
        return;
      }
      const step = front < 0 ? 0 : front < 512 ? NEAR[(front * 8) | 0]! : stepOf(front);
      oldStarts[n] = g.start * bytes; oldCounts[n] = g.count; oldIds[n] = (i | code) >>> 0; depths[n] = step; heads[step + 1]!++;
      if (front < nearest) nearest = front;
      n++;
    };
    next: for (let i = 0, l = things.length, o = 0; i < l; i++, o += 4) {
      const r = b[o + 3]!;
      if (r < 0 || (flat && !upsideDown.all && r < upsideDown.least)) continue;
      const q = i * HAS; let full = ranges[q]!, d = 0;
      if (full >= 0) {
        // Most of what there is stands too far off: that is the quickest question.
        const p = i * 16, tx = m[p + 12]! - sx, ty = m[p + 13]! - sy, tz = m[p + 14]! - sz, hide = ranges[q + 3]!; d = tx * tx + ty * ty + tz * tz;
        if (hide < 0 || (d >= hide * hide && !(flat && upsideDown.all) && now - ranges[q + 5]! >= COMES_S)) continue;
      }
      const x = b[o]!, y = b[o + 1]!, z = b[o + 2]!;
      if (ends < Infinity) { const ex = x - sx, ey = y - sy, ez = z - sz; if (ex * ex + ey * ey + ez * ez > (ends + r) ** 2) continue; }
      for (let k = 0; k < 24; k += 4) if (P[k]! * x + P[k + 1]! * y + P[k + 2]! * z + P[k + 3]! < -r) continue next;
      // The last plane is the one before the eye.
      front = P[20]! * x + P[21]! * y + P[22]! * z + P[23]! - r;
      let shape = things[i]!.geometryIndex;
      if (flat && full >= 0) { put(ranges[q + 9]! >= 0 ? ranges[q + 9]! : ranges[q + 1]!, i, 0); continue; }
      if (full >= 0) {
        let plain = ranges[q + 1]!, lod = ranges[q + 2]! * nearer; d = Math.sqrt(d);
        const last = ranges[q + 9]!;
        if (last >= 0) {
          // Three shapes are two pairs with the middle one in both. Half way between the two changes it is the middle one whichever pair one asks, and there it goes over from one to the other: nothing is seen of it.
          const far = ranges[q + 10]! * nearer; let pair = d < (lod + far) / 2 ? 0 : 1;
          if (own) {
            const on = ranges[q + 6]!;
            if (on < 0 || covered || ranges[q + 8] !== before) ranges[q + 6] = -1;
            else if (pair !== ranges[q + 11] && on === ranges[q + 11] && now - ranges[q + 7]! >= TURN_S) ranges[q + 6] = pair;
            else pair = ranges[q + 11]!;
            ranges[q + 11] = pair;
          }
          if (pair) { full = plain; plain = last; lod = far; }
        }
        const hide = ranges[q + 3]!, card = ranges[q + 5]!, go = card === -Infinity ? goAway(hide) : toCard(hide), way = giveWay(lod);
        const here = Math.min(1, card === -Infinity ? (hide - d) / go : partOf(modelShare(d, hide, card === Infinity ? -1 : now - card)), (now - ranges[q + 4]!) / COMES_S);
        // How much of it is the full shape: it turns where the distance says so and takes its time over it. What has not been in the picture just now has nobody to hide it from.
        let part = 1; const to = Math.min(lod, hide - go);
        if (lod < hide && !own) part = d < to ? 1 : 0;
        else if (lod < hide) {
          let on = ranges[q + 6]!, since = ranges[q + 7]!;
          if (on < 0 || covered || ranges[q + 8] !== before) { on = d < (on === 1 ? to : on === 0 ? to - way : to - way / 2) ? 1 : 0; since = -Infinity; }
          else if (on ? d > to : d < to - way) { since = now - TURN_S * (1 - Math.min(1, (now - since) / TURN_S)); on = 1 - on; if (since + TURN_S > this.busy) this.busy = since + TURN_S; }
          ranges[q + 6] = on; ranges[q + 7] = since; ranges[q + 8] = now;
          const done = Math.min(1, (now - since) / TURN_S); part = on ? done : 1 - done;
        }
        if (shadow && part > 0) { const dx = x - viewFocus.x, dz = z - viewFocus.z; part = Math.min(part, Math.max(0, (ROUGH_M + Math.min(r, BROAD_M) - Math.sqrt(dx * dx + dz * dz)) / ROUGH_BAND)); }
        if (here < 0.996) { if (here > 0.004) put(part > 0.5 ? full : plain, i, codeOf(here, false)); }
        else { const a = partOf(part), b = partOf(1 - part); if (a > 0.004) put(full, i, a > 0.996 ? 0 : codeOf(a, false)); if (b > 0.004) put(plain, i, b > 0.996 ? 0 : codeOf(b, false)); }
        continue;
      }
      if (v.use === 'shadow' && viewFocus.on) { const plain = this.rougher.get(shape), dx = x - viewFocus.x, dz = z - viewFocus.z; if (plain !== undefined && dx * dx + dz * dz > (ROUGH_M + Math.min(r, BROAD_M)) ** 2) shape = plain; }
      put(shape, i, 0);
    }
    if (own) for (let k = 1; k <= STEPS; k++) heads[k]! += heads[k - 1]!;
    if (own) for (let k = 0; k < n; k++) {
      const to = heads[depths[k]!]!++, id = oldIds[k]!;
      starts[to] = oldStarts[k]!; counts[to] = oldCounts[k]!;
      if (ids[to] !== id) { ids[to] = id; if (to < v.first) v.first = to; if (to > v.last) v.last = to; }
    }
    v.n = n; v.nearest = nearest; this.inner._multiDrawBytesPerElement = bytes;
  }
}
export const seenBy = (c: THREE.Camera): THREE.Frustum => FRUSTUM.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, (c as unknown as { reversedDepth?: boolean }).reversedDepth);
