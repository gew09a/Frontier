import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCharacter } from '../src/render/characters/index.ts';
import { CLASS_IDS } from '@frontier/shared';
import { CH } from '../src/render/characters/channels.ts';
import { SEAT } from '../src/render/characters/clips/ride.ts';
import { CLASSIC } from '../src/render/characters/outfits/dress.ts';
import { animsFor } from '../src/render/characters/outfits/stance.ts';
import type { Looks } from '../src/render/characters/outfits/types.ts';
import { mountUp } from '../src/render/characters/mounted.ts';
import { definitionFor } from '../src/render/characters/registry.ts';
import { BEASTS } from '../src/render/characters/registryBeasts.ts';
import { createRig, instantiateRig } from '../src/render/characters/rig.ts';
import { createAnimator } from '../src/render/characters/animator.ts';
import { BEAST_VOICES } from '../src/audio/beasts.ts';
import { material } from '../src/audio/table.ts';
import type { CharacterAction } from '../src/contracts.ts';

const ids = Object.keys(BEASTS), still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 }, aloft = { speed: 14, moveAngle: 0, grounded: false, vy: 0, flying: true };
const make = (def: string, kind: 'enemy' | 'player' = 'enemy') => createCharacter({ kind, def, seed: 5, scale: 1, level: 1 });
/** Every joint of a live skeleton, through the texture the shaders read. */
const sound = (v: { object: THREE.Object3D }): boolean => {
  let ok = true;
  v.object.traverse((o) => { if (o instanceof THREE.SkinnedMesh) for (const x of o.skeleton.boneMatrices as Float32Array) if (!Number.isFinite(x) || Math.abs(x) > 80) ok = false; });
  return ok;
};
const ACTIONS: readonly CharacterAction[] = ['attack', 'attack2', 'swing', 'slam', 'shout', 'throw', 'shoot', 'nova', 'dash', 'bless', 'bash', 'hit'];

describe('the bestiary', () => {
  it.each(ids)('%s: a parent before every child, weights that add up, and a skin that is closed over its bones', (id) => {
    const def = definitionFor(id, 'enemy'), rig = createRig(def.rig), seen = new Set<number>();
    expect(rig.names.length).toBeLessThanOrEqual(255);
    expect(new Set(rig.names).size).toBe(rig.names.length);
    for (const i of rig.order) { const p = rig.parent[i]!; if (p >= 0) expect(seen.has(p), `${rig.names[i]} before ${rig.names[p]}`).toBe(true); seen.add(i); }
    expect(seen.size).toBe(rig.names.length);
    const v = make(id), mesh = v.object.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh, w = mesh.geometry.getAttribute('skinWeight'), at = mesh.geometry.getAttribute('skinIndex'), pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < w.count; i++) {
      expect(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1)).toBeLessThan(1e-3);
      expect(Math.max(at.getX(i), at.getY(i), at.getZ(i), at.getW(i))).toBeLessThan(rig.names.length);
      expect(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))).toBe(true);
    }
    // Size: what a content author reads off `height` has to be what stands there.
    mesh.geometry.computeBoundingBox();
    expect(mesh.geometry.boundingBox!.max.y).toBeGreaterThan(def.height * 0.6);
    expect(mesh.geometry.boundingBox!.max.y).toBeLessThan(def.height * 1.7);
    expect(v.triangles, 'triangles').toBeLessThanOrEqual(def.height > 4 || def.reach ? 18000 : 9300);
    v.dispose();
  });

  it.each(ids)('%s stands, walks, flies if it can, does everything it knows, and dies', (id) => {
    const v = make(id), run = (s: number, m: Parameters<typeof v.update>[1] = still) => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, m); expect(sound(v), id).toBe(true); };
    run(9);
    v.setCombat(true);
    run(1, { ...still, speed: 2 }); run(1, { ...still, speed: 7 });
    for (const a of ACTIONS) { v.play(a); run(0.5); }
    for (const kind of ['throw', 'slam', 'shout', 'channel', 'swing', 'nova', 'dash', 'bless', 'shoot']) { for (const p of [0, 0.4, 1]) { v.setCasting({ school: 'shadow', kind }, p); run(0.1); } v.setCasting(null); run(0.3); }
    if (definitionFor(id, 'enemy').anim.flight) { run(2, aloft); run(1, { ...aloft, vy: -9 }); run(1, still); }
    const at = new THREE.Vector3();
    for (const a of ['head', 'chest', 'handR', 'handL', 'muzzle', 'feet'] as const) { v.getAnchor(a, at); expect(at.length(), `${id} ${a}`).toBeLessThan(40); }
    v.getAnchor('head', at); expect(at.y, `${id} head`).toBeGreaterThan(0.1);
    v.setDead(true); run(4);
    v.getAnchor('chest', at); expect(at.y, `${id} corpse`).toBeGreaterThan(-0.3); expect(at.y, `${id} corpse`).toBeLessThan(v.height * 0.62);
    v.setDead(false); run(0.5);
    v.dispose();
  });

  it('has a voice for every body, and a borrowed body lends its own', () => { for (const id of ids) { expect(BEAST_VOICES[id], id).toBeDefined(); expect(material(id)).toBe(BEAST_VOICES[id]!.hit); } });

  it.each(ids)('%s has a clip for whatever content may ask of it', (id) => {
    const { anim } = definitionFor(id, 'enemy');
    for (const k of ['attack', 'swing', 'slam', 'shout', 'throw'] as const) expect(anim.clips[k]?.length, `${id} ${k}`).toBeGreaterThan(0);
    for (const k of ['channel', 'slam', 'shout', 'throw']) expect(anim.casts[k] ?? anim.casts.channel, `${id} cast ${k}`).toBeDefined();
  });
});

