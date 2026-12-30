import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { beams, birds, falling, halos, mist, water, type Beam, type Shine } from '../effects.ts';
import { bell, bridgeLine, ELVEN, giant, pavilion, silk, stalkLamp, strew, terrace, terrain, wayAlong, winding, type Grown, type Style } from '../grown.ts';
import { owl as owl_ } from '../beasts.ts';
import { at, dice, fbm, grove, limb, many, mix, paint, smooth, soft, solid, sunAt, tufts, type P3, type Plant, type Stand } from '../kit.ts';

/**
 * Giant Forest: trees 56 m thick and 330 m high, one beside the other, bright and full of life, and what elves have built round them: roads that wind up the trunks, terraces, bridges, lamps.
 * The stage lies on the open sea, so nothing of the big land is in the way: ground, brook and wood are its own. Heights are metres over the sea; the ground lies at about 12.
 */
const T = 0.395, YAW = 141, RAD = Math.PI / 180;
const RED = ['#8e2a1c', '#e0553a', '#ffb070'] as const, VIOLET = ['#6c48b4', '#b98cf0', '#fbd8ff'] as const, GOLD = ['#9a5f14', '#eaa92c', '#ffe07a'] as const, ROSE = ['#a2456e', '#f08db4', '#ffe0ea'] as const;
const GREENS = ['#cfe39a', '#b9dc8a', '#e2e8a0', '#a8d08c', '#d8dc8a'];
const VIOLETS: Style = { ...ELVEN, roof: '#8a5cc0', roof2: '#563a92', wall: '#efe4d0' }, COPPER: Style = { ...ELVEN, roof: '#d07a3a', roof2: '#8a4426' };

type Unit = NonNullable<Concept['units']>[number];
/** Somebody on a way: `t` along it, `k` to the side, and whether he goes on or comes back. */
const walks = (r: ReturnType<typeof wayAlong>, unit: string, t: number, k: number, o: Partial<Unit> & { back?: boolean } = {}): Unit => { const p = r.edge(t, k), { yaw } = r.at(t), { back, ...rest } = o; return { unit, x: p[0], y: p[1] + 0.02, z: p[2], aloft: true, yaw: (yaw * 180) / Math.PI + (back ? 180 : 0), anim: 'walk', time: t * 7, ...rest }; };
interface Spec { leaves?: boolean; x: number; z: number; grade: 'near' | 'lean' | 'far'; thick?: number; high?: number; dye?: readonly [string, string, string]; season?: 'green' | 'new' | 'gold' | 'copper' | 'silver' | 'violet' }
/** The brook: where it runs, by how far ahead one is. */
const brook = (z: number): number => -34 + 46 * Math.sin(z / 118 + 0.5) + 16 * Math.sin(z / 47);
const trees = (l: readonly Spec[]) => {
  const feet = (x: number, z: number): number => { let u = 0; for (const t of l) { const d = Math.hypot(x - t.x, z - t.z); u = Math.max(u, 1 - smooth(20, 95, d)); } return u; };
  return (x: number, z: number): number => { const far = smooth(500, 1500, Math.hypot(x, z)), b = Math.abs(x - brook(z)), bed = 1 - smooth(5, 34, b + 5 * soft(x / 14, 1, z / 14)); return 13 + 11 * fbm(x / 190, 3, z / 190, 4) + 7 * feet(x, z) + far * 26 * (0.5 + fbm(x / 420, 8, z / 420)) - bed * (7 + 5 * smooth(0.2, 1, bed)); };
};
const floor = (high: (x: number, z: number) => number, to: number): THREE.Mesh => { const A = new THREE.Color('#5f9034'), B = new THREE.Color('#a9c64c'), C = new THREE.Color('#3f6f34'), M = new THREE.Color('#c7b27a'), F = new THREE.Color('#a98ad8'); return terrain(high, (p, n, c) => { const f = fbm(p.x / 60, 2, p.z / 60), e = soft(p.x / 9, 5, p.z / 9), w = Math.abs(p.x - brook(p.z)); c.copy(C).lerp(A, smooth(-0.4, 0.1, f)).lerp(B, smooth(0.05, 0.5, f + 0.2 * e)); c.lerp(F, 0.55 * smooth(0.28, 0.5, fbm(p.x / 38 + 9, 4, p.z / 38)) * smooth(-0.2, 0.4, e)); c.lerp(M, smooth(13, 8, w) * 0.8).multiplyScalar(0.92 + 0.12 * e + 0.1 * n.y); }, { to, surf: 'moss', coarse: 3 }); };
/** Water in the bed of the brook. */
const stream = (z0: number, z1: number, y: number, sun: THREE.Vector3): THREE.Mesh => { const N = 200, K = 8, pos: number[] = [], sh: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const z = mix(z0, z1, i / N); for (let k = 0; k <= K; k++) { const u = (k / K) * 2 - 1; pos.push(brook(z) + u * 24, y, z); sh.push(smooth(0.35, 1, Math.abs(u)) * 0.6); } } for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k; idx.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aShore', new THREE.Float32BufferAttribute(sh, 1)); g.setIndex(idx); return water(g, { deep: '#2f7f78', shallow: '#8ec9a0', low: '#eaf3c8', high: '#7fc4c0', ripple: 5, rough: 0.05, sun, glitter: 0.8 }); };

