import { FRONTIER, GUEST_BOSS_CAMP, NODES, rollDamage, type MobAffix, type NodeId } from '@frontier/shared';
import type { DMAction, DMDirective } from '@frontier/shared/dm';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { applyDirective, guardrailContext, previewDirective, type DmFacts } from '../src/world/dm/index.ts';
import { advanceDays, saveAll, type LivingWorld } from '../src/world/living.ts';
import { spoilsBonus } from '../src/world/modifiers.ts';
import { declareSiege, setSiege } from '../src/world/siege.ts';
import { siegeAt } from '../src/world/siegeState.ts';
import { siegesFor } from '../src/world/siegeWire.ts';
import type { WorldSnapshot } from '../src/world/types.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { cries, last, recorder, type Store } from './siegeField.ts';

const FACTS: DmFacts = { activePlayers: 25, wipeRate: 0.1, recentSieges: [], avgLevel: 10, lastBossDay: null };
const directive = (...actions: DMAction[]): DMDirective => ({ version: 1, summary: 's', tension: 'rising', reasoning: 'r', actions });
interface Realm { a: Arena; w: LivingWorld; store: Store }
/** Ashen Ford is free, Broken Spire an Outpost, Millbrook and Highmoor towns, and Stonewake is under siege. */
function realm(snapshot?: WorldSnapshot): Realm {
  const store = recorder(), a = createArena(FRONTIER, 9, { store, dayMs: 3_600_000, ...(snapshot ? { snapshot } : {}) }), w = a.world.living!;
  if (!snapshot) {
    setNode(w, { node: 'millbrook', tier: 2 });
    setNode(w, { node: 'highmoor', tier: 1 });
    setNode(w, { node: 'stonewake', tier: 2 });
    const r = declareSiege(w, 'stonewake', 1, 'test');
    if (!r.ok) throw new Error(r.reason);
    a.run(100);
  }
  return { a, w, store };
}
const must = (r: ReturnType<typeof applyDirective>): Extract<typeof r, { ok: true }> => { if (!r.ok) throw new Error(r.reason); return r; };
/** Everything about the world that a preview could have disturbed. */
const everything = ({ a, w, store }: Realm): string => JSON.stringify({
  states: w.states, war: { ...w.war, tally: 0, camped: [...w.war.camped.keys()], unsaved: { ...w.war.unsaved, quests: w.war.unsaved.quests.size, tally: w.war.unsaved.tally.size }, sieges: w.war.sieges.map((s) => ({ r: s.record, q: s.quests, t: [...s.tally], p: s.props })) },
  day: w.day, news: w.announcements, dirty: [...w.dirty], soon: [w.saveSoon, w.tellSoon], saves: store.saves.length,
  slots: a.zone.slots.map((s) => [s.spawn, s.entityId, s.respawnAt]), ids: [...a.zone.entities.keys()], events: a.zone.events.length, next: a.zone.nextId.toString(),
});

const ACTIONS: Readonly<Record<DMAction['type'], DMAction>> = {
  move_forces: { type: 'move_forces', from: 'broken_spire', to: 'highmoor', strength: 2 },
  build_stronghold: { type: 'build_stronghold', node: 'ashen_ford' },
  upgrade_stronghold: { type: 'upgrade_stronghold', node: 'broken_spire' },
  declare_siege: { type: 'declare_siege', node: 'highmoor', intensity: 2, reason: 'tension' },
  escalate_siege: { type: 'escalate_siege', node: 'stonewake', reason: 'they are winning' },
  spawn_siege_quest: { type: 'spawn_siege_quest', node: 'stonewake', template: 'supply', title: 'Bread for the Wall', flavor: 'They have not eaten since dawn.' },
  spawn_world_boss: { type: 'spawn_world_boss', node: 'amberfield', name: 'Gorrak the Wide' },
  set_mob_affix: { type: 'set_mob_affix', node: 'millbrook', affix: 'swift', days: 2 },
  set_loot_modifier: { type: 'set_loot_modifier', node: 'millbrook', rarityBonus: 0.08, days: 1.5 },
  publish_rumor: { type: 'publish_rumor', node: 'grimwatch', text: 'Lights <b>on</b> the wall.' },
};

