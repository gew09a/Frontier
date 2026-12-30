import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNGEONS, type EntityFull, type HidingDef } from '@frontier/shared';
import { createActors } from '../src/game/Actors.ts';
import { createEventBus } from '../src/game/EventBus.ts';
import { GameState } from '../src/game/State.ts';
import type { FrontierCharacter } from '../src/render/characters/index.ts';

const DT = 1 / 60;

/** A camera behind the player, looking north (-z), and bodies that only count what they are asked to do. */
function stage(others: { id: number; z: number }[], sees?: (x: number, z: number) => boolean) {
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900);
  camera.position.set(0, 4, 9);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  const state = new GameState({ serverNow: () => 0, ping: () => 0, gcdStart: () => 0, gcdEnd: () => 0, cooldownEnd: () => 0, cast: () => null, queued: () => null });
  state.setZone('sandbox');
  state.selfId = 1;
  const full = (id: number, z: number): EntityFull => ({ id, k: 'player', d: 'warrior', n: `E${id}`, lvl: 1, x: 0, z, h: 0, yaw: 0, hp: 1, mhp: 1, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 });
  const asked = new Map<string, { calls: number; sec: number; longest: number }>(), dressed: { later: boolean; looks: unknown[] }[] = [];
  const actors = createActors({
    scene: new THREE.Scene(), camera, state, bus: createEventBus(), isHeld: () => false, ...(sees ? { sees } : {}),
    createCharacter(desc) {
      const n = { calls: 0, sec: 0, longest: 0 };
      asked.set(`${desc.seed}`, n);
      const worn = { later: desc.later === true, looks: [desc.gear] as unknown[] };
      dressed.push(worn);
      const noop = () => {};
      return {
        object: new THREE.Group(), height: 1.8, radius: 0.45, footfalls: 0, setDead: noop, setCombat: noop, setStunned: noop, setCasting: noop, setHighlight: noop, setThere: noop, dispose: noop, setGear(g: unknown) { worn.looks.push(g); },
        update(dt: number) { n.calls++; n.sec += dt; n.longest = Math.max(n.longest, dt); },
      } as unknown as FrontierCharacter;
    },
  });
  for (const o of [{ id: 1, z: 0 }, ...others]) state.enter(full(o.id, o.z), 0, 0);
  // Bodies are built two per frame, in order.
  const counts = () => [...asked.values()];
  return { actors, state, counts, dressed };
}

describe('animating a crowd', () => {
  it('poses who is near every frame, who is far less often, and loses no time over it', () => {
    const { actors, state, counts } = stage([{ id: 2, z: -5 }, { id: 3, z: -28 }, { id: 4, z: -55 }, { id: 5, z: 40 }]);
    for (let i = 0; i < 5; i++) actors.update(DT);
    for (const c of counts()) { c.calls = 0; c.sec = 0; }
    for (let i = 0; i < 120; i++) actors.update(DT);
    const [me, near, mid, far, behind] = counts();
    expect(me!.calls).toBe(120);
    expect(near!.calls).toBe(120);
    // Both of them only stand there: every third and every fourth picture.
    expect(mid!.calls).toBe(40);
    expect(far!.calls).toBe(30);
    expect(behind!.calls).toBeLessThan(12);
    for (const c of [me!, near!, mid!, far!]) expect(c.sec).toBeCloseTo(2, 1);
    for (const c of counts()) expect(c.longest).toBeLessThanOrEqual(0.151);
    // In a fight one sees more of him.
    state.entities.get(3)!.state = 'combat'; mid!.calls = 0;
    for (let i = 0; i < 120; i++) actors.update(DT);
    expect(mid!.calls).toBe(60);
    // Whoever I am fighting is worth every frame, however far.
    state.targetId = 4;
    far!.calls = 0;
    for (let i = 0; i < 30; i++) actors.update(DT);
    expect(far!.calls).toBe(30);
  });
});

describe('whoever is in a room of a dungeon that cannot be seen from here', () => {
  it('is not drawn, and is there again as soon as it can; one always sees oneself', () => {
    let reach = 10;
    const { actors, state } = stage([{ id: 2, z: -5 }, { id: 3, z: -20 }], (_x, z) => -z < reach && z !== 0);
    for (let i = 0; i < 5; i++) actors.update(DT);
    const shown = () => [1, 2, 3].map((id) => state.entities.get(id)!.view!.object.visible);
    expect(shown()).toEqual([true, true, false]);
    reach = 30; actors.update(DT); expect(shown()).toEqual([true, true, true]);
    reach = 3; actors.update(DT); expect(shown()).toEqual([true, false, false]);
  });
});

