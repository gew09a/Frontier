import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { clipsOf } from '../../../scripts/art/clips.ts';
import { readGlb, type GlbDoc } from '../../../scripts/art/glb.ts';
import { readMesh, readSkeleton } from '../../../scripts/art/meshes.ts';
import { readManifest } from '../../../scripts/art/manifest.ts';
import { instantiateRig, B } from '../src/render/characters/rig.ts';
import { createModelAnimator, type Moves } from '../src/render/models/animator.ts';
import { modelRig } from '../src/render/models/bones.ts';
import { createShelf } from '../src/render/models/shelf.ts';
import type { Dressed } from '../src/render/models/dress.ts';
import { below, readCorners, readTrack, shownOf, writeCorners, writeTrack, type ArtIndex, type Piece } from '../src/render/models/format.ts';
import { motionOf, newStance, wear } from '../src/render/models/motion.ts';

/** A small beast of our own, written as a delivery writes one, and with a bone that is turned at rest, as grips are. */
const BONES: [name: string, parent: number, at: number[], turn?: number[]][] = [
  ['root', -1, [0, 0, 0]], ['hips', 0, [0, 0.8, -0.3]], ['spine', 1, [0, 0, 0.3]], ['chest', 2, [0, 0, 0.3]], ['head', 3, [0, 0.2, 0.3], [Math.SQRT1_2, 0, 0, Math.SQRT1_2]], ['jaw', 4, [0, 0.05, 0.1], [0, Math.SQRT1_2, 0, Math.SQRT1_2]],
];
const FRAMES = 13;
const spun = (k: number, b: number): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin((k / (FRAMES - 1)) * Math.PI * 2 + b) * 0.5, 0.1 * b, Math.cos((k / (FRAMES - 1)) * Math.PI * 2) * 0.2));
function beast(): { file: Uint8Array; nodes: THREE.Object3D[]; pose(k: number): void; corners: { p: THREE.Vector3; j: number[]; w: number[] }[] } {
  const nodes = BONES.map(([name, , at, turn]) => { const o = new THREE.Object3D(); o.name = name; o.position.fromArray(at); if (turn) o.quaternion.fromArray(turn); return o; }); BONES.forEach(([, p], i) => { if (p >= 0) nodes[p]!.add(nodes[i]!); }); nodes[0]!.updateMatrixWorld(true);
  const inverse = nodes.map((o) => o.matrixWorld.clone().invert()), corners = Array.from({ length: 12 }, (_, i) => ({ p: new THREE.Vector3(Math.sin(i) * 0.2, 0.7 + (i % 5) * 0.1, -0.4 + i * 0.1), j: [i % 6, (i + 1) % 6, 0, 0], w: [0.75, 0.25, 0, 0] }));
  const parts: Uint8Array[] = [], doc: GlbDoc = { nodes: BONES.map(([name, , at, turn], i) => ({ name, translation: at, ...(turn ? { rotation: turn } : {}), children: BONES.flatMap(([, p], k) => (p === i ? [k] : [])) })), accessors: [], bufferViews: [], meshes: [], skins: [], animations: [] }; let at = 0;
  const add = (a: Float32Array | Uint16Array | Uint8Array, type: string): number => { const b = new Uint8Array(a.buffer.slice(0)), wide = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 } as Record<string, number>)[type]!; doc.bufferViews.push({ byteOffset: at, byteLength: b.length }); doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType: a instanceof Float32Array ? 5126 : a instanceof Uint16Array ? 5123 : 5121, count: a.length / wide, type }); const full = new Uint8Array((b.length + 3) & ~3); full.set(b); parts.push(full); at += full.length; return doc.accessors.length - 1; };
  const f = (l: number[]): Float32Array => Float32Array.from(l);
  doc.skins!.push({ joints: nodes.map((_, i) => i), inverseBindMatrices: add(f(inverse.flatMap((m) => m.elements)), 'MAT4') });
  doc.meshes!.push({ name: 'beast', primitives: [{ attributes: { POSITION: add(f(corners.flatMap((c) => c.p.toArray())), 'VEC3'), NORMAL: add(f(corners.flatMap(() => [0, 1, 0])), 'VEC3'), TEXCOORD_0: add(f(corners.flatMap((_, i) => [i / 12, 0.5])), 'VEC2'), JOINTS_0: add(Uint8Array.from(corners.flatMap((c) => c.j)), 'VEC4'), WEIGHTS_0: add(f(corners.flatMap((c) => c.w)), 'VEC4') }, indices: add(Uint16Array.from(corners.map((_, i) => i)), 'SCALAR') }] });
  doc.nodes.push({ name: 'beast', mesh: 0, skin: 0 });
  const time = add(f(Array.from({ length: FRAMES }, (_, k) => k / 30)), 'SCALAR'), turn = (b: number, k: number): THREE.Quaternion => new THREE.Quaternion().fromArray(BONES[b]![3] ?? [0, 0, 0, 1]).multiply(spun(k, b)), hips = (k: number): number[] => [0.02 * k, 0.8 - 0.01 * k, -0.3], swell = (k: number): number[] => [1 + 0.1 * k, 1, 1 - 0.05 * k];
  doc.animations!.push({ name: 'run', samplers: [...[1, 3, 4, 5].map((b) => ({ input: time, output: add(f(Array.from({ length: FRAMES }, (_, k) => turn(b, k).toArray()).flat()), 'VEC4') })), { input: time, output: add(f(Array.from({ length: FRAMES }, (_, k) => hips(k)).flat()), 'VEC3') }, { input: time, output: add(f(Array.from({ length: FRAMES }, (_, k) => swell(k)).flat()), 'VEC3') }], channels: [...[1, 3, 4, 5].map((b, i) => ({ sampler: i, target: { node: b, path: 'rotation' } })), { sampler: 4, target: { node: 1, path: 'translation' } }, { sampler: 5, target: { node: 3, path: 'scale' } }] });
  const text = new TextEncoder().encode(JSON.stringify(doc)), json = new Uint8Array((text.length + 3) & ~3).fill(32); json.set(text);
  const all = [new Uint8Array(Uint32Array.of(0x46546c67, 2, 28 + json.length + at, json.length, 0x4e4f534a).buffer), json, new Uint8Array(Uint32Array.of(at, 0x004e4942).buffer), ...parts], file = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let to = 0; for (const x of all) { file.set(x, to); to += x.length; }
  return { file, nodes, corners, pose(k) { for (const b of [1, 3, 4, 5]) nodes[b]!.quaternion.copy(turn(b, k)); nodes[1]!.position.fromArray(hips(k)); nodes[3]!.scale.fromArray(swell(k)); nodes[0]!.updateMatrixWorld(true); } };
}
const entry = readManifest([{ id: 'moves', type: 'animation', files: ['a.glb'], hits: { run: 6 }, status: 'ready', origin: 'a', license: 'b', info: { clips: { run: { loop: true, speed: 2 } } } }]).ready[0]!;

