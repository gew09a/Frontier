import * as THREE from 'three';
import { finish, type Steps } from '../../../../steps.ts';
import { PLAIN } from '../../../graphics.ts';
import { worldUniforms } from '../../../materials/index.ts';
import { MODELS } from '../../../materials/kitPage.ts';
import { surfaceId } from '../../../materials/surfaces.ts';
import { QuickBatch } from '../../quickBatch.ts';
import type { Lamp, LightAt } from '../light.ts';
import { bakeLight } from './bake.ts';
import { type Loose, builtOf as builtBy, cragSteps, cragUniforms, hasCrag } from './crag.ts';
import { cells, centred, coarse } from './cells.ts';
import { createCloseUps, nothing, type CloseUp } from './closeUp.ts';
import { swell } from './dice.ts';
import { contourSteps, piecesOf, withoutLumps } from './contour.ts';
import { createFall, type FallPlan, type FallView } from './fall.ts';
import { fieldSteps, type Box3, type Field, type Solid, type V3 } from './field.ts';
import { createKey, type Key } from './key.ts';
import { groundSteps, buried, landHeight, landWalk, type Land } from './land.ts';
import { Mason, pack, skinOf, type Grime } from './mason.ts';
import { createMere, IN_WATER } from './mere.ts';
import { layerOf, type GroundPaint } from './paint.ts';
import { createRiver, type RiverSky } from './river.ts';
import { broken, type RockKind } from './rock.ts';
import { createShaft } from './shaft.ts';
import { withSolids } from './solids.ts';
import { stoneMaterial, stoneUniforms } from './stone.ts';

/**
 * A whole place out of one description: rock round sculpted ground, what stands in it, water, light and air. In small steps, for it takes a second or
 * two; what comes out is a handful of draw calls.
 */
export interface Place {
  box: Box3; /** Metres between two points of the rock. */ cell: number;
  land: Land;
  rock: { /** Stones at its edges, one by one. */ loose?: readonly Loose[]; shape: Solid; /** Air that has to stay air: over every way, inside every building. */ free: Solid; kind: RockKind; seed: number; paint: Grime; /** Below this nobody ever looks. */ floor: number; /** Under the ground, but somebody goes along there. */ passes?: (x: number, y: number, z: number) => boolean; /** Behind somebody's wall. */ hidden?: (x: number, y: number, z: number) => boolean };
  /** Grown ground in one paint; or, if somebody lays it himself, `laid`. */
  ground: GroundPaint | null; laid?: (light: LightAt) => Steps<THREE.BufferGeometry[]>;
  water?: { y: number; inside: (x: number, z: number) => boolean; mirror: number };
  /** What is built, for the light; and the building of it, piece by piece: each piece is shown or left out as a whole. */
  solids: readonly { solid: Solid; box: Box3 }[];
  built: readonly { name: string; paint?: Grime; make: (m: Mason) => void; /** From so many metres on in a plain dress; from so many on not at all. */ lod?: number; hide?: number; /** On a weak machine as well as it is, close by: what one walks on. */ fine?: boolean }[];
  /** Rooms nobody sees from outside, each for itself: they are furnished while somebody is on his way, the nearest first, and always before he could see into them. */
  inside?: readonly Inside[]; /** When all of it stands. */ done?: () => void; /** Where one comes in: what is seen from there is there at once. */ start?: V3;
  /** Things with a shape of their own, in the world's place already. */
  things?: (light: LightAt) => Steps<Shape3[]>;
  lamps: readonly Lamp[];
  air: (x: number, y: number, z: number, out: Float32Array) => void;
  key?: Key & { size: number; shaft?: { from: V3; to: V3; radius: number; hue: readonly [number, number, number]; thick: number; steps: number } };
  /** Under a sky of water: how strongly nets of light wander over whatever looks up. */ nets?: number;
  sky?: RiverSky & { over?: (x: number, z: number) => boolean }; falls?: readonly FallPlan[];
  /** Colour of the air; how thick it is for each metre; what lies on the ground: how thick, how fast it thins out upwards, up to where. Towards `glow` the air shines. */
  haze: { hue: string; thick: number; low: number; thins: number; top: number; glow?: { dir: V3; hue: string; much: number } };
}
export interface Inside { name: string; at: V3; r: number; /** From so many metres off one sees into it. */ far: number; built: Place['built']; things?: (light: LightAt) => Steps<Shape3[]> }
/** A model in its place, and what stands for it further off than `lod` metres from the eye; nothing of it beyond `hide`. */
export interface Shape3 { /** `geo` is what one sees of it from further off than `lod`; from nearer by this, put together when somebody comes. */ near?: Pick<CloseUp, 'order' | 'settle'>; name?: string; geo: THREE.BufferGeometry; plain?: THREE.BufferGeometry; lod?: number; hide?: number }
export interface Part { readonly name: string; readonly at: V3; readonly r: number; /** Triangles near and far, and from where on. */ readonly full: number; readonly plain: number | null; readonly lod: number; readonly hide: number }
export interface PlaceView { readonly object: THREE.Group; /** With the great light in it: for people, water and small things. */ readonly light: LightAt; /** Rock and masonry; and the rock alone, for whoever knows the walls better. */ readonly field: Field; readonly bare: Field; readonly fog: THREE.Color; readonly counts: Record<string, number>; /** What it is put together from: to be weighed (docs/dungeon-looks.md, What it costs). */ readonly parts: readonly Part[]; /** From here one sees nothing of the great water. */ blind(yes: boolean): void; /** So far one sees at the most, and so many times further off than usual things change into their plain dress. */ see(ends: number, nearer: number): void; /** Without what costs most and says least: the light one sees in the air. */ spare(yes: boolean): void; /** Whatever is wanted near whoever stood here last, at once: for pictures. */ whole(): void; /** How many of the great things stand there whole. */ readonly close: number; /** Goes on furnishing for so many milliseconds; what somebody at this place could see is there afterwards in any case. */ tend(x: number, z: number, ms: number): void; /** `air`: how it is where one stands, if that is not everywhere the same. */ update(time: number, eye: THREE.Vector3, air?: Haze): void; readonly falls: readonly FallView[]; /** Nobody is here any more: what the whole picture shares belongs to the next place. */ leave(): void; dispose(): void }
export interface Haze { hue: THREE.Color; thick: number; low: number; thins: number; top: number }

