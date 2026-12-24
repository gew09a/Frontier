import { describe, expect, it } from 'vitest';
import { ENEMIES, ENEMY_ABILITIES, PEOPLE, THINGS, VALE_GUARDS, VALE_PERSON_IDS, type AbilityDef, type EnemyId, type School } from '@frontier/shared';
import * as THREE from 'three';
import type { CharacterAction } from '../src/contracts.ts';
import { createAnimator, type ActionKey } from '../src/render/characters/animator.ts';
import { createCharacter } from '../src/render/characters/index.ts';
import { KNOWN_CHARACTERS, definitionFor } from '../src/render/characters/registry.ts';
import { createRig, instantiateRig } from '../src/render/characters/rig.ts';

const everybody = Object.keys(ENEMIES) as EnemyId[], regional = (id: string): boolean => id.includes(':');
const enemies = everybody.filter((id) => !regional(id)), /* Whoever is dead looks like the dead: that body is counted with theirs. */ looks = [...new Set(VALE_PERSON_IDS.map((id) => PEOPLE[id].look))].filter((l) => !(enemies as readonly string[]).includes(l)), things = Object.keys(THINGS).filter((id) => !regional(id) && !THINGS[id as keyof typeof THINGS].look);
/** The regions borrow bodies. One enemy per body, the one that can do most, stands for all who wear it. */
const borrowed = [...everybody.filter(regional).reduce((m, id) => { const b = bodyOf(id), was = m.get(b); if (!was || ENEMIES[was].abilities.length < ENEMIES[id].abilities.length) m.set(b, id); return m; }, new Map<string, EnemyId>()).values()];
function bodyOf(id: EnemyId): string { return (ENEMIES[id] as { body?: string }).body ?? id; }
const still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
type Kind = 'enemy' | 'npc' | 'object';
const make = (def: string, kind: Kind, scale = 1) => createCharacter({ kind, def, seed: 5, scale, level: 1 });
const triangles = (o: THREE.Object3D): number => {
  let n = 0;
  // The outline and the shadow are the same mesh drawn again: the budget counts the body once.
  o.traverse((m) => { if (m instanceof THREE.Mesh) n = Math.max(n, (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3); });
  return n;
};
const finite = (o: THREE.Object3D): boolean => { let ok = true; o.updateMatrixWorld(true); o.traverse((b) => { if (!b.matrixWorld.elements.every(Number.isFinite)) ok = false; }); return ok; };

describe('everybody in Briarvale has a body of their own', () => {
  it('registers every enemy, look and thing by its exact id', () => {
    for (const id of [...enemies.map(bodyOf), ...looks, ...things]) expect(KNOWN_CHARACTERS, id).toContain(id);
    // Those that borrow somebody else's body say so in the data; everybody else has one of their own.
    const plain = enemies.filter((id) => bodyOf(id) === id), own = new Set([...plain, ...looks, ...things].map((id) => definitionFor(id, 'enemy')));
    expect(own.size).toBe(plain.length + looks.length + things.length);
    expect(VALE_GUARDS.length).toBeGreaterThan(0);
    expect(KNOWN_CHARACTERS).toContain('guard');
  });

  it('has a body for whatever the regions send, by a name the register knows', () => {
    for (const id of everybody.filter(regional)) expect(KNOWN_CHARACTERS, `${id} borrows ${bodyOf(id)}`).toContain(bodyOf(id));
    for (const p of Object.values(PEOPLE)) expect(KNOWN_CHARACTERS, `${p.id} looks like ${p.look}`).toContain(p.look);
    for (const t of Object.values(THINGS)) expect(KNOWN_CHARACTERS, `${t.id} looks like ${t.look}`).toContain(t.look ?? t.id);
  });

  it('stays inside the triangle budget', () => {
    // Borrowed bodies have budgets of their own (beasts-bodies.test.ts, monsters.test.ts). A third more than a body of hard facets had: rounds have more sides, and fewer points, because their skin is one.
    for (const id of enemies) expect(triangles(make(id, 'enemy').object), id).toBeLessThanOrEqual(ENEMIES[id].rank !== 'normal' ? 12000 : bodyOf(id) === id ? 6000 : 9300);
    for (const id of looks) expect(triangles(make(id, 'npc').object), id).toBeLessThanOrEqual(4700);
    for (const id of things) expect(triangles(make(id, 'object').object), id).toBeLessThanOrEqual(4700);
  });

  it.each([...enemies.map((id) => [id, 'enemy'] as const), ...borrowed.map((id) => [id, 'enemy'] as const), ...(['sheep', 'tally_post', 'quest_board'] as const).map((id) => [id, 'object'] as const), ...looks.map((id) => [id, 'npc'] as const), ...things.map((id) => [id, 'object'] as const)])('%s lives, fights and falls without a broken bone', (id, kind) => {
    const v = make(id, kind, kind === 'enemy' ? ENEMIES[id as EnemyId].scale : 1), run = (s: number, m = still) => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, m); expect(finite(v.object), id).toBe(true); };
    run(6);
    v.setCombat(true);
    run(1, { ...still, speed: kind === 'enemy' ? ENEMIES[id as EnemyId].chaseSpeed : 2 });
    for (const a of kind === 'enemy' ? ENEMIES[id as EnemyId].abilities : []) {
      const def = ENEMY_ABILITIES[a]!;
      for (const p of [0, 0.5, 1]) { v.setCasting({ school: def.school, kind: def.fx.cast }, p); run(0.1); }
      v.setCasting(null);
      v.strike((def.fx.cast === 'channel' ? 'throw' : def.fx.cast) as CharacterAction, 0.2);
      run(0.5);
    }
    v.play('attack'); v.hit(1, 0); run(0.4);
    v.setDead(true); run(2.5);
    const box = new THREE.Vector3();
    v.object.updateMatrixWorld(true);
    // A corpse lies on the ground: not in it, and not standing. A straw man loses what is on his post, and the post stays.
    if (kind === 'enemy' && !ENEMIES[id as EnemyId].still) { expect(v.getAnchor('chest', box).y, `${id} corpse`).toBeGreaterThan(-0.35 * v.radius); expect(box.y, `${id} corpse`).toBeLessThan(v.height * 0.62); }
    v.setDead(false); run(0.5);
  });
});

