import * as THREE from 'three';
import { SANDBOX, hashString, type ClassId } from '@frontier/shared';
import type { CharacterView } from '../contracts.ts';
import { createCharacter } from '../render/characters/index.ts';
import type { Game } from './Game.ts';

export interface EntryScene {
  show(classId: ClassId): void;
  dispose(): void;
}

/** The real world behind the entry form, with the chosen class standing in it. */
export function createEntryScene(game: Game): EntryScene {
  const { scene, camera } = game.renderer;
  const at = SANDBOX.spawn;
  const y = SANDBOX.height(at.x, at.z);
  const look = new THREE.Vector3();
  const idle = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const views = new Map<ClassId, CharacterView>();
  let current: CharacterView | null = null;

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
    current?.update(dt, idle);
  });

  return {
    show(classId) {
      if (current) scene.remove(current.object);
      let v = views.get(classId);
      if (!v) {
        try { v = createCharacter({ kind: 'player', def: classId, seed: hashString(classId), scale: 1, level: 1 }); } catch (err) { console.error(err); return; }
        v.object.position.set(at.x, y, at.z);
        v.object.rotation.y = 0.35;
        views.set(classId, v);
      }
      current = v;
      scene.add(v.object);
    },
    dispose() {
      game.setBackdrop(null);
      for (const v of views.values()) { scene.remove(v.object); v.dispose(); }
      views.clear();
      current = null;
    },
  };
}
