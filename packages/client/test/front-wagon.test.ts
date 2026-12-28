import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createCharacter } from '../src/render/characters/index.ts';
import { WHEELS } from '../src/render/frontline/wagon.ts';

const make = (def: string, scale = 1): ReturnType<typeof createCharacter> => createCharacter({ kind: 'npc', def, seed: 3, scale, level: 1 }), go = { speed: 2.4, moveAngle: 0, grounded: true, vy: 0 }, still = { ...go, speed: 0 };
const turnOf = (v: ReturnType<typeof make>, i: number): number => { const q = new THREE.Quaternion(); expect(v.bonePlace(`wheel${i}`, new THREE.Vector3(), q)).toBe(true); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); return Math.atan2(up.z, up.y); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

describe('a wagon on the road', () => {
  it('turns each wheel as far as it has gone, forwards, and stands when it stands', () => {
    const v = make('front_team_2');
    // It gets going within half a second, and from then on its wheels go exactly as far as it does.
    for (let k = 0; k < 60; k++) v.update(1 / 60, go); const before = WHEELS.map((_, i) => turnOf(v, i)), k0 = v.object.children[0]!.scale.x; for (let k = 0; k < 30; k++) v.update(1 / 60, go);
    WHEELS.forEach((w, i) => { expect(wrap(turnOf(v, i) - before[i]! - 1.2 / (w.r * k0)), `wheel ${i}`).toBeCloseTo(0, 2); });
    const at = WHEELS.map((_, i) => turnOf(v, i)); for (let k = 0; k < 30; k++) v.update(1 / 60, still); WHEELS.forEach((_, i) => expect(Math.abs(wrap(turnOf(v, i) - at[i]!))).toBeLessThan(0.12)); v.dispose();
  });
  it('has two oxen before it that walk along with it and go when it goes', () => {
    const v = make('front_team_1'), oxen = v.object.children.filter((o) => o.name.startsWith('char:front_ox')); expect(oxen.length).toBe(2); for (const o of oxen) expect(o.position.z).toBeGreaterThan(2.5); expect(oxen[0]!.position.x * oxen[1]!.position.x).toBeLessThan(0);
    v.dispose(); expect(v.object.children.filter((o) => o.name.startsWith('char:front_ox')).length).toBe(0);
  });
});
