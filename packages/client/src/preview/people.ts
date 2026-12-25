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
interface Head { n: number; t: number; lo: number[]; size: number[]; bones: string[]; at: number[][]; F: number[][]; spec: Record<string, number>; palm: [number, number]; tall: number; grip?: Grip; folk?: { relax: PoseSpec; ready?: PoseSpec; gait?: Partial<AnimSet['gait']> }; look?: number[]; look2?: number[]; anim?: string }
const HERE = '/src/preview/people/', defs = new Map<string, { def: CharacterDefinition; h: Head }>();
const NONE = 'root';

export async function loadPeople(names: readonly string[]): Promise<void> {
  if (!personUniforms.uGrain.value) {
    const pic = await new THREE.ImageLoader().loadAsync(`${HERE}grain.png`), sheet = document.createElement('canvas'), n = (sheet.width = pic.width); sheet.height = pic.height;
    const ink = sheet.getContext('2d', { willReadFrequently: true })!; ink.drawImage(pic, 0, 0);
    const raw = new Uint8Array(ink.getImageData(0, 0, n, pic.height).data.buffer), t = new THREE.DataArrayTexture(raw, n, n, pic.height / n);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; personUniforms.uGrain.value = t;
  }
  await Promise.all(names.map(async (name) => {
    if (defs.has(name)) return;
    const buf = await (await fetch(`${HERE}${name}.bin`)).arrayBuffer(), len = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as Head;
    let o = 4 + len;
    const u16 = (k: number): Uint16Array => { const a = new Uint16Array(buf, o, h.n * k); o += h.n * k * 2; return a; }, u8 = (k: number): Uint8Array => { const a = new Uint8Array(buf, o, h.n * k); o += h.n * k; return a; };
    const pos = u16(4), nb = u8(4), nor = new Int8Array(nb.buffer, nb.byteOffset, nb.length), col = u8(4), mat = u8(4), uv = u16(2), wei = u8(4), idx8 = u8(4);
    const tri = h.n > 65535 ? new Uint32Array(buf, o, h.t * 3) : new Uint16Array(buf, o, h.t * 3), s = h.spec as unknown as RigSpec, spec: RigSpec = { ...s, palm: h.palm };
    const twist = (['R', 'L'] as const).map((d) => ({ name: `twist${d}`, parent: `fore${d}`, pos: [(d === 'R' ? -1 : 1) * s.shoulderX, s.shoulderY - s.upperArm, s.shoulderZ ?? 0] as const, drive: { k: 'none' as const } }));
    spec.extras = [...extras(s, [0.17, 0.14], [0.19, 0.15], 0.8), ...twist];
    const rig = createRig(spec), n = rig.names.length, at = Float32Array.from(rig.rest), turn = new Float32Array(n * 9);
    // Joints ours has and the maker does not know (cloaks, skirts) are as the trunk is: not turned, but where they are over there.
    const lift = rig.rest[2 * 3 + 1]! - h.at[2]![1]!;
    for (let i = 0; i < n; i++) { turn[i * 9] = turn[i * 9 + 4] = turn[i * 9 + 8] = 1; if (i > 1) at[i * 3 + 1]! -= lift; }
    const to = h.bones.map((b) => rig.index[b] ?? rig.index[b.startsWith('fing') ? `hand${b.slice(-1)}` : NONE]!);
    h.bones.forEach((b, k) => { const i = rig.index[b]; if (i === undefined || i < 2) return; at.set(h.at[k]!, i * 3); turn.set(h.F[k]!, i * 9); });
    rig.bind = { at, turn };
    const geo = new THREE.BufferGeometry(), fx = new Uint8Array(h.n * 4), place = new Float32Array(h.n * 3), skin = new Float32Array(h.n * 2), stuff = new Float32Array(h.n * 4), paint = new Float32Array(h.n * 3);
    for (let i = 0; i < h.n; i++) {
      fx[i * 4 + 2] = 1;
      for (let e = 0; e < 3; e++) { place[i * 3 + e] = h.lo[e]! + (pos[i * 4 + e]! / 65535) * h.size[e]!; paint[i * 3 + e] = (col[i * 4 + e]! / 255) ** 2; stuff[i * 4 + e + 1] = mat[i * 4 + e + 1]! / 255; }
      stuff[i * 4] = mat[i * 4]!; for (let e = 0; e < 2; e++) skin[i * 2 + e] = uv[i * 2 + e]! === 65535 ? -1 : uv[i * 2 + e]! / 65534;
    }
    const facing = new THREE.BufferAttribute(nor, 4, true);
    geo.setAttribute('position', new THREE.BufferAttribute(place, 3)); geo.setAttribute('normal', facing); geo.setAttribute('aSmooth', facing); geo.setAttribute('color', new THREE.BufferAttribute(paint, 3)); geo.setAttribute('aMat', new THREE.BufferAttribute(stuff, 4)); geo.setAttribute('aSkin', new THREE.BufferAttribute(skin, 2)); geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(idx8, (v) => to[v]!), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(wei, 4, true)); geo.setIndex(new THREE.BufferAttribute(tri, 1));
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
