import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { paint, solid } from '../kit.ts';
import { lots } from '../stuff.ts';
const L = ['vhar_hall', 'vhar_mast', 'vhar_gate', 'vhar_tower', 'vhar_seat', 'vhar_loft', 'vhar_row', 'vhar_great', 'vhar_wargate', 'vhar_wargate_high', 'vhar_wargate_great', 'vhar_furnace', 'host_hall', 'host_tower', 'host_beacon', 'host_pavilion', 'host_kiln', 'host_crane', 'host_cage', 'host_banner', 'host_barracks', 'host_forge', 'host_engine', 'host_tent', 'host_wagon', 'host_hearth', 'kiln_great', 'kiln_tower', 'kiln_seat', 'host_gatehouse', 'cage_wagon', 'gibbet', 'bone_totem', 'ribs', 'war_banner'];
const concept: Concept = { land: { x: -8000, z: 0, yaw: -120 }, empty: true, build: () => { const o: THREE.Object3D[] = [solid(new THREE.PlaneGeometry(900, 900, 60, 60).rotateX(-Math.PI / 2), paint('#8a8478'))]; L.forEach((k, i) => { try { const row = Math.floor(i / 9), big = k.startsWith('kiln') ? 0.35 : 1; o.push(...lots(k as never, [{ at: [84 - (i % 9) * 21, 0, 60 + row * 34], yaw: Math.PI + 0.5, s: big, look: 0 }])); } catch { /* not there */ } }); return o; }, shots: { hero: { x: 0, y: 34, z: -20, pitch: -17, fov: 48, t: 0.6, shade: { half: 120, ahead: 90 } } } };
export default concept;
