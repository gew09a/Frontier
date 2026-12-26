import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCharacter } from '../src/render/characters/index.ts';

/** Where a body is drawn, against where it stands. */
const drawnAt = (o: THREE.Object3D): THREE.Vector3[] => { const out: THREE.Vector3[] = []; o.traverse((c) => { if ((c as THREE.SkinnedMesh).isSkinnedMesh) out.push(new THREE.Vector3().setFromMatrixPosition(c.matrixWorld)); }); return out; };

describe('a body is drawn where it stands', () => {
  for (const [what, kind, def] of [['a player', 'player', 'warrior'], ['an enemy', 'enemy', 'wolf']] as const) {
    it(`${what} that walks while an effect hangs on it`, () => {
      const scene = new THREE.Scene(); scene.matrixAutoUpdate = false;
      const v = createCharacter({ kind, def, seed: 1, scale: 1, level: 5 }), at = new THREE.Vector3();
      scene.add(v.object); scene.updateMatrixWorld();
      for (let i = 1; i <= 5; i++) {
        // As in Actors.stand(): only whoever has moved is given a new place.
        v.object.matrixAutoUpdate = false; v.object.position.set(i, 0, 2 * i); v.object.updateMatrix(); v.object.matrixWorldNeedsUpdate = true;
        // Sparks on a hand, stars round a head: they ask where it is before the picture is drawn.
        v.getAnchor('head', at); expect(at.x).toBeCloseTo(i, 0);
        scene.updateMatrixWorld();
        const drawn = drawnAt(v.object); expect(drawn.length).toBeGreaterThan(0);
        for (const p of drawn) { expect(p.x).toBeCloseTo(i, 5); expect(p.z).toBeCloseTo(2 * i, 5); }
      }
      v.dispose();
    });
  }
});