const CHUNK = 28;
/** The great pieces on it from so many metres on in a plain dress. */
const CRAG_LOD = 28;
/** Rock from so many metres on is made of corners so far apart, by the size of its own cells. */
const ROCK_LOD = PLAIN ? 40 : 70, ROCK_COARSE = 2.8;
/** The same for grown ground. */
const GROUND_LOD = PLAIN ? 34 : 60, GROUND_COARSE = 2.6;
/** One piece of what has been laid, round its own middle. */
export interface Laid { near?: Shape3['near']; name: string; geo: THREE.BufferGeometry; plain?: THREE.BufferGeometry; at: V3; lod?: number; hide?: number }
/** So far towards the great light one asks whether something is in its way. */
const KEY_FAR = 60;
/** A cliff is looked at from further off than a wall: the picture of its beds is laid larger. They tilt, and are thick here and thin there: no two cliffs are of one piece. */
function bedded(pos: readonly number[]): Float32Array {
  const out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!, k = 0.26 + 0.34 * swell(x / 70, 0.5, z / 70, 41); out[i] = x * 0.34; out[i + 1] = (y + 22 * swell(x / 55, 1.5, z / 55, 42) + 0.06 * x - 0.05 * z) * k; out[i + 2] = z * 0.34; }
  return out;
}
function* from<T>(a: number, b: number, steps: Steps<T>): Steps<T> { for (;;) { const s = steps.next(); if (s.done) return s.value; yield a + (b - a) * s.value; } }

