import * as THREE from 'three';
import { smokeEye } from '../render/env/frontier/puffs.ts';
import { FRONTIER, NODES, NODE_IDS, frontierHeight, initialNodeStates, nodePoints, roadExits, type NodeId, type NodeStates, siegeCamps, siegeEngines, siegeSpawns, type SiegeStage, type WireNode } from '@frontier/shared';
import { KIT, type KitId } from '../render/env/kit/structures.ts';
import { stamp } from '../render/env/kit/index.ts';
import { createMeshBuilder } from '../render/materials/geo/index.ts';
import { toonBatchMaterial } from '../render/materials/index.ts';
import { updateSeeThrough } from '../render/seeThrough.ts';
import { createFrontier, type FrontierEnvironment } from '../render/env/frontier/index.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Frontier previews. Distances are measured from the node centre along one of its roads.
 *   ?node=amberfield&tier=3[&stronghold=0][&ruined=1][&cam=gate|road|plaza|far|above|out|exit][&exit=0][&crowd=25]
 *   ?mode=tiers                 every tier, stronghold, the Heartland and ruins from the same 150 m
 *   ?mode=fly&x=0&z=100&yaw=180&h=30[&pitch=-8]     free still
 *   ?node=…&damage=0..3[&stage=climax]                besieged
 *   ?mode=damage[&cam=plaza][&levels=1,2,3]          tiers 1-4 down, damage across
 *   ?mode=kinds&list=cinder_citadel:0,dark_keep:1[&far=1]   kit models on open ground, a warrior for scale
 *   ?mode=build&node=amberfield&from=1&tier=2&t=0.8  mid-transition, t seconds after the change
 */
export type Look = [pos: [number, number, number], at: [number, number, number]];

const wire = (id: NodeId, s: Partial<WireNode>): WireNode => ({ ...initialNodeStates()[id], need: 0, growth: 0, cap: 4, capBy: null, rate: 1, damage: 0, ...s }) as WireNode;

export function wireMap(states: Partial<Record<NodeId, Partial<WireNode>>>): Map<NodeId, WireNode> {
  return new Map(NODE_IDS.map((id) => [id, wire(id, states[id] ?? {})]));
}
export const playerNode = (tier: number): Partial<WireNode> => ({ owner: tier ? 'player' : 'neutral', tier: tier as 0, stronghold: 0, ruined: false });
export const aiNode = (level: number): Partial<WireNode> => ({ owner: 'ai', tier: 0, stronghold: level as 0, ruined: false });

/** Camera in the frame of a node: `a` is the direction we stand in, `d` metres out, looking back at the centre. */
export function lookFrom(id: NodeId, a: number, d: number, up: number, atUp: number, atD = 0): Look {
  const n = NODES[id], x = n.x + Math.sin(a) * d, z = n.z + Math.cos(a) * d, tx = n.x + Math.sin(a) * atD, tz = n.z + Math.cos(a) * atD;
  return [[x, frontierHeight(x, z) + up, z], [tx, frontierHeight(tx, tz) + atUp, tz]];
}

export function settle(env: FrontierEnvironment, focus: THREE.Vector3, sec = 6, time = 10): void {
  for (let t = 0; t < sec; t += 0.1) env.update(0.1, time + t, focus);
}

