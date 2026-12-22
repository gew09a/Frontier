import { NODES, nodePoints, nodeQuests, type NodeId, type NodeState, type QuestOffer, type WireQuest } from '@frontier/shared';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

type War = Partial<Record<NodeId, Partial<NodeState>>>;
/** Three weeks in: a City that holds its neighbour down, a front in the middle, one village about to be hit. */
const MIDWAR: War = {
  dawnhold: { tier: 3, xp: 5400 }, millbrook: { tier: 2, xp: 3200 }, amberfield: { tier: 1, xp: 960 }, stonewake: { tier: 1, xp: 300, pressure: 86 }, highmoor: { tier: 2, xp: 900, pressure: 34 },
  ashen_ford: { pressure: 58 }, broken_spire: { stronghold: 2, strongholdGrowth: 72 }, grimwatch: { owner: 'ai', stronghold: 1, strongholdGrowth: 18 },
};
/** Going badly. */
const LOSING: War = {
  dawnhold: { tier: 2, xp: 1100 }, millbrook: { tier: 1, xp: 200 }, amberfield: { tier: 0, xp: 260 }, stonewake: { ruined: true, xp: 180, pressure: 62 }, highmoor: { tier: 1, xp: 500, pressure: 91 },
  ashen_ford: { owner: 'ai', stronghold: 2, strongholdGrowth: 40 }, broken_spire: { stronghold: 3 }, grimwatch: { owner: 'ai', stronghold: 1, strongholdGrowth: 80 },
};

const quest = (giver: NodeId, kind: string, progress: number, status: WireQuest['status'] = 'active'): WireQuest => {
  const def = nodeQuests(giver, { ruined: false, owner: 'player' }).find((q) => q.kind === kind)!;
  const at = status === 'ready' ? nodePoints(giver).giver : kind === 'supply' ? nodePoints(def.node).storehouse : null;
  return { def, progress, status, goal: at ? { x: at.x, z: at.z, r: 5 } : null };
};
const inTown = (f: Fake, id: NodeId, dx = 0, dz = 8) => { f.stand(NODES[id].x + dx, NODES[id].z + dz); f.state.self.combat = false; f.state.self.auto = false; };
const folk = (f: Fake, mark: '!' | '?' | null) => {
  const elder = f.person('npc', 'elder', 'Elder Maren', 3.2, -4, { use: 'talk', ms: 0, mark });
  f.person('npc', 'guard', 'Town Guard', -5, -8, { use: null }); f.person('npc', 'villager', 'Villager', 6, -11, { use: 'talk' }); f.person('npc', 'merchant', 'Trader', -3, -5, { use: 'talk' });
  return elder;
};

