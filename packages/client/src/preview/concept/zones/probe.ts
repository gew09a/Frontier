import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { growing, sitterHead, statue, trollHead, weathered } from '../figures.ts';
import { terrain } from '../grown.ts';
import { at, grove, paint } from '../kit.ts';
import { crowd } from '../more.ts';
import { POSES } from '../poses.ts';

/** To look at figures by themselves. */
void THREE; void weathered;
const TROLL = { rock: '#7c8790', rock2: '#5d6871', rock3: '#9a9a90', moss: '#5f8a34', moss2: '#94b04a', green: 0.5 }, OLD = { rock: '#a39c92', rock2: '#7f7a78', rock3: '#c0b4a0', moss: '#7d8a3c', moss2: '#a78a54', green: 0.3 };
const zone: Concept = {
  land: { x: -4900, z: -4700, yaw: 0, y: 0 }, sight: 6000, shade: 260, shadeAt: { x: 0, z: 160 },
  build: () => {
    const h = trollHead({ step: 0.05, open: 1 }), T = { thick: 1.05, belly: 1.05, arm: 1.05, eyes: h.eyes, teeth: h.teeth, step: 1.1 }, out: THREE.Object3D[] = [terrain(() => 12, paint('#8a9a5a', '#a08a6a', { size: 30 }), { to: 2500 })];
    const a = statue(POSES.waking, h.mass, 14, TROLL, T), b = statue(POSES.step, h.mass, 14, TROLL, T), c = statue(POSES.climb, h.mass, 14, TROLL, T), d = statue(POSES.bargain, h.mass, 14, TROLL, T);
    [a, b, c, d].forEach((s, i) => out.push(at(s.group, 165 - i * 105, 12, 210, i === 2 ? 0 : Math.PI + 0.2)));
    out.push(grove(growing(a.skins, 30, 3, { at: [165, 12, 210], yaw: Math.PI + 0.2, up: 0.8, ok: (_x, y) => y > 50 }).map((p) => ({ kind: 'spruce', at: p.at, s: 0.35 + 0.3 * p.k, look: Math.floor(p.k * 9) }))));
    const S = sitterHead({ seed: 1 }), S2 = sitterHead({ seed: 4, crown: 6 }), B = { thick: 1, step: 1.1, noLegs: true, beds: 0.55, rough: [0.7, 16] as const, hand: 1.15 };
    for (const [i, p] of [POSES.sitting, POSES.asking, POSES.sunk].entries()) out.push(at(statue(p, i % 2 ? S2 : S, 17, OLD, B).group, 90 - i * 100, 12, 90, Math.PI)); out.push(at(statue(POSES.walking, S, 14, OLD, { ...B, noLegs: false }).group, -230, 12, 260, Math.PI + 0.8));
    const horses = ['mount_horse_brown', 'mount_horse_black', 'mount_horse_grey']; for (let i = 0; i < 3; i++) out.push(crowd(horses[i]!, [['run', 0.2 + i * 0.13], 'idle'], [{ at: [6 - i * 4, 12, 22], yaw: 1.3 }, { at: [6 - i * 4, 12, 28], yaw: 1.3 }]));
    ['folk_huntress', 'folk_child', 'elder_stag', 'royal_stag', 'elk', 'rag_elk', 'frost_elemental', 'wolf', 'lantern_moth'].forEach((u, i) => { try { out.push(crowd(u, ['idle'], [{ at: [16 - i * 4, 12, 34], yaw: Math.PI - 0.6 }])); } catch (e) { console.log(String(e)); } });
    return out;
  },
  shots: { hero: { x: 0, y: 60, z: -60, pitch: 2, fov: 58, t: 0.36 }, two: { x: 0, y: 15, z: 8, pitch: 2, fov: 58, t: 0.36 }, three: { x: 150, y: 74, z: 118, yaw: 4, pitch: 0, fov: 45, t: 0.36 } },
};
export default zone;