/** A wood of ordinary trees at the feet of the giants: that they look like moss is what tells how large those are. */
function under(high: (x: number, z: number) => number, l: readonly Spec[], n: number, r1: number, seed: number, keep: (x: number, z: number) => boolean = () => true): THREE.Group[] {
  const clear = (x: number, z: number): boolean => Math.abs(x - brook(z)) > 17 && l.every((t) => Math.hypot(x - t.x, z - t.z) > 47) && keep(x, z), dens = (x: number, z: number): number => fbm(x / 85 + 5, 6, z / 85), r = dice(seed), big: Plant[] = [], small: Plant[] = [], KINDS = ['beech', 'oak', 'beech', 'birch', 'fieldelm', 'chestnut', 'willow'] as const, BLOOM = ['#ffb0cc', '#e6c0ff', '#ffe08a', '#ffc27a'];
  for (const s of strew(n, seed, { r0: 60, r1, near: 0.62 }, (x, z) => clear(x, z) && dens(x, z) > -0.08)) { const k = Math.floor(r() * KINDS.length), bloom = r() < 0.16; (Math.hypot(s.x, s.z) < 260 ? big : small).push({ kind: KINDS[k]!, look: Math.floor(r() * 3), at: [s.x, high(s.x, s.z) - 0.4, s.z], yaw: r() * 6.28, s: 0.7 + 0.75 * s.k, tint: bloom ? BLOOM[Math.floor(r() * 4)]! : GREENS[Math.floor(r() * 5)]! }); }
  const low: Plant[] = strew(Math.round(n * 0.9), seed + 1, { r0: 30, r1: 330, near: 0.75 }, clear).map((s) => ({ kind: (['hazel', 'laurel', 'tall_fern', 'berrybush', 'mossstones', 'giantcap'] as const)[Math.floor(r() * 6)]!, look: Math.floor(r() * 3), at: [s.x, high(s.x, s.z) - 0.1, s.z], yaw: r() * 6.28, s: 1 + 1.2 * s.k, tint: GREENS[Math.floor(r() * 5)]! }));
  return [grove(big), grove(small, true), grove(low)];
}
interface Town { objects: THREE.Object3D[]; lamps: Shine[]; houses: { at: P3; yaw: number; s: number; style: number; kind: 0 | 1 | 2 | 3 }[]; stalks: Stand[]; plants: Plant[]; tufts: Stand[] }
const town = (): Town => ({ objects: [], lamps: [], houses: [], stalks: [], plants: [], tufts: [] });
/** A terrace with its houses, lamps, a blossoming tree and what hangs down from it. `look`: which way its houses face, away from the bark. */
function settle(w: Town, g: Grown, a: number, y: number, r: number, seed: number, o: { homes?: number; hall?: boolean; tree?: string; silk?: boolean; big?: number } = {}): ReturnType<typeof terrace> {
  const t = terrace(g, a, y, r, seed), d = dice(seed * 31), n = o.homes ?? 2; w.objects.push(t.mesh); const put = (b: number, k: number, kind: 0 | 1 | 2 | 3, s: number): void => { const p = t.rim(b, k); w.houses.push({ at: [p[0], y + 0.1, p[2]], yaw: b + (d() - 0.5) * 0.7, s, style: Math.floor(d() * 3), kind }); w.lamps.push({ at: [p[0] + Math.sin(b) * 5 * s, y + 3, p[2] + Math.cos(b) * 5 * s], r: 2.2, much: 0.55 }); };
  if (o.hall) put(a, 0.0, 3, 1.05 * (o.big ?? 1)); for (let i = 0; i < n; i++) { const b = a + (n === 1 ? 0.5 : mix(-1.35, 1.35, i / (n - 1))) + (d() - 0.5) * 0.3; put(b, r > 9 ? 0.55 : 0.2, d() < 0.3 ? 1 : d() < 0.5 ? 2 : 0, (0.72 + 0.3 * d()) * (o.big ?? 1)); }
  for (let i = 0; i < Math.round(r * 0.8); i++) { const b = a + mix(-1.9, 1.9, (i + 0.5) / Math.round(r * 0.8)), p = t.rim(b, 0.93); w.stalks.push({ at: p, yaw: b - Math.PI / 2 + (i % 2 ? 0 : Math.PI), s: 1.1 }); w.lamps.push({ at: [p[0], p[1] + 2.9, p[2]], r: 1.6, much: 0.8 }); }
  if (o.tree) { const p = t.rim(a + 0.9, 0.62); w.plants.push({ kind: 'appletree', at: [p[0], y, p[2]], s: 1.3 + 0.4 * d(), yaw: d() * 6, tint: o.tree, look: Math.floor(d() * 3) }); }
  for (let i = 0; i < r * 2.4; i++) { const b = d() * 6.28, p = t.rim(b, 0.7 + 0.24 * d()); w.plants.push({ kind: (['bigleaf', 'fernclump', 'hazel'] as const)[Math.floor(d() * 3)]!, at: [p[0], y - 0.05, p[2]], s: 0.8 + d(), yaw: d() * 6, tint: GREENS[Math.floor(d() * 5)]!, look: Math.floor(d() * 3) }); }
  for (let i = 0; i < r * 4; i++) { const b = d() * 6.28, p = t.rim(b, 0.9 + 0.1 * d()); w.tufts.push({ at: p, yaw: d() * 6, s: 1.2 + d() * 1.2 }); }
  if (o.silk) for (const q of [-0.5, 0.35]) { const p = t.rim(a + q, 1.0); w.objects.push(silk([p[0], y - 0.4, p[2]], a + q, 2.4, 13 + 5 * d(), d() < 0.5 ? '#f4ead2' : '#58b7a2', '#e2b04a', seed + q)); }
  return t;
}
/** A road up a trunk with its lamps. */
function upRoad(w: Town, g: Grown, a0: number, turns: number, y0: number, y1: number, wide = 9, o: { every?: number; beside?: number } = {}): ReturnType<typeof wayAlong> { const r = wayAlong(winding(g, a0, turns, y0, y1, o.beside ?? wide * 0.42), wide, { deep: wide * 0.6, seed: a0 * 7 }); line(w, r, o.every ?? 11); return r; }
/** Lamps, leaves and flowers along both edges of a way. */
function line(w: Town, r: ReturnType<typeof wayAlong>, every = 11, green = 1): void { w.objects.push(r.mesh, r.rails); const n = Math.round(r.length / every), d = dice(Math.round(r.length)); for (let i = 0; i <= n; i++) for (const k of [-1, 1]) { const t = Math.min(1, (i + (k > 0 ? 0.5 : 0)) / n), p = r.edge(t, k * 0.93), { yaw } = r.at(t); w.stalks.push({ at: p, yaw: yaw + (k > 0 ? Math.PI : 0), s: 1.15 }); w.lamps.push({ at: [p[0], p[1] + 3, p[2]], r: 1.7, much: 0.75 }); } for (let i = 0; i < r.length * 0.9 * green; i++) { const k = d() < 0.5 ? -1 : 1, p = r.edge(d(), k * (0.97 + 0.08 * d())); if (d() < 0.35) w.plants.push({ kind: d() < 0.5 ? 'bigleaf' : 'fernclump', look: Math.floor(d() * 3), at: [p[0], p[1] - 0.25, p[2]], yaw: d() * 6, s: 0.9 + 0.8 * d(), tint: GREENS[Math.floor(d() * 5)]! }); else w.tufts.push({ at: [p[0], p[1] - 0.05, p[2]], yaw: d() * 6, s: 1.0 + 1.1 * d() }); } }
function raised(w: Town): THREE.Object3D[] {
  const out = [...w.objects], styles = [ELVEN, VIOLETS, COPPER]; for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) { const l = w.houses.filter((h) => h.style === s && h.kind === k); if (l.length) out.push(many(k === 3 ? pavilion(s, styles[s]!) : bell(k * 7 + s, styles[s]!, k === 0 ? 1 : k + 1), l)); }
  out.push(many(stalkLamp(), w.stalks), grove(w.plants), halos(w.lamps, '#ffb850', 2, 0.7)); const t = [0, 1, 2].map((i) => w.tufts.filter((_, k) => k % 3 === i)); for (const [i, l] of t.entries()) out.push(tufts(i === 2 ? 'flowers' : 'bells', ['#8f6cf0', '#ff9ccb', '#fff0b0'][i]!, l.map((q) => ({ ...q, tint: '#7fae4a' })))); return out;
}

