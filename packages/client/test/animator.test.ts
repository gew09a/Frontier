import { describe, expect, it } from 'vitest';
import { createCharacter } from '../src/render/characters/index.ts';
import * as THREE from 'three';

const still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
const make = (def = 'warrior') => createCharacter({ kind: 'player', def, seed: 1, scale: 1, level: 1 });
const hand = (v: ReturnType<typeof make>) => { v.object.updateMatrixWorld(true); return v.getAnchor('handR', new THREE.Vector3()); };

describe('strike timing', () => {
  /** Frames until the strike pose has landed. */
  const land = (contactMs: number, dt = 1 / 60) => {
    const v = make();
    v.strike('slam', contactMs / 1000);
    let ms = 0;
    while (v.winding && ms < 3000) { v.update(dt, still); ms += dt * 1000; }
    return ms;
  };

  it.each([60, 130, 200, 310, 450])('lands its contact pose after %d ms, to the frame', (ms) => {
    expect(Math.abs(land(ms) - ms)).toBeLessThanOrEqual(17);
  });

  it('starts moving in the first frames however late the contact is', () => {
    const v = make();
    for (let i = 0; i < 30; i++) v.update(1 / 60, still);
    const rest = hand(v).clone();
    v.strike('slam', 0.45);
    for (let i = 0; i < 5; i++) v.update(1 / 60, still);
    expect(hand(v).distanceTo(rest)).toBeGreaterThan(0.08);
  });

  it('can be re-aimed on the way, and lands even while frozen', () => {
    const v = make();
    v.strike('slam', 0.4);
    v.update(1 / 60, still);
    v.retime(0);
    v.update(0, still);
    expect(v.winding).toBe(false);
  });

  it('recoils away from the blow', () => {
    const lean = (push: number) => {
      const v = make();
      for (let i = 0; i < 20; i++) v.update(1 / 60, still);
      const a = v.getAnchor('head', new THREE.Vector3()).clone();
      v.hit(1, push);
      for (let i = 0; i < 4; i++) v.update(1 / 60, still);
      v.object.updateMatrixWorld(true);
      return v.getAnchor('head', new THREE.Vector3()).z - a.z;
    };
    // Facing +z: a hit from the front pushes the head back (-z), one from behind throws it forward.
    expect(lean(Math.PI)).toBeLessThan(-0.02);
    expect(lean(0)).toBeGreaterThan(lean(Math.PI) + 0.03);
  });
});
