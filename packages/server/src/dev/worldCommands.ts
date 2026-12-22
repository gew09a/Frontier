import { NODES, NODE_IDS, ROADS, TOWN_RADIUS, marchRoute, roadExits, siegeSource, type DevCommand, type NodeId, type NodeState, type SceneId } from '@frontier/shared';
import { isClear } from '../sim/ai/steering.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { resetEnemies } from '../sim/spawner.ts';
import { spawnPoint } from '../sim/spawnPoint.ts';
import { movePlayer, type World } from '../sim/world.ts';
import type { Zone } from '../sim/zone.ts';
import { giveNodeXp } from '../world/growth.ts';
import { advanceDays, describeNode, mutateNodes, setClock, settle, type LivingWorld } from '../world/living.ts';
import { addProgress, findQuest, standingQuest } from '../world/questLog.ts';
import { addQuest } from '../world/questGiver.ts';
import { callOffSiege, declareSiege, endSiege, setSiege, type SiegeResult } from '../world/siege.ts';
import { findSiegeQuest } from '../world/siegeQuests.ts';
import { siegeAt, siegeById } from '../world/siegeState.ts';

/** Dev commands about the living map. They use the same doors as the game: mutateNodes, giveNodeXp, settle. */

type SetNode = Omit<Extract<DevCommand, { k: 'setNode' }>, 'k'>;

const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };

/**
 * Apply a wish as far as the world's rules allow. The database refuses contradictions (a tier in
 * enemy hands, a stronghold without an owner), so none may ever exist, not even for a tick.
 */
export function setNode(w: LivingWorld, { node, ...wish }: SetNode): void {
  mutateNodes(w, (states) => {
    const s: NodeState = states[node], { kind } = NODES[node];
    if (kind === 'heartland') return;
    if (wish.stronghold !== undefined && wish.owner === undefined) wish.owner = wish.stronghold > 0 ? 'ai' : s.owner === 'ai' ? 'neutral' : s.owner;
    if (wish.tier && wish.owner === undefined) wish.owner = 'player';
    // The enemy never settles on the player side of the map.
    if (wish.owner && !(wish.owner === 'ai' && kind === 'player')) s.owner = wish.owner;
    if (s.owner === 'ai') {
      s.stronghold = wish.stronghold || s.stronghold || 1;
      s.tier = 0; s.xp = 0; s.ruined = false;
      return;
    }
    s.stronghold = 0;
    s.strongholdGrowth = 0;
    if (wish.ruined !== undefined) s.ruined = wish.ruined;
    if (wish.tier !== undefined) { s.tier = wish.tier; s.xp = 0; if (wish.tier > 0) { s.owner = 'player'; s.ruined = false; } }
    if (s.ruined || s.owner === 'neutral') s.tier = 0;
    if (wish.xp !== undefined) s.xp = wish.xp;
  });
  settle(w);
  // Tests pull the plug right after this, so even a change of experience alone is stored at once.
  w.saveSoon = true;
}

export function runWorldCommand(w: LivingWorld, p: PlayerEntity, cmd: DevCommand): void {
  switch (cmd.k) {
    case 'setNode': {
      const { k: _, ...wish } = cmd;
      setNode(w, wish);
      return note(p, `${NODES[cmd.node].name}: ${w.states[cmd.node].owner}, ${describeNode(w.states[cmd.node])}`);
    }
    case 'addNodeXp':
      giveNodeXp(w, cmd.node, cmd.amount, p);
      settle(w);
      w.saveSoon = true;
      return;
    case 'advanceDays':
      advanceDays(w, cmd.days);
      return note(p, `It is day ${w.day.toFixed(1)}.`);
    case 'quest': {
      const def = findQuest(p, cmd.id)?.def ?? findSiegeQuest(w, cmd.id) ?? standingQuest(cmd.id);
      if (!def) return note(p, `Unknown quest "${cmd.id}".`, 'error');
      if (!findQuest(p, cmd.id)) addQuest(p, def);
      const { active } = p.quests;
      p.quests = { ...p.quests, active: active.map((q) => (q.def.id === cmd.id ? { ...q, progress: 0, status: 'active' as const } : q)) };
      addProgress(p, cmd.id, cmd.progress);
      return;
    }
    case 'resetZone': {
      const saved = [...w.beforeScene.values()];
      w.beforeScene.clear();
      const staged = siegeById(w, w.war.scene ?? undefined);
      if (staged) callOffSiege(w, staged);
      mutateNodes(w, (states) => { for (const s of saved) states[s.id] = s; });
      settle(w);
      return;
    }
    case 'siegeDeclare': return say(p, declareFromAnywhere(w, cmd.node, cmd.intensity));
    case 'siegeSet': return say(p, setSiege(w, siegeAt(w, cmd.node)?.record.id ?? '', cmd));
    case 'siegeEnd': return say(p, endSiege(w, siegeAt(w, cmd.node)?.record.id ?? '', cmd.outcome));
    case 'clock':
      setClock(w, 3_600_000 / cmd.scale);
      return note(p, `${cmd.scale} game days per hour.`);
    default:
  }
}

const say = (p: PlayerEntity, r: SiegeResult): void => note(p, r.ok ? 'Done.' : r.reason, r.ok ? 'info' : 'error');

/** Developers may send an army right across the map. */
const declareFromAnywhere = (w: LivingWorld, node: NodeId, intensity: 1 | 2 | 3): SiegeResult => declareSiege(w, node, intensity, 'dev', siegeSource(w.states, node) ?? siegeSource(w.states, node, NODE_IDS.length));

// ── Scenes ──────────────────────────────────────────────────────────────────────