export type Counts = Record<string, number>;
/** Metres to stone everywhere: the rock alone, and with the masonry in it. */
export interface Fields { readonly bare: Field; readonly field: Field }
/** The rock as a function, and which part of the place something is in. */
interface Quarry { solid: Solid; cols: number; rows: number; part(x: number, z: number): number }
export function quarryOf(p: Place): Quarry {
  const { box } = p, cols = Math.ceil((box.x1 - box.x0) / CHUNK), rows = Math.ceil((box.z1 - box.z0) / CHUNK), part = (x: number, z: number): number => Math.max(0, Math.min(rows - 1, Math.floor((z - box.z0) / CHUNK))) * cols + Math.max(0, Math.min(cols - 1, Math.floor((x - box.x0) / CHUNK)));
  const raw = broken(p.rock.shape, box, p.rock.kind, p.rock.seed), { free } = p.rock, solid: Solid = (x, y, z, n) => { const d = raw(x, y, z, n), f = free(x, y, z); if (f <= d) return d; if (n) { n[0] = 0; n[1] = 1; n[2] = 0; } return f; };
  return { solid, cols, rows, part };
}
export function* fieldsOf(p: Place, q: Quarry): Steps<Fields> { const bare = yield* from(0, 0.98, fieldSteps(q.solid, p.box, p.cell)); return { bare, field: withSolids(bare, p.solids) }; }
/** `whole`: with the great light in it. `light`: what is painted on the stone of this machine. */
export function lightsOf(p: Place, { field }: Fields): { whole: LightAt; light: LightAt } {
  const { box } = p;
  const still = bakeLight(field, p.lamps, p.air), key0 = p.key, kl = key0 ? Math.hypot(...key0.dir) : 1, kx = key0 ? -key0.dir[0] / kl : 0, ky = key0 ? -key0.dir[1] / kl : 1, kz = key0 ? -key0.dir[2] / kl : 0;
  /** With the great light in it, softly: for whatever cannot ask for its real shadow, and for all of it on a machine that has none. */
  const whole: LightAt = key0 ? (x, y, z, nx, ny, nz, room, o) => { still(x, y, z, nx, ny, nz, room, o); const face = nx * kx + ny * ky + nz * kz; if (face <= 0.02) return; const t = Math.min(KEY_FAR, (box.y1 - 1.5 - y) / Math.max(0.05, ky)); if (t < 0) return; const past = field.clear(x + nx * 0.4, y + ny * 0.4, z + nz * 0.4, x + kx * t, y + ky * t, z + kz * t, 7); o[0]! += key0.hue[0] * face * past; o[1]! += key0.hue[1] * face * past; o[2]! += key0.hue[2] * face * past; } : still;
  /** Without shadows, shafts and glints nothing tells a dark wall from a dark floor: there it never gets as dark. */
  const clear: LightAt = (x, y, z, nx, ny, nz, room, o) => { whole(x, y, z, nx, ny, nz, room, o); const up = 0.05 + 0.03 * ny; for (let i = 0; i < 3; i++) o[i] = o[i]! * 1.08 + up * (i === 2 ? 1.15 : 1); };
  return { whole, light: PLAIN ? clear : still };
}
/** Everything that has grown: the skin of the rock and the ground. */
export function* grownOf(p: Place, quarry: Quarry, { bare }: Fields, light: LightAt, counts: Counts): Steps<Laid[]> {
  const { land } = p, { solid, cols, rows, part } = quarry, out: Laid[] = [], c = new Float32Array(4), l = new Float32Array(3), stone = hasCrag() ? 0 : surfaceId('redrock'); counts.rock = counts.ground = 0;
  const skin = yield* from(0, 0.4, contourSteps(bare, solid, (x, y, z) => (y < p.rock.floor || (buried(land, x, y, z) && !p.rock.passes?.(x, y, z)) || p.rock.hidden?.(x, y, z) ? -1 : part(x, z))));
  const whole = withoutLumps(skin), pieces = yield* from(0.4, 0.5, piecesOf(whole, cols * rows, hasCrag() ? 44 : 27));
  // The great pieces go first: what covers the rest should be drawn before it.
  if (hasCrag()) { cragUniforms.uCrag.value.y = p.water?.y ?? -999; let near = 0, far = 0; for (const q of yield* from(0.5, 0.52, cragSteps(whole, { part, parts: cols * rows, free: p.rock.free, built: builtBy(p.solids), ground: (x, z) => landHeight(land, x, z), away: (x, z) => Math.max(0, -landWalk(land, x, z)), loose: p.rock.loose ?? [], water: p.water?.y ?? -999, dip: p.rock.kind.beds.dip, seed: p.rock.seed, paint: p.rock.paint, light }))) if (q) { near += q.near.index!.count / 3; far += q.far.index!.count / 3; const mid = centred(q.near); out.push({ name: 'crag', ...mid, plain: centred(q.far, mid.at).geo, lod: CRAG_LOD }); } counts.crag = near; counts.cragFar = far; }
  /** Corners that have grown: rock (1) or ground (0.5). `own` paints one and may say how the ground is mixed there. */
  const grown = (w: { pos: number[]; nor: number[]; idx: number[] }, flag: number, surf: number, own: (x: number, y: number, z: number, nx: number, ny: number, nz: number, k: number) => void, edge: Int16Array | null): THREE.BufferGeometry => {
    const n = w.pos.length / 3, paint = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), fx = new Float32Array(n * 3), texN = new Int8Array(n * 4);
    for (let k = 0; k < n; k++) { const q = k * 3, x = w.pos[q]!, y = w.pos[q + 1]!, z = w.pos[q + 2]!, nx = w.nor[q]!, ny = w.nor[q + 1]!, nz = w.nor[q + 2]!; own(x, y, z, nx, ny, nz, k); light(x, y, z, nx, ny, nz, '', l); pack(paint, lit, k, c, l, flag); fx[q + 2] = 1; texN[k * 4] = Math.round(nx * 127); texN[k * 4 + 1] = Math.round(ny * 127); texN[k * 4 + 2] = Math.round(nz * 127); texN[k * 4 + 3] = surf; }
    return skinOf(Float32Array.from(w.pos), w.nor, paint, lit, fx, texN, edge, w.idx, flag === 1 ? bedded(w.pos) : undefined);
  };
  for (let i = 0; i < pieces.length; i++) { const w = pieces[i]!; pieces[i] = null as never; if (!w.idx.length) continue; const rock = grown(w, 1, stone, (x, y, z, nx, ny, nz) => p.rock.paint(x, y, z, nx, ny, nz, c), null), far = coarse(rock, p.cell * ROCK_COARSE), mid = centred(rock); counts.rock! += w.idx.length / 3; counts.rockFar = (counts.rockFar ?? 0) + far.index!.count / 3; out.push({ name: 'rock', ...mid, plain: centred(far, mid.at).geo, lod: ROCK_LOD }); yield 0.5 + 0.35 * (i / pieces.length); }
  if (p.ground) {
    const own = p.ground, b = layerOf(own.b);
    for (const w of yield* from(0.85, 0.9, groundSteps(land, CHUNK, part, cols * rows, (x, z) => landWalk(land, x, z) > -1.4))) { if (!w.idx.length) continue; const edge = new Int16Array((w.pos.length / 3) * 4); out.push({ name: 'ground', ...centred(grown(w, 0.5, surfaceId(own.a), (x, y, z, _nx, ny, _nz, k) => { edge[k * 4] = b * 1000; edge[k * 4 + 1] = Math.round(own.at(x, y, z, ny, c) * 1000); }, edge)) }); counts.ground! += w.idx.length / 3; }
  }
  if (p.laid) for (const q of yield* from(0.85, 1, p.laid(light))) { counts.ground! += q.index!.count / 3; const far = coarse(q, GROUND_COARSE), mid = centred(q); counts.groundFar = (counts.groundFar ?? 0) + far.index!.count / 3; out.push({ name: 'ground', ...mid, plain: centred(far, mid.at).geo, lod: GROUND_LOD }); }
  return out;
}
/** What has been built by hand. */
export function* builtOf(p: Place, light: LightAt, counts: Counts): Steps<Laid[]> {
  const out: Laid[] = []; counts.built = 0;
  for (const [i, q] of p.built.entries()) {
    const m = new Mason(PLAIN && !q.fine); q.make(m); const g = m.build(light, q.paint); if (!g) continue; counts.built! += m.triangles;
    let plain: THREE.BufferGeometry | null = null; if (q.lod && !m.plain && m.triangles > 1500) { const f = new Mason(true); q.make(f); plain = f.build(light, q.paint); counts.plain = (counts.plain ?? 0) + f.triangles; }
    for (const e of cells(g, plain)) out.push({ name: q.name, ...e, ...(e.plain ? { lod: q.lod! * (PLAIN ? 0.5 : 1) } : {}), ...(q.hide ? { hide: q.hide } : {}) });
    yield ((i + 1) / p.built.length);
  }
  return out;
}
/** Models in their places. */
export function* thingsOf(p: Place, light: LightAt, counts: Counts): Steps<Laid[]> {
  const out: Laid[] = []; counts.things = 0;
  for (const q of p.things ? yield* p.things(light) : []) {
    // A wall along a whole terrace is near in one place and far in another.
    if (MODELS && q.plain && !q.near && q.geo.boundingSphere!.radius > 20) { counts.things! += q.geo.index!.count / 3; for (const e of cells(q.geo, q.plain)) out.push({ name: q.name ?? 'thing', ...e, lod: (q.lod ?? 60) * (PLAIN ? 0.55 : 1), ...(q.hide ? { hide: q.hide } : {}) }); continue; }
    counts.things! += q.geo.index!.count / 3; const mid = centred(q.geo), r = mid.geo.boundingSphere!.radius, /** What is small and has no far dress is soon only a few points of the picture. */ hide = q.hide ?? (!q.plain && r < 2.6 ? Math.max(60, r * 42) : undefined); out.push({ name: q.name ?? 'thing', ...mid, ...(q.plain ? { plain: centred(q.plain, mid.at).geo, lod: (q.lod ?? 60) * (PLAIN ? 0.55 : 1) } : {}), ...(q.near ? { near: q.near, lod: q.lod ?? 60 } : {}), ...(hide ? { hide } : {}) }); }
  return out;
}

