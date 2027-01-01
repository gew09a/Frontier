import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { MOOR_AT, MOOR_HERDS, moorHouses, moorStones, moorYards, SITTERS } from '@frontier/shared/frontline';
import { structureFeed } from '../../env/continent/feed.ts';
import type { Marvel } from '../../env/continent/marvels.ts';
import { propGeometry, type Prop } from '../../env/kit/prop.ts';
import { overhead } from '../../camera.ts';
import { toonStructureMaterial } from '../../materials/index.ts';
import { createLarge } from './large.ts';
import { chainLink, greatBanner, moorhouse, rowStone } from './moorKit.ts';
import { stoneMaterial } from './stone.ts';
import { createRunning } from './wildHerd.ts';

const BLOCKS: Readonly<Record<string, string>> = {
  watcher: new URL('./blocks/watcher.bin', import.meta.url).href, reacher: new URL('./blocks/reacher.bin', import.meta.url).href, bowed: new URL('./blocks/bowed.bin', import.meta.url).href, sunken: new URL('./blocks/sunken.bin', import.meta.url).href,
  leaner: new URL('./blocks/leaner.bin', import.meta.url).href, headless: new URL('./blocks/headless.bin', import.meta.url).href, listener: new URL('./blocks/listener.bin', import.meta.url).href,
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3();
/** Many of one thing. */
export function manyOf(prop: Prop, at: readonly { x: number; y: number; z: number; yaw: number; pitch?: number; roll?: number; s: number }[], name: string): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(propGeometry(prop), toonStructureMaterial(), at.length); m.name = name; m.castShadow = m.receiveShadow = true;
  at.forEach((q, i) => { m.setMatrixAt(i, M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.pitch ?? 0, q.yaw, q.roll ?? 0, 'YXZ')), K.setScalar(q.s))); }); m.computeBoundingSphere(); return m;
}
/** Chains from the neck of the first giant down to the ground, a little slack: metres in his own axes. */
const CHAINS: readonly (readonly [readonly [number, number, number], readonly [number, number, number], number])[] = [[[15, 52, 12], [58, 0.5, 74], 9], [[-15, 52, 12], [-58, 0.5, 74], 9], [[24, 47, -10], [78, 0.5, -34], 7], [[-24, 47, -10], [-80, 0.5, -30], 7]];
function chains(): THREE.InstancedMesh {
  const g = SITTERS.find((s) => s.id === 'watcher')!, c = Math.cos(g.yaw), s = Math.sin(g.yaw), all: Parameters<typeof manyOf>[1][number][] = [], LINK = 4.1;
  for (const [a, b, slack] of CHAINS) {
    const world = (q: readonly [number, number, number]): THREE.Vector3 => new THREE.Vector3(g.x + q[0] * c + q[2] * s, g.y + q[1], g.z - q[0] * s + q[2] * c), A = world(a), B = world(b); B.y = contHeight(B.x, B.z) + 0.6; const n = Math.round(A.distanceTo(B) * 1.02 / LINK), at = (t: number): THREE.Vector3 => { const p = A.clone().lerp(B, t); p.y -= slack * 4 * t * (1 - t); return p; };
    for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), d = q.clone().sub(p), m = p.add(q).multiplyScalar(0.5); m.y = Math.max(m.y, contHeight(m.x, m.z) + 0.4); all.push({ x: m.x, y: m.y, z: m.z, yaw: Math.atan2(d.x, d.z), pitch: -Math.asin(d.y / d.length()), roll: i % 2 ? Math.PI / 2 : 0.15, s: 1 }); }
  }
  return manyOf(chainLink(), all, 'chains of the first giant');
}
/** The Western Moors. */
export function scene(): Marvel {
  const object = new THREE.Group(); object.name = 'near moors'; const stone = stoneMaterial({ key: 'sitter', dark: '#77737a', pale: '#c9c1b4', rust: '#a06c46', moss: ['#454d2a', '#757a42'], bloom: '#84506f', bloomed: 0.9 }), all = SITTERS.map((s) => createLarge(s, BLOCKS[s.id]!, stone)), own: THREE.InstancedMesh[] = [];
  for (const a of all) object.add(a.object);
  const low = (x: number, z: number, r: number): number => Math.min(contHeight(x, z), contHeight(x + r, z), contHeight(x - r, z), contHeight(x, z + r), contHeight(x, z - r)), houses = moorHouses(), stones = moorStones();
  for (let v = 0; v < 4; v++) own.push(manyOf(moorhouse(v), houses.filter((h) => h.look === v).map((h) => ({ ...h, y: low(h.x, h.z, 5) + 0.15 })), `houses of the moor ${v}`));
  // In handfuls that lie together, so that what is behind one is not drawn.
  const heaps = new Map<string, { x: number; y: number; z: number; yaw: number; roll: number; pitch: number; s: number }[]>(); for (const q of stones) { const v = q.seed % 4, k = `${v}:${Math.floor(q.x / 600)}:${Math.floor(q.z / 600)}`, l = heaps.get(k) ?? []; heaps.set(k, l); l.push({ ...q, y: low(q.x, q.z, 1), roll: ((q.seed >> 3) % 100 / 100 - 0.5) * 0.28, pitch: ((q.seed >> 7) % 100 / 100 - 0.5) * 0.2 }); }
  for (const [k, l] of heaps) own.push(manyOf(rowStone(Number(k[0])), l, `row of stones ${k}`));
  const g = SITTERS[0]!, iron = chains(), red = new THREE.Mesh(propGeometry(greatBanner()), toonStructureMaterial()); own.push(iron); red.name = 'the great banner'; red.position.set(g.x + Math.sin(g.yaw) * 21.5, g.y + 47, g.z + Math.cos(g.yaw) * 21.5); red.rotation.y = g.yaw; red.castShadow = red.receiveShadow = true;
  const yards = moorYards().map((y) => ({ ...y, grade: 0.35 })); structureFeed.add({ id: 'near moors', structures: () => [], yards: () => yards }); structureFeed.trodden++;
  const horses = createRunning(MOOR_HERDS, MOOR_AT); object.add(...own, red, horses.object);
  return { id: 'near-moors', object, update(dt, x, z) { let m = 1e9; for (const s of SITTERS) m = Math.min(m, Math.hypot(s.x - x, s.z - z)); if (m < 2000) overhead.great = Math.min(1, Math.max(0, (260 - m) / 110)); horses.update(dt, x, z); }, dispose() { overhead.great = 0; structureFeed.remove('near moors'); for (const a of all) a.dispose(); for (const m of own) { m.geometry.dispose(); m.dispose(); } red.geometry.dispose(); horses.dispose(); stone.dispose(); } };
}
