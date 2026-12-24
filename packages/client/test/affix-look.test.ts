import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENEMY_ABILITIES } from '@frontier/shared';
import { createCharacter } from '../src/render/characters/index.ts';
import { AFFIX_LOOK } from '../src/render/materials/toon.ts';

const STILL = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
const spawn = (def: string) => createCharacter({ kind: def === 'warrior' ? 'player' : 'enemy', def, seed: 3, scale: 1, level: 1 });
const skin = (v: ReturnType<typeof spawn>): THREE.SkinnedMesh => { let m: THREE.SkinnedMesh | null = null; v.object.traverse((o) => { if (o instanceof THREE.SkinnedMesh) m ??= o; }); return m!; };
/** The number the shader reads: affix id plus a phase or level below one. */
const look = (v: ReturnType<typeof spawn>): number => skin(v).skeleton.boneMatrices![15]!;

describe('affix looks', () => {
  it('nobody has one unless told so', () => {
    for (const def of ['warrior', 'skirmisher', 'brute', 'worldboss']) { const v = spawn(def); v.update(0.1, STILL); expect(look(v), def).toBe(0); }
  });

  it('shows the right one, keeps it on the corpse, and takes it off again', () => {
    for (const [affix, id] of Object.entries(AFFIX_LOOK) as [keyof typeof AFFIX_LOOK, number][]) {
      const v = spawn('brute');
      v.setAffix!(affix, true);
      for (let i = 0; i < 40; i++) { v.update(0.05, STILL); expect(Math.floor(look(v)), affix).toBe(id); }
      v.setDead(true); v.update(0.05, STILL);
      expect(Math.floor(look(v)), affix).toBe(id);
      v.setAffix!(null); v.update(0.05, STILL);
      expect(look(v)).toBe(0);
    }
  });

  it('draws the same meshes with and without', () => {
    const count = (v: ReturnType<typeof spawn>) => { let n = 0; v.object.traverse((o) => { if (o instanceof THREE.Mesh) n++; }); return n; };
    const plain = spawn('champion'), marked = spawn('champion');
    marked.setAffix!('burning');
    expect(count(marked)).toBe(count(plain));
    expect(skin(marked).material).toBe(skin(plain).material);
  });

  it('the corpse burns as long as the blast takes', () => {
    expect(ENEMY_ABILITIES.e_burning_death).toMatchObject({ castMs: 1400, area: { r: 3 } });
  });
});

describe('skeleton', () => {
  it('has new matrices to send only after a new pose', () => {
    // What sending them means is in skeleton-upload.test.ts.
    const v = spawn('skirmisher'), skeleton = skin(v).skeleton as unknown as { dirty: boolean };
    skeleton.dirty = false;
    v.object.position.x += 3; skin(v).skeleton.update();
    expect(skeleton.dirty).toBe(false);
    v.update(0.016, STILL);
    expect(skeleton.dirty).toBe(true);
  });
});