export function* placeSteps(p: Place): Steps<PlaceView> {
  const { land } = p, counts: Counts = {}, parts: Part[] = [], batches: QuickBatch[] = [], one = new THREE.Matrix4(), quarry = quarryOf(p);
  const f = yield* from(0, 0.4, fieldsOf(p, quarry)), { bare, field } = f, { whole, light } = lightsOf(p, f);
  const close: CloseUp[] = []; let out: Laid[] = [], hang = (b: QuickBatch): void => { batches.push(b); };
  /**
   * What has been laid so far goes into a batch of its own, and is forgotten one by one while it does. One batch for everything would be a call less, but then every
   * corner of the place lies in memory twice at the same moment, and that is when a small machine gives up.
   */
  const pour = (): void => {
    const list = out; out = []; let corners = 0, index = 0, shapes = 0; for (const q of list) for (const g of [q.geo, q.plain]) if (g) { corners += g.getAttribute('position').count; index += g.index!.count; shapes++; }
    if (!shapes) return; const like = list.find((q) => q.near)?.geo, hollow3 = like ? nothing(like) : null; let none = -1; if (hollow3) { corners += 3; index += 3; }
    const batch = new QuickBatch(list.length, corners, index, stoneMaterial()); batch.name = 'stone'; batch.receiveShadow = true; counts.pieces = (counts.pieces ?? 0) + list.length; counts.corners = (counts.corners ?? 0) + corners;
    if (hollow3) none = batch.addGeometry(hollow3);
    for (let i = 0; i < list.length; i++) {
      const q = list[i]!; list[i] = null as never; parts.push({ name: q.name, at: q.at, r: q.geo.boundingSphere!.radius, full: q.geo.index!.count / 3, plain: q.plain ? q.plain.index!.count / 3 : null, lod: q.lod ?? Infinity, hide: q.hide ?? Infinity });
      const full = batch.addGeometry(q.geo), id = batch.addInstance(full); batch.setMatrixAt(id, one.makeTranslation(...q.at)); if (q.near) { const hide = q.hide ?? 1e6; batch.setRange(id, full, full, 1e6, hide); close.push({ batch, id, far: full, none, at: q.at, r: parts.at(-1)!.r, lod: q.lod ?? 60, hide, ...q.near }); } else if (q.plain || q.hide) batch.setRange(id, full, q.plain ? batch.addGeometry(q.plain) : full, q.plain ? q.lod ?? 60 : 1e6, q.hide ?? 1e6); q.geo.dispose(); q.plain?.dispose();
    }
    // Out of carved parts there are twice as many corners: only the card keeps them (should it forget, the page is loaded once more: main.ts, watchGraphics).
    batch.complete(PLAIN || MODELS); hang(batch);
  };
  const rooms = [...(p.inside ?? [])], off = (j: Inside, x: number, z: number): number => Math.hypot(j.at[0] - x, j.at[2] - z) - j.r - j.far;
  const furnish = function* (j: Inside): Steps<void> { const own: Counts = {}; const a = yield* builtOf({ ...p, built: j.built }, light, own); if (j.things) for (const q of yield* thingsOf({ ...p, things: j.things }, light, own)) a.push(q); out = a; pour(); counts.inside = (counts.inside ?? 0) + (own.built ?? 0) + (own.things ?? 0); };
  /** Those that have to be there for somebody at this place. */
  const due = (x: number, z: number): Inside[] => { const list: Inside[] = []; for (let i = rooms.length - 1; i >= 0; i--) if (off(rooms[i]!, x, z) < 5) list.push(...rooms.splice(i, 1)); return list; };
  out = yield* from(0.4, 0.75, grownOf(p, quarry, f, light, counts)); pour(); yield 0.75;
  out = yield* from(0.75, 0.9, builtOf(p, light, counts)); pour(); yield 0.9;
  out = yield* from(0.9, 0.95, thingsOf(p, light, counts)); pour();
  if (p.start) for (const j of due(p.start[0], p.start[2])) { yield 0.96; yield* from(0.96, 0.97, furnish(j)); }
  if (!rooms.length) p.done?.();
  yield 0.98;
  const object = new THREE.Group(), fog = new THREE.Color(p.haze.hue), key = p.key && !PLAIN ? createKey(p.key, batches, p.key.size) : null, sh = PLAIN ? undefined : p.key?.shaft, shaft = sh ? createShaft(sh.from, sh.to, sh.radius, sh.hue, sh.steps, sh.thick) : null;
  const mere = p.water ? createMere(land, p.water.y, light, p.water.mirror, p.water.inside) : null;
  const river = p.sky ? createRiver(p.sky) : null, falls = (p.falls ?? []).map(createFall);
  if (river) object.add(river.object);
  for (const f of falls) object.add(f.object);
  object.add(...batches); if (shaft) object.add(shaft.mesh); if (mere) object.add(mere.mesh);
  if (key) {
    // Whatever is drawn first asks for the picture from the light's side, once.
    const first = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    first.frustumCulled = false; first.renderOrder = -1000; first.name = 'first look'; first.onBeforeRender = (gl) => { key.draw(gl); first.visible = false; }; object.add(first);
  }
  for (const o of [...batches, river?.object, ...falls.map((f) => f.object)]) o?.traverse((q) => q.layers.enable(IN_WATER));
  let limit: [number, number] = [Infinity, 1];
  hang = (b) => { batches.push(b); [b.ends, b.nearer] = limit; b.layers.enable(IN_WATER); object.add(b); };
  let busy: { job: Inside; steps: Steps<void> } | null = null; const near: QuickBatch[] = [], ups = createCloseUps(close, (b) => { near.push(b); [b.ends, b.nearer] = limit; object.add(b); }, (b) => { near.splice(near.indexOf(b), 1); object.remove(b); }); let at0: readonly [number, number] | null = null;
  const h = p.haze, glow = h.glow ? new THREE.Color().setStyle(h.glow.hue, THREE.LinearSRGBColorSpace) : null;
  return {
    object, light: whole, field, bare, fog, counts, parts, falls, blind(yes) { if (mere) mere.blind = yes; }, see(ends, nearer) { limit = [ends, nearer]; for (const b of batches) { b.ends = ends; b.nearer = nearer; } for (const b of near) { b.ends = ends; b.nearer = nearer; } }, spare(yes) { if (shaft) shaft.mesh.visible = !yes; },
    get close() { return ups.many; },
    whole() { if (at0) ups.whole(at0[0], at0[1], limit[1]); },
    tend(x, z, ms) {
      at0 = [x, z]; if (ms > 0 && !busy) ups.tend(x, z, ms, limit[1]);
      if (busy && off(busy.job, x, z) < 5) { finish(busy.steps); busy = null; }
      if (!rooms.length && !busy) return;
      for (const j of due(x, z)) finish(furnish(j));
      for (const stop = performance.now() + ms; ms > 0 && performance.now() < stop;) {
        if (!busy) { let best = -1, near = Infinity; for (const [i, j] of rooms.entries()) { const d = off(j, x, z); if (d < near) { near = d; best = i; } } if (best < 0) return; const [job] = rooms.splice(best, 1); busy = { job: job!, steps: furnish(job!) }; }
        if (busy.steps.next().done) busy = null;
      }
      if (!rooms.length && !busy) p.done?.();
    },
    update(time, eye, air) {
      if (air) fog.copy(air.hue);
      worldUniforms.uTime.value = time;
      worldUniforms.uHaze.value.set(air?.thick ?? h.thick, air?.low ?? h.low, air?.thins ?? h.thins, air?.top ?? h.top);
      if (glow) { worldUniforms.uHazeSun.value.set(glow.r, glow.g, glow.b, h.glow!.much); worldUniforms.uHazeDir.value.set(...h.glow!.dir).normalize(); } else worldUniforms.uHazeSun.value.w = 0;
      stoneUniforms.uNets.value.x = p.nets ?? 0; stoneUniforms.uBeds.value.set(p.rock.kind.beds.dip[0], p.rock.kind.beds.dip[1], 1, 0.85);
      key?.keep(); shaft?.look(eye); mere?.update(fog); river?.update(fog); for (const f of falls) f.update(fog);
    },
    leave() { worldUniforms.uHaze.value.set(0, 0, 0, 0); worldUniforms.uHazeSun.value.w = 0; stoneUniforms.uNets.value.x = 0; },
    dispose() { key?.dispose(); shaft?.dispose(); mere?.dispose(); river?.dispose(); for (const f of falls) f.dispose(); ups.dispose(); for (const b of batches) b.dispose(); object.removeFromParent(); },
  };
}