describe('a body made by hand', () => {
  const b = beast(), glb = readGlb(b.file, 'beast.glb'), bones = readSkeleton(glb, 'beast', null), said: string[] = [], c = readMesh(glb, bones, undefined, (s) => said.push(s)), [clip] = clipsOf(glb, bones, entry, (s) => said.push(s));
  const packed = writeCorners(c), back = readCorners(packed.buffer as ArrayBuffer, packed.byteOffset, 12, 4), bytes = writeTrack(clip!.turns, clip!.moves, clip!.swells), art = { ...clip!.clip, file: '', at: 0 }, rig = modelRig(bones), motion = motionOf(art, readTrack(bytes.buffer as ArrayBuffer, bytes.byteOffset, art), rig);
  it('stands and moves in the game exactly as it was made', () => {
    expect(said).toEqual([]);
    const inst = instantiateRig(rig.rig), pose = newStance(rig.rig.names.length, motion), rest = glb.read(glb.doc.skins![0]!.inverseBindMatrices!), v = new THREE.Vector3(), one = new THREE.Vector3(); let worst = 0;
    for (let k = 0; k < FRAMES - 1; k++) {
      b.pose(k); motion.at(k / 30, pose); wear(pose, inst.bones, rig.rig); inst.commit();
      b.corners.forEach((o, i) => {
        const should = new THREE.Vector3(), is = new THREE.Vector3();
        for (let q = 0; q < 2; q++) { should.addScaledVector(one.copy(o.p).applyMatrix4(new THREE.Matrix4().fromArray(rest, o.j[q]! * 16)).applyMatrix4(b.nodes[o.j[q]!]!.matrixWorld), o.w[q]!); is.addScaledVector(inst.carry(rig.to[back.bone[i * 4 + q]!]!, back.position[i * 3]!, back.position[i * 3 + 1]!, back.position[i * 3 + 2]!, v), back.weight[i * 4 + q]! / 255); }
        worst = Math.max(worst, should.distanceTo(is));
      });
    }
    expect(worst).toBeLessThan(0.003);
  });
  it('its corners add up to a whole, and come out of the pack as they went in', () => {
    for (let i = 0; i < 12; i++) { expect(c.weight[i * 4]! + c.weight[i * 4 + 1]! + c.weight[i * 4 + 2]! + c.weight[i * 4 + 3]!).toBe(255); expect(back.position[i * 3]!).toBeCloseTo(c.position[i * 3]!, 4); }
    expect(back.index).toEqual(c.index); expect(back.uv).toEqual(c.uv);
  });
  it('its blow lands in the moment the server has named, whether there is much time or little', () => {
    const still = { ...motion, at: (_: number, out: ReturnType<typeof newStance>) => { out.t.fill(0); } }, moves: Moves = { idle: still, gaits: [motion], all: new Map(), hit: null, death: still, attack: [{ ...motion, loop: false, secs: 0.4, blow: 0.2 }] };
    const d = { rig, levels: [], skins: [], rows: [], grip: 'fists', key: '', skeleton: '', moves: '', triangles: 0, tall: 1 } as unknown as Dressed, g = { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0 };
    for (const contact of [0.06, 0.2, 0.9]) {
      const a = createModelAnimator(d, moves, instantiateRig(rig.rig), null, 1, 3); a.update(0.1, g); a.strike('attack', contact, false);
      let t = 0; while (a.winding && t < 3) { a.update(1 / 120, g); t += 1 / 120; }
      expect(Math.abs(t - contact)).toBeLessThan(0.02);
    }
  });
});