describe('the riding wyvern', () => {
  it.each(['warrior', 'mage', 'ranger'])('carries a %s in the saddle on the ground and in the air', (who) => {
    const v = mountUp(make(who, 'player'), who, make('mount_wyvern')), seat = new THREE.Vector3(), turn = new THREE.Quaternion(), chest = new THREE.Vector3();
    for (const m of [still, { ...still, speed: 5 }, aloft, { ...aloft, speed: 0 }]) {
      for (let i = 0; i < 60; i++) v.update(1 / 30, m);
      expect(sound(v)).toBe(true);
      expect(v.mount.bonePlace('seat', seat, turn)).toBe(true);
      // Somebody sits on that saddle, not beside it.
      v.getAnchor('chest', chest).applyMatrix4(v.object.matrixWorld.clone().invert());
      expect(chest.distanceTo(seat)).toBeLessThan(1.1); expect(chest.y).toBeGreaterThan(seat.y);
    }
    const r = v.dismount();
    for (let i = 0; i < 30; i++) r.update(1 / 30, still);
    expect(r.object.position.y).toBeCloseTo(0);
  });

  it('is ridden with anything in the hands, and the seat changes with the weapon', () => {
    for (const cls of CLASS_IDS) for (const grip of ['fists', 'one', 'shield', 'pair', 'two', 'staff', 'wand', 'bow'] as const) {
      const p = animsFor(cls, grip).saddle!;
      expect(p, `${cls} ${grip}`).toBeDefined(); expect([...p].every(Number.isFinite), `${cls} ${grip}`).toBe(true);
      // Both feet in the stirrups, whatever the hands do.
      expect(p[CH.fRz]).toBeCloseTo(SEAT.ahead); expect(p[CH.fLy]).toBeCloseTo(definitionFor(cls, 'player').rig.hipY - SEAT.drop);
    }
    const v = mountUp(make('warrior', 'player'), 'warrior', make('mount_wyvern')), hand = new THREE.Vector3(), bow = new THREE.Vector3();
    for (let i = 0; i < 60; i++) v.update(1 / 30, aloft);
    v.getAnchor('handL', hand);
    v.setGear({ ...CLASSIC.warrior, offhand: undefined, mainhand: 'mainhand/bow_classic/hero_moss' } as Looks, true);
    for (let i = 0; i < 60; i++) v.update(1 / 30, aloft);
    expect(sound(v)).toBe(true); expect(v.getAnchor('handL', bow).distanceTo(hand)).toBeGreaterThan(0.1);
  });
  it('lies down when it is dead: head and wings on the ground, not under it', () => {
    for (const id of ids) {
      const def = definitionFor(id, 'enemy'), rig = createRig(def.rig), inst = instantiateRig(rig), a = createAnimator(rig, inst, def.anim, 5, 1), at = new THREE.Vector3(), head = rig.index.head!;
      const top = (bone: number): number => { inst.commit(); inst.carry(bone, rig.rest[bone * 3]!, rig.rest[bone * 3 + 1]!, rig.rest[bone * 3 + 2]!, at); return at.y; };
      for (let i = 0; i < 30; i++) a.update(1 / 30, { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0 });
      const stood = top(head);
      a.dead(true, false);
      for (let i = 0; i < 180; i++) a.update(1 / 30, { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0 });
      // Four of them sink down rather than fall over; none of them keeps its head up.
      expect(top(head), id).toBeLessThan(stood * 0.62); expect(top(head), id).toBeGreaterThan(-0.12);
      // Wings that flap by themselves end flat, with their upper side up.
      const wing = rig.index.wingAL ?? rig.index.fwL;
      if (wing !== undefined) { const low = top(wing); inst.carry(wing, rig.rest[wing * 3]!, rig.rest[wing * 3 + 1]! + 1, rig.rest[wing * 3 + 2]!, at); expect(at.y - low, id).toBeGreaterThan(0.8); }
    }
  });
  it('beats its wings: they go up and down in the air and stay folded on the ground', () => {
    const def = definitionFor('mount_wyvern', 'npc'), rig = createRig(def.rig), inst = instantiateRig(rig), a = createAnimator(rig, inst, def.anim, 1, 3), tip = rig.index.f0bL!, v = new THREE.Vector3();
    const reach = (flying: boolean): { up: number; out: number } => {
      let lo = Infinity, hi = -Infinity, out = 0;
      // Ready for a fight: nobody stretches just because he is bored.
      a.combat(true);
      for (let i = 0; i < 180; i++) { a.update(1 / 60, { speed: 0, moveAngle: 0, grounded: !flying, vy: 0, yaw: 0, flying }); inst.commit(); if (i < 70) continue; inst.carry(tip, rig.rest[tip * 3]!, rig.rest[tip * 3 + 1]!, rig.rest[tip * 3 + 2]!, v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); out = Math.max(out, v.x); }
      return { up: hi - lo, out };
    };
    expect(reach(false).out).toBeLessThan(1.6);
    const air = reach(true);
    expect(air.up).toBeGreaterThan(1.2); expect(air.out).toBeGreaterThan(2.4);
    expect(reach(false).out).toBeLessThan(1.6);
  });
});