/** Early in the assault, with the town already burning. */
const SCENE_SIEGE = { day: 3.2, meter: -45 } as const;

/** Remember how a node was before a scene changed it, so that `resetZone` can put it back. */
function setForScene(w: LivingWorld, wish: SetNode): void {
  if (!w.beforeScene.has(wish.node)) w.beforeScene.set(wish.node, { ...w.states[wish.node] });
  setNode(w, wish);
}

/** A free spot near (x, z), looking back at (lookX, lookZ). */
function standNear(zone: Zone, x: number, z: number, lookX: number, lookZ: number): { x: number; z: number; yaw: number } {
  for (let d = 0; d < 12; d += 0.8) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (isClear(zone.collision, px, pz, 0.6)) return { x: px, z: pz, yaw: Math.atan2(lookX - px, lookZ - pz) };
    }
  }
  return { x, z, yaw: Math.atan2(lookX - x, lookZ - z) };
}

/** On the road, `gap` metres outside the node's walls. */
function outsideGate(zone: Zone, id: NodeId, distance: number): { x: number; z: number; yaw: number } {
  const n = NODES[id], exit = roadExits[id][0]!;
  return standNear(zone, n.x + Math.sin(exit) * distance, n.z + Math.cos(exit) * distance, n.x, n.z);
}

export function enterScene(world: World, p: PlayerEntity, scene: SceneId): { ok: boolean; message: string } {
  const sandbox = world.zones.get('sandbox'), w = world.living;
  if (scene === 'combat_sandbox') {
    if (!sandbox) return { ok: false, message: 'This server has no training ground.' };
    resetEnemies(sandbox);
    movePlayer(world, p, 'sandbox', spawnPoint(sandbox, 0));
    return { ok: true, message: 'Scene: combat sandbox' };
  }
  if (scene === 'briarvale') {
    const vale = world.zones.get('briarvale');
    if (!vale) return { ok: false, message: 'This server has no Briarvale.' };
    movePlayer(world, p, 'briarvale', spawnPoint(vale, 0));
    return { ok: true, message: 'Scene: Larkwell' };
  }
  if (!w) return { ok: false, message: 'There is no living world on this server.' };
  const { zone } = w;
  switch (scene) {
    case 'player_town': {
      if (w.states.dawnhold.tier < 2 || w.states.dawnhold.ruined) setForScene(w, { node: 'dawnhold', tier: 2 });
      const { x, z } = zone.def.spawn;
      movePlayer(world, p, 'frontier', standNear(zone, x, z + 3, NODES.dawnhold.x, NODES.dawnhold.z));
      return { ok: true, message: `Scene: ${NODES.dawnhold.name}, ${describeNode(w.states.dawnhold)}` };
    }
    case 'frontier_skirmish': {
      const road = ROADS.find((r) => r.a === 'stonewake' && r.b === 'broken_spire')!;
      const mid = road.points[Math.floor(road.points.length * 0.6)]!;
      let camp: { x: number; z: number } | null = null;
      for (const { spawn } of zone.slots) {
        if (spawn.role === 'raider' && (!camp || Math.hypot(spawn.x - mid.x, spawn.z - mid.z) < Math.hypot(camp.x - mid.x, camp.z - mid.z))) camp = spawn;
      }
      const at = camp ?? mid, d = Math.hypot(mid.x - at.x, mid.z - at.z) || 1;
      // Near enough to see them, far enough to choose how to open.
      movePlayer(world, p, 'frontier', standNear(zone, at.x + ((mid.x - at.x) / d) * 17, at.z + ((mid.z - at.z) / d) * 17, at.x, at.z));
      return { ok: true, message: 'Scene: frontier skirmish' };
    }
    case 'ai_stronghold': {
      if (w.states.broken_spire.owner !== 'ai') setForScene(w, { node: 'broken_spire', stronghold: 1 });
      const walls = [0, 18, 25, 30][w.states.broken_spire.stronghold]!;
      movePlayer(world, p, 'frontier', outsideGate(zone, 'broken_spire', walls + 13));
      return { ok: true, message: `Scene: ${NODES.broken_spire.name}, ${describeNode(w.states.broken_spire)}` };
    }
    case 'active_siege': {
      if (w.states.dawnhold.tier < 2 || w.states.dawnhold.ruined) setForScene(w, { node: 'dawnhold', tier: 2 });
      const old = siegeAt(w, 'dawnhold');
      // Recovering from the last one: that would leave nothing to look at.
      if (old?.record.stage === 'aftermath') callOffSiege(w, old);
      if (!siegeAt(w, 'dawnhold')) {
        const r = declareFromAnywhere(w, 'dawnhold', 2);
        if (!r.ok) return { ok: false, message: r.reason };
        w.war.scene = r.id;
      }
      const { record } = siegeAt(w, 'dawnhold')!;
      setSiege(w, record.id, { day: SCENE_SIEGE.day, meter: SCENE_SIEGE.meter });
      // Everyone in place already: a scene is something to walk into, not to wait for.
      for (const slot of zone.slots) if (slot.spawn.role === 'siege' && slot.entityId === null) slot.respawnAt = 0;
      const { x, z } = NODES.dawnhold, tier = w.states.dawnhold.tier, gate = marchRoute('dawnhold', record.fromNodeId, tier).at(-1)!, k = (TOWN_RADIUS[tier]! + 5) / Math.hypot(gate.x - x, gate.z - z);
      movePlayer(world, p, 'frontier', standNear(zone, x + (gate.x - x) * k, z + (gate.z - z) * k, x, z));
      return { ok: true, message: `Scene: ${NODES.dawnhold.name} under siege` };
    }
  }
}

