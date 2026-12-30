import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { STRING, type ArtSkeleton, type Corners } from '../../packages/client/src/render/models/format.ts';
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

/** The first mesh of a file, on our bones. `held`: a thing without bones, held at this one, and then its corners lie as that bone sees them. `shapes`: those of its second shapes that it is to have for good. */
export function readMesh(glb: Glb, b: Bones, held: number | undefined, note: (s: string) => void, shapes: readonly string[] = []): Corners {
  const meshes = glb.doc.meshes ?? [], p = meshes[0]?.primitives[0]; if (!p) throw new Error('no mesh');
  if (meshes.length > 1 || meshes[0]!.primitives.length > 1) note('more than one mesh or material in a file; only the first is used');
  if (p.mode !== undefined && p.mode !== 4) throw new Error('not made of triangles');
  const get = (k: string): Float64Array | null => (p.attributes[k] === undefined ? null : glb.read(p.attributes[k]!)), pos = get('POSITION')!, nor = get('NORMAL'), uv = get('TEXCOORD_0'), tan = get('TANGENT'), n = pos.length / 3;
  if (!nor || !uv) throw new Error('normals or texture coordinates are missing');
  for (const s of shapes) {
    const t = p.targets?.[meshes[0]!.extras?.targetNames?.indexOf(s) ?? -1]; if (!t) throw new Error(`there is no shape ${s}`);
    for (const [to, what] of [[pos, 'POSITION'], [nor, 'NORMAL']] as const) if (t[what] !== undefined) glb.read(t[what]).forEach((v, i) => { to[i]! += v; });
  }
  if (n > 65535) throw new Error(`${n} corners; 65535 at most`);
  const bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), turn = held === undefined ? NONE : b.rest[held]!;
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
    for (let k = 0; k < 3; k++) position[i * 3 + k] = q[k]!;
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

/**
 * A bow has a second shape, drawn. It is only its string that moves then, all of it the same way and its middle furthest: so that is a joint of its own (STRING), and
 * every corner hangs on it as far as it goes along. Null: the thing has one shape, or one that is not made like that.
 */
export function stringOf(glb: Glb, b: Bones, held: number, c: Corners, note: (s: string) => void): [number, number, number] | null {
  const t = glb.doc.meshes?.[0]?.primitives[0]?.targets?.[0]?.POSITION; if (t === undefined) return null;
  const d = glb.read(t), n = d.length / 3; let far = 0; for (let i = 0; i < n; i++) if (Math.hypot(d[i * 3]!, d[i * 3 + 1]!, d[i * 3 + 2]!) > Math.hypot(d[far * 3]!, d[far * 3 + 1]!, d[far * 3 + 2]!)) far = i;
  const pull = [d[far * 3]!, d[far * 3 + 1]!, d[far * 3 + 2]!], l2 = pull[0]! ** 2 + pull[1]! ** 2 + pull[2]! ** 2; if (l2 < 1e-6) return null; let off = 0;
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, (d[i * 3]! * pull[0]! + d[i * 3 + 1]! * pull[1]! + d[i * 3 + 2]! * pull[2]!) / l2)); off = Math.max(off, Math.hypot(d[i * 3]! - pull[0]! * k, d[i * 3 + 1]! - pull[1]! * k, d[i * 3 + 2]! - pull[2]! * k));
    const w = Math.round(k * 255); c.bone[i * 4 + 1] = w ? STRING : 0; c.weight[i * 4 + 1] = w; c.weight[i * 4] = 255 - w;
  }
  if (off > 0.01) note(`its second shape bends in more than one direction, up to ${(off * 100).toFixed(1)} cm of that are left out`);
  return turned(b.rest[held]!, pull).map((v) => Number(v.toFixed(4))) as [number, number, number];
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

/** How far beneath another layer something may lie and still count as covered by it, metres. */
const UNDER_M = 0.045;
/**
 * Without what lies under another layer of the same piece: rings under a tabard. Close up nobody sees it, and further off, where both layers have
 * become coarse, the lower one would come through the upper one in blots. Only where both hang on the same bone, so that no step uncovers it.
 */
