import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { beams, birds, falling, halos, mist, water, type Beam, type Shine } from '../effects.ts';
import { bell, bridgeLine, ELVEN, giant, pavilion, silk, stalkLamp, strew, stump, terrace, terrain, wayAlong, winding, type Grown, type Style } from '../grown.ts';
import * as E from '../empire.ts';
import { owl as owl_ } from '../beasts.ts';
import { scaffold } from '../held.ts';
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
interface Spec { cut?: { a: number; y: number; deep: number; high: number }; leaves?: boolean; x: number; z: number; grade: 'near' | 'lean' | 'far'; thick?: number; high?: number; dye?: readonly [string, string, string]; season?: 'green' | 'new' | 'gold' | 'copper' | 'silver' | 'violet' }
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

/** A banner of theirs on the bark, its lower end at `y`, `long` metres up from there: it lies against her as she widens. */
const onBark = (g: Grown, a: number, y: number, long: number, seed: number, wide?: number): THREE.Group => { const lo = Math.max(g.out(a, y), g.out(a - 0.12, y), g.out(a + 0.12, y)), hi = Math.max(g.out(a, y + long), g.out(a - 0.12, y + long), g.out(a + 0.12, y + long)), k = Math.max(lo, hi), mid = Math.max(g.out(a, y + long / 2), g.out(a + 0.1, y + long / 2)), f = Math.max(k * 0.5 + hi * 0.5, mid) + 1.6; return E.banner({ long, ...(wide ? { wide } : {}), how: 'wall', seed, at: [g.tree.x + Math.sin(a) * f, y, g.tree.z + Math.cos(a) * f], yaw: a, tilt: Math.atan2(Math.max(0, (lo - hi) * 0.5), long) }); };
/** How high a way lies near a spot. */
const onWay = (r: ReturnType<typeof wayAlong>): ((x: number, z: number) => number) => { const l = Array.from({ length: 81 }, (_, i) => r.at(i / 80).p); return (x, z) => { let d = 1e9, y = 0; for (const p of l) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (q < d) { d = q; y = p[1]; } } return y + 0.03; }; };
const pathOf = (r: ReturnType<typeof wayAlong>, a: number, b: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const p = r.at(mix(a, b, i / n)).p; return [p[0], p[2]]; });
const HERO: readonly Spec[] = [
  { x: 74, z: 116, grade: 'near', thick: 58 }, { x: -140, z: 100, grade: 'near', thick: 58, leaves: false }, { x: -62, z: 350, grade: 'near', dye: VIOLET, thick: 56, cut: { a: 172 * RAD, y: 63, deep: 20, high: 30 } }, { x: 66, z: 470, grade: 'lean', season: 'new', thick: 57 }, { x: -262, z: 400, grade: 'lean', dye: RED },
  { x: 268, z: 330, grade: 'lean' }, { x: 205, z: 620, grade: 'far', season: 'new' }, { x: -84, z: 700, grade: 'far', dye: GOLD }, { x: -290, z: 720, grade: 'far', season: 'new' }, { x: -470, z: 560, grade: 'far' }, { x: 420, z: 640, grade: 'far' }, { x: 60, z: 930, grade: 'far', season: 'new' }, { x: -190, z: 1010, grade: 'far', dye: ROSE }, { x: 300, z: 980, grade: 'far' }, { x: -480, z: 1000, grade: 'far' }, { x: -20, z: 1290, grade: 'far' }, { x: 560, z: 1000, grade: 'far' }, { x: 260, z: 1350, grade: 'far' }, { x: -380, z: 1380, grade: 'far' }, { x: -720, z: 860, grade: 'far' },
];
const MOOD = { haze: '#d3dcae', mid: '#b4dcc4', high: '#63a8bc', cloud: '#fffbe6', under: '#b4c4b0', sun: '#ffdd96', sky: '#dcefd0', soil: '#c2c878', sunI: 3.5, hemiI: 2.25, cover: 0.4, sight: 1900, mist: 900, mistTop: 46, keep: 1, tint: '#ffffff', motes: 1, beams: 1, rain: 0, wind: 0.5, gold: 0.4 };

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
      // Their gate on the root road: whoever comes up from the wood goes through it, and pays.
      const G = over.at(0.665); { const f = new THREE.CylinderGeometry(11, 8.5, 3.4, 26, 3); f.translate(G.p[0], G.p[1] - 1.75, G.p[2]); out.push(solid(f, paint('#8a6d4c', '#5d4630', { size: 3, up: '#a08a62', from: 0.7 }), { surf: 'timber', coarse: 2, bump: [0.35, 2.5] })); } out.push(E.tuskGate({ high: 18, wide: 9.5, pairs: 2, deep: 6, dressed: true, seed: 4, at: [G.p[0], G.p[1] - 0.8, G.p[2]], yaw: G.yaw + Math.PI })); for (const [t, k, u] of [[0.635, 0.72, 'front:spear'], [0.635, -0.72, 'front:axe'], [0.60, 0.8, 'front:breaker'], [0.70, 0.75, 'front:shield'], [0.585, -0.8, 'front:hound']] as const) units.push(walks(over, u, t, k, { s: 1.2, anim: 'idle', back: true }));
      out.push(E.procession(pathOf(over, 0.02, 0.40), { n: 11, who: 'caught', on: onWay(over), seed: 3 }), E.procession(pathOf(climb, 0.10, 0.44), { n: 16, who: 'soldiers', on: onWay(climb), torches: 0.5, seed: 5, files: 2 }));
      settle(w, A, 300 * RAD, 74, 15, 11, { homes: 3, tree: '#ffb6d6', silk: true }); settle(w, A, 248 * RAD, 101, 11, 12, { homes: 2, tree: '#ffe08a' }); settle(w, A, 306 * RAD, 119, 14, 13, { homes: 2, hall: true, silk: true }); settle(w, A, 190 * RAD, 92, 10, 14, { homes: 1 }); settle(w, A, 268 * RAD, 147, 12, 15, { homes: 2, silk: true });
      { const t = settle(w, B, 92 * RAD, 66, 13, 21, { homes: 2, tree: '#ffb6d6' }), p = t.rim(142 * RAD, 1.0); out.push(E.banner({ long: 40, wide: 10, how: 'cliff', seed: 6, at: [p[0], p[1] - 0.2, p[2]], yaw: 142 * RAD })); } settle(w, B, 70 * RAD, 98, 12, 22, { homes: 2, silk: true }); settle(w, B, 120 * RAD, 126, 11, 23, { homes: 1 });
      for (const [q, a, y, r, s] of [[C, 215, 118, 12, 32], [C, 100, 132, 11, 33], [D, 190, 92, 14, 41], [D, 235, 122, 12, 42], [D, 150, 140, 11, 43], [g[4]!, 130, 100, 13, 51], [g[4]!, 95, 128, 12, 52], [g[5]!, 215, 88, 13, 61], [g[5]!, 245, 124, 12, 62], [g[7]!, 180, 110, 13, 71]] as const) settle(w, q, a * RAD, y, r, s, { homes: 2, silk: s % 2 === 0, big: 1.15 });
      upRoad(w, D, 200 * RAD, -1.6, 30, 136, 9, { every: 18 }); upRoad(w, g[4]!, 160 * RAD, 1.3, 30, 124, 9, { every: 20 });
      // The felling: two years round one trunk. A wedge as high as eight houses, a frame before it, fires, and their colours on her bark.
      const yard = (a: number): number => high(C.tree.x + Math.sin(a) * 44, C.tree.z + Math.cos(a) * 44), F: P3 = [-70, 0, 286]; out.push(scaffold(C.tree, C.out, 122 * RAD, 226 * RAD, yard, 80, 3), onBark(C, 152 * RAD, 86, 62, 2, 14), onBark(C, 194 * RAD, 86, 56, 3, 13), onBark(g[4]!, 150 * RAD, 40, 62, 7, 11));
      for (const [a, y] of [[128, 80], [150, 80], [172, 80], [196, 80], [220, 80], [140, 54], [165, 46], [205, 54]] as const) { const p = C.at(a * RAD, y, 8.5); out.push(E.fireBasket({ wide: 3.2, seed: a, at: p })); }
      // Whoever is caught hangs in her crown until she comes down.
      for (const [a, y, l] of [[132, 150, 26], [160, 156, 18], [176, 152, 34], [208, 150, 22]] as const) { const p = C.at(a * RAD, y, 9); out.push(E.cages({ high: l, how: 'chain', cage: 6, seed: a, at: p })); }
      { const y = high(F[0], F[2]); out.push(E.furnace({ high: 30, smoke: 0, seed: 2, at: [-112, high(-112, 292), 292], yaw: Math.PI - 0.3 }), E.furnace({ high: 24, smoke: 0, seed: 5, at: [-20, high(-20, 300), 300], yaw: Math.PI + 0.2 }), E.tower({ high: 34, seed: 3, at: [-38, high(-38, 252), 252], yaw: Math.PI }), E.tower({ high: 30, seed: 6, at: [-128, high(-128, 262), 262], yaw: Math.PI - 0.3 }), E.palisade([[-136, 268], [-120, 250], [-84, 240], [-48, 244], [-26, 262], [-6, 284]], { high: 9, on: high, open: [[0.46, 0.56]], torches: 1, seed: 4 }), E.longhouse({ long: 30, seed: 3, smoke: 60, at: [-86, y, 266], yaw: Math.PI / 2 + 0.2 }), E.smoke({ high: 200, w: 17, dense: 0.42, seed: 8, wind: -0.5, at: [-128, 26, 330] })); }
      // High bridges from tree to tree.
      line(w, wayAlong(bridgeLine(A.at(318 * RAD, 119, 16), C.at(62 * RAD, 128, 4), 9), 6, { deep: 3, seed: 8 }), 12, 0.6); line(w, wayAlong(bridgeLine(C.at(120 * RAD, 112, 3), D.at(222 * RAD, 122, 4), 7), 6, { deep: 3, seed: 9 }), 14, 0.4); line(w, wayAlong(bridgeLine(B.at(60 * RAD, 98, 14), g[4]!.at(112 * RAD, 100, 6), 12), 6, { deep: 3, seed: 10 }), 14, 0.4);
      out.push(floor(high, 2600), stream(-40, 900, 8.6, SUN), ...under(high, HERO, 620, 900, 5, (x, z) => Math.hypot(x + 72, (z - 274) * 1.0) > 78 && !(z > 130 && z < 230 && Math.abs(x + 12 + z * 0.21) < 34)), ...raised(w));
      const shafts: Beam[] = ([[10, 190, 15], [-46, 240, 20], [-98, 230, 13], [30, 300, 22], [-150, 300, 18], [-30, 420, 28], [-190, 210, 12], [120, 330, 24], [-6, 140, 9]] as const).map(([x, z, r], i) => ({ at: [x, high(x, z), z], r, long: 300, much: 0.7 + 0.4 * ((i * 0.618) % 1) })); out.push(beams(shafts, SUN, '#fff0b4', 0.15));
      out.push(mist([[-60, 22, 260, 120, 46], [90, 24, 330, 150, 60], [-190, 26, 360, 170, 60], [0, 30, 560, 260, 90], [-300, 34, 640, 260, 100], [260, 34, 700, 260, 100]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#f3f8d8', 0.32));
      const d = dice(4); out.push(birds(Array.from({ length: 46 }, () => { const k = d(); return { at: [mix(30, -130, k) + 34 * (d() - 0.5), 66 + 40 * d() + 30 * k, 150 + 120 * d()] as P3, yaw: -1.9 + 0.7 * d(), s: 6 + 3 * d(), tilt: [0.1 * d(), 0.5 * (d() - 0.5)] as const }; }).slice(0, 26)), falling(420, [[-46, 30, 14], [50, 74, 120]], ['#e6b8ff', '#ffc4dc', '#ffe9a0', '#c8e07a'], 0.17));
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
    land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 9000, unit: 5, shade: 260, shadeAt: { x: 0, y: 110, z: 140 }, mood: { ...MOOD, haze: '#e4cf9e', mid: '#c9bda0', high: '#6f929e', sun: '#ffdb98', sky: '#fff0d8', soil: '#e6d49a', sunI: 3.6, hemiI: 2.2, sight: 1300, mist: 1100, gold: 0.55 }, units,
    build: () => {
      const g = TOWN.map((t) => giant({ ...t, high: t.high ?? 330 }, high)), A = g[0]!, B = g[1]!, w = town(), out: THREE.Object3D[] = g.map((q) => q.object), Y = 118;
      const a1 = settle(w, A, 262 * RAD, Y, 20, 11, { homes: 4, hall: true, tree: '#ffa8cc', silk: true }), b1 = settle(w, B, 118 * RAD, Y + 3, 20, 12, { homes: 4, tree: '#ffd0e2', silk: true });
      const a2 = settle(w, A, 302 * RAD, Y + 23, 14, 13, { homes: 3, silk: true }), b2 = settle(w, B, 84 * RAD, Y + 27, 13, 14, { homes: 3, tree: '#ffa8cc' }), a3 = settle(w, A, 226 * RAD, Y - 23, 15, 15, { homes: 3, tree: '#fff0b0' }), b3 = settle(w, B, 156 * RAD, Y - 21, 16, 16, { homes: 3, silk: true });
      settle(w, A, 280 * RAD, Y + 46, 11, 17, { homes: 2, silk: true }); settle(w, B, 140 * RAD, Y + 48, 11, 18, { homes: 2 }); settle(w, A, 318 * RAD, Y - 12, 12, 19, { homes: 2 }); settle(w, B, 60 * RAD, Y - 6, 12, 20, { homes: 2 });
      const mid: P3 = [mix(a1.middle[0], b1.middle[0], 0.5), Y + 6.5, mix(a1.middle[2], b1.middle[2], 0.5)], over = wayAlong([a1.rim(262 * RAD + 0.5, 0.96), [mix(a1.middle[0], mid[0], 0.6), Y + 5, mix(a1.middle[2], mid[2], 0.6)], mid, [mix(b1.middle[0], mid[0], 0.6), Y + 6.4, mix(b1.middle[2], mid[2], 0.6)], b1.rim(-62 * RAD, 0.96)], 7, { deep: 4, seed: 4 }); line(w, over, 6, 1.6);
      const high1 = wayAlong(bridgeLine(a2.rim(300 * RAD, 0.95), b2.rim(100 * RAD, 0.95), 5), 4.6, { deep: 2.6, seed: 5 }), low = wayAlong(bridgeLine(a3.rim(250 * RAD, 0.95), b3.rim(100 * RAD, 0.95), 4), 5, { deep: 3, seed: 6 }); line(w, high1, 6); line(w, low, 7);
      line(w, wayAlong(winding(A, 200 * RAD, 0.42, Y - 26, Y, 4), 8, { deep: 5, seed: 7 }), 8); line(w, wayAlong(winding(B, 190 * RAD, -0.36, Y - 24, Y + 3, 4), 8, { deep: 5, seed: 8 }), 8); upRoad(w, g[2]!, 170 * RAD, 1.8, 50, 150, 9, { every: 14 });
      for (const [i, q] of [g[2]!, g[2]!, g[3]!, g[4]!, g[5]!].entries()) settle(w, q, (150 + i * 23) * RAD, 96 + i * 13, 13, 40 + i, { homes: 3, big: 1.1 });
      // Down on the ground it is theirs: a fort beside the brook, with its fire. Nobody up here takes his eyes off it.
      { const q = (x: number, z: number): P3 => [x, high(x, z), z], X = -52, Z = 318, ring = (r: number, k = 0): [number, number][] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + k; return [X + Math.sin(a) * r, Z + Math.cos(a) * r]; }); out.push(E.temple({ high: 58, tiers: 5, smoke: 190, banners: true, seed: 3, at: q(X, Z), yaw: Math.PI - 0.12 }), E.palisade(ring(66).reverse(), { high: 11, on: high, torches: 1, banners: 40, seed: 2 }), E.tower({ high: 36, seed: 2, at: q(X + 40, Z - 50), yaw: Math.PI }), E.tower({ high: 34, seed: 5, at: q(X - 44, Z - 46), yaw: Math.PI }), E.longhouse({ long: 34, seed: 2, at: q(X + 42, Z - 14), yaw: 2.2, smoke: 60 }), E.longhouse({ long: 30, seed: 4, at: q(X - 42, Z - 8), yaw: -2.2, smoke: 50 }), E.procession([[-4, 190], [-26, 214], [-36, 240], [-48, 268]], { n: 70, who: 'faithful', on: high, torches: 0.8, seed: 2, s: 1.5 }), onBark(g[2]!, 196 * RAD, 40, 66, 4, 13), onBark(g[3]!, 140 * RAD, 40, 70, 6, 13), E.smoke({ high: 170, w: 15, dense: 0.45, seed: 9, at: [150, 20, 420] })); }
      const folk = ['ranger', 'folk_priestess', 'ranger', 'folk_huntress', 'ranger', 'folk_child', 'folk_magister', 'folk_huntress']; [0.1, 0.16, 0.27, 0.36, 0.44, 0.47, 0.63, 0.78, 0.86].forEach((t, i) => units.push(walks(over, folk[i % 8]!, t, ((i * 0.618) % 1) * 1.3 - 0.65, { s: 1.15, back: i % 2 === 0, anim: i === 4 || i === 5 ? 'idle' : 'walk' }))); [0.2, 0.5, 0.7].forEach((t, i) => units.push(walks(high1, folk[(i + 3) % 8]!, t, 0.2, { s: 1.15 }), walks(low, folk[(i + 5) % 8]!, t + 0.1, -0.2, { s: 1.15 })));
      for (const [i, q] of [a1, b1, a3, b3].entries()) for (let k = 0; k < 4; k++) { const p = q.rim(i * 2 + k * 1.3 + 2.4, 0.72); units.push({ unit: folk[(i + k * 3) % 8]!, x: p[0], y: p[1] + 0.05, z: p[2], aloft: true, s: 1.15, yaw: k * 90 + i * 40, time: k * 0.4 }); }
      out.push(floor(high, 2200), stream(60, 900, 8.6, sun), ...under(high, TOWN, 420, 700, 8, (x, z) => Math.hypot(x + 52, z - 318) > 78 && !(z > 150 && z < 300 && Math.abs(x + 26) < 34)), ...raised(w));
      out.push(beams([[-20, 170, 12], [-46, 230, 16], [40, 250, 20], [-90, 300, 22], [10, 380, 26], [-10, 110, 8]].map(([x, z, r]) => ({ at: [x!, 14, z!] as P3, r: r!, long: 420 })), sun, '#ffdf9e', 0.17), mist([[-20, 40, 330, 170, 90], [80, 60, 460, 220, 120], [-160, 50, 480, 220, 110], [0, 30, 240, 140, 50]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#fff0cf', 0.26));
      const d = dice(9); out.push(falling(520, [[-44, 96, 10], [44, 160, 130]], ['#ffc4dc', '#ffb0cf', '#fff0f4', '#ffe9a0'], 0.2), birds(Array.from({ length: 22 }, () => ({ at: [mix(-60, 60, d()), 130 + 50 * d(), 190 + 90 * d()] as P3, yaw: 1.2 + d(), s: 5 + 3 * d(), tilt: [0, 0.4 * (d() - 0.5)] as const }))));
      return out;
    },
    shots: { two: { x: -4, y: 133, z: -4, yaw: 0, pitch: -6.5, fov: 56, t: t0 } },
  };
}
/** The altar on the stump of a felled giant, in the last sun. */
const FELLED: readonly Spec[] = [{ x: 104, z: 210, grade: 'near' }, { x: -118, z: 196, grade: 'near', dye: VIOLET }, { x: 20, z: 330, grade: 'lean', dye: RED }, { x: 230, z: 330, grade: 'lean', season: 'new' }, { x: -250, z: 330, grade: 'lean' }, { x: -90, z: 470, grade: 'lean', dye: GOLD }, { x: 130, z: 520, grade: 'far' }, { x: -330, z: 560, grade: 'far' }, { x: 330, z: 620, grade: 'far' }, { x: 20, z: 700, grade: 'far', season: 'new' }, { x: -190, z: 760, grade: 'far' }, { x: 210, z: 860, grade: 'far' }, { x: -40, z: 1010, grade: 'far' }, { x: -460, z: 860, grade: 'far' }];
function three(): Concept {
  const t0 = 0.775, yaw = -104, sun = sunAt(t0, yaw), S = { x: 0, z: 96, thick: 62, high: 330 }, high = trees([...FELLED, { ...S, grade: 'near' }]), units: Unit[] = [], Y = 80;
  return {
    land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 9000, unit: 4, bloom: 1.3, shade: 230, shadeAt: { x: 0, y: 60, z: 130 }, mood: { ...MOOD, haze: '#d9b483', mid: '#a59a8c', high: '#5f7484', sun: '#ffbf78', sky: '#d8cdb4', soil: '#8f7c4c', sunI: 4.2, hemiI: 1.9, cover: 0.45, sight: 1100, mist: 800, gold: 0.7 }, units,
    build: () => {
      const g = FELLED.map((t) => giant({ ...t, high: t.high ?? 330 }, high)), st = stump(S, Y, high), out: THREE.Object3D[] = [...g.map((q) => q.object), st.object];
      const top = (x: number, z: number): number => Y + 0.12, rim = (a: number, k: number): P3 => { const o = st.out(a * RAD, Y - 1) * k; return [S.x + Math.sin(a * RAD) * o, Y, S.z + Math.cos(a * RAD) * o]; }; void top;
      out.push(E.temple({ high: 19, tiers: 4, broad: 0.42, banners: true, guards: true, smoke: 150, seed: 4, at: [0, Y, 104], yaw: Math.PI }), E.kneeling({ x: 0, z: 104, r0: 13, r1: 27, n: 130, from: 128, to: 232, on: () => Y + 0.1, torches: 0.3, seed: 3 }));
      for (const a of [62, 88, 114, 246, 272, 298, 330, 30]) out.push(E.tusk({ high: a > 100 && a < 260 ? 13 : 17, seed: a, at: rim(a, 0.93), yaw: a * RAD + Math.PI })); out.push(E.drum({ high: 11, seed: 2, at: rim(104, 0.74), yaw: Math.PI - 0.5 }), E.drum({ high: 11, seed: 5, at: rim(256, 0.74), yaw: Math.PI + 0.5 }), E.cages({ high: 12, how: 'pole', seed: 3, at: rim(130, 0.9), yaw: 2.4 }), E.cages({ high: 11, how: 'pole', seed: 6, at: rim(228, 0.92), yaw: 0.4 }));
      // The ramp they come up, and who is brought.
      const ramp = wayAlong([[-62, Y - 30, 34], [-46, Y - 19, 42], [-31, Y - 7, 54], [-19, Y + 0.1, 70], [-12, Y + 0.2, 78]], 7, { deep: 1.6, rail: false, top: '#6e543c', side: '#3d2d22', moss: '#4a4030' }); out.push(ramp.mesh, E.procession(pathOf(ramp, 0.02, 0.80), { n: 13, who: 'caught', on: onWay(ramp), seed: 4, torches: 0.2 })); for (let i = 0; i < 8; i++) { const p = ramp.edge(0.1 + i * 0.12, i % 2 ? 0.9 : -0.9); out.push(E.torch({ high: 3.4, seed: i, at: p })); const q = ramp.at(0.1 + i * 0.12).p; out.push(solid(limb([[q[0], q[1] - 1, q[2]], [q[0] + 1, q[1] - 26, q[2] + 1]], [0.5, 0.62], 7, 1), paint('#4a3728', '#2c211a', { size: 2 }), { surf: 'timber' })); }
      out.push(onBark(g[0]!, 214 * RAD, 70, 84, 2, 14), onBark(g[1]!, 146 * RAD, 66, 84, 5, 14), onBark(g[2]!, 184 * RAD, 60, 76, 7, 13), E.smoke({ high: 160, w: 16, dense: 0.5, seed: 4, at: [150, 20, 300] }), E.smoke({ high: 140, w: 15, dense: 0.5, seed: 6, at: [-170, 20, 320] }));
      { const o = owl_({ nod: 0.4, look: -0.3 }); out.push(at(o, 40, Y + 37, 132, 0, 31)); o.rotation.set(-0.16, Math.PI - 0.75, -0.40, 'YXZ'); }
      out.push(beams([[-40, 190, 14], [30, 230, 18], [-90, 300, 24], [70, 330, 26], [-10, 380, 30], [150, 420, 30]].map(([x, z, r]) => ({ at: [x!, 14, z!] as P3, r: r!, long: 520 })), sun, '#ffc880', 0.2), mist([[-60, 40, 300, 200, 90], [90, 50, 340, 200, 90], [0, 36, 460, 340, 130]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#e8c89a', 0.3), falling(160, [[-34, Y - 6, 40], [34, Y + 26, 110]], ['#ff9a4a', '#ffcf70', '#c86a3a'], 0.12));
      out.push(floor(high, 2200), ...under(high, [...FELLED, { ...S, grade: 'near' }], 300, 620, 8)); return out;
    },
    shots: { three: { x: 8, y: Y + 15, z: 34, yaw: 1, pitch: -3.5, fov: 60, t: t0 } },
  };
}
const zone = (shot: string): Concept => (shot === 'two' ? two() : shot === 'three' ? three() : hero());
export default zone;
