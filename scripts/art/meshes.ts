import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import type { ArtSkeleton, Corners } from '../../packages/client/src/render/models/format.ts';
import type { Glb } from './glb.ts';

export type Quat = [x: number, y: number, z: number, w: number];
export const times = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const back = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
export const turned = (q: Quat, v: readonly number[]): [number, number, number] => { const r = times(times(q, [v[0]!, v[1]!, v[2]!, 0]), back(q)); return [r[0], r[1], r[2]]; };
const NONE: Quat = [0, 0, 0, 1];

export interface Bones extends ArtSkeleton {
  readonly name: string;
  readonly named: ReadonlyMap<string, number>;
  /** How each bone stands at rest, in the space of the body. In the game every bone stands straight at rest, so this is taken out of everything that comes in. */
  readonly rest: readonly Quat[];
}

/** `roles`: what the game calls a bone → its name here; null: the names of the bones themselves are the roles. */
export function readSkeleton(glb: Glb, family: string, roles: Readonly<Record<string, string | null>> | null): Bones {
  const { nodes } = glb.doc, list: ArtSkeleton['bones'] = [], rest: Quat[] = [], named = new Map<string, number>(), nodeOf = new Map<number, number>();
  const visit = (n: number, parent: number): void => {
    const x = nodes[n]!, up = parent < 0 ? NONE : rest[parent]!, t = turned(up, x.translation ?? [0, 0, 0]), from = parent < 0 ? [0, 0, 0] : list[parent]!.at, name = x.name ?? `bone${n}`;
    if (x.scale?.some((s) => Math.abs(s - 1) > 1e-4)) throw new Error(`skeleton: ${name} has a scale`);
    if (named.has(name)) throw new Error(`skeleton: two bones are called ${name}`);
    const i = list.length; nodeOf.set(n, i); named.set(name, i); rest.push(times(up, (x.rotation as Quat | undefined) ?? NONE));
    list.push({ name, parent, at: [0, 1, 2].map((k) => Number((from[k]! + t[k]!).toFixed(6))) as [number, number, number] });
    for (const c of x.children ?? []) visit(c, i);
  };
  nodes.forEach((x, i) => { if (glb.parent[i]! < 0 && x.mesh === undefined) visit(i, -1); });
  if (list.length > 70) throw new Error(`skeleton: ${list.length} bones, 70 at most`);
  const known: Record<string, number> = {};
  if (roles) { for (const [role, name] of Object.entries(roles)) { if (name === null) continue; const i = named.get(name); if (i === undefined) throw new Error(`bones.json: ${role} is ${name}, and there is no such bone`); known[role] = i; } } else for (const [name, i] of named) known[name] = i;
  return { name: family, family, bones: list, roles: known, named, rest };
}

/** The first mesh of a file, on our bones. `held`: a thing without bones, held at this one. */
export function readMesh(glb: Glb, b: Bones, held: number | undefined, note: (s: string) => void): Corners {
  const meshes = glb.doc.meshes ?? [], p = meshes[0]?.primitives[0]; if (!p) throw new Error('no mesh');
  if (meshes.length > 1 || meshes[0]!.primitives.length > 1) note('more than one mesh or material in a file; only the first is used');
  if (p.mode !== undefined && p.mode !== 4) throw new Error('not made of triangles');
  const get = (k: string): Float64Array | null => (p.attributes[k] === undefined ? null : glb.read(p.attributes[k]!)), pos = get('POSITION')!, nor = get('NORMAL'), uv = get('TEXCOORD_0'), tan = get('TANGENT'), n = pos.length / 3;
  if (!nor || !uv) throw new Error('normals or texture coordinates are missing');
  if (n > 65535) throw new Error(`${n} corners; 65535 at most`);
  const bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), turn = held === undefined ? NONE : b.rest[held]!, at = held === undefined ? [0, 0, 0] : b.bones[held]!.at;
  if (held === undefined) {
    const skin = glb.doc.skins?.[0], j = get('JOINTS_0'), w = get('WEIGHTS_0'); if (!skin || !j || !w) throw new Error('it hangs on no bones');
    const to = skin.joints.map((q) => { const name = glb.doc.nodes[q]!.name ?? '', i = b.named.get(name); if (i === undefined) throw new Error(`bone ${name} is not in the skeleton`); return i; });
    for (let i = 0; i < n; i++) {
      let sum = 0; for (let k = 0; k < 4; k++) sum += w[i * 4 + k]!;
      // Bytes that add up to 255, or a corner would shrink towards the ground.
      let left = 255, most = 0;
      for (let k = 0; k < 4; k++) { const v = Math.round((w[i * 4 + k]! / (sum || 1)) * 255); weight[i * 4 + k] = v; bone[i * 4 + k] = v > 0 ? to[j[i * 4 + k]!]! : 0; left -= v; if (w[i * 4 + k]! > w[i * 4 + most]!) most = k; }
      weight[i * 4 + most]! += left;
    }
  } else for (let i = 0; i < n; i++) { bone[i * 4] = held; weight[i * 4] = 255; }

  const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), tangent = new Int8Array(n * 4), smooth = new Int8Array(n * 4), index = p.indices === undefined ? Uint16Array.from({ length: n }, (_, i) => i) : Uint16Array.from(glb.read(p.indices));
  const byte = (to: Int8Array, i: number, v: readonly number[]): void => { const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1; for (let k = 0; k < 3; k++) to[i * 4 + k] = Math.round((v[k]! / l) * 127); };
  const place = new Map<string, number[]>(), key = (i: number): string => `${Math.round(pos[i * 3]! * 1e4)},${Math.round(pos[i * 3 + 1]! * 1e4)},${Math.round(pos[i * 3 + 2]! * 1e4)}`;
  for (let i = 0; i < n; i++) {
    const q = turned(turn, [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!]), m = turned(turn, [nor[i * 3]!, nor[i * 3 + 1]!, nor[i * 3 + 2]!]);
    for (let k = 0; k < 3; k++) position[i * 3 + k] = q[k]! + at[k]!;
    byte(normal, i, m);
    if (tan) { byte(tangent, i, turned(turn, [tan[i * 4]!, tan[i * 4 + 1]!, tan[i * 4 + 2]!])); tangent[i * 4 + 3] = tan[i * 4 + 3]! < 0 ? -127 : 127; }
    const s = place.get(key(i)) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) s[k]! += m[k]!; place.set(key(i), s);
  }
  // One direction for every corner of one place: the line round a body is pushed out along it, and must not tear where an edge is hard.
  for (let i = 0; i < n; i++) { const s = place.get(key(i))!; if (Math.hypot(s[0]!, s[1]!, s[2]!) > 0.05) byte(smooth, i, s); else for (let k = 0; k < 3; k++) smooth[i * 4 + k] = normal[i * 4 + k]!; }
  const uvs = new Uint16Array(n * 2); let out = 0;
  for (let i = 0; i < n * 2; i++) { const v = uv[i]!; if (v < -0.001 || v > 1.001) out++; uvs[i] = Math.round(Math.max(0, Math.min(1, v)) * 65535); }
  if (out > 0) note(`${out} texture coordinates lie outside the picture and are cut off at its edge`);
  return { position, normal, tangent, smooth, uv: uvs, bone, weight, index };
}