export const FRONTIER_SCENES: Record<string, Scene> = {
  /** First steps in a town: the big title, then the board. */
  arrive: { freeze: 1600, run(f) { f.player('warrior', 3); f.world(MIDWAR); inTown(f, 'dawnhold'); folk(f, '!'); } },
  sign: { freeze: 6000, run(f) { f.player('warrior', 3); f.world(MIDWAR); inTown(f, 'millbrook'); f.state.interactId = folk(f, '!').id; } },
  signfoe: { ash: 20, freeze: 6000, run(f) { f.player('ranger', 11); f.world(MIDWAR); inTown(f, 'broken_spire', 0, 40); f.enemy('skirmisher', NODES.broken_spire.x - 3, NODES.broken_spire.z + 32); } },
  signhit: { freeze: 6000, run(f) { f.player('ranger', 7); f.world(MIDWAR); inTown(f, 'stonewake', 0, 20); } },
  /** On the road with three errands. */
  road: { freeze: 1500, run(f) {
    f.player('ranger', 6); f.world(MIDWAR); f.stand(-60, 150); f.state.self.combat = false; f.state.currentNode = null;
    f.state.quests = { log: [quest('millbrook', 'cull', 3), quest('dawnhold', 'cull', 6, 'ready'), quest('stonewake', 'raid', 0)], carrying: null };
  } },
  /** The same road, with promises from Briarvale still open: they are listed, and no arrow pretends to know the way. */
  roadaway: { freeze: 1500, run(f) {
    f.player('ranger', 6); f.world(MIDWAR); f.stand(-60, 150); f.state.self.combat = false; f.state.currentNode = null;
    f.state.quests = { log: [quest('millbrook', 'cull', 3), quest('dawnhold', 'cull', 6, 'ready')], carrying: null };
    f.state.tales = { log: [{ id: 'tale:spinners', status: 'active', parts: [5], goals: [] }, { id: 'tale:stolen', status: 'ready', parts: [7], goals: [] }], done: new Set() };
  } },
  onlyaway: { freeze: 1500, run(f) { f.player('ranger', 6); f.world(MIDWAR); f.stand(-60, 150); f.state.self.combat = false; f.state.currentNode = null; f.state.tales = { log: [{ id: 'tale:spinners', status: 'active', parts: [5], goals: [] }], done: new Set() }; } },
  carry: { freeze: 1500, run(f) {
    f.player('mage', 4); f.world(MIDWAR); inTown(f, 'millbrook', 3, 30); const q = quest('dawnhold', 'supply', 0);
    f.state.quests = { log: [q], carrying: q.def.id }; f.state.interactId = f.person('object', 'storehouse_chest', 'Storehouse', -1.6, -3, { use: 'deliver' }).id; folk(f, null);
  } },
  /** Kill six of six, and hand in another. */
  steps: { freeze: 1900, run(f, at) {
    f.player('warrior', 5); f.world(MIDWAR); f.stand(-120, 95); f.state.self.combat = false;
    const a = quest('millbrook', 'cull', 4), b = quest('dawnhold', 'cull', 6, 'ready');
    at(200, () => f.quests([a, b]));
    at(500, () => f.quests([{ ...a, progress: 5 }, b]));
    at(900, () => f.quests([quest('millbrook', 'cull', 6, 'ready')]));
  } },
  talk: { freeze: 700, run(f, at) {
    f.player('warrior', 3); f.world(MIDWAR); inTown(f, 'dawnhold'); const e = folk(f, '!');
    const defs = nodeQuests('dawnhold', { ruined: false, owner: 'player' }), more = nodeQuests('stonewake', { ruined: false, owner: 'player' }).find((q) => q.kind === 'raid')!;
    const quests: QuestOffer[] = [{ def: defs[0]!, status: 'cooldown', waitSec: 412 }, { def: defs[1]!, status: 'available' }, { def: more, status: 'level' }];
    at(200, () => f.bus.emit({ e: 'local:offers', npc: e.id, node: 'dawnhold', quests }));
  } },
  talkready: { freeze: 700, run(f, at) {
    f.player('mage', 6); f.world(MIDWAR); inTown(f, 'stonewake'); const e = folk(f, '?'); const q = quest('stonewake', 'raid', 8, 'ready');
    f.state.quests = { log: [q], carrying: null };
    at(200, () => f.bus.emit({ e: 'local:offers', npc: e.id, node: 'stonewake', quests: [{ def: q.def, status: 'ready' }] }));
  } },
  newsgood: { freeze: 1300, run(f, at) { f.player('warrior', 5); f.world({ ...MIDWAR, amberfield: { tier: 1, xp: 1190 } }); inTown(f, 'amberfield'); at(300, () => f.world({ amberfield: { tier: 2, xp: 0 } })); } },
  // Two towns grow far away while the ground I stand on is freed: that one must not wait its turn.
  newshere: { freeze: 9000, run(f, at) {
    f.player('warrior', 5); f.world(MIDWAR); inTown(f, 'broken_spire');
    at(4500, () => f.world({ amberfield: { tier: 2, xp: 0 } })); at(4600, () => f.world({ highmoor: { tier: 3, xp: 0 } }));
    at(5000, () => f.world({ broken_spire: { owner: 'neutral', stronghold: 0, strongholdGrowth: 0 } }));
  } },
  newsbad: { freeze: 1300, run(f, at) { f.player('warrior', 5); f.world(MIDWAR); f.stand(-60, 60); f.state.self.combat = false; at(300, () => f.world({ broken_spire: { stronghold: 3, strongholdGrowth: 0 } })); } },
  map: { freeze: 900, run(f, at, open) {
    f.player('ranger', 6); f.world(MIDWAR); f.stand(-50, 96, 2.4); f.state.self.combat = false;
    f.state.quests = { log: [quest('millbrook', 'cull', 3), quest('dawnhold', 'cull', 6, 'ready'), quest('stonewake', 'raid', 0)], carrying: null };
    at(100, () => open('KeyM'));
  } },
  mapnode: { freeze: 900, run(f, at, open) {
    f.player('ranger', 6); f.world(MIDWAR); f.stand(-50, 96, 2.4); f.state.self.combat = false; f.state.quests = { log: [quest('millbrook', 'cull', 3)], carrying: null };
    at(100, () => open('KeyM')); at(300, () => document.querySelector<HTMLElement>('[data-node=millbrook]')!.click());
  } },
  maplosing: { freeze: 900, run(f, at, open) { f.player('ranger', 6); f.world(LOSING); f.stand(10, 190, 0.4); f.state.self.combat = false; at(100, () => open('KeyM')); at(300, () => document.querySelector<HTMLElement>('[data-node=highmoor]')!.click()); } },
  /** The first minute of somebody who has never played: what is on the screen, and does it say what to do? */
  newborn: { freeze: 6500, run(f) { f.player('warrior', 1); f.world({}); inTown(f, 'dawnhold'); f.state.self.res = 0; folk(f, '!'); } },
  newtalk: { freeze: 7600, run(f, at) {
    f.player('warrior', 1); f.world({}); inTown(f, 'dawnhold'); f.state.self.res = 0; const e = folk(f, '!');
    at(6000, () => { f.state.interactId = e.id; f.bus.emit({ e: 'local:offers', npc: e.id, node: 'dawnhold', quests: nodeQuests('dawnhold', { ruined: false, owner: 'player' }).map((def, i) => ({ def, status: i === 2 ? 'level' : 'available' })) }); });
  } },
  newquest: { freeze: 6500, run(f, at) {
    f.player('warrior', 1); f.world({}); f.stand(NODES.dawnhold.x + 40, NODES.dawnhold.z - 30); f.state.self.combat = false; f.state.self.auto = false; f.state.self.res = 0;
    at(300, () => f.quests([quest('dawnhold', 'cull', 0)]));
    at(400, () => { f.enemy('skirmisher', f.base.x - 3, f.base.z - 9, { level: 1 }); f.enemy('skirmisher', f.base.x + 4, f.base.z - 12, { level: 1 }); });
  } },
  mapstart: { freeze: 900, run(f, at, open) { f.player('warrior', 1); f.world({}); f.stand(0, 214); f.state.self.combat = false; at(100, () => open('KeyM')); } },
};
