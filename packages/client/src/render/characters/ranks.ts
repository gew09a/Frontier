import * as THREE from 'three';
import { outlineMaterial, toonCharacterMaterial } from '../materials/index.ts';
import { inRank } from '../materials/ranked.ts';
import { sendRows, type Card } from '../straight.ts';
import { thinned } from './thin.ts';
import type { ModelBody } from './body.ts';

/**
 * An army is drawn kind by kind, not man by man. Every enemy keeps his own skeleton, his own pose and his own state (view.ts), only he has no mesh
 * of his own any more: all who have the same body stand in one regiment, their bones line by line in one picture, and the regiment is drawn in one
 * go, wherever they stand. So three hundred cost the processor about what a dozen did, and look as they did one by one.
 *
 * A regiment has three bands: those near one with the body as it was made, and those further off with simpler ones (thin.ts). Each band is drawn once,
 * once more for the ink line round those who have one, and once more for the shadows of those who throw one.
 *
 * Whoever is no longer like the others (a ghost, somebody in the saddle) leaves, and is drawn by himself again.
 */
export interface Member {
  /** Where he is: the object somebody moves about, straight in the scene. `scale`: of the body in it. */
  readonly at: THREE.Object3D; readonly scale: number;
  readonly bones: { dirty: boolean };
  /** Sixteen numbers for each of them, and no more. */
  readonly numbers: Float32Array;
  /** For the edge of the picture: middle over the ground and how far he gets from there, scaled. */
  readonly middle: number; readonly reach: number;
  shown: boolean; ink: boolean; shade: boolean;
  /** Line in the picture of bones; which band he was in last. */
  row: number; band: 0 | 1 | 2; sent: boolean;
  leave(): void;
}
/** Bodies that came ready made (render/models) bring their simpler shapes and their paints along. */
export type ReadyMade = Pick<ModelBody, 'levels' | 'paints' | 'deliver'>;
export interface Ranks {
  /** Belongs into the scene. */
  readonly object: THREE.Group;
  enlist(geometry: THREE.BufferGeometry, bones: number, m: Pick<Member, 'at' | 'scale' | 'bones' | 'numbers' | 'middle' | 'reach'>, made?: ReadyMade | null): Member;
  /** Once for every picture, when everybody has his pose and the camera its place. `nearM`: up to there bodies are drawn as they were made. */
  muster(camera: THREE.PerspectiveCamera, nearM: number): void;
  /** Bodies of a kind of their own will come (render/models): their programs and pictures are to be on the card before the first of them. */
  drill(made: Omit<ReadyMade, 'levels'>): void;
  /** Bodies in the picture, and in how many regiments. */
  readonly stats: { drawn: number; far: number; regiments: number };
  dispose(): void;
}

/** Edge of the cells in which points of a body become one, metres of a grown man: near, further off, and where he is a dozen points high. */
const THIN_M = [0, 0.055, 0.13] as const;
/** The third band begins so many times as far off as the second. */
const THIRD = 1.9;
/** Bodies made by hand have four times the triangles close by, and simpler ones that somebody has drawn: for them both bands begin sooner. */
const MADE = [0.42, 1] as const;
/** Of a kind made by hand of which there are no more than so many, all look like the nearest one: a few thousand triangles more, and three draws instead of nine. */
const FEW = 8;
/** So many bodies at most are drawn as they were made; in a throng of more the nearest are. */
const FINE = 60;
/** Whoever changes the band has to be this much on the other side: nobody flickers between two. */
const SLACK_M = 2;
/** `d2`: how far off, squared; `was`: the band he was in. */
function bandOf(was: number, d2: number, fineM: number, midM: number): 0 | 1 | 2 { const first = was > 0 ? fineM - SLACK_M : fineM, second = was > 1 ? midM - SLACK_M : midM; return d2 > second * second ? 2 : d2 > first * first ? 1 : 0; }
const ROOM = 32;
const ID = new THREE.Matrix4();

let paint: THREE.Material | null = null, ink: THREE.Material | null = null, depth: THREE.MeshDepthMaterial | null = null;
/** The usual materials: that they are for many at once their shaders see by themselves (materials/ranked.ts). A set of their own, or the renderer would have to look for the right program again at every change between one body and many. */
const materials = (): { paint: THREE.Material; ink: THREE.Material; depth: THREE.MeshDepthMaterial } => ({ paint: paint ??= toonCharacterMaterial('ranks'), ink: ink ??= outlineMaterial('ranks'), depth: depth ??= inRank(new THREE.MeshDepthMaterial(), 'rank-depth') });

