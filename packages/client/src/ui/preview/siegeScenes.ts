import { NODES, siegeQuest, type NodeId, type QuestOffer, type WireModifier, type WireQuest, type WireSiege } from '@frontier/shared';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

const HOUR = 3_600_000;
const siege = (o: Partial<WireSiege> = {}): WireSiege => ({
  id: 's1', node: 'stonewake', from: 'broken_spire', stage: 'assault', meter: 8, intensity: 2, days: 3.8, totalDays: 7, nextStageMs: 1.7 * HOUR, driftPerHour: -3.8, boss: null, outcome: null,
  contributed: { kills: 31, quests: 44, boss: 0, mine: 11.2, today: 11 }, ...o,
});
const COUNTER: WireModifier = { id: 'm1', node: null, kind: 'counter_offensive', label: 'Counter-offensive', untilDay: 13.3 };
const LOOT: WireModifier = { id: 'm2', node: 'stonewake', kind: 'loot', label: 'War spoils', untilDay: 12.1 };
const AFFIX: WireModifier = { id: 'm3', node: 'highmoor', kind: 'affix', label: 'Burning Blood', untilDay: 12.6 };
const MORGHUL = { name: 'Morghul', alive: true, hp: 0.73, x: NODES.stonewake.x, z: NODES.stonewake.z - 14 };

const WAR = { dawnhold: { tier: 2, xp: 1400 }, millbrook: { tier: 1, xp: 700 }, amberfield: { tier: 1, xp: 460 }, stonewake: { tier: 2, xp: 900, pressure: 92 }, highmoor: { tier: 1, xp: 500, pressure: 34 }, broken_spire: { stronghold: 2, strongholdGrowth: 30 }, grimwatch: { owner: 'ai', stronghold: 1, strongholdGrowth: 18 } } as const;
const at = (f: Fake, id: NodeId, dx = 0, dz = 8) => { f.stand(NODES[id].x + dx, NODES[id].z + dz); f.state.self.combat = false; f.state.self.auto = false; };
const start = (f: Fake, cls: 'warrior' | 'mage' | 'ranger', s: WireSiege[], m: WireModifier[] = []) => { f.player(cls, 8); f.world(WAR); f.state.sieges = s; f.state.modifiers = m; };
const quest = (t: 'supply' | 'sabotage' | 'clear', seq: number, progress = 0): WireQuest => ({ def: siegeQuest('s1', seq, t, 'stonewake'), progress, status: 'active', goal: null });
const boss = (f: Fake) => {
  const e = f.enemy('worldboss', f.base.x + 1, f.base.z - 9, { state: 'combat', target: f.state.me.id });
  e.hp = e.maxHp * 0.73;
  return e;
};
const horde = (f: Fake) => { for (const [d, x, z] of [['skirmisher', -5, -5], ['cultist', 6, -8], ['brute', -8, -10]] as const) f.enemy(d, f.base.x + x, f.base.z + z, { state: 'combat' }); };