/** Where the joints of a file are, in the order of the skeleton; null for a joint it does not have. Turned joints would need clips of their own, so they have to be as they are in the skeleton. */
export function jointsOf(glb: Glb, b: Bones): ([number, number, number] | null)[] {
  const out: ([number, number, number] | null)[] = b.bones.map(() => null), skin = glb.doc.skins?.[0]; if (skin?.inverseBindMatrices === undefined) return out;
  const m = glb.read(skin.inverseBindMatrices);
  skin.joints.forEach((q, k) => {
    const name = glb.doc.nodes[q]!.name ?? '', i = b.named.get(name); if (i === undefined) throw new Error(`bone ${name} is not in the skeleton`);
    // The matrix takes the body to the bone: its turn, and the way there. Undone, that is where the bone is.
    const o = k * 16, t = [m[o + 12]!, m[o + 13]!, m[o + 14]!], at = [0, 1, 2].map((c) => -(m[o + c * 4]! * t[0]! + m[o + c * 4 + 1]! * t[1]! + m[o + c * 4 + 2]! * t[2]!)) as [number, number, number];
    const own = b.rest[i]!; for (const axis of [[1, 0, 0], [0, 1, 0]] as const) { const w = turned(own, axis), h = [0, 1, 2].map((r) => m[o + r]! * w[0] + m[o + 4 + r]! * w[1] + m[o + 8 + r]! * w[2]); if (Math.hypot(h[0]! - axis[0], h[1]! - axis[1], h[2]! - axis[2]) > 0.01) throw new Error(`bone ${name} is turned differently at rest than in the skeleton`); }
    out[i] = at;
  });
  return out;
}
/** The same bones, elsewhere. */
export const moved = (b: Bones, name: string, at: readonly ([number, number, number] | null)[]): Bones => ({ ...b, name, bones: b.bones.map((x, i) => ({ ...x, at: at[i] ? (at[i]!.map((v) => Number(v.toFixed(6))) as [number, number, number]) : x.at })) });
/** Metres between the joints of two, at most. */
export const farthest = (b: Bones, at: readonly ([number, number, number] | null)[]): number => Math.max(0, ...at.map((p, i) => (p ? Math.hypot(p[0] - b.bones[i]!.at[0], p[1] - b.bones[i]!.at[1], p[2] - b.bones[i]!.at[2]) : 0)));

/** The same with about `share` of its triangles. `open`: its edges may be simplified, too, which shows only from afar. */
export async function thinner(c: Corners, share: number, open: boolean): Promise<Corners> {
  await MeshoptSimplifier.ready;
  const n = c.uv.length / 2, more = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) more[i * 5 + k] = c.normal[i * 4 + k]! / 127; more[i * 5 + 3] = c.uv[i * 2]! / 65535; more[i * 5 + 4] = c.uv[i * 2 + 1]! / 65535; }
  const want = Math.max(12, Math.round((c.index.length / 3) * share)) * 3, [index] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(c.index), c.position, 3, more, 5, [0.3, 0.3, 0.3, 0.6, 0.6], null, want, open ? 0.12 : 0.03, open ? [] : ['LockBorder']);
  const now = new Int32Array(n).fill(-1), keep: number[] = []; for (const i of index) if (now[i]! < 0) { now[i] = keep.length; keep.push(i); }
  const pick = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(a: T, by: number): T => { const o = new (a.constructor as new (n: number) => T)(keep.length * by); keep.forEach((i, k) => { for (let q = 0; q < by; q++) o[k * by + q] = a[i * by + q]!; }); return o; };
  return { position: pick(c.position, 3), normal: pick(c.normal, 4), tangent: pick(c.tangent, 4), smooth: pick(c.smooth, 4), uv: pick(c.uv, 2), bone: pick(c.bone, 4), weight: pick(c.weight, 4), index: Uint16Array.from(index, (i) => now[i]!) };
}