export function worldScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const t0 = performance.now(), env: FrontierEnvironment = createFrontier(FRONTIER), created = performance.now() - t0, num = (k: string, d: number) => Number(q.get(k) ?? d);
  scene.add(env.object);
  const fog = new THREE.Fog(0, 1, 2);
  scene.fog = fog;
  camera.fov = num('fov', 58); camera.near = 0.1; camera.far = 400;
  const focus = new THREE.Vector3();
  const aim = (l: Look, f?: [number, number]) => {
    camera.position.set(...l[0]); camera.lookAt(...l[1]); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); smokeEye.copy(camera.position);
    if (f) focus.set(f[0], frontierHeight(...f), f[1]); else { camera.getWorldDirection(focus).setY(0).normalize().multiplyScalar(8).add(camera.position); focus.y = frontierHeight(focus.x, focus.z); }
  };
  const dress = () => { fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.sky; renderer.toneMappingExposure = env.mood.exposure; };
  if (q.has('kit')) console.warn(env.kitStats().map(([k, a, b]) => `${k} ${a}/${b}`).join('  '));
  const mode = q.get('mode') ?? 'node', id = (q.get('node') ?? 'amberfield') as NodeId;

  if (mode === 'kinds') {
    // Straight from the kit, wherever the layouts happen to put (or not put) them.
    const list = (q.get('list') ?? 'cinder_citadel:0').split(','), gap = num('gap', 16), mb = createMeshBuilder(false), cx = 0, cz = 110;
    list.forEach((k, i) => { const [kind, v] = k.split(':'); stamp(mb, KIT[kind as KitId].build(Number(v ?? 0), q.has('far') ? 1 : 0), { p: [cx + (i - (list.length - 1) / 2) * gap, frontierHeight(cx, cz), cz], yaw: num('turn', 0.4) }); });
    const m = new THREE.Mesh(mb.build(false), toonBatchMaterial());
    m.castShadow = m.receiveShadow = true; scene.add(m);
    const v = spawnUnit('warrior'); simulate(v, 'warrior', 'idle', 0); v.object.position.set(cx + num('hx', 0), frontierHeight(cx, cz), cz + num('hz', 9)); scene.add(v.object);
    env.setNodes(wireMap({}));
    aim([[cx, frontierHeight(cx, cz) + num('h', 7), cz + num('d', 40)], [cx, frontierHeight(cx, cz) + num('up', 7), cz]]);
    settle(env, focus); dress();
    return;
  }
  if (mode === 'damage') { damageSheet({ env, scene, camera, renderer, aim, dress, focus }, q); return; }
  if (mode === 'tiers') { tiers({ env, scene, camera, renderer, aim, dress, focus }); return; }

  const target: Partial<WireNode> = q.has('stronghold') ? aiNode(num('stronghold', 1)) : q.has('ruined') ? { ...playerNode(0), ruined: true } : playerNode(num('tier', 1));
  if (q.has('damage')) target.damage = num('damage', 1) as 0;
  const world: Partial<Record<NodeId, Partial<WireNode>>> = {};
  if (q.has('grown')) Object.assign(world, { dawnhold: playerNode(4), millbrook: playerNode(2), amberfield: playerNode(2), stonewake: playerNode(3), highmoor: playerNode(1), grimwatch: aiNode(2), ashen_ford: aiNode(1), broken_spire: aiNode(3) });
  if (mode === 'build') {
    env.setNodes(wireMap({ ...world, [id]: q.has('fromai') ? aiNode(num('fromai', 1)) : { ...playerNode(num('from', 1)), damage: num('fromdamage', 0) as 0 } }));
  } else if (mode !== 'fly' || q.has('node')) world[id] = id === 'cinder_throne' ? {} : target;
  if (mode !== 'build') env.setNodes(wireMap(world));

  if (q.has('stage')) {
    // The army as the server would place it: tents, braziers, standards and engines on the shared camp sites.
    const stage = q.get('stage') as SiegeStage, from = (q.get('from') ?? 'broken_spire') as NodeId, intensity = num('intensity', 2) as 1 | 2 | 3;
    env.setSieges([{ id: 's', node: id, from, stage, meter: -50, intensity, days: 4, totalDays: 7, nextStageMs: null, driftPerHour: -4, boss: null, outcome: null, contributed: { kills: 0, quests: 0, boss: 0, mine: 0, today: 0 } }]);
    const part = { nodeId: id, fromNodeId: from, stage, intensity, bossKilled: false };
    const put = (unit: string, x: number, z: number, yaw: number, anim = 'idle', t = 0) => { const v = spawnUnit(unit, Math.round(x)); simulate(v, unit, anim, t); v.object.position.set(x, frontierHeight(x, z), z); v.object.rotation.y = yaw; scene.add(v.object); };
    for (const c of siegeCamps(part)) { const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); put('war_standard', c.x, c.z, c.yaw); put('war_tent', c.x - sn * 4 + cs * 2.6, c.z - cs * 4 - sn * 2.6, c.yaw); put('ember_brazier', c.x + cs * 3.2, c.z - sn * 3.2, 0); }
    siegeEngines(part).forEach((c, k) => put('siege_engine', c.engine.x, c.engine.z, c.engine.yaw, k === 1 && q.has('burned') ? 'death' : 'idle', 3.4));
    for (const u of siegeSpawns(part)) put(u.enemy, u.x, u.z, u.x + u.z, u.enemy === 'worldboss' ? 'ready' : 'idle');
  }
  const e = roadExits[id][num('exit', 0)] ?? 0, r = id === 'cinder_throne' ? 38 : 30, cam = q.get('cam') ?? 'gate';
  let look: Look;
  if (mode === 'fly') {
    const x = num('x', 0), z = num('z', 120), a = (num('yaw', 180) * Math.PI) / 180, p = (num('pitch', -6) * Math.PI) / 180, y = frontierHeight(x, z) + num('h', 25);
    look = [[x, y, z], [x + Math.sin(a) * Math.cos(p) * 50, y + Math.sin(p) * 50, z + Math.cos(a) * Math.cos(p) * 50]];
  } else if (cam === 'gate') look = lookFrom(id, e, r + num('d', 17), 3.4, 3.2, r);
  else if (cam === 'road') look = lookFrom(id, e, r + num('d', 55), 3.4, 6);
  else if (cam === 'plaza') { const a = (num('a', 200) * Math.PI) / 180; look = lookFrom(id, a, -num('d', 9), 3.6, 3.4, 12); }
  else if (cam === 'exit') look = lookFrom(id, e, 4, 3.4, 2.6, 40);
  else if (cam === 'above') look = lookFrom(id, (num('a', 180) * Math.PI) / 180, num('d', 46), num('h', 34), 0);
  else if (cam === 'npc') { const g = nodePoints(id).giver; look = [[g.x + 3.2, frontierHeight(g.x, g.z) + 2.1, g.z - 5.2], [g.x, frontierHeight(g.x, g.z) + 1.3, g.z]]; }
  else look = lookFrom(id, (num('a', 200) * Math.PI) / 180, num('d', 150), num('h', 5), 12);
  aim(look);
  settle(env, focus);
  const cost: number[] = [];
  if (mode === 'build') {
    const t1 = performance.now(); env.setNodes(wireMap({ ...world, [id]: target })); cost.push(performance.now() - t1);
    for (let t = 0; t < num('t', 0.8); t += 1 / 60) { const t2 = performance.now(); env.update(1 / 60, 16 + t, focus); cost.push(performance.now() - t2); }
  }

  const n = NODES[id], crowd = num('crowd', 0), kinds = ['warrior', 'mage', 'ranger', 'villager', 'guard', 'elder', 'merchant'];
  for (let i = 0; i < crowd; i++) {
    const v = spawnUnit(kinds[i % kinds.length]!, i), a = i * 2.4, d = 3 + (i % 9) * 1.5;
    simulate(v, kinds[i % kinds.length]!, i % 3 ? 'idle' : 'run', i * 0.1);
    v.object.position.set(n.x + Math.sin(a) * d, frontierHeight(n.x + Math.sin(a) * d, n.z + Math.cos(a) * d), n.z + Math.cos(a) * d); v.object.rotation.y = i * 1.7; scene.add(v.object);
  }
  if (q.has('foe')) {
    // Something large in front of the gate with people around it: the true-scale check.
    const foe = q.get('foe')!, x = n.x + Math.sin(e) * (r + num('fd', 5)), z = n.z + Math.cos(e) * (r + num('fd', 5)), put = (unit: string, anim: string, t: number, px: number, pz: number, yaw: number) => { const v = spawnUnit(unit, px * 7); simulate(v, unit, anim, t); v.object.position.set(px, frontierHeight(px, pz), pz); v.object.rotation.y = yaw; scene.add(v.object); };
    put(foe, q.get('anim') ?? 'ready', num('t', 0), x, z, e + num('turn', 0.3));
    ['warrior', 'mage', 'ranger', 'warrior'].forEach((u, i) => { const a = e + (i - 1.5) * 0.75, d = i % 3 ? 8 : 5; put(u, 'ready', i, x + Math.sin(a) * d, z + Math.cos(a) * d, a + Math.PI); });
  }
  if (q.has('hero')) {
    // A character where the chase camera would have one: this is the scale check for doors and gates.
    const v = spawnUnit(q.get('hero') || 'warrior'), dir = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), x = camera.position.x + dir.x * 7.5, z = camera.position.z + dir.z * 7.5;
    simulate(v, 'warrior', 'run', 0.1);
    if (q.has('carry')) { (v as { setCarrying?(on: boolean): void }).setCarrying?.(true); v.update(0.5, { speed: 5, moveAngle: 0, grounded: true, vy: 0 }); }
    v.object.position.set(x, frontierHeight(x, z), z); v.object.rotation.y = Math.atan2(dir.x, dir.z); scene.add(v.object);
    updateSeeThrough(camera, x, frontierHeight(x, z), z, 1);
  }
  dress();
  Object.assign(window, { __extra: { createMs: Math.round(created), ...(cost.length ? { setNodesMs: +cost[0]!.toFixed(2), worstFrameMs: +Math.max(...cost.slice(1)).toFixed(2) } : {}) } });
}

