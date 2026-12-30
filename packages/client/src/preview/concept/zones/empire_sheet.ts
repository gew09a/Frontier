import type { Concept } from '../index.ts';
import { at, fbm, paint, solid } from '../kit.ts';
import * as THREE from 'three';
import { altar, banner, cages, chain, charm, drum, furnace, kneeling, longhouse, many, maskPost, maskRing, palisade, procession, ribs, spikeGate, temple, torches, tower, tuskGate, warBeast } from '../empire.ts';

/** Not a zone: everything the Empire sets up, in rows, and a camp of it by day. For whoever builds with empire.ts. */
const h = (x: number, z: number): number => 0.8 * fbm(x / 40, 1, z / 40, 3) + 60 * Math.max(0, fbm(x / 500, 3, z / 500, 3)) * Math.min(1, Math.max(0, (z - 260) / 400));
const T = Math.PI, only = <O extends THREE.Object3D>(o: O, ...s: string[]): O => { o.userData.shots = s; return o; };
const concept: Concept = {
  land: { x: -5200, z: 5200, yaw: -70 }, sea: true, void: true, sight: 6000, shade: { x: 0, z: 110, half: 200 }, unit: 3,
  mood: { haze: '#c4b8a4', mid: '#a4b2bc', high: '#5c7c9c', cloud: '#efe2cc', under: '#8c8890', sun: '#ffe0b0', sky: '#b4c4d4', soil: '#8a7a58', sunI: 3.9, hemiI: 2.3, cover: 0.5, sight: 5200, mist: 0, keep: 1, tint: '#f6f0e6', motes: 0, gold: 0.4, wind: 1 },
  build: () => {
    const g = new THREE.PlaneGeometry(2600, 2600, 260, 260).rotateX(-Math.PI / 2).translate(0, 0, 900), p = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const out: THREE.Object3D[] = [solid(g, paint('#8f8a5a', '#a08a58', { size: 30 }))], a = new THREE.Group(), b = new THREE.Group();
    // The sheet: small things in front, large behind.
    a.add(banner({ long: 5, at: [21, 0, 30], yaw: T }), charm({ high: 6, at: [16, 0, 30], yaw: T }), maskPost({ high: 6, at: [11, 0, 30], yaw: T, seed: 1 }), maskPost({ high: 6, at: [7.5, 0, 30], yaw: T, seed: 2 }), maskPost({ high: 6, at: [4, 0, 30], yaw: T, seed: 4 }), altar({ wide: 5, at: [-3, 0, 30], yaw: T }), cages({ high: 7, at: [-10, 0, 31], yaw: 0 }), cages({ high: 6, how: 'row', n: 4, full: true, at: [-21, 0, 32], yaw: T }));
    a.add(drum({ high: 11, at: [38, 0, 62], yaw: T }), maskRing({ high: 7, middle: 'fire', at: [15, 0, 62], yaw: T }), warBeast({ high: 6.5, at: [-5, 0, 58], yaw: T + 0.9 }), warBeast({ high: 6, load: 'cage', at: [-22, 0, 60], yaw: T - 0.8 }), spikeGate({ high: 9, ajar: 0.4, at: [-42, 0, 66], yaw: T }));
    a.add(longhouse({ long: 26, at: [66, 0, 108], yaw: T - 0.6 }), tower({ high: 24, at: [40, 0, 104], yaw: T }), tuskGate({ high: 22, pairs: 3, at: [14, 0, 100], yaw: T }), furnace({ high: 18, at: [-14, 0, 104], yaw: T }), ribs({ long: 40, high: 18, at: [-46, 0, 112], yaw: T - 0.5 }), temple({ high: 60, smoke: 130, guards: true, at: [10, 0, 215], yaw: T }), banner({ long: 40, at: [-70, 0, 170], yaw: T }), banner({ long: 40, at: [92, 0, 170], yaw: T, seed: 3 }), chain([-90, 52, 200], [-40, 4, 150], { link: 3.4, sag: 6 }), chain([110, 46, 190], [70, 2, 150], { link: 3.4, sag: 6, end: 'clamp' }));
    out.push(only(a, 'sheet'));
    // A camp by day.
    const road: [number, number][] = [[-14, -4], [-7, 20], [2, 46], [8, 74], [9, 120], [9, 190]]; b.add(tuskGate({ high: 16, at: [5, h(5, 58), 58], yaw: T }), palisade([[-120, 74], [-60, 62], [-9, 58]], { high: 7, on: h }), palisade([[19, 58], [70, 60], [130, 84]], { high: 7, on: h }), many(tower({ high: 21 }), [{ at: [-14, h(-14, 62), 62], yaw: T }, { at: [24, h(24, 62), 62], yaw: T }, { at: [92, h(92, 72), 72], yaw: T }, { at: [-84, h(-84, 70), 70], yaw: T }]), temple({ high: 44, smoke: 110, guards: true, at: [10, h(10, 225), 225], yaw: T, s: 1 }));
    b.add(longhouse({ long: 24, at: [-34, h(-34, 104), 104], yaw: T - 0.9, seed: 2 }), longhouse({ long: 30, at: [50, h(50, 112), 112], yaw: T + 0.8, seed: 3 }), longhouse({ long: 22, at: [-62, h(-62, 130), 130], yaw: T - 0.5, seed: 4 }), longhouse({ long: 24, at: [86, h(86, 130), 130], yaw: T + 0.5, seed: 5 }), furnace({ high: 17, at: [-92, h(-92, 120), 120], yaw: T }), drum({ high: 10, at: [31, h(31, 84), 84], yaw: T + 0.35 }), maskRing({ high: 6, middle: 'stone', at: [-14, h(-14, 86), 86], yaw: T - 0.5 }), cages({ high: 6.5, how: 'row', n: 4, full: true, at: [18.5, h(18.5, 40), 40], yaw: T + 0.5 }), warBeast({ high: 6, at: [-13.5, h(-13.5, 31), 31], yaw: 0.35 }), banner({ long: 13, at: [23, h(23, 27), 27], yaw: T + 0.3 }), banner({ long: 11, at: [-22, h(-22, 46), 46], yaw: T - 0.3, seed: 4 }), torches([[-3, 24], [7, 50]], { on: h, both: 9, every: 9 }), procession(road, { n: 26, who: 'caught', on: h }), kneeling({ x: 10, z: 200, r0: 24, r1: 60, n: 260, from: 110, to: 250, on: h }));
    out.push(only(b, 'day', 'dusk')); void at; return out;
  },
  shots: { sheet: { x: 6, y: 17, z: -22, pitch: 1.5, fov: 52, t: 0.42 }, day: { x: 2, y: 5.4, z: 2, pitch: 7.5, fov: 56, t: 0.33 }, dusk: { x: 2, y: 5.4, z: 2, pitch: 7.5, fov: 56, t: 0.835, bloom: 1.4 } },
};
export default concept;