/** What the renderer takes for a skeleton: one picture with the bones of all of them. */
class Muster {
  texture: THREE.DataTexture; data: Float32Array; readonly width: number; rows = 0;
  first = Infinity; last = -1; frame = -1;
  constructor(bones: number) { this.width = bones * 4; this.data = new Float32Array(0); this.texture = null as never; this.grow(ROOM); }
  grow(rows: number): void {
    const was = this.data; this.texture?.dispose(); this.rows = rows; this.data = new Float32Array(this.width * rows * 4); this.data.set(was);
    this.texture = new THREE.DataTexture(this.data, this.width, rows, THREE.RGBAFormat, THREE.FloatType); this.texture.needsUpdate = true;
  }
  get boneTexture(): THREE.DataTexture { return this.texture; }
  update(): void {}
  write(m: Member): void {
    this.data.set(m.numbers, m.row * this.width * 4);
    if (m.row < this.first) this.first = m.row; if (m.row > this.last) this.last = m.row;
  }
  /** Just before the first of its meshes is drawn: only the lines in which somebody has moved. */
  send(card: Card): void {
    if (this.last < 0) return;
    if (!sendRows(card, this.texture, this.first, this.last - this.first + 1)) this.texture.needsUpdate = true;
    this.first = Infinity; this.last = -1;
  }
}

/** One draw: some of the regiment, each at his place and with his line of bones. */
class Rank extends THREE.InstancedMesh {
  readonly isSkinnedMesh = true;
  readonly bindMatrix = ID; readonly bindMatrixInverse = ID;
  readonly skeleton: Muster;
  /** Metres in front of the eye: render/order.ts. */
  nearest = 0;
  private line: THREE.InstancedBufferAttribute; private room = 0; n = 0;
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, bones: Muster, name: string) {
    // The numbers of the body belong to all, the list of lines only to this one.
    const own = new THREE.BufferGeometry(); for (const k in geometry.attributes) own.setAttribute(k, geometry.attributes[k]!); own.setIndex(geometry.index); own.boundingSphere = geometry.boundingSphere;
    super(own, material, ROOM);
    this.name = name; this.skeleton = bones; this.line = null as never; this.frustumCulled = false; this.matrixAutoUpdate = false; this.boundingSphere = new THREE.Sphere(); this.count = 0;
    this.hold(ROOM);
  }
  private hold(room: number): void {
    const was = this.instanceMatrix.array as Float32Array, lines = this.line?.array as Float32Array | undefined;
    if (room > ROOM) { this.dispose(); const more = new Float32Array(room * 16); more.set(was); this.instanceMatrix = new THREE.InstancedBufferAttribute(more, 16); }
    const l = new Float32Array(room); if (lines) l.set(lines);
    this.line = new THREE.InstancedBufferAttribute(l, 1); this.geometry.setAttribute('aRow', this.line); this.room = room;
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.line.setUsage(THREE.DynamicDrawUsage);
  }
  put(m: ArrayLike<number>, scale: number, x: number, z: number, row: number): void {
    if (this.n >= this.room) this.hold(this.room * 2);
    const to = this.instanceMatrix.array as Float32Array, o = this.n * 16;
    for (let i = 0; i < 12; i++) to[o + i] = m[i]! * scale;
    to[o + 12] = m[12]! - x; to[o + 13] = m[13]!; to[o + 14] = m[14]! - z; to[o + 15] = 1;
    (this.line.array as Float32Array)[this.n++] = row;
  }
  close(): void {
    this.visible = this.n > 0; this.count = this.n;
    if (this.n === 0) return;
    this.instanceMatrix.clearUpdateRanges(); this.instanceMatrix.addUpdateRange(0, this.n * 16); this.instanceMatrix.needsUpdate = true;
    this.line.clearUpdateRanges(); this.line.addUpdateRange(0, this.n); this.line.needsUpdate = true;
  }
}

/** Only the lamp sees it, and nobody who looks at the picture: a layer of its own (Renderer.ts lets the sun see it). */
export const SHADE_LAYER = 7;
function asShade(r: Rank): Rank { r.castShadow = true; r.customDepthMaterial = materials().depth; r.layers.set(SHADE_LAYER); return r; }