interface TierCtx { env: FrontierEnvironment; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; aim(l: Look): void; dress(): void; focus: THREE.Vector3 }

/** Nine-plus states through one identical lens, tiled into one canvas. */
function tiers({ env, scene, camera, renderer, aim, dress, focus }: TierCtx): void {
  const P: NodeId = 'amberfield', A: NodeId = 'grimwatch';
  const shots: [string, NodeId, Partial<NodeStates[NodeId]>][] = [
    ['Wilderness', P, playerNode(0)], ['Village', P, playerNode(1)], ['Town', P, playerNode(2)], ['City', P, playerNode(3)], ['Metropolis', P, playerNode(4)],
    ['Ruins', P, { ...playerNode(0), ruined: true }], ['Outpost', A, aiNode(1)], ['Keep', A, aiNode(2)], ['Citadel', A, aiNode(3)], ['Heartland', 'cinder_throne', {}],
  ];
  const cols = 2, rows = Math.ceil(shots.length / cols), W = innerWidth, H = innerHeight, w = W / cols, h = H / rows;
  renderer.setScissorTest(true);
  camera.aspect = w / h; camera.fov = 27;
  let time = 10;
  shots.forEach(([label, id, s], i) => {
    env.setNodes(wireMap({ [id]: s }));
    aim(lookFrom(id, id === P ? 2.7 : id === A ? 0.12 : -0.3, 150, 13, 15));
    settle(env, focus, 6, (time += 8));
    dress();
    const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
    const d = document.createElement('div');
    d.className = 'tag'; d.textContent = label; d.style.left = `${((i % cols) + 0.5) * (100 / cols)}%`; d.style.top = `${(Math.floor(i / cols) + 0.04) * (100 / rows)}%`;
    document.body.append(d);
  });
  Object.assign(window, { __tiled: true });
}

/** Tiers down, damage across: does each step read at a glance? */
function damageSheet({ env, scene, camera, renderer, aim, dress, focus }: TierCtx, q: URLSearchParams): void {
  const levels = (q.get('levels') ?? '0,1,2,3').split(',').map(Number), tierList = (q.get('tiers') ?? '1,2,3,4').split(',').map(Number), id: NodeId = 'dawnhold', plaza = q.get('cam') === 'plaza';
  const w = innerWidth / levels.length, h = innerHeight / tierList.length;
  renderer.setScissorTest(true);
  camera.aspect = w / h; camera.fov = plaza ? 58 : 24;
  let time = 10;
  tierList.forEach((tier, r) => levels.forEach((damage, c) => {
    env.setNodes(wireMap({ [id]: { ...playerNode(tier), damage: damage as 0 } }));
    aim(plaza ? lookFrom(id, 3.5, -9, 3.6, 4, 12) : lookFrom(id, 2.9, 150, 14, 14));
    settle(env, focus, 14, (time += 16));
    dress();
    const x = c * w, y = innerHeight - (r + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
  }));
  Object.assign(window, { __tiled: true });
}
