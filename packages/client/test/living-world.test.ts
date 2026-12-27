import { describe, expect, it } from 'vitest';
import {
  NODES, PEOPLE, PLACES, PLAYER_SPEED, initialNodeStates, nodeLayout,
  type CollisionWorld, type EntityFull, type InteractMeta, type NodeTier, type SelfMove, type ServerMsg, type WireNode,
} from '@frontier/shared';
import { findInteractable, useOf } from '../src/game/interaction.ts';
import { createNodeCollision } from '../src/game/nodeCollision.ts';
import { GameState } from '../src/game/State.ts';
import { WorldChannel } from '../src/game/WorldChannel.ts';
import { Prediction, type PredictedPose } from '../src/net/Prediction.ts';

const wireNodes = (): WireNode[] => Object.values(initialNodeStates()).map((s) => ({
  id: s.id, owner: s.owner, tier: s.tier, xp: 0, need: 400, stronghold: s.stronghold, growth: 0, pressure: 0, ruined: false, cap: 4, capBy: null, rate: 1, damage: 0,
}));

const newState = () => {
  const s = new GameState({ serverNow: () => 0, ping: () => 0, gcdStart: () => 0, gcdEnd: () => 0, cooldownEnd: () => 0, cast: () => null, queued: () => null });
  s.setZone('frontier');
  s.selfId = 1;
  return s;
};
const body = (id: number, x: number, z: number, more: Partial<EntityFull> = {}): EntityFull => ({
  id, k: 'player', d: 'warrior', n: `E${id}`, lvl: 1, x, z, h: 0, yaw: 0, hp: 10, mhp: 10, st: 'idle', tgt: null, cast: null, auras: [], spd: 0, ...more,
});
const thing = (id: number, x: number, z: number, use: InteractMeta['use'], more: Partial<EntityFull> = {}) =>
  body(id, x, z, { k: 'npc', d: 'elder', meta: { use, ms: 0, mark: null }, ...more });

describe('the map on the client', () => {
  const world = (nodes: WireNode[], full = false): Extract<ServerMsg, { t: 'world' }> => ({ t: 'world', full, day: 1, dayMs: 1000, nodes });

  it('replaces what changed and keeps the identity of what did not', () => {
    const s = newState();
    const all = wireNodes();
    expect(s.setWorld(world(all, true))).toHaveLength(9);
    const before = s.world!;
    expect(s.setWorld(world([{ ...all.find((n) => n.id === 'dawnhold')!, tier: 2 }]))).toEqual(['dawnhold']);
    expect(s.world).not.toBe(before);
    expect(before.nodes.get('dawnhold')!.tier).toBe(1);
    expect(s.world!.nodes.get('dawnhold')!.tier).toBe(2);
    expect(s.world!.nodes.get('millbrook')).toBe(before.nodes.get('millbrook'));
  });

  it('is there again after a visit to a zone without nodes', () => {
    const s = newState();
    s.setWorld(world(wireNodes(), true));
    s.setZone('sandbox');
    expect(s.world).toBeNull();
    s.setZone('frontier');
    expect(s.world!.nodes.size).toBe(9);
  });

  it('leaves behind what was going on in the last zone, and keeps it for whoever is only set down elsewhere in the same one', () => {
    const s = newState(), going = new Map([['piece:toll', { text: 'Stand still, or walk on', at: null, event: { title: 'Toll', done: 0, of: 0 } }]]);
    s.setZone('briarvale'); s.scenes = going;
    s.setZone('briarvale'); expect(s.scenes.size).toBe(1);
    s.setZone('continent'); expect(s.scenes.size).toBe(0);
  });

  it('comes back to Briarvale out of a town of the continent, and there again, and knows each time where that is', () => {
    const s = newState(), town = PLACES['hollowdown:wethercross' as keyof typeof PLACES], from = PEOPLE.alda, go = (zone: 'continent' | 'briarvale', p: { x: number; z: number }) => { s.setZone(zone); Object.assign(s.me!, { x: p.x, z: p.z }); s.locate(); return s.area; };
    s.enter(body(1, 0, 0), 0, 0);
    expect(go('continent', town)).toBe('hollowdown:wethercross'); expect(go('briarvale', from)).toBe('larkwell'); expect(go('continent', town)).toBe('hollowdown:wethercross');
  });

  it('does not flicker between nodes for someone pacing along a border', () => {
    const s = newState();
    const { x, z, influence } = NODES.dawnhold;
    s.enter(body(1, x, z), 0, 0);
    s.locate();
    expect(s.currentNode).toBe('dawnhold');
    const seen = new Set<string | null>();
    for (let i = 0; i < 40; i++) { s.me!.x = x; s.me!.z = z + influence + Math.sin(i) * 3; s.locate(); seen.add(s.currentNode); }
    expect([...seen]).toEqual(['dawnhold']);
    s.me!.z = z + influence + 9;
    s.locate();
    expect(s.currentNode).toBeNull();
  });
});