export const SIEGE_SCENES: Record<string, Scene> = {
  /** Standing in the town, nobody fighting: the whole panel. */
  siege: { freeze: 7000, run(f) { start(f, 'warrior', [siege()]); at(f, 'stonewake'); } },
  siegelow: { freeze: 7000, run(f) { start(f, 'mage', [siege({ stage: 'climax', meter: -44, days: 6.2, nextStageMs: 0.8 * HOUR, driftPerHour: -7.4, contributed: { kills: 20, quests: 16, boss: 0, mine: 0, today: 0 } })]); at(f, 'stonewake'); } },
  /** In the thick of it, and I just killed one. */
  siegefight: { ash: 8, freeze: 5900, run(f, when) {
    const s = siege({ meter: -6 }); start(f, 'warrior', [s]); at(f, 'stonewake'); f.state.self.combat = true; horde(f);
    when(5200, () => f.sieges([{ ...s, meter: -3.6, contributed: { ...s.contributed, kills: 33.4, mine: 13.6 } }]));
  } },
  /** Somewhere else, with an errand. */
  siegeaway: { freeze: 6500, run(f) { start(f, 'ranger', [siege({ meter: -12 })], [LOOT, AFFIX]); at(f, 'amberfield', 0, 10); f.state.quests = { log: [quest('clear', 1, 3), quest('supply', 2)], carrying: null }; } },
  siegenew: { freeze: 5800, run(f, when) { start(f, 'warrior', []); at(f, 'dawnhold'); when(4300, () => f.sieges([siege({ stage: 'buildup', meter: 0, days: 0, nextStageMs: HOUR, contributed: { kills: 0, quests: 0, boss: 0, mine: 0, today: 0 } })])); } },
  siegestage: { freeze: 5800, run(f, when) { start(f, 'warrior', [siege({ stage: 'skirmish', days: 2.99 })]); at(f, 'stonewake'); when(4300, () => f.sieges([siege()])); } },
  siegeboss: { ash: 8, freeze: 6200, run(f, when) {
    start(f, 'warrior', [siege({ days: 5.49 })]); at(f, 'stonewake'); horde(f);
    when(4300, () => { f.sieges([siege({ stage: 'climax', days: 5.5, nextStageMs: 1.5 * HOUR, meter: -9, boss: { ...MORGHUL, hp: 1 } })]); const b = boss(f); b.hp = b.maxHp; });
  } },
  boss: { ash: 8, freeze: 6000, run(f, when) {
    start(f, 'warrior', [siege({ stage: 'climax', meter: -18, days: 6, boss: MORGHUL })]); at(f, 'stonewake'); f.state.self.combat = true; f.state.self.auto = true; horde(f);
    const b = boss(f); f.target(b); f.ally('mage', 'Isolde', f.base.x - 4, f.base.z + 1); f.ally('ranger', 'Wren', f.base.x + 5, f.base.z + 1);
    when(5200, () => f.cast(b, 'e_dread_bolt', 0.1)); when(5700, () => { b.hp *= 0.93; });
  } },
  /** His adds stand between him and me, he winds up, and I am in it. */
  bossmove: { ash: 8, freeze: 6000, run(f, when) {
    start(f, 'warrior', [siege({ stage: 'climax', meter: -18, days: 6, boss: MORGHUL })]); at(f, 'stonewake'); f.state.self.combat = true; f.state.self.auto = true;
    const b = boss(f); f.target(b); f.aura(b, 'taunted', 6000, 4000);
    for (const [x, z] of [[-1.6, -3.5], [1.4, -4], [3, -5], [-3.4, -5]] as const) f.enemy('skirmisher', f.base.x + x, f.base.z + z, { state: 'combat', target: f.state.me.id });
    f.ally('mage', 'Isolde', f.base.x + 0.4, f.base.z - 2.6);
    when(5000, () => { f.cast(b, 'e_sweeping_blade', 0.1); f.bus.emit({ e: 'tele', id: 1, src: b.id, abil: 'e_sweeping_blade', shape: { k: 'circle', r: 9 }, x: f.base.x, z: f.base.z - 4, yaw: 0, start: f.now(), end: f.now() + 1800 }); });
  } },
  siegewon: { freeze: 7300, run(f, when) {
    const s = siege({ stage: 'climax', meter: 96, days: 6.4, contributed: { kills: 60, quests: 88, boss: 30, mine: 26, today: 11 } }); start(f, 'warrior', [s]); at(f, 'stonewake');
    when(4300, () => { f.world({ broken_spire: { stronghold: 1, strongholdGrowth: 0 } }); f.sieges([{ ...s, stage: 'aftermath', meter: 100, outcome: 'victory', nextStageMs: 2 * HOUR }], [COUNTER]); f.bus.emit({ e: 'local:notice', kind: 'siege', text: 'Defender of Stonewake: 900 experience and a rare item.' }); });
  } },
  siegelost: { freeze: 7300, run(f, when) {
    const s = siege({ stage: 'climax', meter: -97, days: 6.9, contributed: { kills: 20, quests: 16, boss: 0, mine: 4.4, today: 4.4 } }); start(f, 'mage', [s]); at(f, 'stonewake');
    when(4300, () => { f.world({ stonewake: { tier: 1, xp: 0 } }); f.sieges([{ ...s, stage: 'aftermath', meter: -100, outcome: 'defeat', nextStageMs: 2 * HOUR }]); });
  } },
  boon: { freeze: 5500, run(f) { start(f, 'warrior', [], [COUNTER, LOOT]); at(f, 'stonewake'); f.state.sieges = [siege({ node: 'highmoor', from: 'grimwatch', stage: 'climax', meter: 30, boss: { ...MORGHUL, x: NODES.highmoor.x, z: NODES.highmoor.z } })]; } },
  siegetalk: { freeze: 5500, run(f, when) {
    start(f, 'warrior', [siege({ meter: -14 })]); at(f, 'stonewake');
    const e = f.person('npc', 'elder', 'Elder Bram', 3.2, -4, { use: 'talk', ms: 0, mark: '!' });
    const quests: QuestOffer[] = (['supply', 'sabotage', 'clear'] as const).map((t, i) => ({ def: siegeQuest('s1', i, t, 'stonewake'), status: 'available' }));
    when(300, () => f.bus.emit({ e: 'local:offers', npc: e.id, node: 'stonewake', quests }));
  } },
  siegemap: { freeze: 1800, run(f, when, open) { start(f, 'ranger', [siege({ meter: -14 })], [LOOT, AFFIX]); at(f, 'millbrook'); f.state.quests = { log: [quest('clear', 1, 3)], carrying: null }; when(100, () => open('KeyM')); } },
  siegemapnode: { freeze: 1800, run(f, when, open) {
    start(f, 'ranger', [siege({ stage: 'climax', meter: -52, days: 6.1, nextStageMs: 0.9 * HOUR, driftPerHour: -6.2, boss: MORGHUL })], [LOOT]); at(f, 'millbrook');
    when(100, () => open('KeyM')); when(300, () => document.querySelector<HTMLElement>('[data-node=stonewake]')!.click());
  } },
  /** Pushed as far as the stage allows, on a day when I have done my share. */
  siegecap: { freeze: 7000, run(f) { start(f, 'warrior', [siege({ stage: 'skirmish', meter: 45, days: 2.2, nextStageMs: 0.8 * HOUR, contributed: { kills: 30, quests: 41, boss: 0, mine: 14, today: 11 } })]); at(f, 'stonewake'); } },
  siegenone: { freeze: 5800, run(f, when) {
    const s = siege({ stage: 'climax', meter: -11, days: 6.9, contributed: { kills: 4, quests: 0, boss: 0, mine: 0, today: 0 } }); start(f, 'mage', [s]); at(f, 'stonewake');
    when(4300, () => f.sieges([{ ...s, stage: 'aftermath', outcome: 'stalemate', nextStageMs: 2 * HOUR }]));
  } },
  /** The enemy is ready in three places and waits; one army has lost the stronghold behind it. */
  siegeripe: { freeze: 1800, run(f, when, open) {
    f.player('ranger', 8); f.world({ ...WAR, broken_spire: { owner: 'neutral', stronghold: 0, tier: 0 }, grimwatch: { owner: 'ai', stronghold: 1, strongholdGrowth: 100 }, ashen_ford: { pressure: 100 } });
    f.state.sieges = [siege({ meter: 20, contributed: { kills: 20, quests: 30, boss: 0, mine: 12, today: 11 } })]; at(f, 'millbrook'); when(100, () => open('KeyM'));
  } },
  bank: { freeze: 1500, run(f, when) {
    f.player('warrior', 5); f.world(WAR); at(f, 'dawnhold'); const g = f.state.inv;
    g.gear.weapon = f.item('sword', 'uncommon', 3); g.gear.armor = f.item('plate', 'common', 2);
    g.bag = [f.item('sword', 'rare', 5), f.item('charm', 'epic', 6), f.item('plate', 'uncommon', 4), f.item('ember', 'uncommon', 3)];
    const items = [f.item('plate', 'epic', 7), f.item('sword', 'common', 1), f.item('charm', 'uncommon', 2), f.item('plate', 'rare', 5), f.item('ember', 'rare', 6)];
    f.state.interactId = f.person('object', 'storehouse_chest', 'Storehouse', 1.8, -3, { use: 'bank' }).id;
    when(300, () => { f.state.bank = { items, size: 48 }; f.bus.emit({ e: 'local:bank' }); });
  } },
  /** What an approved directive looks like in the game: a rumor, and enemies that have changed. */
  rumor: { ash: 8, freeze: 3400, run(f, when) {
    start(f, 'warrior', []); at(f, 'stonewake', 0, 30);
    const [a, b, c, d] = (['swift', 'burning', 'armored', 'frenzied'] as const).map((affix, i) => { const e = f.enemy((['skirmisher', 'cultist', 'brute', 'skirmisher'] as const)[i]!, f.base.x - 7 + i * 4.6, f.base.z - 6 - (i % 2) * 2.5, { state: i === 3 ? 'idle' : 'combat', meta: { affix } }); f.aura(e, `affix_${affix}`, 0, 0, e.id); return e; });
    void a; void c; void d; f.target(b!);
    f.bus.emit({ e: 'local:chat', from: 'Town Crier', text: 'Beware the enemies near Stonewake: they now set fire to whoever they strike.', ch: 'crier' });
    when(700, () => f.bus.emit({ e: 'local:chat', from: 'Rumor', text: 'Ferrymen on the Ford swear they saw black timber coming down the river, and no one steering it.', ch: 'crier' }));
  } },
};