const HERO: readonly Spec[] = [
  { x: 74, z: 116, grade: 'near', thick: 58 }, { x: -140, z: 100, grade: 'near', thick: 58, leaves: false }, { x: -62, z: 350, grade: 'lean', dye: VIOLET, thick: 56 }, { x: 66, z: 470, grade: 'lean', season: 'new', thick: 57 }, { x: -262, z: 400, grade: 'lean', dye: RED },
  { x: 268, z: 330, grade: 'lean' }, { x: 205, z: 620, grade: 'far', season: 'new' }, { x: -84, z: 700, grade: 'far', dye: GOLD }, { x: -290, z: 720, grade: 'far', season: 'new' }, { x: -470, z: 560, grade: 'far' }, { x: 420, z: 640, grade: 'far' }, { x: 60, z: 930, grade: 'far', season: 'new' }, { x: -190, z: 1010, grade: 'far', dye: ROSE }, { x: 300, z: 980, grade: 'far' }, { x: -480, z: 1000, grade: 'far' }, { x: -20, z: 1290, grade: 'far' }, { x: 560, z: 1000, grade: 'far' }, { x: 260, z: 1350, grade: 'far' }, { x: -380, z: 1380, grade: 'far' }, { x: -720, z: 860, grade: 'far' },
];
const MOOD = { haze: '#cfe4b8', mid: '#b4dcc4', high: '#63a8bc', cloud: '#fffbe6', under: '#b4c4b0', sun: '#ffe6a4', sky: '#dcefd0', soil: '#c2c878', sunI: 3.55, hemiI: 2.6, cover: 0.3, sight: 1900, mist: 900, mistTop: 46, keep: 1, tint: '#ffffff', motes: 1, beams: 1, rain: 0, wind: 0.5, gold: 0.4 };

