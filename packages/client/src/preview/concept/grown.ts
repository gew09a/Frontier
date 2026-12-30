import * as THREE from 'three';
import { giants } from '@frontier/shared';
import { finish } from '../../steps.ts';
import { boughSkin, FOLIAGE, leafSteps, roofOf } from '../../render/env/giants/crown.ts';
import { barkMaterial, giantUniforms, leafMaterial } from '../../render/env/giants/material.ts';
import { createSkin } from '../../render/env/giants/skin.ts';
import { GRADES, trunkSteps } from '../../render/env/giants/trunk.ts';
import { dice, fuse, grove, limb, many, mix, paint, soft, solid, smooth, type P3, type Plant, type Stand, type Tint } from './kit.ts';

/** Our giants, as many as one likes and wherever one likes, and what elves have built on them. */
export interface Tree { x: number; z: number; thick?: number; high?: number; season?: giants.Season; lean?: readonly [number, number]; /** As from her foot, from the road, from the next valley. */ grade?: 'near' | 'lean' | 'far'; /** Leaves in other colours: in the shade, in the light, in the sun. */ dye?: readonly [string, string, string]; /** Share of the crown that lets the sun through, 0..1. */ airy?: number; id?: string; leaves?: boolean; /** Over the colour of her bark. */ bark?: Tint; /** Shoots that hang out of her. */ hanging?: boolean }
export interface Grown { readonly form: giants.Form; readonly object: THREE.Group; /** How far out her bark is, by direction and height over the stage. */ out(a: number, y: number): number; at(a: number, y: number, beside?: number): P3; readonly tree: Required<Pick<Tree, 'x' | 'z' | 'thick' | 'high'>> }
let shadeStuff: THREE.MeshDepthMaterial | null = null;
/** The shadow of a crown: full of holes as large as a room, or nothing would ever stand in the sun under it. */
const leafShade = (): THREE.MeshDepthMaterial => { if (shadeStuff) return shadeStuff; const m = new THREE.MeshDepthMaterial(); m.side = THREE.DoubleSide; m.onBeforeCompile = (s) => { s.uniforms.uLeaves = giantUniforms.uLeaves; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aLeaf;\nvarying vec4 vLeaf;\nvarying vec3 vSpot;\nvoid main() {\nvLeaf = aLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = transformed;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vLeaf; varying vec3 vSpot; uniform sampler2D uLeaves;
float h3( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
void main() {
if ( texture2D( uLeaves, vLeaf.xy ).g < 0.5 || n3( vSpot / 17.0 ) < 0.54 ) discard;`); }; m.customProgramCacheKey = () => 'concept-leaf-shade'; return (shadeStuff = m); };

export function giant(t: Tree, ground: (x: number, z: number) => number): Grown {
  const g: giants.Giant = { id: t.id ?? `stage-${Math.round(t.x)}-${Math.round(t.z)}`, name: '', x: t.x, z: t.z, thick: t.thick ?? 56, high: t.high ?? 330, season: t.season ?? 'green', lean: t.lean ?? [0, 0] }, grade = t.grade ?? 'lean', form = giants.formOf(g, ground), object = new THREE.Group(), skin = createSkin(), roof = roofOf(form, [], 0);
  finish(trunkSteps(form, skin, GRADES[grade], ground, () => 0)); for (const b of roof.boughs) boughSkin(b.list, skin, grade === 'near' ? 6 : 3, b.of.giant.season);
  const wood = new THREE.Mesh(finish(skin.build()), barkMaterial()); { const q = wood.geometry.getAttribute('color') as THREE.BufferAttribute, k = new THREE.Color(t.bark ?? '#fff0d2').multiplyScalar(1.22); for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * k.r, q.getY(i) * k.g, q.getZ(i) * k.b); } wood.castShadow = wood.receiveShadow = true; object.add(wood);
  if (roof.heaps.length && t.leaves !== false) { const geo = finish(leafSteps(form, roof.heaps, [], { ...FOLIAGE[grade], hanging: t.hanging ?? false })); if (t.dye) dye(geo, t.dye); const m = new THREE.Mesh(geo, leafMaterial()); m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = leafShade(); object.add(m); }
  object.traverse((o) => { o.frustumCulled = false; });
  const out = (a: number, y: number): number => giants.barkOut(form, a, y);
  return { form, object, out, at: (a, y, beside = 0) => { const o = out(a, y) + beside; return [g.x + Math.sin(a) * o, y, g.z + Math.cos(a) * o]; }, tree: g };
}
/** Other colours for a crown: what was dark stays dark. */
function dye(g: THREE.BufferGeometry, [a, b, c]: readonly [string, string, string]): void { const q = g.getAttribute('color') as THREE.BufferAttribute, A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(c), k = new THREE.Color(), lum: number[] = []; for (let i = 0; i < q.count; i++) lum.push(q.getX(i) * 0.3 + q.getY(i) * 0.56 + q.getZ(i) * 0.14); const s = [...lum].sort((x, y) => x - y), lo = s[Math.floor(s.length * 0.05)]!, hi = s[Math.floor(s.length * 0.97)]!; for (let i = 0; i < q.count; i++) { const v = Math.min(1.1, Math.max(0, (lum[i]! - lo) / (hi - lo))); if (v < 0.45) k.copy(A).lerp(B, v / 0.45); else k.copy(B).lerp(C, (v - 0.45) / 0.55); k.multiplyScalar(0.8 + 0.3 * v); q.setXYZ(i, k.r, k.g, k.b); } q.needsUpdate = true; }

// ── What elves build ──
/** Round things on a lathe: [out, up] from the top or the foot. `ribs`: folds round it, how many and how deep, as a share. */
export function turned(profile: readonly (readonly [number, number])[], o: { sides?: number; ribs?: readonly [number, number]; twist?: number; per?: number } = {}): THREE.BufferGeometry {
  const line = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))), N = (profile.length - 1) * (o.per ?? 4), S = o.sides ?? 24, at: number[] = [], idx: number[] = []; for (let j = 0; j <= N; j++) { const p = line.getPoint(j / N); for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2, w = a + (o.twist ?? 0) * (j / N), r = Math.max(0.01, p.x) * (1 + (o.ribs ? o.ribs[1] * Math.cos(o.ribs[0] * a) : 0)); at.push(Math.sin(w) * r, p.y, Math.cos(w) * r); } }
  const up = profile[profile.length - 1]![1] > profile[0]![1]; for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; if (up) idx.push(a, b, a + S, b, b + S, a + S); else idx.push(a, a + S, b, b, a + S, b + S); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export interface Style { wall: Tint; wall2: Tint; frame: Tint; roof: Tint; roof2: Tint; tip: Tint; pane: Tint }
export const ELVEN: Style = { wall: '#e6d8b8', wall2: '#c9b68e', frame: '#7a5636', roof: '#2f8f7c', roof2: '#1f6a6a', tip: '#e2b04a', pane: '#ffc05a' };
const roofed = (p: readonly (readonly [number, number])[], n: number, deep: number, s: Style, seed: number): THREE.Mesh => solid(turned(p, { sides: n * 5, ribs: [n, deep], per: 5 }), (q, m, out) => { const k = 0.5 + 0.5 * Math.cos(n * Math.atan2(q.x, q.z)); out.set(s.roof2).lerp(new THREE.Color(s.roof), 0.25 + 0.75 * k).multiplyScalar(0.86 + 0.16 * soft(q.x * 0.9 + seed, q.y * 1.7, q.z * 0.9) + 0.12 * Math.max(0, m.y)); }, { surf: 'slate', both: true });
/** An arched pane and its frame, standing in a round wall. */
function pane(r: number, a: number, y: number, w: number, h: number, s: Style, door = false): THREE.Mesh[] {
  const shape = (k: number, out: number): THREE.BufferGeometry => { const p: number[] = [], N = 8, pts: [number, number][] = [[-w * k, 0], [w * k, 0]]; for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI, c = Math.cos(t), d = Math.sin(t); pts.push([w * k * c, h * 0.62 + d ** 0.8 * h * 0.46 * k]); } for (let i = 1; i < pts.length - 1; i++) for (const [u, v] of [pts[0]!, pts[i]!, pts[i + 1]!]) { const b = a + u / (r + out); p.push(Math.sin(b) * (r + out), y + v, Math.cos(b) * (r + out)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; };
  return [solid(shape(1.28, 0.06), paint(s.frame), { both: true, surf: 'timber' }), solid(shape(1, 0.12), paint(door ? '#5a3a22' : s.pane), { both: true, glow: door ? 0 : 0.95 })];
}
/** A round house under a roof like a bell flower. About 9 m broad and 11 high at `s` 1. */
export function bell(seed: number, s: Style = ELVEN, floors = 1): THREE.Mesh {
  const parts: THREE.Mesh[] = [], r0 = 3.1, H = 3.1; let y = 0, r = r0;
  parts.push(solid(turned([[r0 + 1.1, -0.9], [r0 + 1.25, 0], [r0 + 1.05, 0.16], [0.1, 0.2]], { sides: 24, per: 2 }), paint(s.frame, '#8d6a44', { size: 2 }), { surf: 'timber' }));
  for (let f = 0; f < floors; f++) {
    parts.push(solid(turned([[r, y], [r * 0.97, y + H * 0.5], [r * 1.04, y + H]], { sides: 32, per: 3 }), paint(s.wall, s.wall2, { size: 3 }), { surf: 'plaster' }));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; parts.push(solid(limb([[Math.sin(a) * (r + 0.55), y - 0.1, Math.cos(a) * (r + 0.55)], [Math.sin(a) * (r + 0.16), y + H * 0.45, Math.cos(a) * (r + 0.16)], [Math.sin(a) * (r + 0.95), y + H * 1.08, Math.cos(a) * (r + 0.95)]], [0.2, 0.13, 0.17], 6, 4), paint(s.frame, '#96734c', { size: 1.5 }), { surf: 'timber' })); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (f === 0 && i === 0) parts.push(...pane(r, a, 0.15, 0.72, 2.5, s, true)); else parts.push(...pane(r, a, y + 0.75, 0.52, 1.9, s)); }
    if (f < floors - 1) { parts.push(roofed([[r * 1.62, y + H * 0.86], [r * 1.5, y + H * 1.0], [r * 1.12, y + H * 1.22], [r * 0.82, y + H * 1.42]], 8, 0.05, s, seed + f)); y += H * 1.36; r *= 0.78; }
  }
  const t = y + H; parts.push(roofed([[r * 1.72, t - 0.55], [r * 1.60, t - 0.18], [r * 1.2, t + 0.75], [r * 0.80, t + 2.1], [r * 0.46, t + 3.9], [r * 0.2, t + 6.1], [0.06, t + 8.6]], 8, 0.055, s, seed));
  parts.push(solid(new THREE.SphereGeometry(0.26, 8, 6).translate(0, t + 8.7, 0), paint(s.tip), { glow: 0.7 })); return fuse(parts);
}
/** An open hall on columns with a lamp in it. 13 m broad. */
export function pavilion(seed: number, s: Style = ELVEN): THREE.Mesh {
  const parts: THREE.Mesh[] = [solid(turned([[6.2, -0.7], [6.4, 0], [6.1, 0.18], [0.1, 0.22]], { sides: 32, per: 2 }), paint(s.wall2, s.frame, { size: 4 }), { surf: 'timber' })], T = 4.6;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; parts.push(solid(limb([[Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4], [Math.sin(a) * 5.0, T * 0.55, Math.cos(a) * 5.0], [Math.sin(a) * 5.9, T + 0.3, Math.cos(a) * 5.9]], [0.26, 0.16, 0.24], 7, 5), paint(s.wall, s.wall2, { size: 2 }), { surf: 'timber' })); }
  parts.push(roofed([[7.8, T - 0.5], [7.3, T], [5.0, T + 1.2], [2.9, T + 3.2], [1.3, T + 6.2], [0.08, T + 10]], 9, 0.06, s, seed)); parts.push(solid(new THREE.SphereGeometry(0.6, 10, 8).translate(0, T - 0.9, 0), paint(s.pane), { glow: 1 }), solid(new THREE.SphereGeometry(0.32, 8, 6).translate(0, T + 10.1, 0), paint(s.tip), { glow: 0.7 })); return fuse(parts);
}
/** A lamp on a stalk that bends over: 3.4 m. */
export function stalkLamp(s: Style = ELVEN): THREE.Mesh { return fuse([solid(limb([[0, -0.3, 0], [0.04, 1.5, 0], [0.22, 2.9, 0], [0.75, 3.35, 0], [1.05, 3.0, 0]], [0.09, 0.065, 0.055, 0.045, 0.03], 5, 4), paint(s.frame)), solid(new THREE.SphereGeometry(0.27, 8, 6).scale(1, 1.35, 1).translate(1.05, 2.6, 0), paint(s.pane), { glow: 1 }), solid(new THREE.ConeGeometry(0.3, 0.3, 7).translate(1.05, 3.02, 0), paint(s.tip))]); }

/** A way of planks and roots along a line: what a cart goes on. `up`: over the line. It is `wide` from edge to edge, and round below like a root. */
export function wayAlong(line: readonly P3[], wide: number, o: { deep?: number; rail?: boolean; top?: Tint; side?: Tint; moss?: Tint; seed?: number } = {}): { mesh: THREE.Mesh; rails: THREE.Mesh; edge(t: number, side: number): P3; at(t: number): { p: P3; yaw: number }; length: number } {
  const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), L = c.getLength(), N = Math.max(8, Math.round(L / 2.2)), at: number[] = [], idx: number[] = [], P = new THREE.Vector3(), T = new THREE.Vector3(), half = wide / 2, deep = o.deep ?? wide * 0.42, seed = o.seed ?? 1;
  const cross: [number, number][] = [[-1.0, 0.10], [-0.94, 0.24], [-0.84, 0.02], [-0.4, -0.03], [0, 0.02], [0.4, -0.03], [0.84, 0.02], [0.94, 0.24], [1.0, 0.10]]; for (let i = 1; i < 10; i++) { const w = (i / 10) * Math.PI; cross.push([Math.cos(w) * 1.02, -(Math.sin(w) ** 0.8) * deep - 0.15]); } const M = cross.length;
  const frame = (t: number): { p: THREE.Vector3; sx: number; sz: number } => { c.getPointAt(t, P); c.getTangentAt(t, T); const l = Math.hypot(T.x, T.z) || 1; return { p: P.clone(), sx: T.z / l, sz: -T.x / l }; };
  for (let j = 0; j <= N; j++) { const { p, sx, sz } = frame(j / N), s = (j / N) * L; cross.forEach(([u, v], k) => { const r = k > 8 ? 1 + 0.12 * Math.sin(s * 0.5 + k * 1.3 + seed) + 0.10 * soft(s * 0.3, k * 0.7, seed) : 1; at.push(p.x + sx * u * half * r, p.y + (k > 8 ? v * r : v), p.z + sz * u * half * r); }); }
  for (let j = 0; j < N; j++) for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + ((k + 1) % M); idx.push(a, a + M, b, b, a + M, b + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); const top = new THREE.Color(o.top ?? '#c4a878'), side = new THREE.Color(o.side ?? '#a8845f'), moss = new THREE.Color(o.moss ?? '#86ad48');
  const mesh = solid(g, (p, n, out) => { const w = 0.5 + 0.5 * soft(p.x * 0.4, p.y * 0.9, p.z * 0.4); if (n.y > 0.6) out.copy(top).multiplyScalar(0.82 + 0.25 * w); else out.copy(side).lerp(moss, smooth(-0.5, 0.3, n.y + 0.5 * soft(p.x * 0.2, p.y * 0.2, p.z * 0.2)) * 0.75).multiplyScalar(0.72 + 0.35 * w + 0.2 * n.y); }, { surf: 'timber', both: true });
  const edge = (t: number, k: number): P3 => { const { p, sx, sz } = frame(t); return [p.x + sx * k * half, p.y, p.z + sz * k * half]; }, rails: THREE.Mesh[] = [];
  if (o.rail !== false) for (const k of [-0.95, 0.95]) { const n = Math.max(4, Math.round(L / 5)), pts = Array.from({ length: n + 1 }, (_, i): P3 => { const q = edge(i / n, k); return [q[0], q[1] + 1.12 - 0.12 * (i % 2), q[2]]; }); rails.push(solid(limb(pts, [0.09], 5, 3), paint('#a98352', '#c7a673', { size: 2 }), { surf: 'timber' })); for (let i = 0; i <= n; i += 1) { const q = edge(i / n, k); rails.push(solid(limb([[q[0], q[1] - 0.2, q[2]], [q[0], q[1] + 1.25, q[2]]], [0.10, 0.07], 5, 1), paint('#8a6640'))); } }
  return { mesh, rails: rails.length ? fuse(rails) : new THREE.Mesh(), edge, at: (t) => { const { p } = frame(t); c.getTangentAt(t, T); return { p: [p.x, p.y, p.z], yaw: Math.atan2(T.x, T.z) }; }, length: L };
}
/** The line of a road that winds round a giant, from one height and direction to others. Turns count in circles. */
export function winding(g: Grown, a0: number, turns: number, y0: number, y1: number, beside = 4.6): P3[] { const n = Math.ceil(Math.abs(turns) * 26), raw = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + turns * Math.PI * 2 * t, y = mix(y0, y1, t); return { a, y, o: Math.max(g.out(a, y - 3), g.out(a, y), g.out(a - 0.1, y), g.out(a + 0.1, y)) }; }); return raw.map((q, i) => { let o = 0, w = 0; for (let k = -3; k <= 3; k++) { const p = raw[Math.min(n, Math.max(0, i + k))]!, m = 4 - Math.abs(k); o += p.o * m; w += m; } const out = Math.max(o / w, q.o - 1.5) + beside; return [g.tree.x + Math.sin(q.a) * out, q.y, g.tree.z + Math.cos(q.a) * out]; }); }

/** A terrace on her bark, grown like a bracket: flat above, a root below that runs back into her. `r` half as broad as it is. */
export function terrace(g: Grown, a: number, y: number, r: number, seed = 1, o: { reach?: number } = {}): { mesh: THREE.Mesh; middle: P3; r: number; rim(b: number, k?: number): P3 } {
  const out = g.out(a, y) + r * (o.reach ?? 0.62), cx = g.tree.x + Math.sin(a) * out, cz = g.tree.z + Math.cos(a) * out, S = 56, at: number[] = [], idx: number[] = [], rows: [number, number][] = [[0, 0], [0.5, 0], [0.9, 0], [0.985, 0.35], [1.02, 0.25], [1.0, -0.9], [0.86, -2.2], [0.62, -5.2], [0.42, -9], [0.24, -r * 0.95 - 4], [0.05, -r * 1.35 - 6]];
  rows.forEach(([k, d], j) => { const back = j > 5 ? smooth(5, 10, j) * (out - g.out(a, y - 8) + 3) : 0; for (let i = 0; i < S; i++) { const b = (i / S) * Math.PI * 2, w = 1 + 0.05 * Math.sin(b * 3 + seed) + 0.035 * Math.sin(b * 7 + seed * 2) + (j > 4 ? 0.09 * Math.sin(b * 11 + j) : 0); at.push(cx + Math.sin(b) * r * k * w - Math.sin(a) * back, y + d + (j > 4 ? 0.5 * soft(b * 3, j, seed) : 0), cz + Math.cos(b) * r * k * w - Math.cos(a) * back); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < S; i++) { const p = j * S + i, q = j * S + (i + 1) % S; idx.push(p, p + S, q, q, p + S, q + S); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(idx);
  const mesh = solid(geo, (p, n, c) => { const f = soft(p.x * 0.16, p.y * 0.2, p.z * 0.16), e = soft(p.x * 0.6, p.y * 0.6, p.z * 0.6); if (n.y > 0.5) c.set('#b79a6c').lerp(new THREE.Color('#7da347'), smooth(-0.1, 0.35, f)).multiplyScalar(0.92 + 0.14 * e); else c.set('#8b6f55').lerp(new THREE.Color('#5d7f38'), smooth(-0.1, 0.5, f + n.y * 0.3)).multiplyScalar(0.62 + 0.3 * smooth(-1, 0.3, n.y) + 0.2 * e); }, { surf: 'bark', coarse: 2, both: true });
  // Roots of hers hold it: from the rim down and back into the bark, and some that only hang.
  const d = dice(seed * 13 + 5), braces: THREE.Mesh[] = []; for (let i = 0; i < 7; i++) { const b = a + mix(-1.7, 1.7, i / 6) + (d() - 0.5) * 0.2, k = 0.70 + 0.14 * d(), low = y - r * (0.55 + 1.5 * d() ** 1.3) - 3, foot = g.at(a + mix(-0.5, 0.5, i / 6) * (r / 13), low, 0.1), p: P3 = [cx + Math.sin(b) * r * (k - 0.22), y + 0.1, cz + Math.cos(b) * r * (k - 0.22)], m: P3 = [mix(p[0], foot[0], 0.42) + Math.sin(b) * r * 0.10, mix(p[1], foot[1], 0.36), mix(p[2], foot[2], 0.42) + Math.cos(b) * r * 0.10]; braces.push(solid(limb([p, m, foot], [0.12, 0.8 + 0.4 * d(), 0.6 + 0.3 * d(), 0.4, 0.2, 0.05], 7, 9), paint('#c2a27c', '#927354', { size: 3, up: '#8db354', from: 0.2, dark: 0.12 }), { surf: 'bark', bump: [0.25, 2.2], seed: i })); }
  for (let i = 0; i < r * 1.1; i++) { const b = a + mix(-2.2, 2.2, d()), k = 0.92 + 0.07 * d(), long = 3 + 9 * d() ** 2; braces.push(solid(limb([[cx + Math.sin(b) * r * k, y - 0.3, cz + Math.cos(b) * r * k], [cx + Math.sin(b) * r * k + 0.4, y - long * 0.6, cz + Math.cos(b) * r * k], [cx + Math.sin(b) * r * k, y - long, cz + Math.cos(b) * r * k]], [0.16, 0.10, 0.03], 4, 4), paint('#6f8f42', '#8aa850', { size: 2 }))); }
  const held = fuse([mesh, ...braces]);
  return { mesh: held, middle: [cx, y, cz], r, rim: (b, k = 0.9) => [cx + Math.sin(b) * r * k, y + 0.05, cz + Math.cos(b) * r * k] };
}
/** From one place to another, bowed up like a branch, with ropes of leaves under it. */
export function bridgeLine(p: P3, q: P3, bow: number, n = 8): P3[] { return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [mix(p[0], q[0], t), mix(p[1], q[1], t) + bow * 4 * t * (1 - t), mix(p[2], q[2], t)]; }); }
/** Bands of cloth that hang down, `long` metres, a little blown. */
export function silk(p: P3, yaw: number, wide: number, long: number, c: Tint, c2: Tint, seed = 1): THREE.Mesh { const N = 14, at: number[] = [], idx: number[] = []; for (let j = 0; j <= N; j++) { const t = j / N, w = wide * (1 - 0.25 * t) * (j === N ? 0.1 : 1), sway = Math.sin(t * 5 + seed) * long * 0.035 * t, out = Math.sin(t * 3.4 + seed * 2) * long * 0.05 * t; for (const k of [-0.5, 0, 0.5]) at.push(p[0] + Math.cos(yaw) * (w * k + sway) + Math.sin(yaw) * (out + (k === 0 ? 0.12 * wide : 0)), p[1] - t * long, p[2] - Math.sin(yaw) * (w * k + sway) + Math.cos(yaw) * (out + (k === 0 ? 0.12 * wide : 0))); } for (let j = 0; j < N; j++) for (let k = 0; k < 2; k++) { const a = j * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); const A = new THREE.Color(c), B = new THREE.Color(c2); return solid(g, (q, _n, out) => { const t = (p[1] - q.y) / long; out.copy(A).lerp(B, t > 0.86 || (t > 0.1 && t < 0.16) ? 1 : 0.12 * t); }, { surf: 'cloth', both: true }); }

/** Ground of our own round the middle of the stage: fine where the lens is, coarse far off. */
export function terrain(high: (x: number, z: number) => number, painter: (p: THREE.Vector3, n: THREE.Vector3, out: THREE.Color) => void, o: { from?: number; to: number; x?: number; z?: number; surf?: Parameters<typeof solid>[2] extends infer S ? S extends { surf?: infer U } ? U : never : never; coarse?: number; rings?: number; sides?: number }): THREE.Mesh {
  const R = o.rings ?? 210, A = o.sides ?? 320, from = o.from ?? 1.5, at: number[] = [], idx: number[] = [], cx = o.x ?? 0, cz = o.z ?? 0; at.push(cx, high(cx, cz), cz); for (let j = 0; j < R; j++) { const r = from * (o.to / from) ** (j / (R - 1)); for (let i = 0; i < A; i++) { const a = (i / A) * Math.PI * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; at.push(x, high(x, z), z); } }
  for (let i = 0; i < A; i++) idx.push(0, 1 + i, 1 + ((i + 1) % A)); for (let j = 0; j < R - 1; j++) for (let i = 0; i < A; i++) { const a = 1 + j * A + i, b = 1 + j * A + ((i + 1) % A); idx.push(a, a + A, b, b, a + A, b + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); const m = solid(g, painter, { surf: o.surf ?? 'turf', coarse: o.coarse ?? 1.6 }); m.frustumCulled = false; return m;
}
/** So many places by chance in a ring sector, those `ok` says yes to; more of them near the lens if `near` is above 1. */
export function strew(n: number, seed: number, o: { r0: number; r1: number; a0?: number; a1?: number; near?: number; x?: number; z?: number }, ok: (x: number, z: number, r: number) => boolean): { x: number; z: number; k: number }[] { const r = dice(seed), out: { x: number; z: number; k: number }[] = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const d = o.r0 + (o.r1 - o.r0) * r() ** (o.near ?? 0.6), a = mix(o.a0 ?? -Math.PI, o.a1 ?? Math.PI, r()), x = (o.x ?? 0) + Math.sin(a) * d, z = (o.z ?? 0) + Math.cos(a) * d, k = r(); if (ok(x, z, d)) out.push({ x, z, k }); } return out; }
export { dice, fuse, grove, many, type Plant, type Stand };