describe('what F acts on', () => {
  const at = (...others: EntityFull[]) => { const s = newState(); for (const e of [body(1, 0, 0), ...others]) s.enter(e, 0, 0); return s; };

  it('ignores people with nothing to say and things out of reach', () => {
    const s = at(thing(2, 0, 1, null), thing(3, 0, 9, 'talk'));
    expect(findInteractable(s, 0)).toBeNull();
  });

  it('takes loot before people, and the one I look at before the one behind me', () => {
    const s = at(thing(2, 0, 2.2, 'talk'), thing(3, 0, -2, 'talk'));
    expect(findInteractable(s, 0)).toBe(2);
    expect(findInteractable(s, Math.PI)).toBe(3);
    s.enter(body(4, 2.5, 0, { k: 'enemy', d: 'skirmisher', st: 'dead', loot: true }), 0, 0);
    expect(findInteractable(s, 0)).toBe(4);
  });

  it('offers the waystone only to someone who walks up to it', () => {
    const s = at(thing(2, 0, 4.5, 'travel', { k: 'object', d: 'waystone' }));
    expect(findInteractable(s, 0)).toBeNull();
    s.me!.z = s.me!.net.z = 2.5;
    expect(findInteractable(s, 0)).toBe(2);
  });

  it('puts the crate I came for before a trader standing next to it', () => {
    const s = at(thing(2, 0.4, 1.2, 'talk', { d: 'merchant' }), thing(3, -0.5, 2.6, 'take', { k: 'object', d: 'supply_crate' }));
    expect(findInteractable(s, 0)).toBe(3);
    const elder = at(thing(2, 0.4, 1.2, 'talk', { d: 'villager' }), thing(3, -0.5, 2.2, 'talk', { meta: { use: 'talk', ms: 0, mark: '?' } }));
    expect(findInteractable(elder, 0)).toBe(3);
  });

  it('holds on to its choice while two are about equally near', () => {
    const s = at(thing(2, 1, 2, 'talk'), thing(3, -1, 2, 'talk'));
    s.interactId = findInteractable(s, 0);
    const first = s.interactId;
    const seen = new Set<number | null>();
    for (let i = 0; i < 30; i++) { s.me!.x = s.me!.net.x = Math.sin(i) * 0.2; seen.add((s.interactId = findInteractable(s, Math.sin(i * 2) * 0.2))); }
    expect([...seen]).toEqual([first]);
  });

  it('offers work only to somebody who stands before it, and not through a wall', () => {
    const vein = (z: number) => at(thing(2, 0, z, 'gather', { k: 'object', d: 'node' })), anvil = (z: number) => at(thing(2, 0, z, 'craft', { k: 'object', d: 'station' }));
    expect(findInteractable(vein(4), 0)).toBeNull(); expect(findInteractable(vein(2.2), 0)).toBe(2); expect(findInteractable(vein(2.2), 0, () => true)).toBeNull();
    expect(findInteractable(anvil(2.6), 0)).toBeNull(); expect(findInteractable(anvil(1.6), 0, () => true)).toBe(2);
  });

  it('stops offering a crate the moment I carry one', () => {
    const s = at(thing(2, 0, 2, 'take', { k: 'object', d: 'supply_crate' }));
    expect(findInteractable(s, 0)).toBe(2);
    s.setQuests({ t: 'quests', log: [], carrying: 'supply:dawnhold' });
    expect(useOf(s.entities.get(2)!, s)).toBeNull();
    expect(findInteractable(s, 0)).toBeNull();
  });
});