class Regiment {
  readonly bones: Muster; readonly members: Member[] = []; private readonly free: number[] = []; private next = 0;
  /** From near to far: body, ink, shadow. */
  readonly bands: (readonly [body: Rank, ink: Rank, shade: Rank])[] = [];
  /** Where the second and the third band begin, as shares of `nearM`. */
  readonly finer: number; readonly middle: number;
  /** Where the nearest was last. */
  band0: 0 | 1 | 2 = 0;
  private readonly geometry: THREE.BufferGeometry; private readonly host: THREE.Group; private readonly made: ReadyMade | null;
  /** The simpler bodies are made with the first of a kind, as he is himself: that happens beforehand (game/larder.ts), and nobody has to wait for it later. */
  constructor(geometry: THREE.BufferGeometry, bones: number, host: THREE.Group, made: ReadyMade | null) { this.geometry = geometry; this.host = host; this.made = made; this.finer = made ? MADE[0] : 1; this.middle = made ? MADE[1] : THIRD; this.bones = new Muster(bones); if (!made) for (const cell of THIN_M) if (cell) thinned(geometry, cell); }
  band(n: 0 | 1 | 2): readonly [Rank, Rank, Rank] {
    let b = this.bands[n]; if (b) return b;
    const { made } = this, m = made ? { ...materials(), ...made.paints.ranks } : materials(), geometry = made ? made.levels[Math.min(n, made.levels.length - 1)]! : n ? thinned(this.geometry, THIN_M[n]) : this.geometry, send = (gl: THREE.WebGLRenderer): void => { made?.deliver(gl); this.bones.send(gl as unknown as Card); };
    const body = new Rank(geometry, m.paint, this.bones, 'ranks'), line = new Rank(geometry, m.ink, this.bones, 'ranks:ink'), shade = asShade(new Rank(geometry, m.paint, this.bones, 'ranks:shade'));
    body.receiveShadow = true;
    shade.onBeforeShadow = line.onBeforeRender = send; if (made) body.onBeforeRender = send;
    this.host.add(body, line, shade);
    return (this.bands[n] = b = [body, line, shade]);
  }
  enlist(m: Omit<Member, 'row' | 'leave'>): Member {
    const row = this.free.pop() ?? this.next++;
    if (row >= this.bones.rows) this.bones.grow(this.bones.rows * 2);
    const one: Member = Object.assign(m, { row, leave: () => { const i = this.members.indexOf(one); if (i < 0) return; this.members[i] = this.members[this.members.length - 1]!; this.members.pop(); this.free.push(row); } });
    this.members.push(one);
    return one;
  }
  dispose(): void { for (const b of this.bands) if (b) for (const r of b) { this.host.remove(r); r.geometry.dispose(); r.dispose(); } this.bones.texture.dispose(); }
}

