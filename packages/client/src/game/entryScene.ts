import * as THREE from 'three';
import { CLASS_IDS, SANDBOX, hashString, type ClassId } from '@frontier/shared';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';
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
  const views = new Map<string, FrontierCharacter>();
  const standing: { key: string; who: Somebody; view: FrontierCharacter }[] = [];
  const make = ({ classId, name, gear }: Somebody): FrontierCharacter => createCharacter({ kind: 'player', def: classId, seed: hashString(name), scale: 1, level: 1, gear: gear ?? null });
  /** His own body has come (render/models): he takes the place of the one of ours who stood there for him. */
  const change = (s: (typeof standing)[number]): void => {
    const was = s.view, now = make(s.who); if (now.awaits) { now.dispose(); return; }
    now.object.position.copy(was.object.position); now.object.rotation.copy(was.object.rotation); scene.remove(was.object); was.dispose(); scene.add(now.object); views.set(s.key, (s.view = now));
  };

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
    for (const s of standing) { if (s.view.awaits?.(0)) change(s); s.view.update(dt, idle); }
  });

  return {
    show(who) {
      for (const s of standing) scene.remove(s.view.object);
      standing.length = 0;
      const cast: Somebody[] = who === 'everyone' ? CLASS_IDS.map((c) => ({ classId: c, name: c })) : [typeof who === 'string' ? { classId: who, name: who } : who];
      for (const one of cast) {
        const { classId, name, gear } = one, key = `${classId}/${name}`;
        let v = views.get(key);
        if (!v) {
          try { v = make(one); } catch (err) { console.error(err); continue; }
          views.set(key, v);
        } else v.setGear(gear ?? null);
        const [dx, dz, yaw] = who === 'everyone' ? PARTY[classId] : ALONE;
        v.object.position.set(at.x + dx, height(at.x + dx, at.z + dz), at.z + dz);
        v.object.rotation.y = yaw;
        standing.push({ key, who: one, view: v });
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
