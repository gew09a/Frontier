import * as THREE from 'three';
import { CLASS_IDS, SANDBOX, hashString, type ClassId } from '@frontier/shared';
import type { CharacterView } from '../contracts.ts';
import { createCharacter } from '../render/characters/index.ts';
import { createLookout } from '../render/env/lookout.ts';
import { PAINTED } from '../render/materials/look.ts';
import type { Game } from './Game.ts';

/** Somebody of mine: the face comes with the name, the clothes from the server. Without `gear`: the class as everybody knows it. */
export interface Somebody { classId: ClassId; name: string; gear?: Readonly<Record<string, string>> | null }
export type Cast = ClassId | 'everyone' | Somebody;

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
  // The first look keeps the field it always had.
  const lookout = PAINTED ? createLookout() : null, height = lookout?.height ?? SANDBOX.height;
  const at = lookout ? { x: 0, z: 0 } : SANDBOX.spawn;
  const y = height(at.x, at.z);
  const look = new THREE.Vector3();
  const idle = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  /** Everybody who has stood here, by who they are and what they wore. */
  const views = new Map<string, CharacterView>();
  const standing: CharacterView[] = [];

  if (lookout) game.showScene(lookout); else game.showZone(SANDBOX);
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
      const cast: Somebody[] = who === 'everyone' ? CLASS_IDS.map((c) => ({ classId: c, name: c })) : [typeof who === 'string' ? { classId: who, name: who } : who];
      for (const { classId, name, gear } of cast) {
        const key = `${classId}/${name}`;
        let v = views.get(key);
        if (!v) {
          try { v = createCharacter({ kind: 'player', def: classId, seed: hashString(name), scale: 1, level: 1, gear: gear ?? null }); } catch (err) { console.error(err); continue; }
          views.set(key, v);
        } else v.setGear?.(gear ?? null);
        const [dx, dz, yaw] = who === 'everyone' ? PARTY[classId] : ALONE;
        v.object.position.set(at.x + dx, height(at.x + dx, at.z + dz), at.z + dz);
        v.object.rotation.y = yaw;
        standing.push(v);
        scene.add(v.object);
      }
    },
    dispose() {
      game.setBackdrop(null); lookout?.dispose();
      for (const v of views.values()) { scene.remove(v.object); v.dispose(); }
      views.clear();
      standing.length = 0;
    },
  };
}
