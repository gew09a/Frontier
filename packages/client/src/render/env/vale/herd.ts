import * as THREE from 'three';
import { fieldRanks } from '../../characters/ranks.ts';
import { createCharacterView, type FrontierCharacter } from '../../characters/view.ts';
import { SMALL } from '../../models/cast/beasts.ts';
import { missed, modelled, type Role } from '../../models/cast/index.ts';
import { ask } from '../../models/dress.ts';
import { art } from '../../models/store.ts';

/**
 * Small animals that somebody has modelled by hand (render/models) in the place of ours. Whoever moves hens and rabbits about (company.ts, life.ts)
 * puts them on a stage and need not know who plays: as long as there is no model, or it is not here yet, the one of the batch does; as soon as it
 * is, a body with bones steps in, walks as fast as it is moved, grazes, pecks, and stands in the ranks with all others of its kind.
 */
export interface Stage {
  addInstance(geometry: number): number; setVisibleAt(id: number, on: boolean): unknown; setGeometryIdAt(id: number, geometry: number): unknown; setMatrixAt(id: number, m: THREE.Matrix4): unknown;
  /** What it is now, and whether it has its nose in something. */
  becomes?(id: number, name: string, busy: boolean): void;
  /** Somebody with bones plays this one: he hops by himself. */
  plays?(name: string): boolean;
}
export interface Herd extends Stage {
  /** Belongs into the scene, at its origin. */
  readonly object: THREE.Group;
  plays(name: string): boolean; becomes(id: number, name: string, busy: boolean): void;
  update(dt: number): void; dispose(): void;
}
interface Part { role: Role; usual: number; /** Off the stage, and since when: they come back, or they give their model back. */ idle: FrontierCharacter[]; since: number }
interface Slot { name: string; busy: boolean; on: boolean; m: THREE.Matrix4; view: FrontierCharacter | null; part: Part | null; x: number; z: number; speed: number; fresh: boolean; batch: boolean }
/** Nobody walks as fast as that: he was put somewhere else. */
const LEAP_M = 3;
/** Whoever is further than that away from the player is nobody here; so nobody who can be fought waits for a rabbit. And how long a kind that is not to be seen keeps its place, seconds. */
const FAR_M = 60, KEEPS_S = 20;
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');

export function createHerd(mesh: Pick<THREE.BatchedMesh, 'addInstance' | 'setVisibleAt' | 'setGeometryIdAt' | 'setMatrixAt'>): Herd {
  const object = new THREE.Group(), slots = new Map<number, Slot>(), parts = new Map<string, Part | null>(), motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0, flying: false };
  let clock = 0; object.name = 'herd';
  const partOf = (name: string): Part | null => {
    let p = parts.get(name);
    if (p === undefined) { const s = Object.hasOwn(SMALL, name) ? SMALL[name]! : null, same = s && [...parts.values()].find((o) => o?.role === s.role); parts.set(name, (p = same ?? (s ? { role: s.role, usual: s.usual, idle: [], since: 0 } : null))); }
    return p;
  };
  const here = (p: Part | null): boolean => { if (!p || !art()) return false; if (ask(p.role.worn, FAR_M) && modelled('small', p.role, p.role.tint)) return true; missed.set(p.role.worn.join('+'), p.role.worn); return false; };
  const leave = (s: Slot): void => { if (!s.view) return; s.view.object.visible = false; s.part!.idle.push(s.view); s.part!.since = clock; s.view = s.part = null; };
  const batch = (id: number, s: Slot, on: boolean): void => { if (s.batch !== on) { s.batch = on; mesh.setVisibleAt(id, on); } };
  return {
    object,
    addInstance(g) { const id = mesh.addInstance(g); slots.set(id, { name: '', busy: false, on: true, m: new THREE.Matrix4(), view: null, part: null, x: 0, z: 0, speed: 0, fresh: true, batch: true }); return id; },
    setVisibleAt(id, on) { const s = slots.get(id)!; if (s.on === on) return; s.on = on; s.fresh = true; if (!on) { leave(s); batch(id, s, false); } },
    setGeometryIdAt(id, g) { mesh.setGeometryIdAt(id, g); },
    becomes(id, name, busy) { const s = slots.get(id)!; s.name = name; s.busy = busy; },
    setMatrixAt(id, m) { slots.get(id)!.m.copy(m); mesh.setMatrixAt(id, m); },
    plays: (name) => here(partOf(name)),
    update(dt) {
      clock += dt; for (const p of parts.values()) if (p && p.idle.length > 0 && clock - p.since > KEEPS_S) for (const v of p.idle.splice(0)) v.dispose();
      for (const [id, s] of slots) {
        if (!s.on) continue;
        const p = partOf(s.name);
        if (!here(p)) { leave(s); batch(id, s, true); continue; }
        if (s.part?.role !== p!.role) { leave(s); s.part = p; s.view = p!.idle.pop() ?? createCharacterView(modelled('small', p!.role, p!.role.tint)!, { kind: 'npc', def: 'small', seed: id * 7919, scale: 1, level: 1 }, undefined, fieldRanks.now); s.view.object.visible = true; object.add(s.view.object); s.fresh = true; }
        batch(id, s, false);
        const v = s.view!, o = v.object; s.m.decompose(P, Q, S); E.setFromQuaternion(Q);
        const gone = Math.hypot(P.x - s.x, P.z - s.z); if (s.fresh || gone > LEAP_M || dt <= 0) { s.speed = 0; s.fresh = false; } else s.speed += (gone / dt - s.speed) * (1 - Math.exp(-dt * 10)); s.x = P.x; s.z = P.z;
        o.position.copy(P); o.rotation.y = E.y; o.scale.setScalar(Math.max(0.01, S.x / p!.usual));
        motion.flying = /Fly$/.test(s.name); motion.grounded = !motion.flying; motion.speed = s.speed / o.scale.x;
        v.setDoing(s.busy ? 'graze' : null);
        v.update(dt, motion);
      }
    },
    dispose() { for (const s of slots.values()) { s.view?.dispose(); s.view = null; } for (const p of parts.values()) for (const v of p?.idle.splice(0) ?? []) v.dispose(); object.removeFromParent(); },
  };
}