describe('WorldChannel', () => {
  const setup = () => {
    const s = { now: 1000, moving: 0, free: true, alive: true, used: [] as number[], refused: 0 };
    const c = new WorldChannel({ now: () => s.now, movingFor: () => s.moving, free: () => s.free, alive: () => s.alive, use: (id) => { s.used.push(id); }, refuse: () => { s.refused++; } });
    return { s, c };
  };

  it('fills the bar from the key press on and tells the server at once', () => {
    const { s, c } = setup();
    c.press(7, 'use_crate', 2000);
    expect(s.used).toEqual([7]);
    expect(c.cast).toEqual({ abil: 'use_crate', start: 1000, end: 3000, confirmed: false });
    s.now = 1080; c.onCastStart('use_crate', 1040, 3040); c.update();
    expect(c.cast!.confirmed).toBe(true);
    s.now = 3001; c.update();
    expect(c.cast).toBeNull();
  });

  it('waits for the feet to stop, but not for long', () => {
    const { s, c } = setup();
    s.moving = 16;
    c.press(7, 'use_crate', 2000);
    expect(s.used).toEqual([]);
    s.now += 100; s.moving = 0; c.update();
    expect(s.used).toEqual([7]);
    c.stop();
    s.moving = 16;
    c.press(8, 'use_crate', 2000);
    s.now += 400; c.update();
    expect(s.used).toEqual([7]);
    expect(s.refused).toBe(1);
  });

  it('ends with a step, a blow from the server, or a server that never answers', () => {
    const { s, c } = setup();
    c.press(7, 'use_crate', 2000); s.moving = 16; c.update();
    expect(c.cast).toBeNull();
    s.moving = 0; c.press(7, 'use_crate', 2000); c.onCastStop('use_crate');
    expect(c.cast).toBeNull();
    c.press(7, 'use_crate', 2000); s.now += 1300; c.update();
    expect(c.cast).toBeNull();
  });
});

describe('a building goes up where I stand', () => {
  /** A house of the grown town that is well clear of the village that was there. */
  const house = () => {
    const now = nodeLayout('dawnhold', { owner: 'player', tier: 1, stronghold: 0, ruined: false });
    return nodeLayout('dawnhold', { owner: 'player', tier: 3, stronghold: 0, ruined: false })
      .find((s) => s.kind === 'townhouse' && now.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > 9))!;
  };
  const moveOf = (p: Prediction, ack: number, x: number, z: number, w: CollisionWorld): SelfMove =>
    ({ ack, x, y: w.height(x, z), z, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED });

  it('steps out at once and slides there on screen', () => {
    const live = createNodeCollision();
    const spot = house();
    const p = new Prediction(live.world, spot.x + 0.4, spot.z + 0.3, 0);
    const pose: PredictedPose = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, sheet: 0 };
    for (let i = 0; i < 6; i++) p.step(0, 0, 0, false);
    p.sample(1, 1 / 60, pose);
    const fromX = pose.x, fromZ = pose.z;

    live.setNode('dawnhold', { owner: 'player', tier: 3 as NodeTier, stronghold: 0, ruined: false });
    p.collisionChanged();
    const outX = p.state.x, outZ = p.state.z;
    const shove = Math.hypot(outX - fromX, outZ - fromZ);
    expect(shove).toBeGreaterThan(1);
    // Free of every building, by the server's own rule.
    p.step(0, 0, 0, false);
    expect(Math.hypot(p.state.x - outX, p.state.z - outZ)).toBeLessThan(0.3);

    let last = 0, biggest = 0;
    for (let i = 0; i < 90; i++) {
      p.sample(1, 1 / 60, pose);
      const gone = Math.hypot(pose.x - fromX, pose.z - fromZ);
      biggest = Math.max(biggest, Math.abs(gone - last));
      last = gone;
      p.step(0, 0, 0, false);
    }
    // No single frame may carry more than a tenth of the way: that is what a pop looks like.
    expect(biggest).toBeLessThan(shove * 0.1);
    expect(Math.hypot(pose.x - p.state.x, pose.z - p.state.z)).toBeLessThan(0.02);
  });

  it('eases even when the server chose another side, but a real teleport stays a teleport', () => {
    const live = createNodeCollision();
    const p = new Prediction(live.world, 0, 214, 0);
    const pose: PredictedPose = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, sheet: 0 };
    for (let i = 0; i < 6; i++) p.step(0, 0, 0, false);
    p.collisionChanged();
    p.reconcile(moveOf(p, 6, -5, 214, live.world));
    p.sample(1, 0, pose);
    expect(pose.x).toBeGreaterThan(-0.1);
    for (let i = 0; i < 120; i++) { p.step(0, 0, 0, false); p.sample(1, 1 / 60, pose); }
    expect(pose.x).toBeCloseTo(-5, 1);
    p.reconcile(moveOf(p, p.seq, -10, 214, live.world));
    p.sample(1, 0, pose);
    expect(pose.x).toBeCloseTo(-10, 1);
  });
});