describe('casting', () => {
  // A borrowed body may have to make do with its general one (Animator.cast does the same). Nobody stands there with their arms down.
  it('gives every ability a wind-up in the body that uses it', () => {
    for (const id of everybody) {
      const { anim } = definitionFor(bodyOf(id), 'enemy');
      for (const a of ENEMIES[id].abilities) {
        const def: AbilityDef = ENEMY_ABILITIES[a]!;
        if (def.castMs === 0) continue;
        const key = def.fx.cast, casts = anim.casts as Partial<Record<string, unknown>>;
        expect(casts[`${key}:${def.school}` satisfies `${string}:${School}`] ?? casts[key] ?? (bodyOf(id) !== id ? casts.channel : undefined), `${id} ${a} cast`).toBeDefined();
        const strike = (key === 'channel' ? 'throw' : key) as ActionKey, clips = anim.clips as Partial<Record<string, unknown>>;
        expect(clips[`${strike}:${def.school}`] ?? clips[strike] ?? (bodyOf(id) !== id ? clips.attack : undefined), `${id} ${a} strike`).toBeDefined();
      }
    }
  });
});

describe('four legs, eight legs', () => {
  /** Mean speed of feet that are on the ground, in m/s: 0 is perfect, the body's own speed is ice. */
  const slip = (id: EnemyId, speed: number): number => {
    const d = definitionFor(id, 'enemy'), rig = createRig(d.rig), inst = instantiateRig(rig), scale = ENEMIES[id].scale, a = createAnimator(rig, inst, d.anim, scale, 3), dt = 1 / 60;
    const feet = Object.keys(rig.index).filter((n) => /^toe/.test(n)), use = feet.length ? feet : ['footR', 'footL'];
    const last = new Map<string, THREE.Vector3>(), v = new THREE.Vector3();
    let sum = 0, n = 0;
    a.combat(true);
    for (let i = 0; i < 240; i++) {
      a.update(dt, { speed, moveAngle: 0, grounded: true, vy: 0, yaw: 0 }); inst.commit();
      for (const f of use) {
        const b = rig.index[f]!, w = inst.carry(b, rig.rest[b * 3]!, 0, rig.rest[b * 3 + 2]!, v).multiplyScalar(scale).clone(), p = last.get(f);
        w.z += speed * i * dt;
        if (i > 120 && p && w.y < 0.012 * scale && p.y < 0.012 * scale) { sum += Math.hypot(w.x - p.x, w.z - p.z) / dt; n++; }
        last.set(f, w);
      }
    }
    expect(n, `${id} touches the ground at ${speed}`).toBeGreaterThan(0);
    return sum / n;
  };
  it.each(['boar', 'wolf', 'greymaw', 'bear'] as const)('%s does not skate at the speeds the rules give it', (id) => {
    const e = ENEMIES[id];
    for (const s of [e.speed * 0.45, e.speed, e.chaseSpeed]) expect(slip(id, s), `${id} at ${s}`).toBeLessThan(Math.max(0.3, s * 0.12));
  });
});