/** Those who are drawn with the world, for whoever puts somebody into it and is not asked by the game (env/vale/herd.ts). */
export const fieldRanks: { now: Ranks | null } = { now: null };
export function createRanks(): Ranks {
  const object = new THREE.Group(), all = new Map<THREE.BufferGeometry, Regiment>(), frustum = new THREE.Frustum(), clip = new THREE.Matrix4(), ball = new THREE.Sphere(), stats = { drawn: 0, far: 0, regiments: 0 };
  object.name = 'ranks'; object.matrixAutoUpdate = false;
  const recruits = recruit(object); let shown = SHOWN, narrow = 1, drilled = false;
  return {
    object, stats,
    enlist(geometry, bones, m, made = null) {
      let r = all.get(geometry);
      if (!r) {
        const mine = r = new Regiment(geometry, bones, object, made); all.set(geometry, mine);
        // Bodies that came ready made go again when nobody of that kind is about any more.
        if (made) { const end = (): void => { geometry.removeEventListener('dispose', end); mine.dispose(); all.delete(geometry); }; geometry.addEventListener('dispose', end); }
      }
      return r.enlist(Object.assign(m, { shown: true, ink: true, shade: true, band: 0 as const, sent: false }));
    },
    drill(made) { if (drilled) return; drilled = true; if (shown === 0) for (const r of recruits) r.visible = true; shown = SHOWN; recruits.push(...recruit(object, made)); },
    muster(camera, nearM) {
      if (shown > 0 && --shown === 0) for (const r of recruits) r.visible = false;
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // Everybody is placed from a spot near the eye: far out on the map a number has no digits left for a finger's breadth.
      const eye = camera.matrixWorld.elements, ex = eye[12]!, ey = eye[13]!, ez = eye[14]!, x0 = Math.round(ex), z0 = Math.round(ez), v = camera.matrixWorldInverse.elements;
      object.position.set(x0, 0, z0); object.updateMatrix(); object.matrixWorldNeedsUpdate = true;
      let fine = 0; nearM *= narrow;
      stats.drawn = stats.far = stats.regiments = 0;
      for (const r of all.values()) {
        const fineM = nearM * r.finer, midM = nearM * r.middle;
        let few = r.finer < 1; if (few) { let n = 0, least = Infinity; for (const m of r.members) if (m.shown && m.at.visible) { const p = m.at.position; n++; least = Math.min(least, (p.x - ex) ** 2 + (p.y - ey) ** 2 + (p.z - ez) ** 2); } if (n > FEW) few = false; else r.band0 = bandOf(r.band0, least, fineM, midM); }
        for (const b of r.bands) if (b) for (const q of b) { q.n = 0; q.nearest = Infinity; }
        for (const m of r.members) {
          const { at } = m;
          if (!m.shown || !at.visible || at.parent === null) continue;
          if (at.matrixAutoUpdate) at.updateMatrix();
          const e = at.matrix.elements, x = e[12]!, y = e[13]!, z = e[14]!, dx = x - ex, dy = y - ey, dz = z - ez, d2 = dx * dx + dy * dy + dz * dz;
          ball.center.set(x, y + m.middle, z); ball.radius = m.reach;
          const seen = frustum.intersectsSphere(ball);
          if (!seen && !m.shade) continue;
          m.band = few ? r.band0 : bandOf(m.band, d2, fineM, midM);
          if (m.bones.dirty || !m.sent) { r.bones.write(m); m.bones.dirty = false; m.sent = true; }
          const [body, line, shade] = r.band(m.band);
          if (seen) {
            stats.drawn++; if (m.band === 0) fine++; else stats.far++;
            const deep = -(v[2]! * x + v[6]! * y + v[10]! * z + v[14]!); if (deep < body.nearest) body.nearest = line.nearest = deep;
            body.put(e, m.scale, x0, z0, m.row);
            if (m.ink) line.put(e, m.scale, x0, z0, m.row);
          }
          if (m.shade) shade.put(e, m.scale, x0, z0, m.row);
        }
        for (const b of r.bands) if (b) for (const q of b) q.close();
        if (r.members.length > 0) stats.regiments++;
      }
      if (fine > FINE) narrow = Math.max(0.2, narrow * 0.98); else if (fine < FINE * 0.8 && narrow < 1) narrow = Math.min(1, narrow * 1.01);
    },
    dispose() { for (const r of all.values()) r.dispose(); all.clear(); for (const r of recruits) { object.remove(r); r.dispose(); } object.removeFromParent(); },
  };
}

/** Pictures in which the recruits are there. */
const SHOWN = 90;
/** Three of nobody, there from the first picture on: so that the programs that draw many at once are made behind the cover, and not when the first enemy comes over the hill. */
function recruit(host: THREE.Group, made: Omit<ReadyMade, 'levels'> | null = null): Rank[] {
  const g = new THREE.BufferGeometry(), m = made ? { ...materials(), ...made.paints.ranks } : materials(), bones = new Muster(2);
  for (const [name, size] of [['position', 3], ['normal', 3], ...(made ? ([['aTurn', 4], ['aAt', 2], ['aPage', 4]] as const) : ([['color', 3], ['aFx', 4]] as const)), ['aSmooth', 3], ['skinWeight', 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(new Array(3 * size).fill(name === 'normal' || name === 'aSmooth' ? 1 : 0), size));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Array(12).fill(1), 4)); g.setIndex([0, 1, 2]); g.boundingSphere = new THREE.Sphere();
  const all = [new Rank(g, m.paint, bones, 'ranks:first'), new Rank(g, m.ink, bones, 'ranks:first'), asShade(new Rank(g, m.paint, bones, 'ranks:first'))];
  all[0]!.receiveShadow = true;
  for (const r of all) { if (made) r.onBeforeRender = made.deliver; r.put(ID.elements, 0, 0, 0, 0); r.close(); host.add(r); }
  return all;
}
