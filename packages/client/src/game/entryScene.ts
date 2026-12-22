import * as THREE from 'three';
import { CLASS_IDS, SANDBOX, hashString, type ClassId } from '@frontier/shared';
import type { CharacterView } from '../contracts.ts';
import { createCharacter } from '../render/characters/index.ts';
import type { Game } from './Game.ts';

export type Cast = ClassId | 'everyone';

export interface EntryScene {
  show(who: Cast): void;
  dispose(): void;
}

/** The party on the login screen: offset from the spawn point (right, toward the camera) and facing. */
const PARTY: Readonly<Record<ClassId, readonly [x: number, z: number, yaw: number]>> = { warrior: [0, 0.35, 0.3], mage: [-1.35, -0.75, 0.55], ranger: [1.3, -0.6, 0.05] };
const ALONE = [0, 0, 0.35] as const;

/** The real world behind the entry form, with the chosen class standing in it. */
export function createEntryScene(game: Game): EntryScene {
  const { scene, camera } = game.renderer;
  const at = SANDBOX.spawn;
  const y = SANDBOX.height(at.x, at.z);
  const look = new THREE.Vector3();
  const idle = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const views = new Map<ClassId, CharacterView>();
  const standing: CharacterView[] = [];

  game.showZone(SANDBOX);
  game.setBackdrop((dt, time) => {
    // Slow drift: enough to show depth, too little to notice as motion.
    const a = Math.sin(time * 0.12) * 0.07;
    const wide = camera.aspect > 1.1;
    const dist = wide ? 5.2 : 7;
    camera.position.set(at.x + Math.sin(a + 0.32) * dist, y + 1.75, at.z + Math.cos(a + 0.32) * dist);
    // Aim so the character stands in the free part of the screen: right of the form, or above it on narrow windows.
    look.set(at.x, y + (wide ? 1.15 : -1.1), at.z);
    camera.lookAt(look);
    if (wide) camera.rotateY(0.3 * Math.min(1, camera.aspect / 1.78));
    camera.updateMatrixWorld();
    for (const v of standing) v.update(dt, idle);
  });

  return {
    show(who) {
      for (const v of standing) scene.remove(v.object);
      standing.length = 0;
      for (const classId of who === 'everyone' ? CLASS_IDS : [who]) {
        let v = views.get(classId);
        if (!v) {
          try { v = createCharacter({ kind: 'player', def: classId, seed: hashString(classId), scale: 1, level: 1 }); } catch (err) { console.error(err); continue; }
          views.set(classId, v);
        }
        const [dx, dz, yaw] = who === 'everyone' ? PARTY[classId] : ALONE;
        v.object.position.set(at.x + dx, SANDBOX.height(at.x + dx, at.z + dz), at.z + dz);
        v.object.rotation.y = yaw;
        standing.push(v);
        scene.add(v.object);
      }
    },
    dispose() {
      game.setBackdrop(null);
      for (const v of views.values()) { scene.remove(v.object); v.dispose(); }
      views.clear();
      standing.length = 0;
    },
  };
}