function hero(): Concept {
  const SUN = sunAt(T, YAW), high = trees(HERO), units: Unit[] = [];
  return {
    land: { x: -4900, z: -4700, yaw: YAW, y: 0 }, sight: 9000, unit: 5, shade: 430, shadeAt: { x: 0, z: 260 }, mood: MOOD,
    units,
    build: () => {
      const g = HERO.map((t) => giant({ ...t, high: t.high ?? 330 }, high)), A = g[0]!, B = g[1]!, C = g[2]!, D = g[3]!, w = town(), out: THREE.Object3D[] = g.map((q) => q.object);
      // The road: over a bridge out of the picture's corner, to the nearest trunk and three times round it.
      const up = winding(A, 214 * RAD, 2.6, 46, 176, 4.2), first = up[0]!, over = wayAlong([[-74, 43, 6], [-46, 43.6, 26], [-14, 44.4, 48], [14, 45.2, 66], first, up[2]!], 9.5, { deep: 5.5, seed: 3 }); line(w, over, 9, 1.5); const climb = wayAlong(up, 9.5, { deep: 6, seed: 5 }); line(w, climb, 12);
      // A cart behind a stag, and whoever is under way at that hour.
      { const c = over.at(0.545), h = over.at(0.60); w.plants.push({ kind: 'harvest_wagon', at: [c.p[0], c.p[1] + 0.05, c.p[2]], yaw: c.yaw, s: 0.85 }); units.push(walks(over, 'elder_stag', 0.605, -0.12, { s: 1.35 }), walks(over, 'elder_stag', 0.605, 0.14, { s: 1.3, time: 1.4 }), walks(over, 'folk_huntress', 0.555, 0.55, { s: 1.1 })); void h; }
      units.push(walks(over, 'ranger', 0.30, 0.25, { s: 1.12 }), walks(over, 'folk_priestess', 0.312, -0.1, { s: 1.12, time: 1.2 }), walks(over, 'folk_child', 0.33, 0.45, { s: 1.1, anim: 'run' }), walks(over, 'mage', 0.42, 0.5, { s: 1.12, back: true }), walks(over, 'folk_scholar', 0.70, 0.2, { s: 1.12 }), walks(over, 'folk_carter', 0.78, -0.3, { s: 1.1, back: true }), walks(over, 'folk_magister', 0.235, -0.8, { s: 1.15, anim: 'idle', yaw: 20 }));
      for (const [i, t] of [0.05, 0.09, 0.13, 0.17, 0.31, 0.36, 0.41].entries()) units.push(walks(climb, ['ranger', 'folk_carter', 'folk_priestess', 'folk_smith', 'mage'][i % 5]!, t, i % 2 ? 0.4 : -0.3, { s: 1.15, back: i % 3 === 0 }));
      settle(w, A, 300 * RAD, 74, 15, 11, { homes: 3, tree: '#ffb6d6', silk: true }); settle(w, A, 248 * RAD, 101, 11, 12, { homes: 2, tree: '#ffe08a' }); settle(w, A, 306 * RAD, 119, 14, 13, { homes: 2, hall: true, silk: true }); settle(w, A, 190 * RAD, 92, 10, 14, { homes: 1 }); settle(w, A, 268 * RAD, 147, 12, 15, { homes: 2, silk: true });
      settle(w, B, 92 * RAD, 66, 13, 21, { homes: 2, tree: '#ffb6d6' }); settle(w, B, 70 * RAD, 98, 12, 22, { homes: 2, silk: true }); settle(w, B, 120 * RAD, 126, 11, 23, { homes: 1 });
      for (const [q, a, y, r, s] of [[C, 150, 84, 13, 31], [C, 205, 112, 12, 32], [C, 100, 128, 11, 33], [D, 190, 92, 14, 41], [D, 235, 122, 12, 42], [D, 150, 140, 11, 43], [g[4]!, 130, 100, 13, 51], [g[4]!, 95, 128, 12, 52], [g[5]!, 215, 88, 13, 61], [g[5]!, 245, 124, 12, 62], [g[7]!, 180, 110, 13, 71]] as const) settle(w, q, a * RAD, y, r, s, { homes: 2, silk: s % 2 === 0, big: 1.15 });
      upRoad(w, C, 180 * RAD, 1.6, 30, 124, 9, { every: 16 }); upRoad(w, D, 200 * RAD, -1.6, 30, 136, 9, { every: 18 }); upRoad(w, g[4]!, 160 * RAD, 1.3, 30, 124, 9, { every: 20 });
      // High bridges from tree to tree.
      line(w, wayAlong(bridgeLine(A.at(318 * RAD, 119, 16), C.at(62 * RAD, 128, 4), 9), 6, { deep: 3, seed: 8 }), 12, 0.6); line(w, wayAlong(bridgeLine(C.at(120 * RAD, 112, 3), D.at(222 * RAD, 122, 4), 7), 6, { deep: 3, seed: 9 }), 14, 0.4); line(w, wayAlong(bridgeLine(B.at(60 * RAD, 98, 14), g[4]!.at(112 * RAD, 100, 6), 12), 6, { deep: 3, seed: 10 }), 14, 0.4);
      out.push(floor(high, 2600), stream(-40, 900, 8.6, SUN), ...under(high, HERO, 620, 900, 5), ...raised(w));
      const shafts: Beam[] = ([[10, 190, 15], [-46, 240, 20], [-98, 230, 13], [30, 300, 22], [-150, 300, 18], [-30, 420, 28], [-190, 210, 12], [120, 330, 24], [-6, 140, 9]] as const).map(([x, z, r], i) => ({ at: [x, high(x, z), z], r, long: 300, much: 0.7 + 0.4 * ((i * 0.618) % 1) })); out.push(beams(shafts, SUN, '#fff0b4', 0.15));
      out.push(mist([[-60, 22, 260, 120, 46], [90, 24, 330, 150, 60], [-190, 26, 360, 170, 60], [0, 30, 560, 260, 90], [-300, 34, 640, 260, 100], [260, 34, 700, 260, 100]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#f3f8d8', 0.32));
      const d = dice(4); out.push(birds(Array.from({ length: 46 }, () => { const k = d(); return { at: [mix(30, -130, k) + 34 * (d() - 0.5), 66 + 40 * d() + 30 * k, 150 + 120 * d()] as P3, yaw: -1.9 + 0.7 * d(), s: 7 + 4 * d(), tilt: [0.1 * d(), 0.5 * (d() - 0.5)] as const }; })), falling(420, [[-46, 30, 14], [50, 74, 120]], ['#e6b8ff', '#ffc4dc', '#ffe9a0', '#c8e07a'], 0.17));
      return out;
    },
    shots: { hero: { x: -8, y: 54, z: -6, yaw: 0, pitch: 9, fov: 46, t: T } },
  };
}
/** Half way up: a town between two trunks, in the light of the evening. */
const TOWN: readonly Spec[] = [
  { x: 74, z: 92, grade: 'near', thick: 58 }, { x: -78, z: 128, grade: 'near', thick: 56, high: 262, dye: ROSE }, { x: 34, z: 330, grade: 'lean', dye: GOLD }, { x: -190, z: 330, grade: 'lean', season: 'new' }, { x: 210, z: 330, grade: 'lean' }, { x: -60, z: 520, grade: 'far', dye: VIOLET }, { x: 130, z: 600, grade: 'far' }, { x: -300, z: 560, grade: 'far', dye: RED }, { x: 330, z: 620, grade: 'far' }, { x: 20, z: 820, grade: 'far', season: 'new' }, { x: -200, z: 860, grade: 'far' }, { x: 240, z: 940, grade: 'far' }, { x: -480, z: 800, grade: 'far' }, { x: -90, z: 1150, grade: 'far' }, { x: -330, z: 230, grade: 'lean' }, { x: -430, z: 430, grade: 'far', season: 'new' }, { x: -620, z: 620, grade: 'far' }, { x: 380, z: 380, grade: 'far' },
];
function two(): Concept {
  const t0 = 0.695, yaw = 206, sun = sunAt(t0, yaw), high = trees(TOWN), units: Unit[] = [];
  return {
    land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 9000, unit: 5, shade: 260, shadeAt: { x: 0, y: 110, z: 140 }, mood: { ...MOOD, haze: '#f2dcae', mid: '#e6d2b4', high: '#8fb4c0', sun: '#ffdb98', sky: '#fff0d8', soil: '#e6d49a', sunI: 3.8, hemiI: 2.7, sight: 1300, mist: 1000, gold: 0.55 }, units,
    build: () => {
      const g = TOWN.map((t) => giant({ ...t, high: t.high ?? 330 }, high)), A = g[0]!, B = g[1]!, w = town(), out: THREE.Object3D[] = g.map((q) => q.object), Y = 118;
      const a1 = settle(w, A, 262 * RAD, Y, 20, 11, { homes: 4, hall: true, tree: '#ffa8cc', silk: true }), b1 = settle(w, B, 118 * RAD, Y + 3, 20, 12, { homes: 4, tree: '#ffd0e2', silk: true });
      const a2 = settle(w, A, 302 * RAD, Y + 23, 14, 13, { homes: 3, silk: true }), b2 = settle(w, B, 84 * RAD, Y + 27, 13, 14, { homes: 3, tree: '#ffa8cc' }), a3 = settle(w, A, 226 * RAD, Y - 23, 15, 15, { homes: 3, tree: '#fff0b0' }), b3 = settle(w, B, 156 * RAD, Y - 21, 16, 16, { homes: 3, silk: true });
      settle(w, A, 280 * RAD, Y + 46, 11, 17, { homes: 2, silk: true }); settle(w, B, 140 * RAD, Y + 48, 11, 18, { homes: 2 }); settle(w, A, 318 * RAD, Y - 12, 12, 19, { homes: 2 }); settle(w, B, 60 * RAD, Y - 6, 12, 20, { homes: 2 });
      const mid: P3 = [mix(a1.middle[0], b1.middle[0], 0.5), Y + 6.5, mix(a1.middle[2], b1.middle[2], 0.5)], over = wayAlong([a1.rim(262 * RAD + 0.5, 0.96), [mix(a1.middle[0], mid[0], 0.6), Y + 5, mix(a1.middle[2], mid[2], 0.6)], mid, [mix(b1.middle[0], mid[0], 0.6), Y + 6.4, mix(b1.middle[2], mid[2], 0.6)], b1.rim(-62 * RAD, 0.96)], 7, { deep: 4, seed: 4 }); line(w, over, 6, 1.6);
      const high1 = wayAlong(bridgeLine(a2.rim(300 * RAD, 0.95), b2.rim(100 * RAD, 0.95), 5), 4.6, { deep: 2.6, seed: 5 }), low = wayAlong(bridgeLine(a3.rim(250 * RAD, 0.95), b3.rim(100 * RAD, 0.95), 4), 5, { deep: 3, seed: 6 }); line(w, high1, 6); line(w, low, 7);
      line(w, wayAlong(winding(A, 200 * RAD, 0.42, Y - 26, Y, 4), 8, { deep: 5, seed: 7 }), 8); line(w, wayAlong(winding(B, 190 * RAD, -0.36, Y - 24, Y + 3, 4), 8, { deep: 5, seed: 8 }), 8); upRoad(w, g[2]!, 170 * RAD, 1.8, 50, 150, 9, { every: 14 });
      for (const [i, q] of [g[2]!, g[2]!, g[3]!, g[4]!, g[5]!].entries()) settle(w, q, (150 + i * 23) * RAD, 96 + i * 13, 13, 40 + i, { homes: 3, big: 1.1 });
      const folk = ['ranger', 'folk_priestess', 'mage', 'folk_huntress', 'folk_scholar', 'folk_child', 'folk_magister', 'folk_carter']; [0.1, 0.16, 0.27, 0.36, 0.44, 0.47, 0.63, 0.78, 0.86].forEach((t, i) => units.push(walks(over, folk[i % 8]!, t, ((i * 0.618) % 1) * 1.3 - 0.65, { s: 1.15, back: i % 2 === 0, anim: i === 4 || i === 5 ? 'idle' : 'walk' }))); [0.2, 0.5, 0.7].forEach((t, i) => units.push(walks(high1, folk[(i + 3) % 8]!, t, 0.2, { s: 1.15 }), walks(low, folk[(i + 5) % 8]!, t + 0.1, -0.2, { s: 1.15 })));
      for (const [i, q] of [a1, b1, a3, b3].entries()) for (let k = 0; k < 4; k++) { const p = q.rim(i * 2 + k * 1.3 + 2.4, 0.72); units.push({ unit: folk[(i + k * 3) % 8]!, x: p[0], y: p[1] + 0.05, z: p[2], aloft: true, s: 1.15, yaw: k * 90 + i * 40, time: k * 0.4 }); }
      out.push(floor(high, 2200), stream(60, 900, 8.6, sun), ...under(high, TOWN, 420, 700, 8), ...raised(w));
      out.push(beams([[-20, 170, 12], [-46, 230, 16], [40, 250, 20], [-90, 300, 22], [10, 380, 26], [-10, 110, 8]].map(([x, z, r]) => ({ at: [x!, 14, z!] as P3, r: r!, long: 420 })), sun, '#ffdf9e', 0.17), mist([[-20, 40, 330, 170, 90], [80, 60, 460, 220, 120], [-160, 50, 480, 220, 110], [0, 30, 240, 140, 50]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#fff0cf', 0.26));
      const d = dice(9); out.push(falling(520, [[-44, 96, 10], [44, 160, 130]], ['#ffc4dc', '#ffb0cf', '#fff0f4', '#ffe9a0'], 0.2), birds(Array.from({ length: 22 }, () => ({ at: [mix(-60, 60, d()), 130 + 50 * d(), 190 + 90 * d()] as P3, yaw: 1.2 + d(), s: 5 + 3 * d(), tilt: [0, 0.4 * (d() - 0.5)] as const }))));
      return out;
    },
    shots: { two: { x: -4, y: 131, z: -4, yaw: 1, pitch: -3, fov: 56, t: t0 } },
  };
}
/** The great owl between the trunks, over people on a bridge; beetles with riders go up the bark. */
const GLIDE: readonly Spec[] = [
  { x: 66, z: 62, grade: 'near', thick: 58, high: 360 }, { x: -112, z: 150, grade: 'near', thick: 56 }, { x: 20, z: 330, grade: 'lean', dye: VIOLET, high: 300 }, { x: 190, z: 300, grade: 'lean', season: 'new' }, { x: -210, z: 380, grade: 'lean', dye: GOLD }, { x: -60, z: 560, grade: 'far' }, { x: 130, z: 560, grade: 'far' }, { x: -330, z: 620, grade: 'far' }, { x: 330, z: 640, grade: 'far', dye: RED }, { x: 30, z: 820, grade: 'far', season: 'new' }, { x: -190, z: 860, grade: 'far' }, { x: 230, z: 900, grade: 'far' }, { x: -60, z: 1150, grade: 'far' }, { x: -150, z: 700, grade: 'far' }, { x: 60, z: 1000, grade: 'far' }, { x: -290, z: 1000, grade: 'far' }, { x: -420, z: 820, grade: 'far' }, { x: 150, z: 1200, grade: 'far' },
];
function three(): Concept {
  const t0 = 0.33, yaw = -10, sun = sunAt(t0, yaw), high = trees(GLIDE), units: Unit[] = [];
  return {
    land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 9000, unit: 5, shade: 260, shadeAt: { x: 0, y: 70, z: 120 }, mood: { ...MOOD, haze: '#cbe8cc', mid: '#a8dcd0', high: '#5fb0c4', sun: '#fff0bc', sight: 1500, mist: 1000, sunI: 3.5, hemiI: 2.6 }, units,
    build: () => {
      const g = GLIDE.map((t) => giant({ ...t, high: t.high ?? 330 }, high)), A = g[0]!, B = g[1]!, w = town(), out: THREE.Object3D[] = g.map((q) => q.object);
      const over = wayAlong([[-60, 74, -4], [-34, 73.5, 14], [-8, 74, 30], [16, 75.5, 40], A.at(226 * RAD, 78, 3)], 7, { deep: 4, seed: 4 }); line(w, over, 7, 1.8); settle(w, B, 122 * RAD, 96, 16, 21, { homes: 3, tree: '#ffb6d6', silk: true }); settle(w, B, 160 * RAD, 70, 14, 22, { homes: 3, silk: true }); settle(w, B, 92 * RAD, 128, 13, 23, { homes: 2 }); upRoad(w, B, 150 * RAD, 1.4, 40, 128, 9, { every: 10 });
      for (const [i, q] of [g[2]!, g[2]!, g[3]!, g[4]!].entries()) settle(w, q, (160 + i * 24) * RAD, 86 + i * 14, 13, 40 + i, { homes: 3 });
      const folk = ['folk_huntress', 'folk_child', 'ranger', 'folk_priestess', 'mage']; [0.36, 0.385, 0.42, 0.56, 0.72].forEach((t, i) => units.push(walks(over, folk[i]!, t, [0.4, 0.55, 0.1, 0.3, -0.2][i]!, { s: 1.15, anim: i < 3 ? 'idle' : 'walk', yaw: i < 3 ? 10 + i * 14 : undefined as never })));
      for (const u of units) if (u.yaw === undefined) delete u.yaw;
      const o = owl_({ nod: 0.34, look: 0.12 }); out.push(at(o, -9, 96, 36, 0, 32)); o.rotation.set(-0.30, Math.PI + 0.26, 0.26, 'YXZ');
      for (const [i, [a, y]] of ([[262, 82], [254, 91], [266, 101], [257, 113]] as const).entries()) { const p = A.at(a * RAD, y, 0.2), n = a; units.push({ unit: 'ranger@beetle', x: p[0], y: p[1], z: p[2], aloft: true, yaw: n + 180, pitch: -90, s: 2.4, anim: 'walk', time: i * 0.7 }); }
      out.push(floor(high, 2200), stream(0, 900, 8.6, sun), ...under(high, GLIDE, 420, 700, 8), ...raised(w)); out.push(beams([[-40, 120, 10], [0, 170, 16], [-70, 230, 20], [60, 240, 20], [-20, 330, 26], [-130, 330, 24]].map(([x, z, r]) => ({ at: [x!, 14, z!] as P3, r: r!, long: 330 })), sun, '#fff6c8', 0.16), mist([[-20, 34, 300, 170, 80], [80, 44, 420, 220, 110], [-160, 40, 440, 220, 100], [0, 26, 190, 120, 40]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#eefbe6', 0.24), falling(300, [[-44, 60, 8], [40, 120, 110]], ['#fff0f4', '#e6b8ff', '#ffe9a0', '#cfe88a'], 0.2));
      return out;
    },
    shots: { three: { x: -10, y: 83, z: -8, yaw: 3, pitch: 5, fov: 56, t: t0 } },
  };
}
const zone = (shot: string): Concept => (shot === 'two' ? two() : shot === 'three' ? three() : hero());
export default zone;