describe('a preview is a promise', () => {
  it.each(Object.values(ACTIONS))('$type: shows exactly what applying does, and does nothing itself', (action) => {
    const r = realm(), d = directive(action), before = everything(r);
    const seen = previewDirective(r.w, d, FACTS);
    expect(everything(r)).toBe(before);
    expect(seen.violations).toEqual([]);
    expect(seen.diff.length).toBeGreaterThan(0);
    for (const e of seen.diff) { expect(e.text, e.path).toMatch(/^[A-Z].*[.!"]$/s); expect(e.text).not.toMatch(/_|undefined|null|NaN|\[object/); expect(e.path).not.toMatch(/siege_[0-9a-f]{8}/); }
    // A preview does not even move the dice.
    r.a.run(50);
    const again = previewDirective(r.w, d, FACTS);
    expect(again.diff.map((e) => e.path)).toEqual(seen.diff.map((e) => e.path));
    const done = must(applyDirective(r.w, d, 'dm:1', FACTS));
    expect(done.changes).toEqual(again.diff);
  });

  it('several at once, in words a game master understands', () => {
    const r = realm(), d = directive(...Object.values(ACTIONS).filter((a) => !['upgrade_stronghold'].includes(a.type)));
    const { diff, violations } = previewDirective(r.w, d, FACTS);
    expect(violations).toEqual([]);
    expect(new Set(diff.map((e) => e.action)).size).toBe(d.actions.length);
    const words = diff.map((e) => e.text);
    console.log(words.join('\n'));
    expect(words).toEqual(expect.arrayContaining([
      'Ashen Ford: the enemy builds an Outpost.', 'Stonewake: the siege grows from intensity 1 to 2 of 3. More soldiers, more pressure.',
      'Highmoor: an army from Broken Spire lays siege to the town, intensity 2 of 3, for up to a week of game time.',
      'Millbrook: all enemies there except bosses move 20% faster for 2 game days.', 'Road from Broken Spire to Highmoor: 2 extra enemy patrols for 1 game day.',
    ]));
    expect(must(applyDirective(r.w, d, 'dm:1', FACTS)).changes).toEqual(diff);
  });
});

describe('all or nothing', () => {
  it('one impossible action stops the whole directive', () => {
    const r = realm(), before = everything(r);
    const result = applyDirective(r.w, directive(ACTIONS.set_mob_affix, { type: 'build_stronghold', node: 'dawnhold' }, ACTIONS.publish_rumor), 'dm:1', FACTS);
    expect(result).toMatchObject({ ok: false, violations: [{ index: 1, rule: 'cannot_hold' }] });
    expect(everything(r)).toBe(before);
  });

  it('what the siege director refuses is a violation as well', () => {
    const r = realm();
    expect(declareSiege(r.w, 'millbrook', 1, 'test')).toMatchObject({ ok: true });
    // The guardrails would allow a quest there; a second boss, too, if nobody had looked at the map.
    must(applyDirective(r.w, directive(ACTIONS.spawn_world_boss), 'dm:1', FACTS));
    expect(guardrailContext(r.w, FACTS)).toMatchObject({ worldBossAlive: true, activeSieges: [{ node: 'stonewake' }, { node: 'millbrook' }] });
    expect(previewDirective(r.w, directive(ACTIONS.declare_siege, ACTIONS.spawn_world_boss), FACTS).violations.map((v) => v.rule)).toEqual(['too_many_sieges', 'one_boss']);
    expect(previewDirective(r.w, directive(ACTIONS.declare_siege), { ...FACTS, activePlayers: 3 }).violations.map((v) => v.rule)).toEqual(['too_many_sieges', 'population']);
  });

  it('is stored as one change', () => {
    const { a, w, store } = realm();
    a.run(100);
    store.saves.length = 0;
    must(applyDirective(w, directive(ACTIONS.build_stronghold, ACTIONS.declare_siege, ACTIONS.spawn_siege_quest, ACTIONS.set_mob_affix), 'dm:42', FACTS));
    expect(store.saves).toHaveLength(0);
    a.run(50);
    const { change } = store.saves[0]!;
    expect(change.nodes.map((n) => n.id)).toContain('ashen_ford');
    expect(change.sieges).toEqual(expect.arrayContaining([expect.objectContaining({ nodeId: 'highmoor', declaredBy: 'dm:42' })]));
    expect(change.siegeQuests).toEqual(expect.arrayContaining([expect.objectContaining({ source: 'dm', open: true, def: expect.objectContaining({ name: 'Bread for the Wall', text: 'They have not eaten since dawn.' }) })]));
    expect(change.modifiers).toMatchObject([{ id: 'affix:millbrook', payload: { affix: 'swift' } }]);
  });
});

describe('the levers', () => {
  const patrol = (a: Arena): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.slot?.spawn.role === 'patrol');
  function put(a: Arena, s: SimPlayer, x: number, z: number): void { s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); }

  it('move_forces: pressure up to the brink, and patrols on the road for a day', () => {
    const { a, w } = realm();
    w.states.highmoor.pressure = 80;
    must(applyDirective(w, directive({ ...ACTIONS.move_forces, strength: 3 } as DMAction), 'dm:1', FACTS));
    expect(w.states.highmoor.pressure).toBe(95);
    a.run(10_000);
    const team = patrol(a);
    expect(new Set(team.map((e) => e.slot!.spawn.camp)).size).toBe(3);
    const s = a.join('mage', team[0]!.move.x + 25, team[0]!.move.z), at = team.map((e) => ({ x: e.move.x, z: e.move.z }));
    s.p.god = true;
    a.run(20_000);
    expect(team.filter((e, i) => Math.hypot(e.move.x - at[i]!.x, e.move.z - at[i]!.z) > 15).length).toBeGreaterThan(1);
    // They turn round at the end of the road and never enter a town.
    let closest = Infinity;
    a.run(120_000, () => { put(a, s, team[0]!.move.x + 25, team[0]!.move.z); for (const e of patrol(a)) closest = Math.min(closest, Math.hypot(e.move.x - NODES.highmoor.x, e.move.z - NODES.highmoor.z)); });
    expect(closest).toBeGreaterThan(30);
    advanceDays(w, 1.1);
    a.run(100);
    expect(patrol(a).filter((e) => e.state === 'idle')).toEqual([]);
    // Among their own they build instead.
    must(applyDirective(w, directive({ type: 'move_forces', from: 'cinder_throne', to: 'broken_spire', strength: 1 }), 'dm:1', FACTS));
    expect(w.states.broken_spire.strongholdGrowth).toBeGreaterThanOrEqual(12);
  });

  it('spawn_world_boss: in the open, under his own name, measured by the crowd, slain or gone after two days', () => {
    const { a, w } = realm();
    must(applyDirective(w, directive(ACTIONS.spawn_world_boss), 'dm:1', FACTS));
    expect(cries(w).some((t) => t.startsWith('Gorrak the Wide has been sighted in the open near Amberfield'))).toBe(true);
    a.run(100);
    const boss = a.enemy('worldboss'), d = Math.hypot(boss.move.x - NODES.amberfield.x, boss.move.z - NODES.amberfield.z);
    expect(boss).toMatchObject({ name: 'Gorrak the Wide', measuredFor: 1, affix: null });
    expect(d).toBeGreaterThan(40);
    expect(d).toBeLessThan(NODES.amberfield.influence);
    expect(last(a.join('mage'), 'sieges')).toBeUndefined();
    const hero = a.join('warrior', boss.move.x + 20, boss.move.z).p;
    boss.credit.add(hero.id);
    die(a.zone, boss, hero.id);
    expect(cries(w).at(-1)).toBe(`Gorrak the Wide has been slain near Amberfield by ${hero.name}!`);
    a.run(120_000);
    expect(a.zone.slots.some((o) => o.spawn.camp === GUEST_BOSS_CAMP)).toBe(false);
    must(applyDirective(w, directive(ACTIONS.spawn_world_boss), 'dm:2', FACTS));
    a.run(100);
    expect(a.enemy('worldboss')).toBeDefined();
    advanceDays(w, 2.1);
    a.run(100);
    expect([...a.zone.enemies.values()].some((e) => e.def.id === 'worldboss' && e.state !== 'dead')).toBe(false);
    expect(cries(w).at(-1)).toContain('Gorrak the Wide has grown tired of waiting');
  });

  it('publish_rumor: the very words, to everyone, from nobody in particular', () => {
    const { w } = realm();
    must(applyDirective(w, directive(ACTIONS.publish_rumor), 'dm:1', FACTS));
    expect(w.announcements).toContainEqual({ t: 'chat', from: 'Rumor', ch: 'crier', text: 'Lights <b>on</b> the wall.' });
  });

  it('set_loot_modifier: luck where it applies, for as long as it applies', () => {
    const { a, w } = realm(), here = [...a.zone.enemies.values()].find((e) => e.slot?.spawn.node === 'millbrook')!, there = [...a.zone.enemies.values()].find((e) => e.slot?.spawn.node === 'dawnhold')!;
    must(applyDirective(w, directive(ACTIONS.set_loot_modifier), 'dm:1', FACTS));
    expect([spoilsBonus(a.zone, here), spoilsBonus(a.zone, there)]).toEqual([0.08, 0]);
    expect(siegesFor(w, a.join('mage').p)).toMatchObject({ t: 'sieges' });
    advanceDays(w, 1.6);
    expect(spoilsBonus(a.zone, here)).toBe(0);
  });
});

describe('affixes', () => {
  /** An enemy of Millbrook with this affix, and a hero in front of it. */
  function duel(affix: MobAffix, enemy = 'skirmisher'): { a: Arena; w: LivingWorld; e: EnemyEntity; s: SimPlayer } {
    const { a, w } = realm();
    must(applyDirective(w, directive({ type: 'set_mob_affix', node: 'millbrook', affix, days: 1 }), 'dm:1', FACTS));
    a.run(1100);
    const e = [...a.zone.enemies.values()].find((x) => x.slot?.spawn.node === 'millbrook' && x.def.id === enemy)!;
    const s = a.join('warrior', e.move.x + 2, e.move.z);
    // Alone with it.
    for (const o of [...a.zone.enemies.values()]) if (o !== e && Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < 40) { o.move.x += 200; o.home.x += 200; a.zone.grid.update(o); }
    s.p.stats = { ...s.p.stats, maxHp: 1e6 }; s.p.hp = 1e6;
    return { a, w, e, s };
  }
  const swings = (a: Arena, e: EnemyEntity): number[] => a.events('fire').filter((f) => f.src === e.id && f.abil === null).map((f) => f.at);

  it('mark every enemy of the node, elites included, and nobody else; on the wire too', () => {
    const { a, w, e, s } = duel('armored');
    const mine = [...a.zone.enemies.values()].filter((x) => x.slot?.spawn.node === 'millbrook'), others = [...a.zone.enemies.values()].filter((x) => x.slot?.spawn.node === 'dawnhold');
    expect(mine.length).toBeGreaterThan(5);
    for (const x of mine) expect(x.affix, x.def.id).toBe('armored');
    for (const x of others) expect(x.affix).toBeNull();
    // Woken by the hero, so it has a public face.
    a.run(600);
    expect(e.wire.meta).toEqual({ affix: 'armored' });
    expect(e.wire.auras).toMatchObject([{ id: 'affix_armored', end: 0 }]);
    // Whoever replaces the fallen is born with it.
    const x = mine.find((o) => o !== e && Math.hypot(o.slot!.spawn.x - s.p.move.x, o.slot!.spawn.z - s.p.move.z) > 25)!, slot = x.slot!;
    die(a.zone, x, null);
    slot.respawnAt = a.now + 1000;
    a.run(2_000);
    expect(a.zone.enemies.get(slot.entityId!)!.affix).toBe('armored');
    // The end, for those who are not fighting.
    advanceDays(w, 1.1);
    a.run(1100);
    const calm = [...a.zone.enemies.values()].filter((o) => o.slot?.spawn.node === 'millbrook' && o.state === 'idle');
    for (const o of calm) { expect(o.affix).toBeNull(); expect(o.activeAuras).toEqual([]); }
  });

  it('swift: a fifth faster, at the usual run and in a long chase', () => {
    const { a, e, s } = duel('swift');
    s.p.move.x += 40; a.zone.grid.update(s.p);
    e.threat.entries.clear();
    damage(a.zone, snapshotAttacker(s.p), e, { base: 1, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
    let run = 0, chase = 0;
    a.run(4500, () => { if (e.ai.rush === 0) run = Math.max(run, e.spd); chase = Math.max(chase, e.spd); });
    expect(run).toBeCloseTo(e.def.speed * 1.2, 1);
    // The leash ends it shortly before the very top.
    expect(chase).toBeGreaterThan(run + 1.5);
    expect(chase).toBeLessThanOrEqual(e.def.chaseSpeed * 1.2 + 0.01);
  });

  it('armored: blades bite less, spells do not care', () => {
    const { e } = duel('armored');
    expect(e.mods).toMatchObject({ takenPhysical: 0.65, taken: 1 });
    const hit = (school: 'physical' | 'fire', takenMult: number): number => rollDamage({ base: 1000, coeff: 0, school, attacker: { power: 0, crit: 0, level: 5, doneMult: 1 }, defender: { armor: 0, level: 5, takenMult } }, () => 0.5).amount;
    expect(hit('physical', e.mods.taken * e.mods.takenPhysical) / hit('physical', 1)).toBeCloseTo(0.65, 2);
    const one = (school: 'physical' | 'fire', affix: MobAffix): number => { const d = duel(affix); d.e.stats = { ...d.e.stats, armor: 0, maxHp: 1e6 }; d.e.hp = 1e6; for (let i = 0; i < 40; i++) damage(d.a.zone, { ...snapshotAttacker(d.s.p), crit: 0 }, d.e, { base: 1000, coeff: 0, school, abil: null, kind: 'direct' }); return 1e6 - d.e.hp; };
    expect(one('physical', 'armored') / one('physical', 'swift')).toBeCloseTo(0.65, 1);
    expect(one('fire', 'armored') / one('fire', 'swift')).toBeCloseTo(1, 1);
  });

  it('frenzied: half as fast again below half health, visibly, and calm again after the fight', () => {
    const { a, e, s } = duel('frenzied');
    e.stats = { ...e.stats, maxHp: 1e6 }; e.hp = 1e6; e.def = { ...e.def, abilities: [] };
    a.run(12_000, () => { s.walkTo(e.move.x, e.move.z); });
    const before = swings(a, e).slice(1), rhythm = (t: number[]): number => (t.at(-1)! - t[0]!) / (t.length - 1);
    expect(rhythm(before)).toBeCloseTo(1700, -2);
    e.hp = 4.9e5;
    damage(a.zone, snapshotAttacker(s.p), e, { base: 1, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
    expect(a.zone.events.some((x) => x.ev.e === 'aura' && x.ev.aura === 'frenzy' && x.ev.on)).toBe(true);
    const from = a.now + 1800;
    a.run(12_000, () => { s.walkTo(e.move.x, e.move.z); });
    expect(rhythm(swings(a, e).filter((t) => t > from)) / rhythm(before)).toBeCloseTo(1 / 1.5, 1);
    // They give up: the frenzy goes, the affix stays.
    s.p.god = false; s.p.hp = 0.5;
    a.run(20_000, () => e.state === 'idle');
    expect(e.activeAuras.map((x) => x.def.id)).toEqual(['affix_frenzied']);
  });

  it('burning: blows burn, and the corpse bursts after a fair warning', () => {
    const { a, e, s } = duel('burning');
    a.run(8000, () => { s.walkTo(e.move.x, e.move.z); return s.p.activeAuras.some((x) => x.def.id === 'searing'); });
    expect(s.p.activeAuras.map((x) => x.def.id)).toContain('searing');
    e.credit.add(s.p.id);
    const at = a.now;
    die(a.zone, e, s.p.id);
    const tele = a.zone.events.map((x) => x.ev).find((x) => x.e === 'tele')!;
    expect(tele).toMatchObject({ abil: 'e_burning_death', shape: { k: 'circle', r: 3 }, src: e.id });
    expect(tele.end - tele.start).toBe(1400);
    const burnt = (): number => a.events('dmg').filter((x) => x.abil === 'e_burning_death' && x.dst === s.p.id).length;
    s.halt();
    a.run(1300);
    expect(burnt()).toBe(0);
    a.run(300);
    expect(burnt()).toBe(1);
    expect(a.events('dmg').find((x) => x.abil === 'e_burning_death')!.t - at).toBeLessThanOrEqual(1450);
    expect(a.events('teleStop')).toEqual([]);

    // Whoever steps back is fine.
    const again = duel('burning');
    die(again.a.zone, again.e, null);
    again.a.run(1600, () => { again.s.walkTo(again.s.p.move.x + 5, again.s.p.move.z); });
    expect(again.a.events('dmg').filter((x) => x.abil === 'e_burning_death')).toEqual([]);
  });
});

describe('after a restart', () => {
  it('affixes, loot, the boss and patrols are there again, for the time they have left', () => {
    const { a, w, store } = realm();
    must(applyDirective(w, directive(ACTIONS.set_mob_affix, ACTIONS.set_loot_modifier, ACTIONS.spawn_world_boss, ACTIONS.move_forces, ACTIONS.spawn_siege_quest), 'dm:1', FACTS));
    a.run(100);
    advanceDays(w, 0.5);
    saveAll(w);
    const all = store.saves.map((x) => x.change), end = all.at(-1)!;
    const b = realm({
      ...end, modifiers: all.findLast((c) => c.modifiers)!.modifiers!, siegeQuests: [...new Map(all.flatMap((c) => c.siegeQuests ?? []).map((q) => [q.def.id, q])).values()],
    });
    b.a.run(100);
    const born = (node: NodeId): (MobAffix | null)[] => [...new Set([...b.a.zone.enemies.values()].filter((e) => e.slot?.spawn.node === node && e.def.rank !== 'boss').map((e) => e.affix))];
    expect(born('millbrook')).toEqual(['swift']);
    expect(b.a.enemy('worldboss').name).toBe('Gorrak the Wide');
    expect([...b.a.zone.enemies.values()].filter((e) => e.slot?.spawn.role === 'patrol' && e.march).length).toBeGreaterThan(3);
    expect(siegeAt(b.w, 'stonewake')!.quests.find((q) => q.open && q.def.kind === 'siege_supply')!.def.name).toBe('Bread for the Wall');
    setSiege(b.w, siegeAt(b.w, 'stonewake')!.record.id, { meter: 10 });
    advanceDays(b.w, 1.6);
    b.a.run(1100);
    expect(b.w.war.modifiers).toEqual([]);
    expect(b.a.zone.slots.some((o) => o.spawn.role === 'patrol' || o.spawn.role === 'guest')).toBe(false);
  });
});