describe('whoever is hidden in a dungeon that lays something over him', () => {
  it('lies under it for everybody, and it slides off with his first step', () => {
    const { actors, state } = stage([{ id: 2, z: -5 }, { id: 3, z: -8 }]), def = DUNGEONS.drowned_abbey as { hiding?: HidingDef }, over = (id: number) => state.entities.get(id)!.view!.object.children.filter((o) => o.name === 'cover:sheet'), look = (n: number) => { for (let i = 0; i < n; i++) actors.update(DT); };
    const told = (covered?: number[]): void => { state.dungeon = { id: 'drowned_abbey', size: 3, startedAt: 0, endedAt: null, open: [], pools: {}, used: [], bosses: {}, checkpoint: '', ...(covered ? { covered } : {}) }; };
    def.hiding = { by: ['abbey_bed'], m: 3, ms: 2000, look: 'sheet' };
    try {
      told(); look(60); expect([1, 2, 3].map((id) => over(id).length)).toEqual([0, 0, 0]);
      told([2]); look(2); const low = over(2)[0]!.scale.y; look(60); expect(over(2)[0]!.scale.y).toBeGreaterThan(low); expect([1, 2, 3].map((id) => over(id).length)).toEqual([0, 1, 0]);
      state.entities.get(2)!.speed = 4; look(30); expect(over(2)).toHaveLength(0);
    } finally { delete def.hiding; }
  });
});

describe('what people wear', () => {
  it('is put on when somebody appears, and again only when it has changed', () => {
    const { actors, state, dressed } = stage([{ id: 2, z: -5 }]), old = { chest: 'chest/rags/dun' }, now = { chest: 'chest/footman/iron', mainhand: 'mainhand/axe_fine/steel' };
    state.entities.get(2)!.net.gear = old;
    for (let i = 0; i < 5; i++) actors.update(DT);
    const [me, other] = dressed;
    // I am there at once; strangers are dressed out of sight, a little per picture.
    expect([me!.later, other!.later]).toEqual([false, true]);
    expect(me!.looks).toEqual([null]);
    expect(other!.looks).toEqual([old]);
    state.entities.get(2)!.net.gear = now;
    for (let i = 0; i < 5; i++) actors.update(DT);
    expect(other!.looks).toEqual([old, now]);
    expect(me!.looks).toHaveLength(1);
  });
  it('makes whoever does not dress piece by piece anew in what he has been given, and nobody else', () => {
    const { actors, state, dressed } = stage([]), someone = (id: number, gear?: Record<string, string>): EntityFull => ({ id, k: 'npc', d: 'ours.spear', n: 'Wat', lvl: 1, x: id - 7, z: -6, h: 0, yaw: 0, hp: 1, mhp: 1, st: 'idle', tgt: null, cast: null, auras: [], spd: 0, ...(gear ? { gear } : {}) });
    state.enter(someone(7, { kit: 'ours/0' }), 0, 0); state.enter(someone(8), 0, 0); for (let i = 0; i < 6; i++) actors.update(DT);
    const was = state.entities.get(7)!.view, other = state.entities.get(8)!.view, made = dressed.length; expect(dressed.some((d) => (d.looks[0] as { kit?: string } | undefined)?.kit === 'ours/0')).toBe(true); expect(was).toBeTruthy();
    state.entities.get(7)!.net.gear = { kit: 'ours/2' }; for (let i = 0; i < 4; i++) actors.update(DT);
    expect(dressed).toHaveLength(made + 1); expect(dressed.at(-1)!.looks).toEqual([{ kit: 'ours/2' }]); expect(state.entities.get(7)!.view).not.toBe(was); expect(state.entities.get(8)!.view).toBe(other);
  });
});