export function peeled(c: Corners): Corners {
  const T = facesOf(c), keep = T.filter((t) => !covered(t, T));
  return keep.length === T.length ? c : only(c, keep.flatMap((t) => t.v));
}
/** Share of a region of the body that lies under this piece, 0..1. */
export function share(piece: Corners, region: Corners): number {
  const over = facesOf(piece).map((t) => ({ ...t, bone: -1 })), T = facesOf(region).map((t) => ({ ...t, bone: -1 })); let all = 0, under = 0;
  for (const t of T) { all += t.area; if (covered(t, over)) under += t.area; }
  return all > 0 ? under / all : 0;
}
type Vec = readonly [number, number, number];
interface Face { v: Vec; p: Vec; q: Vec; r: Vec; e: Vec; f: Vec; n: Vec; mid: Vec; reach: number; bone: number; area: number }
function facesOf(c: Corners): Face[] {
  const P = c.position, main = (v: number): number => { let k = 0; for (let q = 1; q < 4; q++) if (c.weight[v * 4 + q]! > c.weight[v * 4 + k]!) k = q; return c.bone[v * 4 + k]!; }, at = (v: number): Vec => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!], gap = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return Array.from({ length: c.index.length / 3 }, (_, t) => {
    const v: Vec = [c.index[t * 3]!, c.index[t * 3 + 1]!, c.index[t * 3 + 2]!], p = at(v[0]), q = at(v[1]), r = at(v[2]), e: Vec = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f: Vec = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n: Vec = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, mid: Vec = [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3];
    return { v, p, q, r, e, f, n: [n[0] / l, n[1] / l, n[2] / l], mid, reach: Math.max(gap(p, mid), gap(q, mid), gap(r, mid)), bone: main(v[0]), area: l / 2 };
  });
}
/** Seen from its middle and from near its corners there is something close above it that hangs on the same bone. */
const covered = (t: Face, by: readonly Face[]): boolean => above(t.mid, t, by) && [t.p, t.q, t.r].every((p) => above([p[0] * 0.94 + t.mid[0] * 0.06, p[1] * 0.94 + t.mid[1] * 0.06, p[2] * 0.94 + t.mid[2] * 0.06], t, by));
const above = (o: Vec, own: Face, by: readonly Face[]): boolean => by.some((t) => {
  const { n } = own; if (t === own || t.bone !== own.bone || t.n[0] * n[0] + t.n[1] * n[1] + t.n[2] * n[2] < 0.35 || Math.hypot(t.mid[0] - o[0], t.mid[1] - o[1], t.mid[2] - o[2]) > t.reach + UNDER_M) return false;
  const h: Vec = [n[1] * t.f[2] - n[2] * t.f[1], n[2] * t.f[0] - n[0] * t.f[2], n[0] * t.f[1] - n[1] * t.f[0]], a = t.e[0] * h[0] + t.e[1] * h[1] + t.e[2] * h[2]; if (Math.abs(a) < 1e-12) return false;
  const s: Vec = [o[0] - t.p[0], o[1] - t.p[1], o[2] - t.p[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a, x: Vec = [s[1] * t.e[2] - s[2] * t.e[1], s[2] * t.e[0] - s[0] * t.e[2], s[0] * t.e[1] - s[1] * t.e[0]], w = (n[0] * x[0] + n[1] * x[1] + n[2] * x[2]) / a, far = (t.f[0] * x[0] + t.f[1] * x[1] + t.f[2] * x[2]) / a;
  return u >= -0.01 && w >= -0.01 && u + w <= 1.01 && far > 0.0004 && far < UNDER_M;
});

/** The same with about `share` of its triangles. `far`: looked at from so far off that seams and small things may go, too. */
export async function thinner(c: Corners, share: number, far: boolean): Promise<Corners> {
  await MeshoptSimplifier.ready;
  const n = c.uv.length / 2, more = new Float32Array(n * 5), under = peeled(c);
  const m = under.uv.length / 2; if (m !== n) return thinner(under, Math.min(1, (share * c.index.length) / under.index.length), far);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) more[i * 5 + k] = c.normal[i * 4 + k]! / 127; more[i * 5 + 3] = c.uv[i * 2]! / 65535; more[i * 5 + 4] = c.uv[i * 2 + 1]! / 65535; }
  const want = Math.max(12, Math.round((c.index.length / 3) * share)) * 3, all = Uint32Array.from(c.index), W = far ? [0.1, 0.1, 0.1, 0.5, 0.5] : [0.25, 0.25, 0.25, 1, 1];
  // In metres, so that a buckle does not lose more than a coat.
  return only(c, MeshoptSimplifier.simplifyWithAttributes(all, c.position, 3, more, 5, W, null, want, far ? 0.03 : 0.007, far ? ['ErrorAbsolute', 'Prune'] : ['ErrorAbsolute', 'LockBorder'])[0]);
}
/** These triangles, and of the corners only those they need. */
function only(c: Corners, index: ArrayLike<number>): Corners {
  const now = new Map<number, number>(), keep: number[] = []; for (let i = 0; i < index.length; i++) if (!now.has(index[i]!)) { now.set(index[i]!, keep.length); keep.push(index[i]!); }
  const pick = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(a: T, by: number): T => { const o = new (a.constructor as new (n: number) => T)(keep.length * by); keep.forEach((i, k) => { for (let q = 0; q < by; q++) o[k * by + q] = a[i * by + q]!; }); return o; };
  return { position: pick(c.position, 3), normal: pick(c.normal, 4), tangent: pick(c.tangent, 4), smooth: pick(c.smooth, 4), uv: pick(c.uv, 2), bone: pick(c.bone, 4), weight: pick(c.weight, 4), index: Uint16Array.from(index, (i) => now.get(i)!) };
}