describe('what somebody has on', () => {
  const piece = (p: Partial<Piece>): Piece => ({ kind: 'body', skeleton: 'human', file: '', levels: [], hides: [], ...p });
  const index = { pieces: { torso: piece({ region: 'torso' }), feet: piece({ region: 'feet' }), hair: piece({ kind: 'hair' }), full_beard: piece({ kind: 'hair' }), shirt: piece({ kind: 'armor', hides: ['torso'] }), hat: piece({ kind: 'armor', hides: ['hair'], brim: 1.6 }), hood: piece({ kind: 'armor', hides: ['hair', 'beard'] }) } } as unknown as ArtIndex;
  it('hides what lies under it, and of the hair only what is in the hat', () => {
    expect(shownOf(index, ['torso', 'feet', 'shirt']).map((x) => x.id)).toEqual(['feet', 'shirt']);
    expect(shownOf(index, ['hair', 'full_beard', 'hat'])).toEqual([{ at: 0, id: 'hair', below: 1.6 }, { at: 1, id: 'full_beard', below: Infinity }, { at: 2, id: 'hat', below: Infinity }]);
    expect(shownOf(index, ['hair', 'full_beard', 'hood']).map((x) => x.id)).toEqual(['hood']);
    expect(shownOf(index, ['torso', 'nothing_of_that_name']).map((x) => x.id)).toEqual(['torso']);
  });
  it('lies flat under a hat that lets it, and falls over a cloak', () => {
    const { pieces: p } = index, more = { pieces: { ...p, long: piece({ kind: 'hair', forms: { hat: 'long.hat', cape: 'long.cape', both: 'long.both' } }), cap: piece({ kind: 'armor', hides: ['hair'], brim: 1.6, flat: true }), cloak: piece({ kind: 'armor', over: true }), ears: piece({ kind: 'head', region: 'ears' }), helmet: piece({ kind: 'armor', hides: ['ears'] }) } } as unknown as ArtIndex, of = (...w: string[]) => shownOf(more, w)[0];
    expect(of('long', 'cap')).toEqual({ at: 0, id: 'long.hat', below: Infinity }); expect(of('long', 'cloak')).toEqual({ at: 0, id: 'long.cape', below: Infinity }); expect(of('long', 'cloak', 'cap')).toEqual({ at: 0, id: 'long.both', below: Infinity });
    // A headband made to sit over hair closes in on a bald head.
    const band = { pieces: { ...more.pieces, band: piece({ kind: 'armor', forms: { bald: 'band.bald' } }) } } as unknown as ArtIndex; expect(shownOf(band, ['long', 'band']).map((x) => x.id)).toEqual(['long', 'band']); expect(shownOf(band, ['torso', 'band']).map((x) => x.id)).toEqual(['torso', 'band.bald']);
    // Hair that cannot is cut off, and a hat that hides it hides it.
    expect(of('hair', 'cap')).toEqual({ at: 0, id: 'hair', below: 1.6 }); expect(of('long', 'hood')!.id).toBe('hood'); expect(of('long')!.id).toBe('long'); expect(shownOf(more, ['ears', 'helmet']).map((x) => x.id)).toEqual(['helmet']);
  });
  it('is cut off at the brim', () => {
    const n = 6, c = { position: Float32Array.from([0, 1, 0, 1, 1, 0, 0, 1.2, 0, 0, 1.9, 0, 1, 1.9, 0, 0, 2, 0]), normal: new Int8Array(n * 4), tangent: new Int8Array(n * 4), smooth: new Int8Array(n * 4), uv: new Uint16Array(n * 2), bone: new Uint8Array(n * 4), weight: new Uint8Array(n * 4), index: Uint16Array.from([0, 1, 2, 3, 4, 5]) };
    expect(below(c, 1.6).index).toEqual(Uint16Array.from([0, 1, 2])); expect(below(c, 1.6).position).toHaveLength(9); expect(below(c, Infinity)).toBe(c);
  });
  it('finds room for every picture, and none lies on another', () => {
    const shelf = createShelf(4), sizes = [1, 0.5, 0.25, 1, 0.25, 0.5, 0.5, 0.25, 0.5, 0.125], t = sizes.map((s) => shelf.take(s)!);
    t.forEach((a, i) => { expect(a.size).toBe(sizes[i]); expect(a.x + a.size).toBeLessThanOrEqual(1); expect(a.y + a.size).toBeLessThanOrEqual(1); t.forEach((o, k) => { if (k !== i && o.layer === a.layer) expect(a.x + a.size <= o.x || o.x + o.size <= a.x || a.y + a.size <= o.y || o.y + o.size <= a.y).toBe(true); }); });
    expect(shelf.layers).toBe(4);
    // It is full; what is given back is whole again, however it was cut.
    expect(shelf.take(1)).toBeNull(); for (const [i, a] of t.entries()) if (a.layer === t[1]!.layer) { shelf.give(a); t[i] = { ...a, size: 0 }; }
    expect(shelf.take(1)).toEqual({ layer: t[1]!.layer, x: 0, y: 0, size: 1 }); expect(shelf.layers).toBe(4);
  });
});