describe('a better body that comes later', () => {
  /** Bodies that wait for a better one until `here` says so. */
  function field(z: number) {
    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900); camera.position.set(0, 4, 9); camera.lookAt(0, 1, 0); camera.updateMatrixWorld();
    const state = new GameState({ serverNow: () => 0, ping: () => 0, gcdStart: () => 0, gcdEnd: () => 0, cooldownEnd: () => 0, cast: () => null, queued: () => null }); state.setZone('sandbox'); state.selfId = 1;
    const made: { better: boolean; there: number; gone: boolean; combat: boolean; object: THREE.Object3D; winding: boolean }[] = [], here = { is: false }, asked: number[] = [], noop = (): void => {}, scene = new THREE.Scene();
    const actors = createActors({
      scene, camera, state, bus: createEventBus(), isHeld: () => false,
      createCharacter(desc) {
        const v = { better: desc.kind === 'enemy' && here.is, there: 1, gone: false, combat: false, winding: false, object: new THREE.Group(), height: 1.8, radius: 0.45, footfalls: 0, setDead: noop, setStunned: noop, setCasting: noop, setHighlight: noop, setCombat(on: boolean) { v.combat = on; }, setThere(k: number) { v.there = k; }, dispose() { v.gone = true; }, update: noop, ...(desc.kind === 'enemy' && !here.is ? { awaits: (far: number) => { asked.push(far); return here.is; } } : {}) };
        made.push(v);
        return v as unknown as FrontierCharacter;
      },
    });
    const full = (id: number, k: 'player' | 'enemy', z0: number): EntityFull => ({ id, k, d: k === 'player' ? 'warrior' : 'wolf', n: `E${id}`, lvl: 1, x: 0, z: z0, h: 0, yaw: 0, hp: 1, mhp: 1, st: 'combat', tgt: null, cast: null, auras: [], spd: 0 });
    state.enter(full(1, 'player', 0), 0, 0); state.enter(full(2, 'enemy', z), 0, 0);
    return { actors, state, made, here, asked, scene };
  }
  it('is asked for from the first moment, and put on without a gap: the old one stays until the new one is there', () => {
    const { actors, state, made, here, asked } = field(-8); for (let i = 0; i < 60; i++) actors.update(DT);
    expect(asked[0]).toBeCloseTo(8, 3); const old = made.find((m) => !m.better && 'awaits' in m)!; expect(old.there).toBe(1);
    here.is = true; let least = 2; for (let i = 0; i < 90; i++) { actors.update(DT); const now = made.at(-1)!; if (now.better) least = Math.min(least, Math.max(now.there, old.gone ? 0 : old.there)); }
    expect(least).toBeGreaterThan(0.6); expect(old.gone).toBe(true); expect(made.at(-1)).toMatchObject({ better: true, there: 1, combat: true }); expect(state.entities.get(2)!.view).toBe(made.at(-1));
    // And that was it.
    const n = made.length; for (let i = 0; i < 60; i++) actors.update(DT); expect(made).toHaveLength(n);
  });
  it('whoever is nobody until then has it in the very picture in which it comes, dead or alive', () => {
    const { actors, state, made, here } = field(-8); for (let i = 0; i < 3; i++) actors.update(DT); const nobody = state.entities.get(2)!.view as unknown as { dressing: boolean; gone: boolean }; nobody.dressing = true; state.entities.get(2)!.there = 0; for (let i = 0; i < 20; i++) actors.update(DT);
    state.entities.get(2)!.state = 'dead'; here.is = true; actors.update(DT); actors.update(DT); expect(nobody.gone).toBe(true); expect(made.at(-1)!.better).toBe(true); expect(made.at(-1)!.there).toBeLessThan(0.5);
  });
  it('not while he is about to strike, and at once where nobody looks', () => {
    const near = field(-8); for (let i = 0; i < 30; i++) near.actors.update(DT); const old = near.made.at(-1)!; old.winding = true; near.here.is = true;
    for (let i = 0; i < 60; i++) near.actors.update(DT); expect(near.made.at(-1)).toBe(old); old.winding = false; for (let i = 0; i < 20; i++) near.actors.update(DT); expect(near.made.at(-1)!.better).toBe(true);
    const behind = field(30); for (let i = 0; i < 30; i++) behind.actors.update(DT); const was = behind.made.at(-1)!; behind.here.is = true; for (let i = 0; i < 20; i++) behind.actors.update(DT);
    expect(was.gone).toBe(true); expect(behind.made.at(-1)).toMatchObject({ better: true, there: 1 });
  });
});
