import * as THREE from 'three';
import type { CharacterDefinition } from '../render/characters/body.ts';
import { createCharacterView, type FrontierCharacter } from '../render/characters/view.ts';
import { createRig, type RigSpec } from '../render/characters/rig.ts';
import { extras } from '../render/characters/outfits/frames.ts';
import type { AnimSet } from '../render/characters/animator.ts';
import type { PoseSpec } from '../render/characters/channels.ts';
import { folkAnims } from '../render/characters/clips/folk.ts';
import { MAKE } from '../render/characters/outfits/stance.ts';
import type { Grip } from '../render/characters/outfits/types.ts';
import { personMaterial, personUniforms } from '../render/materials/toon.ts';

/**
 * Proposals for people, made outside the game (scripts/figures) and shown here in its light and with its clips. `fig:<name>` as a
 * unit is preview/people/<name>.bin with <name>.png for the head. &people=a,b,c loads them before anything is drawn.
 */
interface Head { n: number; t: number; bones: string[]; at: number[][]; F: number[][]; spec: Record<string, number>; palm: [number, number]; tall: number; grip?: Grip; folk?: { relax: PoseSpec; ready?: PoseSpec; gait?: Partial<AnimSet['gait']> }; look?: number[]; look2?: number[]; anim?: string }
const HERE = '/src/preview/people/', defs = new Map<string, { def: CharacterDefinition; h: Head }>();
const NONE = 'root';

export async function loadPeople(names: readonly string[]): Promise<void> {
  if (!personUniforms.uGrain.value) {
    const raw = new Uint8Array(await (await fetch(`${HERE}grain.bin`)).arrayBuffer()), t = new THREE.DataArrayTexture(raw, 512, 512, 8);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; personUniforms.uGrain.value = t;
  }
  await Promise.all(names.map(async (name) => {
    if (defs.has(name)) return;
    const buf = await (await fetch(`${HERE}${name}.bin`)).arrayBuffer(), len = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as Head;
    let o = 4 + len;
    const f32 = (k: number): Float32Array => { const a = new Float32Array(buf, o, h.n * k); o += h.n * k * 4; return a; };
    const pos = f32(3), nor = f32(3), col = f32(3), mat = f32(4), uv = f32(2), wei = f32(4), idx16 = new Uint16Array(buf, o, h.n * 4); o += h.n * 8;
    const tri = new Uint32Array(buf, o, h.t * 3), s = h.spec as unknown as RigSpec, spec: RigSpec = { ...s, palm: h.palm };
    const twist = (['R', 'L'] as const).map((d) => ({ name: `twist${d}`, parent: `fore${d}`, pos: [(d === 'R' ? -1 : 1) * s.shoulderX, s.shoulderY - s.upperArm, s.shoulderZ ?? 0] as const, drive: { k: 'none' as const } }));
    spec.extras = [...extras(s, [0.17, 0.14], [0.19, 0.15], 0.8), ...twist];
    const rig = createRig(spec), n = rig.names.length, at = Float32Array.from(rig.rest), turn = new Float32Array(n * 9);
    // Joints ours has and the maker does not know (cloaks, skirts) are as the trunk is: not turned, but where they are over there.
    const lift = rig.rest[2 * 3 + 1]! - h.at[2]![1]!;
    for (let i = 0; i < n; i++) { turn[i * 9] = turn[i * 9 + 4] = turn[i * 9 + 8] = 1; if (i > 1) at[i * 3 + 1]! -= lift; }
    const to = h.bones.map((b) => rig.index[b] ?? rig.index[b.startsWith('fing') ? `hand${b.slice(-1)}` : NONE]!);
    h.bones.forEach((b, k) => { const i = rig.index[b]; if (i === undefined || i < 2) return; at.set(h.at[k]!, i * 3); turn.set(h.F[k]!, i * 9); });
    rig.bind = { at, turn };
    const geo = new THREE.BufferGeometry(), fx = new Float32Array(h.n * 4); for (let i = 0; i < h.n; i++) { fx[i * 4 + 2] = 1; fx[i * 4 + 3] = 0.5; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aSmooth', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); geo.setAttribute('aSkin', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(idx16, (v) => to[v]!), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(wei, 4)); geo.setIndex(new THREE.BufferAttribute(tri, 1));
    const head = await new THREE.TextureLoader().loadAsync(`${HERE}${name}.png`).catch(() => new THREE.Texture()); head.colorSpace = THREE.SRGBColorSpace; head.anisotropy = 4;
    const def: CharacterDefinition = { rig: spec, anim: h.folk ? folkAnims(spec, h.folk.relax, h.folk.ready, h.folk.gait) : MAKE[h.grip ?? 'shield'](spec), height: h.tall, rim: '#dfe6ea', rimStrength: 0.7, muzzle: { bone: 'handR', at: [0, 0, 0.3] }, build() { throw new Error('made'); }, made: { built: { rig, geometry: geo, triangles: h.t }, material: personMaterial(head), ink: false } };
    defs.set(name, { def, h });
  }));
}
export function spawnPerson(name: string, seed = 1): FrontierCharacter {
  const d = defs.get(name); if (!d) throw new Error(`person ${name} is not loaded (&people=)`);
  return createCharacterView(d.def, { kind: 'npc', def: `fig:${name}`, seed, scale: 1, level: 1 });
}
/** Sets the light for a figure of this direction; the sheet asks before every cell. */
export function lightFor(name: string): void { const h = defs.get(name)?.h; personUniforms.uPerson.value.set(...((h?.look ?? [0.15, 0.12, 1, 0.95]) as [number, number, number, number])); personUniforms.uPerson2.value.set(...((h?.look2 ?? [1, 1, 1, 0]) as [number, number, number, number])); }