describe('tint', () => {
  const colours = (tint?: readonly [string, number]) => { const v = createCharacter({ kind: 'enemy', def: 'drake', seed: 5, scale: 1, level: 1, ...(tint ? { tint } : {}) }), m = v.object.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh; return { geo: m.geometry, c: m.geometry.getAttribute('color').array }; };
  const spread = (c: ArrayLike<number>) => { const l: number[] = []; for (let i = 0; i < c.length; i += 3) l.push(c[i]! * 0.2126 + c[i + 1]! * 0.7152 + c[i + 2]! * 0.0722); l.sort((a, b) => a - b); return Math.log(l[Math.floor(l.length * 0.95)]! / Math.max(0.002, l[Math.floor(l.length * 0.05)]!)); };
  it('colours a body, keeps its lights apart from its darks, and shares everything else', () => {
    const plain = colours(), blue = colours(['#3050c0', 0.7]);
    let warm = 0, cold = 0;
    for (let i = 0; i < plain.c.length; i += 3) { warm += plain.c[i]! - plain.c[i + 2]!; cold += blue.c[i]! - blue.c[i + 2]!; }
    expect(cold).toBeLessThan(warm);
    expect(spread(blue.c)).toBeGreaterThan(spread(plain.c) * 0.8);
    expect(blue.geo.getAttribute('position')).toBe(plain.geo.getAttribute('position'));
    expect(colours(['#3050c0', 0.7]).geo).toBe(blue.geo);
    expect(Math.max(...Array.from(blue.c))).toBeLessThanOrEqual(1.0001);
  });
});
